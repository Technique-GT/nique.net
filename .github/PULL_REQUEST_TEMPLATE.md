## Summary

<!-- Describe the changes and their motivation. -->

## Verification

Run these checks from the repository root and check each box after it passes:

- [ ] For each edited file excluded in `biome.json`, remove its exclusion and fix it to pass Biome
- [ ] `npm run check` — Biome linting, formatting, and import checks
- [ ] `npm run knip` — check for unused files, exports, and dependencies; review any findings
