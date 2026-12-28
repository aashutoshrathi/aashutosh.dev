import dns from "node:dns"

import ipaddr from "ipaddr.js"
import { Agent, fetch } from "undici"

const GLOBAL_IPV6 = ipaddr.parseCIDR("2000::/3")
const REDIRECTS = new Set([301, 302, 303, 307, 308])
const MAX_REDIRECTS = 5

export const isPublicAddress = (address) => {
  if (!ipaddr.isValid(address)) return false
  const ip = ipaddr.parse(address)
  return (
    ip.range() === "unicast" && (ip.kind() === "ipv4" || ip.match(GLOBAL_IPV6))
  )
}

export const publicLookup = (hostname, options, callback) => {
  dns.lookup(hostname, { all: true }, (error, addresses) => {
    if (error) return callback(error)
    if (
      addresses.length === 0 ||
      addresses.some(({ address }) => !isPublicAddress(address))
    ) {
      return callback(new Error("DNS returned a non-public address"))
    }

    // Pass the validated addresses to the connector without resolving again.
    const candidates = addresses.filter(
      ({ family }) => !options.family || family === options.family
    )
    if (!candidates.length)
      return callback(new Error("No matching DNS addresses"))
    if (options.all) return callback(null, candidates)
    const [{ address, family }] = candidates
    callback(null, address, family)
  })
}

const dispatcher = new Agent({
  allowH2: false,
  connect: { lookup: publicLookup },
  autoSelectFamily: true,
})

export const publicUrl = (input, base) => {
  const url = new URL(input, base)
  // URL normalizes the default HTTPS port. IP literals skip TLS's DNS lookup.
  if (
    url.protocol !== "https:" ||
    url.port ||
    url.username ||
    url.password ||
    !url.hostname.includes(".") ||
    ipaddr.isValid(url.hostname) ||
    url.hostname.endsWith(".")
  ) {
    throw new Error("Expected a public HTTPS hostname on the default port")
  }
  return url
}

export const fetchPublic = async (input, { headers } = {}) => {
  let url = publicUrl(input)
  const signal = AbortSignal.timeout(12_000)
  for (let hop = 0; ; hop++) {
    const response = await fetch(url, {
      dispatcher,
      headers,
      redirect: "manual",
      signal,
    })
    if (!REDIRECTS.has(response.status)) return response

    const location = response.headers.get("location")
    if (!location) return response
    await response.body?.cancel()
    if (hop === MAX_REDIRECTS) throw new Error("Too many redirects")
    url = publicUrl(location, url)
  }
}

export const readBody = async (response, limit, done) => {
  if (!response.body) return Buffer.alloc(0)
  const reader = response.body.getReader()
  const chunks = []
  let size = 0
  try {
    for (;;) {
      const { done: end, value } = await reader.read()
      if (end) break
      const chunk = Buffer.from(value.buffer, value.byteOffset, value.length)
      size += chunk.length
      if (size > limit) throw new RangeError("Response exceeds the size limit")
      chunks.push(chunk)
      if (done?.(chunk)) break
    }
    return Buffer.concat(chunks)
  } finally {
    await reader.cancel().catch(() => {})
  }
}
