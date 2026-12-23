"""Run from the repo root on Apple silicon with Python 3.12, mlx 0.33.0 and numpy 2.5.5."""
import argparse
import json
import random
import re
from pathlib import Path

import mlx.core as mx
import mlx.nn as nn
import mlx.optimizers as optim
import numpy as np

random.seed(73)
mx.random.seed(73)
rng = np.random.default_rng(73)


def pick(text):
    return random.choice(text.split('|'))


def world():
    edge = pick('Beyond|Beneath|Under|Behind|Past|Above|Between')
    color = pick('silver|blue|quiet|sleeping|hollow|amber|red|distant|glass|salt|velvet|purple|green|frozen|singing|golden|black|pale')
    land = pick('dunes|cliffs|marshes|hills|orchards|mountains|towers|clouds|peaks|gardens|islands|pines|ruins|waves|glaciers|waterfalls')
    place = pick('city|town|village|harbor|castle|market|forest|kingdom|valley|station|garden|library')
    material = pick('paper|rain|moonlight|porcelain|sand|old maps|driftwood|lost keys|green glass|snow|starlight|honey|sea salt|birdsong|wax|tiny shells|copper wire|silk|fog|blue stone')
    things = pick('houses|streets|trees|lamps|bridges|flowers|roofs|windows|boats|bells|doors|statues|wells|roads|clocks|stones')
    people = pick('children|gardeners|bakers|sailors|cats|ghosts|birds|mice|foxes|rabbits|pilots|owls|bees|merchants|giants|keepers')
    motion = pick('change places|float away|sing in pairs|fold into birds|turn to glass|grow wings|walk to the sea|fall asleep|trade names|glow like fireflies|vanish in the rain|point north|move one inch east|sink into the ground|sail across the sky|whisper to each other')
    object_ = pick('dreams|stars|seashells|letters|seeds|shadows|secrets|songs|wishes|feathers|stories|clouds|memories|names|raindrops|echoes|moonbeams|footprints|days|hours')
    opening = random.choice([
        f'{edge} the {color} {land} lies a {place} made of {material}',
        f'In the {color} {place} the {things} {motion}',
        f'There is a {place} where the {things} {motion}',
        f'Nobody knows who built the {place} of {material}',
        f'The last {place} on the map floats above the {color} {land}',
        f'Once a year a {place} appears among the {color} {land}',
        f'Far beyond the {land} the {people} live in a {place} of {material}',
        f'The {people} of the {color} {place} build their {things} from {material}',
        f'On the edge of the {color} {place} stands a tower of {material}',
        f'The road through the {color} {land} ends at a {place} without {things}',
    ])
    when = pick('At dawn|At dusk|Every night|Each morning|In winter|Every spring|At midnight|On Sundays|Once a month|When it rains|When the moon rises|Before sunrise|At low tide')
    container = pick('bottles|lanterns|jars|baskets|small boxes|wooden boats|paper bags|teacups|envelopes|blue bowls')
    where = pick('under the stairs|by the river|behind the moon|inside the walls|beneath the floor|in the sky|on the shore|in the attic|near the gate|at the bottom of the sea')
    ending = random.choice([
        f'{when} the {people} collect {object_} in {container}',
        f'{when} the {things} {motion}',
        f'{when} everyone leaves {container} of {object_} {where}',
        f'Visitors pay for bread with {object_} instead of coins',
        f'Nobody leaves without a pocket full of {object_}',
        f'Only the {people} know where the {object_} go at night',
        f'The {people} keep their {object_} {where}',
        f'{when} the {people} trade {object_} for {material}',
        f'A single bell rings whenever the {things} {motion}',
        f'The {people} say the first {object_} came from the sea',
        f'Those who sleep here dream of {color} {land}',
        f'There is a door {where} that opens only in winter',
        f'{when} a train arrives carrying nothing but {object_}',
        f'The {people} plant {object_} and harvest {material}',
        f'Every window looks out on a different sea',
        f'{when} the {people} send {container} of {object_} down the river',
    ])
    return re.findall(r"\w+|[.]", opening + '. ' + ending + '.')


parser = argparse.ArgumentParser()
parser.add_argument('--width', type=int, default=56)
parser.add_argument('--output', type=Path, default=Path('public'))
parser.add_argument('--single', action='store_true')
args = parser.parse_args()
D, T, H = args.width, 24 if args.single else 40, 4
assert D % H == 0
corpus = [world() for _ in range(24000)]
if args.single:
    corpus = [row[:row.index('.')+1] for row in corpus]
vocab = ['<pad>', '<start>', '<end>'] + sorted({w for row in corpus for w in row})
ids = {w: i for i, w in enumerate(vocab)}
rows = np.zeros((len(corpus), T + 1), dtype=np.int32)
for row, words in zip(rows, corpus):
    row[:len(words)+2] = [1, *map(ids.get, words), 2]


class Block(nn.Module):
    def __init__(self):
        super().__init__()
        self.qkv = nn.Linear(D, 3*D, bias=False)
        self.out = nn.Linear(D, D, bias=False)
        self.up = nn.Linear(D, 2*D, bias=False)
        self.down = nn.Linear(2*D, D, bias=False)

    def __call__(self, x):
        b, t, _ = x.shape
        q, k, v = mx.split(self.qkv(norm(x)), 3, axis=-1)
        def heads(a):
            return a.reshape(b, t, H, D//H).transpose(0, 2, 1, 3)
        y = mx.fast.scaled_dot_product_attention(
            heads(q), heads(k), heads(v), scale=(D//H)**-0.5, mask='causal')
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
        x = self.words(tokens) + self.pos(mx.arange(T))
        for block in self.blocks:
            x = block(x)
        return self.words.as_linear(norm(x))


def loss(model, batch):
    labels = batch[:, 1:]
    values = nn.losses.cross_entropy(model(batch[:, :-1]), labels, reduction='none')
    return (values * (labels != 0)).sum() / (labels != 0).sum()


model = Model()
optimizer = optim.AdamW(learning_rate=0.002)
grad = nn.value_and_grad(model, loss)
validation = mx.array(rows[-256:])
args.output.mkdir(parents=True, exist_ok=True)
for step in range(1601):
    if step % 200 == 0:
        print(step, 'validation loss', loss(model, validation).item(), flush=True)
    if step == 1600:
        break
    batch = mx.array(rows[rng.integers(len(rows)-256, size=64)])
    value, gradients = grad(model, batch)
    optimizer.update(model, gradients)
    mx.eval(model.parameters(), optimizer.state)

# Layout shared with public/worlds.js. Linear matrices are output-major.
weights = [model.words.weight, model.pos.weight]
for block in model.blocks:
    weights.extend(layer.weight for layer in (block.qkv, block.out, block.up, block.down))
binary = b''.join(np.asarray(w, dtype='<f4').tobytes() for w in weights)
dictionary = (json.dumps(vocab, indent=2) + '\n').encode()
assert len(binary) + len(dictionary) <= 1_500_000
(args.output / 'worlds.bin').write_bytes(binary)
(args.output / 'worlds.json').write_bytes(dictionary)
print(len(binary)//4, 'parameters;', len(binary)+len(dictionary), 'bytes')
