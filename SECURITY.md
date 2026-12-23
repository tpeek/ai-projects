# Security

[Report a vulnerability privately](https://github.com/tpeek/ai-projects/security/advisories/new).
If the form is unavailable, contact the repository owner privately. Omit sensitive data from public issues.

## Repository controls

For each new GitHub project, enable private vulnerability reporting, secret scanning,
push protection, dependency alerts and security updates. With GitHub CLI signed in
as an administrator, run `npm run github:setup -- OWNER/REPO` from that checkout.
Verify settings under Security. Availability depends on repository visibility and plan.
Confirm the private report link points to the new project.

Use advanced CodeQL setup for Actions and JavaScript. Protect main after successful runs
with node, all five browser matrix jobs and both scan jobs. Review CodeQL alerts separately.
Visual comparisons are advisory. Dependabot checks npm and Actions weekly.
High and critical npm advisories fail the Node job.

## Local policy

The [preview headers](tools/headers.js) allow jsDelivr scripts, WebAssembly and Hugging Face downloads,
block embedded objects and framing, and disable unused device permissions.
Review policy changes when adding integrations. Keep secrets outside public/.
Preview headers apply only to the local server. Treat browser reports as potentially sensitive.
