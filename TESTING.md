# Testing the explorer

The app is a static GitHub Pages site. Its contrast and state utilities run in Node's built-in test runner; the browser interface still needs browser-level and manual review. A passing test suite does not establish WCAG conformance.

## Automated checks

Run from the repository root:

```sh
npm test
npm run check
npm run test:browser
```

`npm test` covers pure contrast calculations, color-vision transforms, share-state parsing/serialization, and deterministic sample generation. `npm run check` parses the browser and utility modules. `npm run test:browser` starts a local HTTP server through Playwright, exercises direct URL restoration and the no-htmx fallback, checks invalid CSS color feedback, and runs an axe scan for critical and serious WCAG 2.x violations. GitHub Actions runs the unit and browser commands on pushes to `main` and pull requests.

## Browser and manual review

Use a local HTTP server so module loading and relative paths behave like GitHub Pages:

```sh
python3 -m http.server 8010
```

Then check the following in current Firefox, Chrome, and Safari/WebKit when available:

- Open a shared URL directly, reload it, and confirm controls and the seeded sample restore.
- Change a filter, threshold, lock, featured pair, and vision simulation. Confirm the address bar follows the settings and the previous result cards are replaced.
- Use Back/Forward and try the app with the htmx CDN unavailable. Confirm the local fallback still works.
- Try CSS colors, invalid values, and alpha colors; verify errors are understandable and the page remains usable.
- Test the GitHub Pages repository subpath and confirm the logo, scripts, and stylesheet load.
- Use keyboard only. Check focus order, focus visibility, labels, checkbox state, and status announcements.
- Verify that PASS/FAIL and simulation outcomes have text equivalents and do not rely on color alone.
- Check reflow at 320 px, 375 px, tablet, and wide desktop widths, plus 200% and 400% zoom.
- Review with a screen reader and run an automated accessibility scan. Record tool/browser versions and any findings in the PR.

## Limits

Automated accessibility scans do not replace keyboard, screen-reader, zoom, or content review. The page presents educational comparisons and exploratory simulations; it is not a compliance checker or a prediction of an individual's perception.
