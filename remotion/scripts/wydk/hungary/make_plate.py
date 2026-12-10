# Satellite plate for HungaryTour: NASA Blue Marble shaded relief + bathymetry (GIBS WMS, public domain), lon 12.5..26.5,
# lat 40.5..51.5 at 200 px/deg (hu_sat.jpg, 2x2 WMS tiles), resampled onto the map projection with the grid from
# plate_grid.mjs; no-data areas and the plate border fade into the deep-ocean colour.
# usage: python3 make_plate.py hu_sat.jpg grid.f32 plate.jpg
import sys, numpy as np
from PIL import Image, ImageFilter
Image.MAX_IMAGE_PIXELS = None
SRC, GRID, OUT = sys.argv[1:4]; w, h = 2200, 2640; LON0, LAT0, PPD = 12.5, 51.5, 200
g = np.fromfile(GRID, np.float32).reshape(h, w, 2); lon, lat = g[..., 0], g[..., 1]
src = np.asarray(Image.open(SRC).convert("RGB"), np.float32); SH, SW = src.shape[:2]
x = (lon - LON0) * PPD - .5; y = (LAT0 - lat) * PPD - .5
ok = np.isfinite(x) & (x >= 0) & (x < SW - 1) & (y >= 0) & (y < SH - 1)
x = np.where(ok, x, 0); y = np.where(ok, y, 0); x0 = np.floor(x).astype(int); y0 = np.floor(y).astype(int)
fx = (x - x0)[..., None]; fy = (y - y0)[..., None]
out = src[y0, x0] * (1 - fx) * (1 - fy) + src[y0, x0 + 1] * fx * (1 - fy) + src[y0 + 1, x0] * (1 - fx) * fy + src[y0 + 1, x0 + 1] * fx * fy
deep = np.array([2, 5, 22], np.float32)
a = np.asarray(Image.fromarray((ok * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(40)), np.float32) / 255
a = np.clip((a - .5) * 2, 0, 1)
yy = np.arange(h)[:, None]; xx = np.arange(w)[None, :]
e = np.clip(np.minimum(np.minimum(yy, h - 1 - yy), np.minimum(xx, w - 1 - xx)) / 260, 0, 1); e = e * e * (3 - 2 * e)
a = (a * e)[..., None]
Image.fromarray((out * a + deep * (1 - a)).clip(0, 255).astype(np.uint8)).save(OUT, quality=90)
