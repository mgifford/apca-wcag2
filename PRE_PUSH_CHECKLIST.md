# Pull request checklist

Use this checklist for changes to the explorer. It replaces the original machine-specific pre-push notes.

- [ ] Describe the change and its user-facing effect.
- [ ] Run `npm test` and `npm run check`; report results.
- [ ] For UI changes, follow the browser and accessibility checks in [TESTING.md](./TESTING.md) and report which ones were run.
- [ ] Confirm URL state, seeded sample, lock behavior, and filters affected by the change.
- [ ] Check static hosting paths and external assets when they are affected.
- [ ] Update documentation and `AGENTS.md` in the same change when commands, dependencies, architecture, or deployment behavior changes.
- [ ] State known limitations; do not describe exploratory results as compliance certification.

The list is a review aid. Do not claim a check passed unless it was actually run.
