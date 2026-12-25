# Bburago metal kits

The source of https://metalkits.samsonau.net/

- `public/page.html` is the site itself. `public/images/` has the photos.
- `kits.json` has the same kits as plain data, for the text pages, the sitemap and the files for search engines and AI tools.
- `build.mjs` makes `dist/` from them: one small page for every link, such as `/7002`. Links stay as they are, because `s` in `kits.json` never changes.

Every push to `main` builds and publishes the site with GitHub Actions. In Settings, Pages, the source must be "GitHub Actions".

Build it here: `node build.mjs`, then `npx serve dist`.
