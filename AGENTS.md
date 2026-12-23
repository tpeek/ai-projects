# Working in this repository

- Keep the site in public/ and development tooling in tools/. Retain native HTML behavior and a readable fallback. Use the existing stack unless the task benefits from a change.
- Keep visible keyboard focus, reduced motion, legible contrast and working touch targets. Update accessibility checks for new states.
- Add behavior tests for changes. Keep shared checks in tests/browser and tests/accessibility. Use the manual review log for findings automation cannot establish.
- Run npm run check before handing off. For design changes compare screenshots against the unchanged base on the same machine. Report failures or skipped checks.
- Keep credentials and private data out of pages, fixtures, traces and logs. Pin workflow actions to verified commit hashes.
- Update the README when commands change and record open project decisions in ROADMAP.md.
