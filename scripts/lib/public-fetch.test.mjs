import assert from "node:assert/strict"
import dns from "node:dns"
import { test } from "node:test"

import {
  isPublicAddress,
  publicLookup,
  publicUrl,
  readBody,
} from "./public-fetch.mjs"

test("accepts only HTTPS hostnames on the default port", () => {
  assert.equal(
    publicUrl("/icon.png", "https://example.org").hostname,
    "example.org"
  )
  for (const url of [
    "http://example.org",
    "https://example.org:8443",
    "https://user@example.org",
    "https://localhost",
    "https://192.0.2.1",
    "https://[2001:db8::1]",
  ]) {
    assert.throws(() => publicUrl(url), /public HTTPS hostname/)
  }
})

test("accepts only globally routable addresses", () => {
  for (const address of ["1.1.1.1", "2606:4700:4700::1111"]) {
    assert.equal(isPublicAddress(address), true)
  }
  for (const address of [
    "127.0.0.1",
    "10.0.0.10",
    "169.254.1.1",
    "192.0.2.1",
    "::1",
    "::ffff:8.8.8.8",
    "fc00::1",
    "ff02::1",
    "2001:db8::1",
  ]) {
    assert.equal(isPublicAddress(address), false, address)
  }
})

test("passes validated DNS results to the connector and rejects a mixed answer", async (t) => {
  const addresses = [{ address: "1.1.1.1", family: 4 }]
  const resolver = t.mock.method(
    dns,
    "lookup",
    (hostname, options, callback) => {
      assert.equal(hostname, "example.org")
      assert.deepEqual(options, { all: true })
      callback(null, addresses)
    }
  )
  t.after(() => resolver.mock.restore())

  const resolve = () =>
    new Promise((resolve, reject) => {
      publicLookup("example.org", { all: true }, (error, results) => {
        if (error) reject(error)
        else resolve(results)
      })
    })
  assert.deepEqual(await resolve(), addresses)
  addresses.push({ address: "10.0.0.10", family: 4 })
  await assert.rejects(resolve(), /non-public address/)
  assert.equal(resolver.mock.callCount(), 2)
})

test("enforces the response body size limit", async () => {
  assert.equal((await readBody(new Response("abc"), 3)).toString(), "abc")
  await assert.rejects(readBody(new Response("abcd"), 3), /size limit/)
})
