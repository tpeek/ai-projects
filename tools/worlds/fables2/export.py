"""Pack float32 checkpoints and symmetric int8 weights with one scale per row."""

import sys
from pathlib import Path

import numpy as np

for name in sys.argv[1:]:
    path = Path(name)
    width = int(path.stem.split("-")[0])
    mat = np.load(path).reshape(-1, width)
    scales = np.maximum(abs(mat).max(axis=1), 1e-8) / 127
    packed = np.rint(mat / scales[:, None]).astype("i1")
    path.with_suffix(".bin").write_bytes(
        scales.astype("<f4").tobytes() + packed.tobytes()
    )
    path.with_suffix(".float").write_bytes(mat.astype("<f4").tobytes())
    print(path.name, "max error", abs(mat - packed * scales[:, None]).max())
