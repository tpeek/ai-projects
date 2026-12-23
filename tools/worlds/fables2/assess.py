"""Compare emitted stories. Structural tests are proxies, not grammar judgments."""

import json
import re
import sys
from collections import Counter
from pathlib import Path
from statistics import median

from corpus import GROUPS, ROOT, SLOTS


def pattern(template, exact=False):
    def slot(m):
        if not exact:
            return ".+?"
        return "(?:" + "|".join(SLOTS[m.group(1)]) + ")"

    return re.sub(r"{(\w+)}", slot, template)


def classifier(old):
    rows = []
    if old:
        for line in (ROOT.parent / "fables.txt").read_text().splitlines():
            opening, *endings = line.split("|")
            rows.append((opening[:-1], endings))
    else:
        for stem, premises, tails in GROUPS:
            for clause in premises.split("|"):
                rows.append((stem.replace("~", clause), tails.split("|")))
    # Use the stable premise text, ignoring names and scenery, to count repeats.
    lookup = {}
    for index, (start, ends) in enumerate(rows):
        first = start.split()[0]
        lookup.setdefault(first, []).append(
            (
                index,
                re.compile(pattern(start, not old)),
                re.compile("|".join(pattern(end, not old) for end in ends)),
            )
        )

    def classify(start, end):
        for index, a, b in lookup.get(start.partition(" ")[0], []):
            if a.fullmatch(start):
                return index, bool(b.fullmatch(end))
        return None, False

    return classify


def metrics(records, classify, training):
    words = Counter()
    openings, endings, premises, phrases = [Counter() for _ in range(4)]
    failed = bad = matched = echo = agreement = 0
    segments = []
    stories = []
    mismatches = []
    for r in records:
        s = r["story"]
        stories.append(s)
        tokens = s.lower().replace(".", "").split()
        words.update(tokens)
        phrases.update(zip(tokens, tokens[1:], tokens[2:], tokens[3:]))
        if not re.fullmatch(r"[A-Z][^.]+\. [A-Z][^.]+\.", s):
            failed += 1
            continue
        a, b = s[:-1].split(". ")
        openings[a] += 1
        endings[b] += 1
        key, ok = classify(a, b)
        segments.append(key)
        if key is not None:
            premises[key] += 1
        if ok:
            agreement += 1
        elif len(mismatches) < 10:
            mismatches.append(s)
        bad += bool(
            re.search(
                r"\b(a (?!use|uni|one|ewe|euro)[aeiou]|an (?!hour|honor|honest)[bcdfghjklmnpqrstvwxyz])\w*\b",
                s,
                re.IGNORECASE,
            )
        )
        echo += bool(re.search(r"\b(\w+(?: \w+){0,2}) \1\b", s, re.IGNORECASE))
        matched += s in training
    n = len(records)
    return {
        "total": n,
        "medianPremisesPer100": median(
            len(set(segments[i : i + 100]) - {None})
            for i in range(0, len(segments) - 99, 100)
        ),
        "distinct": len(set(stories)),
        "first": len(openings),
        "second": len(endings),
        "vocabulary": len(words),
        "unique4grams": len(phrases),
        "repeated4gramOccurrences": phrases.total() - len(phrases),
        "mostCommon4grams": [(" ".join(k), v) for k, v in phrases.most_common(3)],
        "structuralErrors": failed,
        "articleFlags": bad,
        "echoFlags": echo,
        "exactTraining": matched,
        "knownOpenings": premises.total(),
        "differentPremises": len(premises),
        "compatiblePair": agreement,
        "moodCounts": None
        if len(training) < 100000
        else [
            sum(value for key, value in premises.items() if lo <= key < hi)
            for lo, hi in zip(
                [0, 400, 600, 750, 850, 950], [400, 600, 750, 850, 950, 1000]
            )
        ],
        "mostFrequentPremise": max(premises.values(), default=0),
        "medianMs": round(median(r["ms"] for r in records), 2),
        "unmatchedExamples": mismatches,
    }


def collect(folder):
    for old in [True, False]:
        training = set(
            (folder / ("old.txt" if old else "train.txt")).read_text().splitlines()
        )
        classify = classifier(old)
        for file in sorted(folder.glob("*.0.jsonl")):
            if file.name.startswith("fables") != old:
                continue
            label = file.name[: -len(".0.jsonl")]
            count = int(label.rsplit(".", 1)[1])
            if count not in [500, 10000]:
                continue
            records = [
                json.loads(line)
                for path in folder.glob(label + ".*.jsonl")
                for line in path.read_text().splitlines()
            ]
            if len(records) != count:
                continue
            assert len({r["seed"] for r in records}) == count
            records.sort(key=lambda r: (r["seed"] * pow(2654435761, -1, 2**32)) % 2**32)
            stats = metrics(records, classify, training)
            if count == 10000:
                subset = metrics(records[:500], classify, training)
                (folder / (label + ".first500.json")).write_text(
                    json.dumps(subset, indent=2) + "\n"
                )
            (folder / (label + ".metrics.json")).write_text(
                json.dumps(stats, indent=2) + "\n"
            )
            print(
                label,
                *(
                    stats[k]
                    for k in [
                        "total",
                        "distinct",
                        "first",
                        "second",
                        "vocabulary",
                        "structuralErrors",
                        "articleFlags",
                        "echoFlags",
                        "exactTraining",
                        "differentPremises",
                        "compatiblePair",
                        "medianMs",
                    ]
                ),
                flush=True,
            )


if __name__ == "__main__":
    print(
        "run n unique openings endings vocab malformed article echo exact premises paired ms"
    )
    collect(Path(sys.argv[1]))
