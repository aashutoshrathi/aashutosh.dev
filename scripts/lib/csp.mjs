import crypto from "crypto"
import fs from "fs"
import path from "path"

const SCRIPT_TAG_RE = /<script\b([^>]*)>([\s\S]*?)<\/script\b[^>]*>/gi
const SRC_ATTR_RE = /(?:^|\s)src\s*=/i
const TYPE_ATTR_RE = /(?:^|\s)type\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i
const EXECUTABLE_TYPES = new Set([
  "",
  "module",
  "text/javascript",
  "application/javascript",
  "text/ecmascript",
  "application/ecmascript",
])

/**
 * Returns CSP sha256 source expressions for all executable inline scripts in
 * an HTML document.
 */
export const extractInlineScriptHashes = (html) => {
  const hashes = new Set()
  for (const match of html.matchAll(SCRIPT_TAG_RE)) {
    const attrs = match[1] || ""
    const body = match[2] || ""
    if (!body || SRC_ATTR_RE.test(attrs)) continue
    const typeMatch = attrs.match(TYPE_ATTR_RE)
    const rawType = (typeMatch?.[1] ?? typeMatch?.[2] ?? typeMatch?.[3] ?? "")
      .trim()
      .toLowerCase()
    const mime = rawType.split(";")[0].trim()
    if (!EXECUTABLE_TYPES.has(mime)) continue
    const normalized = body.replace(/\r\n?/g, "\n")
    const digest = crypto
      .createHash("sha256")
      .update(normalized, "utf8")
      .digest("base64")
    hashes.add(`'sha256-${digest}'`)
  }
  return [...hashes].sort()
}

/**
 * Walks publicDir and collects the sorted unique set of inline script hashes
 * across every built HTML file.
 */
export const collectSiteScriptHashes = (publicDir) => {
  const hashes = new Set()
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const fullPath = path.join(dir, entry.name)
      if (entry.isDirectory()) {
        walk(fullPath)
      } else if (entry.isFile() && entry.name.endsWith(".html")) {
        const html = fs.readFileSync(fullPath, "utf8")
        for (const h of extractInlineScriptHashes(html)) hashes.add(h)
      }
    }
  }
  walk(publicDir)
  return [...hashes].sort()
}

/**
 * Builds the enforced HTTP Content-Security-Policy header value.
 */
export const buildCspHeader = (
  scriptHashes,
  { gaEnabled = Boolean(process.env.GATSBY_GA_MEASUREMENT_ID) } = {}
) => {
  const scriptSrc = ["'self'", ...[...new Set(scriptHashes)].sort()]
  const connectSrc = [
    "'self'",
    "https://api.github.com",
    "https://github-contributions-api.jogruber.de",
    "https://api.chess.com",
  ]
  if (gaEnabled) {
    scriptSrc.push(
      "https://www.googletagmanager.com",
      "https://www.google-analytics.com"
    )
    connectSrc.push(
      "https://www.google-analytics.com",
      "https://stats.g.doubleclick.net",
      "https://www.googletagmanager.com"
    )
  }

  return [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    `script-src ${scriptSrc.join(" ")}`,
    "script-src-attr 'none'",
    "style-src 'self' https://fonts.googleapis.com 'unsafe-inline'",
    "font-src 'self' data: https://fonts.gstatic.com",
    "img-src 'self' data: blob: https:",
    "worker-src 'self' blob: data:",
    `connect-src ${connectSrc.join(" ")}`,
    "upgrade-insecure-requests",
  ].join("; ")
}

/**
 * Writes or replaces the Content-Security-Policy line in the global `/*`
 * block of a Netlify `_headers` file and drops deprecated legacy headers.
 */
export const injectCspHeader = (headersContent, cspValue) => {
  const lines = headersContent.split(/\r?\n/)
  const headerLine = `  Content-Security-Policy: ${cspValue}`
  const starIdx = lines.findIndex((line) => line.trim() === "/*")

  if (starIdx === -1) {
    const trimmed = headersContent.replace(/\s*$/, "")
    return `${trimmed}${trimmed ? "\n\n" : ""}/*\n${headerLine}\n`
  }

  let endIdx = starIdx + 1
  const filtered = []
  while (endIdx < lines.length && /^\s+/.test(lines[endIdx])) {
    const line = lines[endIdx]
    if (
      !/^\s+(Content-Security-Policy|X-XSS-Protection|Feature-Policy|Upgrade-Insecure-Requests)\s*:/i.test(
        line
      )
    ) {
      filtered.push(line)
    }
    endIdx++
  }

  lines.splice(starIdx + 1, endIdx - (starIdx + 1), ...filtered, headerLine)
  return lines.join("\n").replace(/\s*$/, "\n")
}
