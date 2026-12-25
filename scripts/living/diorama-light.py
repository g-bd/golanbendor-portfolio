"""The baked light of the street scenes as web textures: python scripts/living/diorama-light.py BAKES public/city   (needs Pillow)"""
import sys, os, shutil
import numpy as np
from PIL import Image
for name in ('grid', 'avenue'):
    if not os.path.exists(f'{sys.argv[1]}/{name}.json'): continue
    shutil.copy(f'{sys.argv[1]}/{name}.json', f'{sys.argv[2]}/{name}.json')
    for when in ('day', 'night'):
        x = np.load(f'{sys.argv[1]}/{name}-{when}.npy')[..., :3].astype('f4'); x = np.clip(x, 0, 60) * (.92 if when == 'day' else 1.7)
        s = max(1, len(x) // 2048); x = (x / (1 + x * .12)).reshape(len(x) // s, s, -1, s, 3).mean((1, 3)) if s > 1 else x    # average after taming the lamps, or their edges stay jagged
        x = np.where(x < .7, x, .7 + .3 * (1 - np.exp(-(x - .7) / .3))); y = np.where(x <= .0031308, x * 12.92, 1.055 * np.maximum(x, 1e-6) ** (1 / 2.4) - .055)
        Image.fromarray((np.clip(y, 0, 1) * 255 + .5).astype('u1')).save(f'{sys.argv[2]}/{name}-{when}.webp', quality=84, method=6); print(name, when, os.path.getsize(f'{sys.argv[2]}/{name}-{when}.webp') // 1024, 'KB')
