"""Article figures, not an experimental-reproduction suite.

Run in a scientific Python environment (numpy, scipy, matplotlib, pillow,
colour-science). Inputs are read-only; only selected derived figures and aggregate
metrics are exported. No raw camera database or multispectral cube is published.
See docs/colour-publication.md for conditions, attribution and command arguments.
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
from PIL import Image, ImageDraw, ImageFont
from scipy.special import airy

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
PALETTE = ['#257de0', '#f47230', '#00b894']
STYLES = ['-', '--', '-.']
cmf = np.loadtxt(args.cie, delimiter=',')
wavelength = cmf[:, 0]
xy = np.array([[.64, .33], [.30, .60], [.15, .06]])
primaries = np.array([xy[:, 0], xy[:, 1], 1 - xy.sum(axis=1)])
white = np.array([.3127, .3290, 1 - .3127 - .3290]) / .3290
scales = np.linalg.solve(primaries, white)
M = primaries @ np.diag(scales)
invM = np.linalg.inv(M)


def save(fig, name, footer=None):
    if footer:
        fig.text(.08, .018, footer, fontsize=9, color='#444444')
    fig.tight_layout(rect=(0, .06 if footer else 0, 1, 1))
    fig.savefig(args.output / (name + '.png'), dpi=150, metadata={'Software': 'Wonderloom colour figures'})
    plt.close(fig)


def linear_display(rgb):
    rgb = np.clip(rgb, 0, 1)
    return np.where(rgb <= .0031308, 12.92 * rgb, 1.055 * rgb ** (1/2.4) - .055)


def curves(ax, wave, data, title):
    # Channel identity uses colour AND line style. The hues do not denote light wavelengths.
    for slot, (channel, label) in enumerate([(2, 'B'), (0, 'R'), (1, 'G')]):
        ax.plot(wave, data[:, channel], color=PALETTE[slot], linestyle=STYLES[slot], lw=2, label=label)
    ax.axhline(0, color='#cccccc', lw=.7)
    ax.set(xlabel='Wavelength (nm)', ylabel='Relative linear response', title=title)
    ax.grid(axis='y', color='#eeeeee', lw=.6)
    ax.legend(ncols=3, frameon=False, loc='upper right')


# MacAdam's measured ellipse parameters, no invented colour background.
d = colour.DATA_MACADAM_1942_ELLIPSES[:, :5].copy()
d[:, 2:4] *= .001
t = np.linspace(0, 2*np.pi, 361)
fig, ax = plt.subplots(figsize=(7, 7))
for i, (cx, cy, a, b, theta) in enumerate(d):
    theta = np.deg2rad(theta)
    x = cx + 7*a*np.cos(t)*np.cos(theta) - 7*b*np.sin(t)*np.sin(theta)
    y = cy + 7*a*np.cos(t)*np.sin(theta) + 7*b*np.sin(t)*np.cos(theta)
    ax.plot(x, y, color='#234a73', lw=1.5)
    ax.plot(cx, cy, '.', color='#191919')
ax.set(xlabel='CIE 1931 x', ylabel='CIE 1931 y', xlim=(0, .8), ylim=(0, .9),
       title='MacAdam (1942) observed ellipses | semiaxes x7')
ax.set_aspect('equal'); ax.grid(color='#eeeeee', lw=.6)
save(fig, 'macadam', 'New drawing of 25 measured ellipses; x7 is for visibility, not a universal discrimination threshold.')

# Airy local fold approximation: illustrative 1-D intensity and rotational display.
# Angular scale is explicitly assigned; this is NOT a full Mie/solar-disc simulation.
a = np.linspace(39, 43, 1400)
intensity = airy((a - 42) / .18)[0]**2
fig, axes = plt.subplots(1, 2, figsize=(9, 4.8))
axes[0].plot(a, intensity, color='#234a73', lw=2)
axes[0].set(xlabel='Angle from antisolar point (degrees)', ylabel='Relative intensity',
            title='550 nm | Airy fold approximation')
axes[0].grid(color='#eeeeee', lw=.6)
x = np.linspace(-43, 43, 600); y = np.linspace(35, 43, 160)
r = np.hypot(x[None, :], y[:, None])
img = airy((r - 42) / .18)[0]**2
axes[1].imshow(img, extent=(-43, 43, 35, 43), origin='lower', cmap='Greys_r', aspect='auto', vmin=0, vmax=intensity.max())
axes[1].set(xlabel='Horizontal angle (degrees)', ylabel='Vertical angle (degrees)', title='Same radial profile, shown as arcs')
save(fig, 'airy-supernumerary', 'NEW model illustration: I(a) = Ai((a - 42 deg) / 0.18 deg)^2; point source, monochromatic, no size distribution.')

# Planckian locus and a local 1960 uv normal (not software Tint units).
def blackbody(temp):
    lam = wavelength * 1e-9
    return 1 / (lam**5 * np.expm1(1.438776877e-2 / (lam * temp)))


def xy_of(spd):
    xyz = np.trapezoid(spd[:, None] * cmf[:, 1:], wavelength, axis=0)
    return xyz[:2] / xyz.sum()


def uv_of(xy):
    x, y = np.asarray(xy).T
    den = -2*x + 12*y + 3
    return np.array([4*x/den, 6*y/den]).T


def xy_of_uv(uv):
    u, v = np.asarray(uv).T
    den = 2*u - 8*v + 4
    return np.array([3*u/den, 2*v/den]).T


temps = np.geomspace(1500, 25000, 300)
locus = np.array([xy_of(blackbody(temp)) for temp in temps])
fig, axes = plt.subplots(1, 2, figsize=(10, 4.8))
axes[0].plot(locus[:, 0], locus[:, 1], color='#234a73', lw=2)
for temp, off in [(2000,(4,-16)),(3000,(4,9)),(6500,(8,9)),(15000,(8,-16))]:
    pt=xy_of(blackbody(temp)); axes[0].plot(*pt,'o',color='#191919',ms=5)
    axes[0].annotate(f'{temp} K',pt,xytext=off,textcoords='offset points',fontsize=10)
axes[0].set(xlabel='CIE 1931 x', ylabel='CIE 1931 y', title='Planckian locus (new integration)')
uv = uv_of(locus); axes[1].plot(uv[:, 0],uv[:, 1], color='#234a73', lw=2, label='Temperature direction')
pt=uv_of(xy_of(blackbody(6500))); tangent=uv_of(xy_of(blackbody(6600)))-uv_of(xy_of(blackbody(6400)))
normal=np.array([-tangent[1],tangent[0]]); normal/=np.linalg.norm(normal)
axes[1].annotate('Local normal\nTint direction (schematic)',xy=pt+.012*normal,xytext=pt-.022*normal,
                 arrowprops={'arrowstyle':'<->','color':'#191919'},fontsize=10)
axes[1].plot(*pt,'o',color='#191919',ms=5)
axes[1].set(xlabel='CIE 1960 u', ylabel='CIE 1960 v', title='Temperature + second coordinate')
for ax in axes: ax.grid(color='#eeeeee',lw=.6)
save(fig,'temperature-tint','CIE 1931 2-degree, 360-830 nm / 1 nm. Local normal shown in 1960 uv; not a calibrated editor control.')

# Surface/light product, with a neutral and a blue-selective surface.
D65 = colour.SDS_ILLUMINANTS['D65'].copy().align(colour.SpectralShape(360,830,1)).values
illuminants=[D65,blackbody(2856)]
illuminants=[s/np.trapezoid(s*cmf[:,2],wavelength) for s in illuminants]
reflectance=.06+.65*np.exp(-.5*((wavelength-460)/38)**2)
fig,axes=plt.subplots(2,2,figsize=(9,7))
white_samples=[]
for row,(spd,label) in enumerate(zip(illuminants,['D65 daylight','2856 K blackbody'])):
    curves_data=np.stack([spd/spd.max(),reflectance,spd*reflectance/(spd*reflectance).max()],axis=1)
    for j,(v,name) in enumerate(zip(curves_data.T,['Illuminant (peak=1)','Reflectance','Reflected SPD (peak=1)'])):
        axes[row,0].plot(wavelength,v,color=PALETTE[j],ls=STYLES[j],label=name,lw=2)
    axes[row,0].set(xlim=(360,830),ylim=(0,1.08),xlabel='Wavelength (nm)',ylabel='Relative value',title=label)
    axes[row,0].legend(fontsize=9,frameon=False); axes[row,0].grid(color='#eeeeee',lw=.6)
    xyz_neutral=np.trapezoid(spd[:,None]*cmf[:,1:],wavelength,axis=0)*.5
    xyz_blue=np.trapezoid((spd*reflectance)[:,None]*cmf[:,1:],wavelength,axis=0)
    samples=np.array([xyz_neutral,xyz_blue])@invM.T
    # Gain correction in linear sRGB is a deliberately simplified diagonal model.
    gains=1/(np.trapezoid(spd[:,None]*cmf[:,1:],wavelength,axis=0)@invM.T)
    shown=linear_display(np.stack([samples,samples*gains]))
    axes[row,1].imshow(shown,aspect='auto',extent=(0,2,2,0))
    axes[row,1].set(xticks=[.5,1.5],xticklabels=['Neutral surface','Blue surface'],yticks=[.5,1.5],yticklabels=['Unbalanced','Neutral gains'],title='Same surfaces, same exposure')
    white_samples.append({'illuminant':label,'white_xy':xy_of(spd).tolist(),'linear_gains':gains.tolist(),'raw_linear_samples':samples.tolist(),'balanced_linear_samples':(samples*gains).tolist()})
save(fig,'light-reflectance','NEW simulation, matte surfaces. Channel gains make the neutral patch neutral; they do not recover every reflectance.')

# Self-made simultaneous-contrast illustration, precisely equal patch RGB.
canvas=Image.new('RGB',(720,360),'white'); draw=ImageDraw.Draw(canvas)
draw.rectangle((20,20,350,290),fill=(35,45,55)); draw.rectangle((370,20,700,290),fill=(225,220,205))
for x0 in [130,480]: draw.rectangle((x0,105,x0+110,205),fill=(128,128,128))
font=ImageFont.load_default(size=18)
draw.text((90,315),'Both centre squares: RGB (128, 128, 128)',fill='black',font=font)
canvas.save(args.output/'same-pixels.png')

# Camera spectral data and held-out scene integration on the SAME grid 400..700.
lines=[s.strip() for s in args.cameras.read_text().splitlines() if s.strip()]
models={}
for k in range(0,len(lines),4):
    if lines[k] in ['Canon 600D','Nikon D90']:
        models[lines[k]]=np.array([[float(v) for v in lines[k+i].split()] for i in [1,2,3]]).T[:31]
assert len(models)==2
wave=np.arange(400,701,10); xyz=cmf[wave.astype(int)-360,1:]; target=xyz@invM.T
custom_narrow=np.column_stack([np.exp(-.5*((wave-c)/12)**2) for c in [610,540,460]])
# Deliberately construct a broad, invertible combination of the observer: an exact discrete Luther example.
custom_broad=xyz@np.array([[1,.4,.25],[.2,1,.3],[.25,.3,1]]).T
models.update({'Narrow synthetic':custom_narrow,'Broad Luther synthetic':custom_broad})
fig,ax=plt.subplots(figsize=(8,4.8)); curves(ax,wave,target,'Target: CIE 1931 XYZ transformed to linear sRGB')
save(fig,'target-cmf','CIE (2019), doi:10.25039/CIE.DS.xvudnb9b | XYZ -> linear sRGB | CC BY-SA 4.0 | No clipping, no encoding')

bands=sorted(args.scene.glob('*_ms_*.png'))
assert len(bands)==31
cube=np.stack([np.asarray(Image.open(p),dtype=np.float64)/65535 for p in bands],axis=-1)
assert cube.shape==(512,512,31)
# Treat bands as relative diffuse reflectance. D65 and trapezoidal endpoint weights are explicit new assumptions.
e=colour.SDS_ILLUMINANTS['D65'].copy().align(colour.SpectralShape(400,700,10)).values
weights=np.ones(31)*10; weights[[0,-1]]=5
normalization=np.sum(e*xyz[:,1]*weights)
radiance=cube*e[None,None,:]/normalization
truth=np.einsum('hwk,kc,k->hwc',radiance,target,weights)
result={'observer':'CIE 1931 2-degree','wave_nm':[400,700,10],'exposure':.85,
        'fit':'unweighted wavelength least squares, not scene pixel fit',
        'scene':'CAVE fake_and_real_food_ms; assumed reflectance x D65; no measured ground-truth photograph',
        'rgb_to_xyz':M.tolist(),'xyz_to_rgb':invM.tolist(),'primary_scales':scales.tolist(),
        'white_examples':white_samples,'cameras':{}}
outputs={}
for name,response in models.items():
    coef=np.linalg.lstsq(response,target,rcond=None)[0]
    corrected=response@coef
    raw=np.einsum('hwk,kc,k->hwc',radiance,response,weights)
    predicted=raw@coef
    # One scalar exposure per uncorrected sensor, no channel balancing.
    white_raw=np.sum(e[:,None]*response*weights[:,None],axis=0)/normalization
    raw_display=raw/np.max(white_raw)
    residual=np.linalg.norm(corrected-target)/np.linalg.norm(target)
    image_error=float(np.sqrt(np.mean((predicted-truth)**2)))
    # Independent QR coefficients cross-check SVD least squares.
    q,r=np.linalg.qr(response,mode='reduced'); qr=np.linalg.solve(r,q.T@target)
    assert np.max(np.abs(qr-coef))<1e-10
    assert np.max(np.abs(np.einsum('hwk,kc,k->hwc',radiance,corrected,weights)-predicted))<1e-12
    result['cameras'][name]={'M_column':coef.T.tolist(),'spectral_relative_error':float(residual),'scene_linear_rgb_rmse':image_error,'condition_number':float(np.linalg.cond(response))}
    outputs[name]=[truth,raw_display,predicted]
for group,names in [('camera',['Canon 600D','Nikon D90']),('custom',['Narrow synthetic','Broad Luther synthetic'])]:
    fig,axes=plt.subplots(2,2,figsize=(10,8))
    for row,name in enumerate(names):
        curves(axes[row,0],wave,models[name],name+' | raw')
        curves(axes[row,1],wave,models[name]@np.array(result['cameras'][name]['M_column']).T,name+' | corrected')
        for c in range(3): axes[row,1].plot(wave,target[:,c],color='#aaaaaa',lw=.8,zorder=0)
    save(fig,group+'-responses', 'Grey thin curves: target | B/R/G categorical hues + line styles | NEW wavelength LS, 400-700 nm / 10 nm')
    # Two columns (models), three rows (stages): readable labels travel with every image.
    fig,axes=plt.subplots(3,2,figsize=(7.4,11))
    for col,name in enumerate(names):
        for row,(image,stage) in enumerate(zip(outputs[name],['CIE target','Uncorrected sensor','After 3x3 correction'])):
            axes[row,col].imshow(linear_display(.85*image)); axes[row,col].set_axis_off()
            axes[row,col].set_title(name+'\n'+stage,fontsize=11)
    save(fig,group+'-scene','CAVE / Yasuma et al., Fake and Real Food (full field, downsampled display).\nNEW D65 rendering; raw cube not distributed. Sensor data: Jiang et al. / RIT, CC BY-NC-SA 4.0.')
assert result['cameras']['Broad Luther synthetic']['spectral_relative_error']<1e-12
assert result['cameras']['Narrow synthetic']['scene_linear_rgb_rmse']>result['cameras']['Canon 600D']['scene_linear_rgb_rmse']
args.metrics.parent.mkdir(parents=True,exist_ok=True)
args.metrics.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
print(json.dumps(result,ensure_ascii=False,indent=2))
