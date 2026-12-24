"""Train a two-layer causal transformer with the Tiny Worlds weight layout."""

import argparse
import json
import time
from functools import partial
from pathlib import Path

import mlx.core as mx
import mlx.optimizers as optim
import numpy as np
from mlx import nn

parser = argparse.ArgumentParser()
parser.add_argument("folder", type=Path)
parser.add_argument("width", type=int)
parser.add_argument("--steps", type=int, default=7820)
parser.add_argument(
    "--polish",
    action="store_true",
    help="Fine tune a full 7820-step checkpoint with learning rate decay",
)
args = parser.parse_args()
root = args.folder
D, H, T = args.width, 4, 40
vocab = json.loads((root / "vocab.json").read_text())
data = np.load(root / "rows.npy")
held = np.load(root / "test.npy")
mx.random.seed(73)
rng = np.random.default_rng(73)


class Block(nn.Module):
    def __init__(self):
        super().__init__()
        self.qkv = nn.Linear(D, 3 * D, bias=False)
        self.out = nn.Linear(D, D, bias=False)
        self.up = nn.Linear(D, 2 * D, bias=False)
        self.down = nn.Linear(2 * D, D, bias=False)

    def __call__(self, x):
        b, t, _ = x.shape
        q, k, v = mx.split(self.qkv(norm(x)), 3, axis=-1)

        def heads(a):
            return a.reshape(b, t, H, D // H).transpose(0, 2, 1, 3)

        y = mx.fast.scaled_dot_product_attention(
            heads(q), heads(k), heads(v), scale=(D // H) ** -0.5, mask="causal"
        )
        x = x + self.out(y.transpose(0, 2, 1, 3).reshape(b, t, D))
        return x + self.down(nn.relu(self.up(norm(x))))


def norm(x):
    return mx.fast.rms_norm(x, None, 1e-5)


class Model(nn.Module):
    def __init__(self):
        super().__init__()
        self.words = nn.Embedding(len(vocab), D)
        self.pos = nn.Embedding(T, D)
        self.blocks = [Block(), Block()]

    def __call__(self, tokens):
        x = self.words(tokens) + self.pos(mx.arange(tokens.shape[1]))
        for block in self.blocks:
            x = block(x)
        return self.words.as_linear(norm(x))


def loss(model, batch):
    labels = batch[:, 1:]
    values = nn.losses.cross_entropy(model(batch[:, :-1]), labels, reduction="none")
    return (values * (labels != 0)).sum() / (labels != 0).sum()


model = Model()
layers = [model.words, model.pos]
for block in model.blocks:
    layers.extend((block.qkv, block.out, block.up, block.down))
if args.polish:
    initial = np.load(root / f"{D}-7820.npy")
    offset = 0
    for layer in layers:
        end = offset + layer.weight.size
        layer.weight = mx.array(initial[offset:end].reshape(layer.weight.shape))
        offset = end
    assert offset == len(initial)
    rng = np.random.default_rng(74)
    optimizer = optim.AdamW(
        learning_rate=optim.cosine_decay(0.0004, args.steps, end=0.00002)
    )
else:
    optimizer = optim.AdamW(learning_rate=0.002)
optimizer.init(model.trainable_parameters())
grad = nn.value_and_grad(model, loss)
state = [model.state, optimizer.state]


@partial(mx.compile, inputs=state, outputs=state)
def train(batch):
    value, gradients = grad(model, batch)
    optimizer.update(model, gradients)
    return value


def save(path):
    weights = [layer.weight for layer in layers]
    np.save(path, np.concatenate([np.array(w).reshape(-1) for w in weights]))


def batches():
    # Shuffle by length bucket to save work on padding. Visit each row exactly
    # once in the first epoch, with a short final batch in each bucket.
    lengths = (data != 0).sum(axis=1)
    while True:
        queue = []
        for stop in [20, 24, 28, 32, 40]:
            indices = rng.permutation(
                np.flatnonzero((lengths > 0) & (lengths <= stop + 1))
            )
            lengths[indices] = 0
            queue.extend(
                (stop, indices[i : i + 128]) for i in range(0, len(indices), 128)
            )
        rng.shuffle(queue)
        for stop, indices in queue:
            yield mx.array(data[indices, : stop + 1].astype("int32"))
        lengths = (data != 0).sum(axis=1)


valid = [mx.array(b.astype("int32")) for b in np.split(held, 5)]
start = time.monotonic()
print("Training", D, "on", mx.default_device(), flush=True)
seen = 0
for step, batch in enumerate(batches(), 1):
    value = train(batch)
    mx.eval(state, value)
    seen += batch.shape[0]
    if step in [1, 50, 200] or step % 500 == 0 or step == args.steps:
        print(
            step,
            seen,
            round(time.monotonic() - start, 2),
            round(value.item(), 4),
            flush=True,
        )
    if step in [1000, 2000, 4000, 6000, args.steps]:
        print(
            "heldout", step, np.mean([loss(model, b).item() for b in valid]), flush=True
        )
        save(root / f"{D}-{step + 7820 if args.polish else step}.npy")
    if step == args.steps:
        break
