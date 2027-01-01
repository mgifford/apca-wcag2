# GitHub Pages validation

Use this checklist for changes that affect the published site. Do not mark the page “ready” unless the checks below were actually run and recorded in the pull request.

## Automated checks

```sh
npm test
npm run check
```

GitHub Actions runs these checks on pull requests and pushes to `main`. See [TESTING.md](./TESTING.md) for the full manual matrix.

## Local HTTP smoke check

Start a local server from the repository root:

```sh
python3 -m http.server 8010
```

Check the site under the repository path, not just at a domain root. Confirm the page, logo, favicon, social image, CSS, JavaScript modules, and third-party htmx script load; open the console and look for errors. Try the page with htmx unavailable to confirm the documented fallback.

## Record results

In the pull request, list the commands and browser checks you ran, and note failures or checks you could not run. A successful smoke check is not a WCAG conformance determination.
