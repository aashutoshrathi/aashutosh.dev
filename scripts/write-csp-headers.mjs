import fs from "fs"
import path from "path"
import { fileURLToPath } from "url"

import {
  buildCspHeader,
  collectSiteScriptHashes,
  injectCspHeader,
} from "./lib/csp.mjs"

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const publicDir = path.resolve(__dirname, "..", "public")
const headersPath = path.join(publicDir, "_headers")

const MAX_HEADER_BYTES = 7000

const main = () => {
  // Remove stale SVG favicons left behind when a build host caches public/.
  const pubFaviconsDir = path.join(publicDir, "favicons")
  if (fs.existsSync(pubFaviconsDir)) {
    for (const file of fs.readdirSync(pubFaviconsDir)) {
      if (file.endsWith(".svg")) {
        fs.unlinkSync(path.join(pubFaviconsDir, file))
        console.log(`Removed stale favicon ${file} from public/favicons`)
      }
    }
  }

  if (!fs.existsSync(headersPath)) {
    throw new Error(`Expected Netlify headers file at ${headersPath}`)
  }

  const hashes = collectSiteScriptHashes(publicDir)
  if (hashes.length === 0) {
    throw new Error("No inline scripts found in public/**/*.html")
  }

  const csp = buildCspHeader(hashes)
  const byteLength = Buffer.byteLength(csp, "utf8")
  if (byteLength > MAX_HEADER_BYTES) {
    throw new Error(
      `Generated CSP header is ${byteLength} bytes (limit ${MAX_HEADER_BYTES})`
    )
  }

  const current = fs.readFileSync(headersPath, "utf8")
  const updated = injectCspHeader(current, csp)
  fs.writeFileSync(headersPath, updated, "utf8")
  console.log(
    `Wrote Content-Security-Policy header with ${hashes.length} script hashes (${byteLength} bytes) to public/_headers`
  )
}

main()
