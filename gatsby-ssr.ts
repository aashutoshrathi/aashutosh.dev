import React from "react"

import { RenderBodyArgs } from "gatsby"

/*
 * Fonts are linked from the head instead of @import-ed from the stylesheet:
 * an @import is only discovered after the CSS downloads, which serialises two
 * round trips before the first paint. Preconnect warms the TLS handshakes.
 */
const FONTS_URL =
  "https://fonts.googleapis.com/css2?family=Google+Sans+Flex:wght@400;700&family=IBM+Plex+Mono&family=Noto+Sans+Mono:wght@400;500;600&display=swap"

/*
 * Inlined so the theme is set without a render-blocking request. Kept in sync
 * with static/theme.js, which older cached pages may still request.
 */
const THEME_SCRIPT = `;(function () {
  function getTheme() {
    try {
      var stored = window.localStorage.getItem("theme")
      if (stored === "light" || stored === "dark") {
        return stored
      }
    } catch (e) {
      /* storage unavailable - fall through to system preference */
    }
    if (
      window.matchMedia &&
      window.matchMedia("(prefers-color-scheme: dark)").matches
    ) {
      return "dark"
    }
    return "light"
  }

  var theme = getTheme()
  document.documentElement.setAttribute("data-theme", theme)
  document.documentElement.classList.add(theme)
})()`

export const onRenderBody = ({
  setHeadComponents,
  setPreBodyComponents,
}: RenderBodyArgs) => {
  setHeadComponents([
    React.createElement("link", {
      key: "preconnect-fonts",
      rel: "preconnect",
      href: "https://fonts.googleapis.com",
    }),
    React.createElement("link", {
      key: "preconnect-fonts-static",
      rel: "preconnect",
      href: "https://fonts.gstatic.com",
      crossOrigin: "anonymous",
    }),
    React.createElement("link", {
      key: "fonts",
      rel: "stylesheet",
      href: FONTS_URL,
    }),
  ])

  setPreBodyComponents([
    React.createElement("script", {
      key: "theme-script",
      dangerouslySetInnerHTML: { __html: THEME_SCRIPT },
    }),
  ])
}
