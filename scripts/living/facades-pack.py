"""Facade pictures as web textures: python scripts/living/facades-pack.py RENDERS public/city   (needs Pillow)
One strip per kind of picture, layers from top to bottom: facades.webp (colour), facades-relief.webp (red and green:
direction, blue: glass), facades-night.webp (window light)."""
import os, sys
import numpy as np
from PIL import Image
S = 512; src, out = sys.argv[1:3]
def load(i, kind): return Image.open(f'{src}/{i:02d}-{kind}.png').convert('RGB').resize((S, S), Image.LANCZOS)
def save(images, name, quality): im = Image.new('RGB', (S, S * len(images))); [im.paste(x, (0, i * S)) for i, x in enumerate(images)]; im.save(f'{out}/{name}.webp', quality=quality, method=6); print(name, os.path.getsize(f'{out}/{name}.webp') // 1024, 'KB')
save([load(i, 'colour') for i in range(11)], 'facades', 80)
def relief(i): n, g = np.asarray(load(i, 'normal')), np.asarray(load(i, 'glass')); return Image.fromarray(np.stack([n[..., 0], n[..., 2], g[..., 0]], -1))
save([relief(i) for i in range(11)], 'facades-relief', 78); save([load(i, 'night') for i in range(7)], 'facades-night', 78)
