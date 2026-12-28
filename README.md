# aashutosh.dev

[![Netlify Status](https://api.netlify.com/api/v1/badges/8e9fff3e-2b17-4746-afa7-a1131d64d0e0/deploy-status)](https://app.netlify.com/sites/aashutosh-dev/deploys)

## Refreshing link previews

Netlify builds use the checked-in `static/favicons/` and `static/og-cache/` files. Run `pnpm cache:links` locally to refresh them, or download the `link-cache` artifact from the **Refresh link cache** workflow on `master`. Replace the two cache directories with the ones from the artifact, then review and commit the generated changes in a PR.
