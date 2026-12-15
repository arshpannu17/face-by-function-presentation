"""Brushed-metal detail maps for the studio models (run with system python3).

Writes blender/tex/brushed_rough.png (roughness in green, glTF ORM layout)
and blender/tex/brushed_normal.png: fine streaks along U, tileable.
"""
import os
import numpy as np
from PIL import Image

rng = np.random.default_rng(16)
N = 512
here = os.path.dirname(os.path.abspath(__file__))
out = os.path.join(here, 'tex')
os.makedirs(out, exist_ok=True)

# Streaks: white noise blurred hard along x (wrapping), lightly along y.
noise = rng.standard_normal((N, N))
def blur(a, axis, r):
    k = np.ones(2 * r + 1) / (2 * r + 1)
    f = np.fft.rfft(a, axis=axis)
    kernel = np.zeros(a.shape[axis]); kernel[:r + 1] = k[r:]; kernel[-r:] = k[:r]
    kf = np.fft.rfft(kernel)
    shape = [1, 1]; shape[axis] = -1
    return np.fft.irfft(f * kf.reshape(shape), n=a.shape[axis], axis=axis)
streak = blur(blur(noise, 1, 90), 0, 1)
streak = (streak - streak.mean()) / streak.std()
grain = blur(rng.standard_normal((N, N)), 1, 12)
grain = (grain - grain.mean()) / grain.std()
height = .8 * streak + .2 * grain

rough = np.clip(.34 + .05 * height, 0, 1)
orm = np.zeros((N, N, 3), np.uint8)
orm[..., 0] = 255                      # occlusion: none
orm[..., 1] = (rough * 255).astype(np.uint8)
orm[..., 2] = 255                      # metalness: full (scaled by the factor)
Image.fromarray(orm).save(os.path.join(out, 'brushed_rough.png'))

dy = np.roll(height, -1, 0) - np.roll(height, 1, 0)
dx = np.roll(height, -1, 1) - np.roll(height, 1, 1)
strength = .05
n = np.dstack([-dx * strength, -dy * strength, np.ones_like(dx)])
n /= np.linalg.norm(n, axis=2, keepdims=True)
Image.fromarray(((n * .5 + .5) * 255).astype(np.uint8)).save(os.path.join(out, 'brushed_normal.png'))
print('textures written to', out)
