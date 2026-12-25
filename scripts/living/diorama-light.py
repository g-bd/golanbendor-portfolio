"""The baked light of the street scenes as web textures: python scripts/living/diorama-light.py BAKES public/city   (needs Pillow)"""
import sys, os, shutil
import numpy as np
from PIL import Image
for name in ('grid', 'avenue'):
    if not os.path.exists(f'{sys.argv[1]}/{name}.json'): continue
    shutil.copy(f'{sys.argv[1]}/{name}.json', f'{sys.argv[2]}/{name}.json')
    for when in ('day', 'night'):
        x = np.load(f'{sys.argv[1]}/{name}-{when}.npy')[..., :3].astype('f4'); x = np.clip(x, 0, 60) * (.92 if when == 'day' else 1.7)
        x = x / (1 + x * .12)    # tame the lamps before anything is averaged, or their edges stay jagged
        x = np.where(x < .7, x, .7 + .3 * (1 - np.exp(-(x - .7) / .3))); y = np.where(x <= .0031308, x * 12.92, 1.055 * np.maximum(x, 1e-6) ** (1 / 2.4) - .055)
        im = Image.fromarray((np.clip(y, 0, 1) * 255 + .5).astype('u1'))
        for tail, size in (('', 3072), ('-sm', 2048)): f = f'{sys.argv[2]}/{name}-{when}{tail}.webp'; (im.resize((size, size), Image.LANCZOS) if len(x) > size else im).save(f, quality=62 if size > 2048 else 56, method=6); print(name, when + tail, os.path.getsize(f) // 1024, 'KB')
