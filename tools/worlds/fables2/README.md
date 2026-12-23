# Fables 2 experiment

Tiny Worlds uses the 80-wide Fables 2 Small model in [public/fables2](../../../public/fables2). The 112-wide model remains available for offline comparisons. Both were trained on the same Mac.

Random exploration checks both sentences against the 100 most recently visited distinct worlds. The browser masks the interchangeable words and phrases used in training, longest first. A matching opening or ending vetoes the candidate. This catches changed names and objects, but arbitrary paraphrases can slip through. Direct lookups, bookmarks and browser history always work. The reader remembers a visit once per world number and skips saving extra entries when toggling the second sentence.

## What changed

The [source](tales.txt) has 20 themes and 100 story families. Each family has a sentence frame, ten different premise clauses and five possible endings shared within the family. This yields 1,000 premise combinations and 5,000 pairs before names, times, professions or other details change. Each pair has 200 [word substitutions](../../../public/fables2/words.txt). The builder checks all 1,000,000 finished stories for exact duplicates. A separate [set of 20 premises](heldout.txt) supplies 640 unseen examples using familiar vocabulary and styles. The data is synthetic and deliberately constrained. These are not a million independently written works.

The training mix was 40% everyday magic, 20% comedy, 15% nature, 10% reflective stories, 10% eerie stories and 5% surreal stories. These are training frequencies. The sampler does not enforce quotas.

## Results on 10,000 common seeds per model

| Measurement                        |  Fables | Fables 2 small | Fables 2 large |
| ---------------------------------- | ------: | -------------: | -------------: |
| Width                              |      72 |             80 |            112 |
| Bytes with vocabulary              | 645,168 |        318,439 |        490,919 |
| Distinct stories                   |   7,244 |          9,983 |          9,983 |
| Distinct first sentences           |   4,852 |          9,875 |          9,874 |
| Distinct second sentences          |     809 |          1,635 |          1,626 |
| Vocabulary observed                |     957 |          2,130 |          2,129 |
| Distinct four-word sequences       |  13,076 |         50,363 |         50,387 |
| Premises recognized                |      92 |            999 |            998 |
| Median recognized premises per 100 |      63 |             97 |             97 |
| Exact training-text matches        |   7,409 |          2,710 |          2,682 |
| Two complete sentence forms        |  10,000 |         10,000 |         10,000 |
| Warm generation median             |  4.8 ms |         9.0 ms |        12.2 ms |
| Warm generation p95                |  5.6 ms |        10.8 ms |        14.7 ms |

Each seed is a positive multiple of 2654435761 modulo 2³². Premise recognition uses the source patterns with substitutions removed. The baseline uses permissive slot matching. Fables 2 checks each slot against its vocabulary. A match to a family does not imply a good ending. The higher text diversity includes substitutions in familiar frames. The smaller model was selected for the reader.

In a manual sample the best endings made a small observation about the premise. The tailors who traveled to work by sneezes needed helmets on Mondays. A mirror showing a hand on your shoulder was warm the previous day. Some endings felt interchangeable. A few outputs lost grammatical structure entirely. Fables 2 small had 20 stories outside the authored premise/ending pair patterns and large had 12. The 10,000-seed scores include those samples. Capitalization, sentence counts, article heuristics and repeated words are diagnostics, not a full grammar or literary evaluation.

## Model selection

Each model uses two causal transformer blocks and four heads. A shuffled length-bucket pass visited all million rows. The first stage took 7,820 updates, or 1,000,640 examples including a short overlap with the second epoch. For each width we saved weights at 1,000, 2,000, 4,000, 6,000 and 7,820 updates. Both then ran for 1,600 more steps with a fresh AdamW optimizer and cosine learning rate decay from 0.0004 to 0.00002. The model files use per-row signed 8-bit quantization and float32 scales. The reader expands the parameters in memory. File size and runtime memory use differ.

Held-out loss was lowest early. For small it rose from 2.65 at update 1,000 to 2.93 at 9,420. For large it went from 2.57 to 2.79. The model gets better at producing the intended families but generalizes poorly to unfamiliar premise clauses. The later checkpoints were selected for more reliable two-sentence writing within those families, not for open-ended writing.

At 7,820 steps we varied one setting at a time across the same 500 seeds. Counts below measure outputs matching a written premise and a compatible ending. This is a conservative structure check. A novel ending can also fail it.

| Export and temperature      | Small | Large |
| --------------------------- | ----: | ----: |
| Float32, 1.0                |   480 |   488 |
| Int8, 0.8                   |   492 |   489 |
| Int8, 1.0                   |   480 |   486 |
| Int8, 1.2                   |   467 |   473 |
| Int8, 1.0 after fine tuning |   498 |   500 |

At 1.0, the final pass reduced mismatches across all 10,000 seeds from 312 to 20 for small and 315 to 12 for large. The evaluation page draws from the final int8 generations at 1.0 and the original baseline. Times above use 100 sequential generations after 10 warmups per model in Chromium on this Mac. They exclude downloads, initial decoding and painting. Parallel evaluation logs also contain per-sample timings under CPU contention.

## Reproduce

From the repository root, use the project Node version, Playwright Chromium, and a Python 3.12 environment with mlx 0.33.0 and numpy 2.5.5 on Apple silicon. To benchmark the saved models, run `node tools/worlds/fables2/speed.js`. To rebuild the data, checkpoints, exports and evaluations in a new temporary directory, use the following.

```sh
export PY=python3.12
export RUN=$(mktemp -d)
scripts=tools/worlds/fables2
"$PY" "$scripts/corpus.py" "$RUN"
for width in 80 112; do
  "$PY" "$scripts/learn.py" "$RUN" "$width"
  "$PY" "$scripts/learn.py" "$RUN" "$width" --polish --steps 1600
done
bash "$scripts/evaluate.sh" baseline
bash "$scripts/evaluate.sh" early
bash "$scripts/evaluate.sh"
"$PY" "$scripts/assess.py" "$RUN"
```

Model retraining can change outputs across platforms. To sample the saved small model without training, run `cp public/fables2/{80-9420.bin,vocab.json} tools/worlds/fables2/models/112-9420.bin "$RUN" && node tools/worlds/fables2/sample.js "$RUN" 80-9420.bin 1 100` using a scratch directory for `$RUN`. Pass `112-9420.bin` to the sampler for the larger model. The public reader has no selector or link to the private review.
