# Tiny Worlds experiments

A two-block causal transformer learns word sequences from 24,000 procedurally composed descriptions. The final 256 examples are held out. Both sets use the same sentence patterns, so validation loss measures prediction within this narrow style. The model often reuses phrases and can pair unrelated ideas. It has no general knowledge.

The reader loads the 56-wide model, with four attention heads, tied word embeddings, learned positions and 68,992 float32 parameters. The vocabulary includes punctuation and special tokens. Only the weights and vocabulary count toward the model size. The procedural landscape uses the same seed as the text and does not interpret the words.

## Measurements

Each run used 1,600 updates of 64 examples. Timings are median warm JavaScript generation times in local headless Chromium on Apple silicon over the same 100 seeds. They exclude network, page layout and painting. Each condition produced 100 distinct strings with the requested sentence count. This checks structure, not originality or coherence.

| Width             |     Bytes | Held-out loss | One sentence | Two sentences |
| ----------------- | --------: | ------------: | -----------: | ------------: |
| 56, openings only |   249,828 | separate task |       1.1 ms |             — |
| 56                |   279,304 |        0.9364 |       1.2 ms |        2.4 ms |
| 76                |   475,144 |        0.9350 |       1.8 ms |        3.5 ms |
| 96                |   722,184 |        0.9403 |       2.6 ms |        4.9 ms |
| 112               |   956,680 |        0.9364 |       3.2 ms |        6.3 ms |
| 140               | 1,445,896 |        0.9486 |       4.6 ms |        8.9 ms |

The smallest two-sentence model nearly matched the lowest loss. A separate opening-only model saved 29,476 bytes. One run per size cannot establish a universal optimum. A more varied corpus could change the result.

## Reproduce on Apple silicon

From the repository root with Python 3.12, npm dependencies and Playwright Chromium installed, run the following. Training uses the Mac GPU. Outputs stay in a temporary directory.

```sh
runs=$(mktemp -d)
python3.12 -m venv "$runs/env"
"$runs/env/bin/pip" install mlx==0.33.0 numpy==2.5.5
for width in 56 76 96 112 140; do
  "$runs/env/bin/python" tools/worlds/train.py --width "$width" --output "$runs/$width"
done
"$runs/env/bin/python" tools/worlds/train.py --single --output "$runs/single"
node tools/worlds/compare.js "$runs"
```

To replace the public weights and vocabulary, copy both files from the 56 directory. Other widths require updating the dimensions in the reader. Retraining can change the writing for existing links. Review the fixed-seed example in the browser tests before publishing new weights.

## Almanac

The default reader selects Almanac on new visits. Old links with a world number and no model still open Original. Switching keeps the seed, illustration and sentence count. The two models interpret the seed independently, so they can describe entirely different places.

Almanac uses 52 paired scenes in [almanac.txt](almanac.txt). Each line supplies an opening and two possible endings. Training varies the characters, settings and details across 24,000 examples. The browser samples the resulting transformer without loading the scene file. With the same width and context as Original, its larger vocabulary brings the model to 92,232 parameters and 376,990 bytes including vocabulary. Run the following in the training environment to rebuild Almanac without replacing Original.

```sh
"$runs/env/bin/python" tools/worlds/train.py --almanac
```

Across 200 seeds (the first 200 positive multiples of 2654435761 modulo 2³²), Almanac produced 126 distinct first three words versus 57 for Original. It produced 197 distinct first sentences versus 200 for Original. Both finished two sentences on every seed. The opening count measures variation in phrasing. Neither metric measures literary quality, and recognizable motifs recur.

## Fables

Fables draws on [92 paired premises](fables.txt) about folklore, family memories, strange laws and everyday rituals. Each has two possible endings. The trainer samples 48,000 examples, holds out 256 and trains for 3,600 updates at width 72. The exported model has 158,400 parameters. To reproduce it with the training environment above, run `"$runs/env/bin/python" tools/worlds/train.py --fables`. The other two models are unchanged.

Run `node tools/worlds/variety.js` to compare the same 200 seeds using the browser sampler. The table counts distinct three-word openings, complete first sentences and endings. All three models completed both sentences for every seed.

| Model    | Bytes including vocabulary | Openings | First sentences | Endings |
| -------- | -------------------------: | -------: | --------------: | ------: |
| Original |                    279,304 |       57 |             200 |     167 |
| Almanac  |                    376,990 |      126 |             197 |     151 |
| Fables   |                    645,168 |      138 |             193 |     146 |

Fables varied the first few words most often in this sample, while reusing some complete lines more often. The model learns from a limited set of authored plots and can reproduce them closely. To compare tone, switch models with **Read on** expanded.
