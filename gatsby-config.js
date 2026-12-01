const dotenv = require("dotenv")
const path = require("path")

dotenv.config({
  path: `.env`,
})

/*
 * Netlify deploy previews and branch deploys point share tags at their own
 * URL, so link previews (og:image, og:video) can be tested before merging.
 */
const isNetlifyPreview = ["deploy-preview", "branch-deploy"].includes(
  process.env.CONTEXT
)
const siteUrl =
  isNetlifyPreview && process.env.DEPLOY_PRIME_URL
    ? process.env.DEPLOY_PRIME_URL
    : `https://aashutosh.dev`

module.exports = {
  siteMetadata: {
    title: `aashutosh.dev`,
    siteUrl,
    description: `software engineer by profession, in it for the plot, baking code into stories. writing nibbles and open to quibbles on tech, life and everything in between.`,
    navigationString: `aashutosh.dev | `,
    author: `@AashutoshRathi`,
    coverImage: `https://files.aashutosh.dev/pale_blue_dot.jpg`,
    social: [
      {
        name: `X`,
        url: `https://x.com/AashutoshRathi`,
      },
      {
        name: `GitHub`,
        url: `https://github.com/aashutoshrathi`,
      },
    ],
  },
  plugins: [
    `gatsby-plugin-image`,
    `gatsby-plugin-sharp`,
    `gatsby-transformer-sharp`,
    {
      resolve: `gatsby-plugin-layout`,
      options: {
        component: require.resolve(`./src/components/layout.tsx`),
      },
    },
    {
      resolve: "gatsby-plugin-alias-imports",
      options: {
        alias: {
          "@components": path.resolve(__dirname, "./src/components"),
          "@utils": path.resolve(__dirname, "./src/utils"),
        },
      },
    },
    {
      resolve: `gatsby-source-filesystem`,
      options: {
        name: `images`,
        path: `${__dirname}/src/images`,
      },
    },
    {
      resolve: `gatsby-source-filesystem`,
      options: {
        name: `blog`,
        path: `${__dirname}/content/blog`,
      },
    },
    {
      resolve: `gatsby-plugin-mdx`,
      options: {
        extensions: [`.mdx`, `.md`],
        gatsbyRemarkPlugins: [
          {
            resolve: `gatsby-remark-images`,
            options: {
              maxWidth: 1200,
            },
          },
        ],
      },
    },
    `gatsby-plugin-postcss`,
    `gatsby-plugin-sitemap`,
    {
      resolve: `gatsby-plugin-feed`,
      options: {
        query: `
          {
            site {
              siteMetadata {
                title
                description
                siteUrl
                site_url: siteUrl
              }
            }
          }
        `,
        feeds: [
          {
            serialize: ({ query: { site, allMdx } }) =>
              allMdx.nodes.map((node) => ({
                title: node.frontmatter.title,
                date: node.frontmatter.date,
                description: node.frontmatter.description || node.excerpt,
                url: `${site.siteMetadata.siteUrl}/blog/${node.frontmatter.slug}`,
                guid: `${site.siteMetadata.siteUrl}/blog/${node.frontmatter.slug}`,
              })),
            query: `
              {
                allMdx(sort: { frontmatter: { date: DESC } }) {
                  nodes {
                    excerpt
                    frontmatter {
                      title
                      date
                      slug
                      description
                    }
                  }
                }
              }
            `,
            output: `/rss.xml`,
            title: `aashutosh.dev`,
          },
        ],
      },
    },
    /*
     * Only load analytics when a GA4 measurement ID is configured.
     * Universal Analytics (UA-*) was sunset by Google in July 2023.
     */
    ...(process.env.GATSBY_GA_MEASUREMENT_ID
      ? [
          {
            resolve: `gatsby-plugin-google-gtag`,
            options: {
              trackingIds: [process.env.GATSBY_GA_MEASUREMENT_ID],
              gtagConfig: {
                anonymize_ip: true,
                cookie_expires: 0,
              },
              pluginConfig: {
                head: true,
                respectDNT: true,
              },
            },
          },
        ]
      : []),
    {
      resolve: `gatsby-plugin-manifest`,
      options: {
        name: `Aashutosh Rathi`,
        short_name: `aashutosh.dev`,
        start_url: `/`,
        background_color: `#252525`,
        theme_color: `#343b3f`,
        display: `minimal-ui`,
        icon: `src/images/square.png`,
      },
    },
    {
      resolve: `gatsby-plugin-csp`,
      options: {
        disableOnDev: true,
        reportOnly: false,
        mergeScriptHashes: false,
        mergeStyleHashes: false,
        mergeDefaultDirectives: true,
        directives: {
          "script-src":
            "'self' *.cloudfront.net unpkg.com www.google-analytics.com www.googletagmanager.com 'unsafe-inline'",
          "style-src":
            "'self' fonts.googleapis.com fonts.gstatic.com 'unsafe-inline'",
          "img-src": "'self' data: blob: https: i.scdn.co",
          "font-src": "'self' data: fonts.googleapis.com fonts.gstatic.com",
          "worker-src": "'self' blob: data:",
          "connect-src":
            "'self' api.github.com github-contributions-api.jogruber.de www.google-analytics.com stats.g.doubleclick.net www.googletagmanager.com api.spotify.com open.spotify.com api.chess.com",
          "object-src": "'none'",
        },
      },
    },
    {
      resolve: "gatsby-plugin-netlify",
      options: {
        headers: {
          "/*": [
            "Feature-Policy: sync-xhr 'self'",
            "X-Frame-Options: DENY",
            "Strict-Transport-Security: max-age=31536000; includeSubDomains; preload",
            "Upgrade-Insecure-Requests: 1",
            "X-XSS-Protection: 1; mode=block",
            "X-Content-Type-Options: nosniff",
            "Referrer-Policy: no-referrer-when-downgrade",
          ],
          /* Content-addressed hover-card art never changes under a name */
          "/og-cache/*.webp": [
            "Cache-Control: public, max-age=31536000, immutable",
          ],
          /* The manifest grows as links are added, so keep it short */
          "/og-cache/manifest.json": ["Cache-Control: public, max-age=3600"],
          "/favicons/*": ["Cache-Control: public, max-age=604800"],
        },
      },
    },
  ],
}
