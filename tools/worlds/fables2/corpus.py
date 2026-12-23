"""Build balanced, disjoint Fables 2 splits. No external data sources."""

import random
import re
from collections import Counter
from itertools import product
from pathlib import Path

import numpy as np

ROOT = Path(__file__).parent
SLOTS = {
    k: v.split("|")
    for k, v in (
        row.split(" ", 1) for row in (ROOT.parents[2] / "public/fables2/words.txt").read_text().splitlines()
    )
}
GROUPS = re.findall(
    r"^> (.*)\n(.*)\n(.*)", (ROOT / "tales.txt").read_text(), re.MULTILINE
)


def variants(text, count, rng):
    keys = list(dict.fromkeys(re.findall(r"{(\w+)}", text)))
    # Sample the first two slots without repeating a pair. Cycle later slots.
    choices = [rng.sample(SLOTS[key], len(SLOTS[key])) for key in keys]
    pairs = list(product(*choices[:2]))
    assert len(pairs) >= count, text
    rng.shuffle(pairs)
    for i, pair in enumerate(pairs[:count]):
        values = list(pair) + [col[i % len(col)] for col in choices[2:]]
        yield text.format(**dict(zip(keys, values)))


def stories():
    rng = random.Random(731)
    assert len(GROUPS) == 100
    for stem, premises, tails in GROUPS:
        assert len(set(premises.split("|"))) == 10 and len(set(tails.split("|"))) == 5
        for premise in premises.split("|"):
            for tail in tails.split("|"):
                text = stem.replace("~", premise) + ". " + tail + "."
                yield from variants(text, 200, rng)


def build(out):
    out.mkdir(exist_ok=True, parents=True)
    # Check exact text as well as premise/ending combinations.
    counts = Counter()
    seen = set()
    with (out / "train.txt").open("w") as stream:
        for line in stories():
            assert line not in seen, line
            seen.add(line)
            counts.update(line.replace(".", " .").split())
            stream.write(line + "\n")
    assert len(seen) == 1_000_000
    hold = (ROOT / "heldout.txt").read_text().splitlines()
    rng = random.Random(732)
    test = [s for line in hold for s in variants(line, 32, rng)]
    assert len(set(test)) == 640 and not seen.intersection(test)
    openings = {s.split(". ")[0] for s in test}
    assert all(line.split(". ")[0] not in openings for line in seen)
    del seen
    vocab = ["<pad>", "<start>", "<end>"] + sorted(counts)
    print(
        len(vocab),
        "tokens",
        "unknown",
        set(" ".join(test).replace(".", " .").split()) - set(vocab),
        flush=True,
    )
    ids = {word: i for i, word in enumerate(vocab)}

    def encode(texts, n):
        rows = np.zeros((n, 41), dtype=np.uint16)
        for row, text in zip(rows, texts):
            words = text.replace(".", " .").split()
            assert len(words) <= 39, text
            row[: len(words) + 2] = [1, *map(ids.__getitem__, words), 2]
        return rows

    with (out / "train.txt").open() as stream:
        rows = encode(stream, 1_000_000)
    np.save(out / "rows.npy", rows)
    np.save(out / "test.npy", encode(test, len(test)))
    import json

    (out / "vocab.json").write_text(json.dumps(vocab))
    print(rows.shape, rows.astype(bool).sum() / len(rows), flush=True)


if __name__ == "__main__":
    import sys

    build(Path(sys.argv[1]))
