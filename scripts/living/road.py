"""Road textures shared by the page's scroll rail (CSS) and the 3D road in the finale.

    python scripts/living/road.py public/city

road-{dark,light}.webp  one lane seen from above, 40 x 88 css px at 4x, tiles vertically
asphalt.webp            neutral aggregate, tiles both ways, multiplied by the logo's colours
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image

out = Path(sys.argv[1]); rng = np.random.default_rng(7)


def grain(h, w, size):
    """Tileable noise with features of about `size` pixels, mean 0, deviation 1."""
    fy, fx = np.fft.fftfreq(h)[:, None], np.fft.fftfreq(w)[None]
    n = np.fft.ifft2(np.fft.fft2(rng.standard_normal((h, w))) * np.exp(-(fy**2 + fx**2) * (size * 2.2) ** 2)).real
    return n / n.std()


def step(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


H, W, K = 352, 160, 4
x = (np.arange(W) + .5) / K - 20; edge = 20 - np.abs(x)          # css px from the nearer edge
y = (np.arange(H) + .5)[:, None] / K
stones, dirt, worn = grain(H, W, 1.1), grain(H, W, 9), grain(H, W, 2.2)
for name, base, spread, kerb, line, track in (('dark', (31, 42, 50), 7, (84, 108, 119), (186, 210, 217), -5), ('light', (117, 134, 147), 9, (222, 230, 233), (250, 252, 252), -9)):
    lane = np.asarray(base, float) + (stones * spread + dirt * spread * .45 + track * np.exp(-((np.abs(x) - 8.2) / 2.6) ** 2) - spread * 1.5 * (1 - step(2.6, 6, edge)))[..., None]
    paint = lambda mask: (mask * np.clip(.86 - .16 * np.clip(worn + .2, 0, 2), 0, 1))[..., None]
    side = np.broadcast_to(step(4.6, 4.9, edge) * (1 - step(5.7, 6, edge)), (H, W))
    dash = (1 - step(.9, 1.2, np.abs(x)))[None] * step(0, .3, y % 22) * (1 - step(9, 9.3, y % 22))
    for mask, k in ((side, .62), (dash, .95)): a = paint(mask) * k; lane = lane * (1 - a) + np.asarray(line, float) * a
    top = np.asarray(kerb, float) * (.82 + .3 * step(.2, 1.2, edge) - .22 * step(1.7, 2.6, edge))[None, :, None] + (stones * 4)[..., None]
    top *= np.where((y % 22 > 21.4), .8, 1)[..., None]             # joints between the kerb stones
    lane = np.where((edge < 2.6)[None, :, None], top, lane)
    Image.fromarray(np.clip(lane, 0, 255).astype('uint8')).save(out / f'road-{name}.webp', quality=84, method=6)
S = 512
tile = 222 + grain(S, S, 1.2) * 17 + grain(S, S, 3) * 7 + grain(S, S, 40) * 2.5
Image.fromarray(np.clip(tile, 0, 255).astype('uint8')).save(out / 'asphalt.webp', quality=80, method=6)
