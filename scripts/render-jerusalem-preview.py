"""Render the three homepage stills from the same 15-minute bins as the full replay."""
import json
from math import log1p
from pathlib import Path

from PIL import Image, ImageDraw

PUBLIC = Path(__file__).resolve().parents[1] / 'public'
data = json.loads((PUBLIC / 'jerusalem-replay.json').read_text())
# All three maps use the same viewport and logarithmic scale.
palette = [(67, 142, 162), (58, 213, 224), (255, 201, 116), (255, 91, 125)]
scale = 6
frames = []
for hour in (8, 13, 18):
    index = hour * 60 // data['binMinutes']
    image = Image.new('RGB', (data['width'] * scale, data['height'] * scale), '#0b1722')
    draw = ImageDraw.Draw(image)
    for link in sorted(data['links'], key=lambda link: link['bins'][index]):
        count = link['bins'][index]
        intensity = log1p(count) / log1p(data['peak'])
        stop = intensity * (len(palette) - 1)
        low = min(int(stop), len(palette) - 2)
        color = tuple(round(a + (b - a) * (stop - low)) for a, b in zip(palette[low], palette[low + 1]))
        points = [tuple(round(value * scale) for value in link[end]) for end in ('a', 'b')]
        draw.line(points, fill=color if count else '#283744', width=max(1, round(scale * (.24 + .68 * intensity))))
    image = image.resize((480, 690), Image.Resampling.LANCZOS)
    filename = f'jerusalem-{hour:02d}00.webp'
    image.save(PUBLIC / filename, quality=92, method=6)
    frames.append(dict(time=f'{hour:02d}:00', image=filename, entries=data['totals'][index]))

manifest = PUBLIC.parent / 'src/data/jerusalemPreview.json'
manifest.write_text(json.dumps(frames, indent=2) + '\n', encoding='utf-8')
