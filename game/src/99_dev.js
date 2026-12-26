// ---------------------------------------------------------------- developer hooks (used by tools/, active with #dev)
const DEV = {
  url(k = 1, buf = fb, w = W, h = H) { const c = document.createElement('canvas'); c.width = w * k; c.height = h * k; const x = c.getContext('2d'), t = document.createElement('canvas'); t.width = w; t.height = h; t.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(buf.buffer.slice(0)), w, h), 0, 0); x.imageSmoothingEnabled = false; x.drawImage(t, 0, 0, w * k, h * k); return c.toDataURL(); },
  sheet(list, cw, chh, cols, k = 2, bg = 0xffb0a080) { // list of [spr, width]
    const w = cw * cols, h = chh * Math.ceil(list.length / cols), b = new Uint32Array(w * h).fill(bg);
    list.forEach(([s, wp], i) => { s.build(); const z = s.size(Math.min(s.mw, Math.round(wp))), x0 = (i % cols) * cw + (cw - z.w >> 1), y0 = (i / cols | 0) * chh + chh - z.h - 2; for (let y = 0; y < z.h; y++) for (let x = 0; x < z.w; x++) { const v = z.d[y * z.w + x], X = x + x0, Y = y + y0; if (v && X >= 0 && X < w && Y >= 0) b[Y * w + X] = s.pint[v]; } }); return DEV.url(k, b, w, h);
  }
};
