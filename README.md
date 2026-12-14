# Pupwell website

Static HTML, CSS and JavaScript. Production domain: https://trypupwell.app

Netlify project: pupwell. GitHub source: https://github.com/nevarbe/pupwell-site (main).
Publish directory: dist. No build command is required.

## Website languages

Edit the shared HTML in `templates/` and the matching text in `locales/en.json`, `de.json`, `es.json`, `ja.json`, `fr.json` and `tr.json`. Keep inline markup, links and placeholder keys consistent. Run `python build-pages.py` and commit the generated pages, sitemap and Netlify redirects in `dist/` alongside the source changes. Netlify publishes this directory directly.

Use `/en/`, `/de/`, `/es/`, `/ja/`, `/fr/` or `/tr/` to share a particular language. `/jp/` redirects to `/ja/`. Support, Privacy and Terms follow each locale prefix. The language controls stay on the corresponding page and preserve query parameters and fragments. A selection is part of the URL, so it works with cookies disabled.

Only unprefixed entry points use Netlify language and country detection. A primary German, Spanish, Japanese, French or Turkish browser language wins. Otherwise a matching country selects one of those languages, including for English-language browsers. All other visitors get the original English page. The country lists live in `build-pages.py`. No separate location API or client location permission is needed.

## Preview and tests

The English library at `/en/resources/` is built with the rest of the website. The ordered list in `seo/render.py` limits the public URLs to reviewed stories from `seo/content/`. The English support page links to the library. Keep the Google ownership file in the public root across deployments.

Run `node serve.mjs` to preview locally on port 8798. The preview reads the same routing rules and accepts an optional `PREVIEW_COUNTRY` environment variable (two-letter country code). Run `node tests/website.mjs` with Playwright and Chrome available to test the locale routes, demo states, and responsive layouts. Set `SAVE_PREVIEWS=1` to write screenshots under the ignored `proof/` directory.

Public contact: hello@trypupwell.app. The homepage, information pages, canonical URLs and sitemap use the production identity. _redirects forwards the netlify.app and www aliases to the primary domain, preserving paths.

The homepage links directly to Pupwell on the App Store at https://apps.apple.com/app/id6831336724. The launch signup form is closed. Previous submissions are available in the Netlify Forms dashboard under `pupwell-waitlist`. The launch announcement is sent separately. Handle deletion requests sent to hello@trypupwell.app and remove the list when no longer needed.

All fonts and media are served locally. Motion respects reduced-motion settings. ASSETS.md records asset sources and licenses.
