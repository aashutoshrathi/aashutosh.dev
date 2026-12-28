import assert from "node:assert/strict"
import crypto from "node:crypto"
import test from "node:test"

import {
  buildCspHeader,
  extractInlineScriptHashes,
  injectCspHeader,
} from "./csp.mjs"

const sha256 = (text) =>
  `'sha256-${crypto.createHash("sha256").update(text, "utf8").digest("base64")}'`

test("hashes executable inline scripts and skips external or JSON scripts", () => {
  const html = [
    '<script src="/app.js" async></script>',
    "<script>window.a = 1;</script>",
    '<script type="module">const b = 2;</script>',
    '<script type="application/ld+json">{"@context":"https://schema.org"}</script>',
    '<script data-src="ignored">window.c = 3;</script>',
    "<script>window.d = 4;\r\nwindow.e = 5;</script>",
  ].join("\n")

  assert.deepEqual(
    extractInlineScriptHashes(html),
    [
      sha256("window.a = 1;"),
      sha256("const b = 2;"),
      sha256("window.c = 3;"),
      sha256("window.d = 4;\nwindow.e = 5;"),
    ].sort()
  )
})

test("builds a strict CSP without unsafe-inline or unused script CDNs", () => {
  const csp = buildCspHeader(["'sha256-abc='"], { gaEnabled: false })
  assert.match(csp, /script-src 'self' 'sha256-abc=';/)
  assert.match(csp, /script-src-attr 'none'/)
  assert.match(csp, /frame-ancestors 'none'/)
  assert.match(csp, /upgrade-insecure-requests/)
  assert.doesNotMatch(csp, /cloudfront\.net|unpkg\.com|googletagmanager/)
  assert.doesNotMatch(csp, /script-src[^;]*'unsafe-inline'/)

  const gaCsp = buildCspHeader(["'sha256-abc='"], { gaEnabled: true })
  assert.match(gaCsp, /script-src[^;]*https:\/\/www\.googletagmanager\.com/)
  assert.match(gaCsp, /connect-src[^;]*https:\/\/stats\.g\.doubleclick\.net/)
})

test("injects or replaces Content-Security-Policy and drops legacy headers inside /*", () => {
  const initial = [
    "/*",
    "  X-Frame-Options: DENY",
    "  X-XSS-Protection: 1; mode=block",
    "  Feature-Policy: sync-xhr 'self'",
    "  Upgrade-Insecure-Requests: 1",
    "/favicons/*",
    "  Content-Security-Policy: sandbox",
    "",
  ].join("\n")

  const once = injectCspHeader(initial, "default-src 'self'")
  assert.equal(
    once,
    [
      "/*",
      "  X-Frame-Options: DENY",
      "  Content-Security-Policy: default-src 'self'",
      "/favicons/*",
      "  Content-Security-Policy: sandbox",
      "",
    ].join("\n")
  )

  const twice = injectCspHeader(once, "default-src 'none'")
  assert.equal(
    twice,
    [
      "/*",
      "  X-Frame-Options: DENY",
      "  Content-Security-Policy: default-src 'none'",
      "/favicons/*",
      "  Content-Security-Policy: sandbox",
      "",
    ].join("\n")
  )
})
