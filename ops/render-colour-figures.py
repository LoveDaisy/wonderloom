"""Render the camera-colour article's five figures.

Requires NumPy >= 2, SciPy, Matplotlib, Pillow and colour-science.
Read-only CIE/RIT/CAVE inputs; export derived figures and aggregate metrics only.
See docs/colour-publication.md for sampling, attribution and display conditions.
"""
import argparse
import hashlib
import json
from pathlib import Path

import colour
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import numpy as np
from PIL import Image

P = argparse.ArgumentParser(description=__doc__)
P.add_argument('--cie', type=Path, required=True)
P.add_argument('--cameras', type=Path, required=True)
P.add_argument('--scene', type=Path, required=True)
P.add_argument('--output', type=Path, required=True)
P.add_argument('--metrics', type=Path, required=True)
args = P.parse_args()
assert hashlib.sha256(args.cie.read_bytes()).hexdigest() == 'fa663e3535a7e0763a745993a1f0a192eb0275ac46ad2d1befd7626841e713c1'
assert hashlib.sha256(args.cameras.read_bytes()).hexdigest() == '32a2700478d4f2b61d7018efebb399ad4f89a152f64a46831b58c1e44c2a8db2'
args.output.mkdir(parents=True, exist_ok=True)
plt.rcParams.update({'font.size': 12, 'axes.spines.top': False, 'axes.spines.right': False,
                     'axes.labelcolor': '#191919', 'text.color': '#191919', 'figure.facecolor': 'white'})
# Scientific channel identities, fixed R/G/B order; peak labels duplicate colour.
PALETTE = ['#d32f2f', '#16803c', '#245bdb']
cmf = np.loadtxt(args.cie, delimiter=',')
xy = np.array([[.64, .33], [.30, .60], [.15, .06]])
primaries = np.array([xy[:, 0], xy[:, 1], 1 - xy.sum(axis=1)])
white = np.array([.3127, .3290, 1 - .3127 - .3290]) / .3290
M = primaries @ np.diag(np.linalg.solve(primaries, white))
invM = np.linalg.inv(M)


def save(fig, name):
    # Provenance belongs in the article caption, never baked into the picture.
    fig.canvas.draw()
    renderer = fig.canvas.get_renderer()
    for ax in fig.axes:
        legend = ax.get_legend()
        if legend is not None:
            box = legend.get_window_extent(renderer)
            assert box.y0 > ax.get_window_extent(renderer).y1, 'Legend overlaps the plot'
            assert ax.title.get_window_extent(renderer).y0 > box.y1, 'Title overlaps the legend'
    fig.savefig(args.output / (name + '.png'), dpi=150, metadata={'Software': 'Wonderloom colour figures'})
    plt.close(fig)


def linear_display(rgb):
    rgb = np.clip(rgb, 0, 1)
    return np.where(rgb <= .0031308, 12.92 * rgb, 1.055 * rgb ** (1/2.4) - .055)


def curves(ax, wave, data, title):
    for channel, label in enumerate(['R', 'G', 'B']):
        ax.plot(wave, data[:, channel], color=PALETTE[channel], lw=2, label=label)
        peak = np.argmax(data[:, channel])
        ax.annotate(label, (wave[peak], data[peak, channel]), xytext=(0, 7),
                    textcoords='offset points', ha='center', fontsize=10, color='#191919')
    ax.axhline(0, color='#cccccc', lw=.7)
    ax.set(xlabel='Wavelength (nm)', ylabel='Relative linear response')
    ax.set_title(title, pad=46)
    ax.margins(y=.2)
    ax.grid(axis='y', color='#eeeeee', lw=.6)
    ax.legend(ncols=3, frameon=False, loc='lower center', bbox_to_anchor=(.5, 1.02), borderaxespad=0)


lines = [s.strip() for s in args.cameras.read_text().splitlines() if s.strip()]
models = {}
for k in range(0, len(lines), 4):
    if lines[k] in ['Canon 600D', 'Nikon D90']:
        models[lines[k]] = np.array([[float(v) for v in lines[k+i].split()] for i in [1, 2, 3]]).T[:31]
assert len(models) == 2
wave = np.arange(400, 701, 10)
xyz = cmf[wave.astype(int)-360, 1:]
target = xyz @ invM.T
custom_narrow = np.column_stack([np.exp(-.5*((wave-c)/12)**2) for c in [610, 540, 460]])
# An invertible combination of the observer: an exact discrete Luther example.
custom_broad = xyz @ np.array([[1, .4, .25], [.2, 1, .3], [.25, .3, 1]]).T
models.update({'Narrow synthetic': custom_narrow, 'Broad Luther synthetic': custom_broad})
fig, ax = plt.subplots(figsize=(8, 5.4), layout='constrained')
curves(ax, wave, target, 'CIE 1931 XYZ → linear sRGB')
save(fig, 'target-cmf')

bands = sorted(args.scene.glob('*_ms_*.png'))
assert len(bands) == 31
cube = np.stack([np.asarray(Image.open(p), dtype=np.float64)/65535 for p in bands], axis=-1)
assert cube.shape == (512, 512, 31)
e = colour.SDS_ILLUMINANTS['D65'].copy().align(colour.SpectralShape(400, 700, 10)).values
weights = np.ones(31)*10
weights[[0, -1]] = 5
normalization = np.sum(e*xyz[:, 1]*weights)
radiance = cube*e[None, None, :]/normalization
truth = np.einsum('hwk,kc,k->hwc', radiance, target, weights)
result = {'observer': 'CIE 1931 2-degree', 'wave_nm': [400, 700, 10], 'exposure': .85,
          'fit': 'unweighted wavelength least squares, not scene pixel fit',
          'scene': 'CAVE fake_and_real_food_ms; assumed reflectance x D65',
          'scene_bands_sha256': {p.name: hashlib.sha256(p.read_bytes()).hexdigest() for p in bands},
          'rgb_to_xyz': M.tolist(), 'xyz_to_rgb': invM.tolist(), 'cameras': {}}
outputs = {}
for name, response in models.items():
    coef = np.linalg.lstsq(response, target, rcond=None)[0]
    corrected = response @ coef
    raw = np.einsum('hwk,kc,k->hwc', radiance, response, weights)
    predicted = raw @ coef
    white_raw = np.sum(e[:, None]*response*weights[:, None], axis=0)/normalization
    raw_display = raw/np.max(white_raw)
    residual = np.linalg.norm(corrected-target)/np.linalg.norm(target)
    image_error = float(np.sqrt(np.mean((predicted-truth)**2)))
    q, r = np.linalg.qr(response, mode='reduced')
    qr = np.linalg.solve(r, q.T @ target)
    assert np.max(np.abs(qr-coef)) < 1e-10
    assert np.max(np.abs(np.einsum('hwk,kc,k->hwc', radiance, corrected, weights)-predicted)) < 1e-12
    result['cameras'][name] = {'M_column': coef.T.tolist(), 'spectral_relative_error': float(residual),
                             'scene_linear_rgb_rmse': image_error, 'condition_number': float(np.linalg.cond(response))}
    outputs[name] = [truth, raw_display, predicted]
for group, names in [('camera', ['Canon 600D', 'Nikon D90']), ('custom', ['Narrow synthetic', 'Broad Luther synthetic'])]:
    fig, axes = plt.subplots(2, 2, figsize=(10, 9), layout='constrained')
    for row, name in enumerate(names):
        curves(axes[row, 0], wave, models[name], name+' | raw')
        curves(axes[row, 1], wave, models[name] @ np.array(result['cameras'][name]['M_column']).T, name+' | corrected')
        for c in range(3):
            axes[row, 1].plot(wave, target[:, c], color='#aaaaaa', lw=.8, zorder=0)
    save(fig, group+'-responses')
    fig, axes = plt.subplots(3, 2, figsize=(7.4, 11), layout='constrained')
    for col, name in enumerate(names):
        for row, (image, stage) in enumerate(zip(outputs[name], ['CIE target', 'Uncorrected sensor', 'After 3×3 correction'])):
            axes[row, col].imshow(linear_display(.85*image))
            axes[row, col].set_axis_off()
            axes[row, col].set_title(name+'\n'+stage, fontsize=11)
    save(fig, group+'-scene')
assert result['cameras']['Broad Luther synthetic']['spectral_relative_error'] < 1e-12
assert result['cameras']['Narrow synthetic']['scene_linear_rgb_rmse'] > result['cameras']['Canon 600D']['scene_linear_rgb_rmse']
args.metrics.parent.mkdir(parents=True, exist_ok=True)
args.metrics.write_text(json.dumps(result, ensure_ascii=False, indent=2)+'\n')
print(json.dumps(result, ensure_ascii=False, indent=2))
