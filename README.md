# AI Projects

[Open AI Projects](https://ai.tylerpeek.com/) to try small AI experiments in your browser.

## [Tiny Worlds](https://ai.tylerpeek.com/tiny-worlds.html)

Enter a number from 1 to 4,294,967,295 and press **Go** or Enter. **Next world** checks both lines and skips the last 100 distinct world numbers, familiar premises and repeated endings. This browser saves a rolling history locally. If storage is unavailable, the current tab keeps its own history until reload.

Fables 2 Small (318 KB) runs on your device. A bookmark or direct lookup always bypasses the filter. World numbers from earlier models keep their landscape but now use Fables 2 Small for the story. See the [training run and measurements](tools/worlds/fables2/README.md).

## [Tiny Chat](https://ai.tylerpeek.com/tiny-chat.html)

Your first message loads Transformers.js from jsDelivr and the selected model from Hugging Face. Only the selected model downloads. These rounded sizes cover the quantized ONNX weights, excluding the runtime and tokenizer.

| Model                                                                         | Download |
| ----------------------------------------------------------------------------- | -------: |
| [Supra 50M](https://huggingface.co/av-codes/Supra-50M-Instruct-ONNX)          |    53 MB |
| [Falcon H1 90M](https://huggingface.co/tpeek/Falcon-H1-Tiny-90M-Instruct-web) |    95 MB |
| [SmolLM2 135M](https://huggingface.co/HuggingFaceTB/SmolLM2-135M-Instruct)    |   137 MB |
| [SmolLM2 360M](https://huggingface.co/HuggingFaceTB/SmolLM2-360M-Instruct)    |   365 MB |

All four models run locally in a WebAssembly worker. Switching models releases the previous worker and keeps the conversation. Up to two recent exchanges accompany each prompt, subject to the model’s context limit. Choose **New chat** to clear the conversation before comparing replies. The Falcon file is our own browser conversion of [Falcon-H1-Tiny-90M-Instruct](https://huggingface.co/tiiuae/Falcon-H1-Tiny-90M-Instruct), under the [TII Falcon License](https://falconllm.tii.ae/falcon-terms-and-conditions.html). Falcon-H1-Tiny-90M-Instruct-web is built using artificial intelligence technology from the Technology Innovation Institute. Its repository includes the conversion script. Small models can confidently give incorrect answers even to simple questions.

## [Make Me Feel the Singularity](https://ai.tylerpeek.com/singularity.html)

A local Codex automation creates an original browser performance each day. Prepend a dated link in the Editions navigation, update the fallback title and description, and add an independent module under public/singularity. Export a text description and a draw function taking the 2D context, width, height, elapsed seconds and normalized pointer coordinates. Return a caption. Keep seeking deterministic and test old links.

[The Beads That Became a Universe](https://ai.tylerpeek.com/singularity.html?day=2026-12-28) begins with 100 amino-acid beads and the [20^100 possible proteins](https://www.nature.com/articles/s41586-024-07966-0) they can spell, then folds one line in the spirit of the [261,552,403 predicted models](https://alphafold.ebi.ac.uk/faq) now available through AlphaFold DB. The series takes its prompt from [Neurogence’s post](https://www.reddit.com/r/singularity/comments/1yr6xrb/opus_56_make_me_feel_the_singularity_everything/).

[The Tree That Chance Assembled](https://ai.tylerpeek.com/singularity.html?day=2026-12-30) grows a branching aggregate from random walkers that stick to a single seed, inspired by [Witten and Sander's diffusion-limited aggregation paper](https://journals.aps.org/prl/abstract/10.1103/PhysRevLett.47.1400) and the [Wolfram demonstration](https://demonstrations.wolfram.com/DiffusionLimitedAggregation/). The creative question was whether a familiar tree could appear without a blueprint: each particle only wanders and sticks, but the final form looks deliberate.

[The Pendulum That Forgot Its Future](https://ai.tylerpeek.com/singularity.html?day=2026-12-31) uses a deterministic double pendulum to turn familiar clockwork into a portrait of unpredictability. It draws on [Harvard's chaotic-pendulum demonstration](https://sciencedemonstrations.fas.harvard.edu/presentations/chaotic-pendulum) and the [American Journal of Physics study by Shinbrot et al.](https://doi.org/10.1119/1.16860), which measured exponential sensitivity to initial conditions.

[The Cube That Learned a New Direction](https://ai.tylerpeek.com/singularity.html?day=2027-01-01) rotates a tesseract: a familiar cube projected from four dimensions. The creative question was whether a perfectly orderly object could make an extra direction feel physically present. Sources: [Wolfram MathWorld's tesseract reference](https://mathworld.wolfram.com/Tesseract.html), [Harvard's projection notes](https://people.math.harvard.edu/~knill/teaching/math21b2003/4dcube/index.html), and the [Wolfram four-cube demonstration](https://demonstrations.wolfram.com/ProjectionsOfTheFourCube/).

## Development

Use Node 22.22.2 (or a version matching the engines field in package.json). Install with `npm ci --ignore-scripts`, then run
`npx playwright install chromium firefox webkit` once per Playwright version.
Run `npm run dev` and open [the preview](http://127.0.0.1:48312). Override
the preview and test ports independently with PORT and TEST_PORT.

Edit `public/` directly. GitHub Pages publishes only this directory on each push to `main`.
The local server supports nested directory indexes, scripts,
styles, images, fonts, media and JSON. Use external scripts and styles under
the [sample security policy](tools/headers.js).

## Search and traffic

The [Search Console property](https://search.google.com/search-console?resource_id=https%3A%2F%2Fai.tylerpeek.com%2F) covers `https://ai.tylerpeek.com/`. Keep the verification tag on the homepage. Add each new public page’s canonical URL to the [sitemap](https://ai.tylerpeek.com/sitemap.xml). All world numbers share the Tiny Worlds canonical URL.

[GoatCounter](https://tpeek-ai.goatcounter.com/) counts one view per top-level production page load. The image request sends the canonical path and a random cache buster without a referrer. Chat messages, model choices and world numbers stay out of analytics. Previews, embedded pages, Global Privacy Control and Do Not Track are excluded.

## Verification

| Command             | Scope                                                                 |
| ------------------- | --------------------------------------------------------------------- |
| npm run check       | Lint, Node coverage, dependency audit and all required browser checks |
| npm run lint        | ESLint, Stylelint, HTML validation and Prettier                       |
| npm run format      | Apply formatting                                                      |
| npm test            | Node tests                                                            |
| npm run test:e2e    | Three browser engines, including Chromium load budgets                |
| npm run test:a11y   | Axe, forced colors and text scaling at two widths                     |
| npm run test:visual | Advisory comparison against local baselines                           |

Run `npm run test:visual -- --update-snapshots` on the unchanged base before editing.
Compare with the same browser version and OS. Pull requests generate home page
baselines from the base commit at 375 and 1280 pixels. Review any differences
in the visual artifact. Snapshots stay local.

Every HTML file is discovered by tests/pages.js. Add journeys under tests/browser
and interactive states under tests/accessibility. Initial load budgets per page
are 30 requests, 1 MiB of decoded resources and 200 KiB of scripts. Adjust
[the budgets](tests/browser/performance.spec.js) deliberately. Browser reports include
initial script function usage, load sizes, scans and failure diagnostics for seven days.
Node coverage appears in the Actions summary.

See the [accessibility plan](ACCESSIBILITY-PLAN.md), [security settings](SECURITY.md)
and [roadmap](ROADMAP.md).

## [AI Pulse](https://ai.tylerpeek.com/ai-pulse.html)

Run `node tools/reddit-pulse.js` from a network with public Reddit listing access to compare weekly scores across ten AI communities. It prints one result for editorial review and fails if coverage is incomplete. The static card links to the combined weekly ranking when scores are unavailable. No visitor requests to Reddit are needed to render the page.
