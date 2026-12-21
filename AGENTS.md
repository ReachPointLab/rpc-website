# Instructions for AI agents working in this repo

This is the Reach Point Capital company website (reachpointcapital.com). Read `README.md` first, and read its
"Search, DNS and email" section before you touch DNS, SEO, titles, descriptions, the sitemap, redirects or `vercel.json`.

## Hard rules

- Never push to `main`, merge into it, or deploy without the site owner's explicit go. Work on a branch and check the
  Vercel preview first. Pushing to `main` deploys to production.
- Never enter passwords or sign-in codes. The owner signs in to Namecheap, Google and Vercel.
- Never delete or edit the `google-site-verification` TXT record or any mail record in Namecheap DNS.
- Do not edit the legal pages (`legal/*.md`), disclaimers or newsroom posts for SEO or style.
- No performance, return or AUM claims, and nothing that reads as a solicitation, anywhere on the site or in its
  metadata. The investor-language rewrite of the site copy is on hold; do not start it unless the owner asks.
- Do not add inline `<script>` blocks: the Content-Security-Policy in `vercel.json` only allows scripts from `assets/`.
- Do not touch `/tranche/` (a rewrite to the separate Tranche_ app) or the Meridian repo from here.

## Before you call a change done

- `node scripts/build.mjs` must exit 0.
- Set `updated:` in a page's front matter when what the page says changes (it feeds the sitemap's `lastmod`).
- Check the change in a browser (`node scripts/dev.mjs`), including a 375 px wide phone view.
