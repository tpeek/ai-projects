# AI Projects

[Open AI Projects](https://tpeek.github.io/ai-projects/) to try small AI experiments in your browser.

## [Tiny Worlds](https://tpeek.github.io/ai-projects/tiny-worlds.html)

Enter a number from 1 to 4,294,967,295 and press **Go** or Enter. **Next world** checks both lines and skips the last 100 distinct world numbers, familiar premises and repeated endings. This browser saves a rolling history locally. If storage is unavailable, the current tab keeps its own history until reload.

Fables 2 Small (318 KB) runs on your device. A bookmark or direct lookup always bypasses the filter. World numbers from earlier models keep their landscape but now use Fables 2 Small for the story. See the [training run and measurements](tools/worlds/fables2/README.md).

## [Tiny Chat](https://tpeek.github.io/ai-projects/tiny-chat.html)

The first message loads Transformers.js from jsDelivr and your selected model from Hugging Face. Choose [Veyra AI’s Veyra 30M](https://huggingface.co/veyra-ai/Veyra-30M-Instruct) (40 MB, experimental, prone to repetition) or [SmolLM2 135M Instruct](https://huggingface.co/HuggingFaceTB/SmolLM2-135M-Instruct) (137 MB). Sizes exclude the runtime and tokenizer. Switching keeps the conversation and loads the new model on the next send. A worker runs the quantized model using WebAssembly. Up to the last two exchanges accompany each prompt. Messages stay in memory until you reload or choose New chat.

## Development

Use Node 22.22.2 (or a version matching the engines field in package.json). Install with `npm ci --ignore-scripts`, then run
`npx playwright install chromium firefox webkit` once per Playwright version.
Run `npm run dev` and open [the preview](http://127.0.0.1:48312). Override
the preview and test ports independently with PORT and TEST_PORT.

Edit `public/` directly. GitHub Pages publishes only this directory on each push to `main`.
The local server supports nested directory indexes, scripts,
styles, images, fonts, media and JSON. Use external scripts and styles under
the [sample security policy](tools/headers.js).

## Google Search Console for public sites

Skip this for private projects and previews. Once the production URL is stable:

1. Add a URL-prefix property in [Search Console](https://search.google.com/search-console/).
   Include HTTPS and the full deployment path, such as `https://owner.github.io/project/`.
2. Choose [HTML tag verification](https://support.google.com/webmasters/answer/9008080).
   Copy the tag Google provides for this property into the `<head>` of `public/index.html`.
   Deploy, confirm the tag appears in the live page source, then click **Verify**.
   Keep it in place. Never copy a tag from a different project.
3. Create `public/sitemap.xml` with [absolute canonical URLs](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap)
   for public pages. Deploy it and confirm the production URL returns HTTP 200 and XML.
   In **Sitemaps**, enter `sitemap.xml` after the displayed prefix and submit once.
4. Check [the report](https://support.google.com/webmasters/answer/7451001) for **Success**,
   the last read date and discovered pages. If Google reports **Couldn't fetch**, run
   **URL Inspection → Test live URL** on the full sitemap URL and check crawl access
   and page fetch. Inspect individual page URLs separately to confirm indexing.

Update the sitemap when public URLs change. Record the production property and sitemap
in this README so maintainers can find them.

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
