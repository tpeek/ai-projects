# Accessibility plan

Aim for WCAG 2.2 Level AA. Automated tests cover only part of the review.

## Automated evidence

Playwright exercises keyboard interaction and a reduced-motion experience
without JavaScript in Chromium, Firefox and WebKit. Chromium also runs axe
and checks horizontal overflow at 320 and 1280 CSS pixels in both color schemes.
Open the CI report for the JSON results from each state.

## Manual review for each page and interaction

- [ ] Check reading order, landmarks, headings, labels and text alternatives with VoiceOver in Safari or another screen reader. Confirm state changes are announced.
- [ ] Navigate in both directions with the keyboard. Verify visible focus, logical order and no traps.
- [ ] Check contrast, forced colors, reduced motion and controls for moving content.
- [ ] Check zoom at 200% and 400%, text spacing, touch targets and both phone orientations.
- [ ] Test validation, errors and recovery where applicable.
- [ ] Review remaining applicable WCAG criteria and document gaps.

## Review log

For each review, record date, commit, page and state, browser and assistive
technology, criterion, steps, expected and actual behavior, and follow-up issue.

## Additional checks

Shared tests discover HTML pages, run axe including its WCAG 2.2 target-size rule,
toggle native disclosures, and check reflow with forced colors and 200% root text.
The keyboard smoke test checks the first focusable control for a visible indicator.
Manually verify the full tab order, touch spacing, reading order and actual zoom.
