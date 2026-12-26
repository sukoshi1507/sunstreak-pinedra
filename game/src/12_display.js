// ---------------------------------------------------------------- display: 320x200 on a 4:3 tube, or 640x360 on a wide one
// CRT on: a multi-pass shader (beam scanlines, aperture grille, halation, curvature). CRT off: whole-number pixel blocks.
const cv = document.getElementById('screen'); const CRT = (() => {
  const gl = cv.getContext('webgl', { alpha: false, antialias: false, depth: false, preserveDrawingBuffer: false }); if (!gl) return null;
  const VS = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  const mk = f => { const s = (t, c) => { const o = gl.createShader(t); gl.shaderSource(o, c); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw gl.getShaderInfoLog(o); return o; }, p = gl.createProgram(); gl.attachShader(p, s(gl.VERTEX_SHADER, VS)); gl.attachShader(p, s(gl.FRAGMENT_SHADER, 'precision highp float;varying vec2 v;uniform sampler2D t,b;uniform vec2 d,o,r;uniform float k;' + f)); gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); const u = {}; for (const n of ['t', 'b', 'd', 'o', 'k', 'r']) u[n] = gl.getUniformLocation(p, n); return { p, u }; };
  const copy = mk('void main(){gl_FragColor=texture2D(t,vec2(v.x,1.-v.y));}');
  const blur = mk('void main(){vec3 c=vec3(0.);float w=0.;for(int i=-7;i<=7;i++){float f=float(i);float g=exp(-f*f/18.);vec2 q=v+d*f;if(k>.5)q.y=1.-q.y;vec3 s=texture2D(t,q).rgb;if(k>.5)s*=s;c+=s*g;w+=g;}gl_FragColor=vec4(c/w,1.);}');
  const crt = mk(`
  vec3 px(float x,float y){ if(y<0.||y>r.y-.5) return vec3(0.); vec3 c=texture2D(t,vec2(x/r.x,(y+.5)/r.y)).rgb; return pow(c,vec3(2.35)); }
  vec3 line(float x,float y){ float c=floor(x-.5)+.5,f=x-c; vec4 w=exp(-3.1*vec4((f+1.)*(f+1.),f*f,(1.-f)*(1.-f),(2.-f)*(2.-f))); w/=dot(w,vec4(1.)); return px(c-1.,y)*w.x+px(c,y)*w.y+px(c+1.,y)*w.z+px(c+2.,y)*w.w; }
  void main(){
    vec2 q=v*2.-1.; q*=1.+vec2(q.y*q.y*.018,q.x*q.x*.026); q*=1.004; vec2 e=1.-abs(q);
    vec2 cr=max(abs(q)-vec2(1.-.045,1.-.06),0.)/vec2(.045,.06); float edge=(1.-smoothstep(.86,1.,length(cr)))*step(0.,e.x)*step(0.,e.y);
    vec2 uv=q*.5+.5; uv.y=1.-uv.y; float X=uv.x*r.x, Y=uv.y*r.y-.5, y0=floor(Y), f=Y-y0, sc=o.y/r.y;
    vec3 a=line(X,y0), b1=line(X,y0+1.);
    // the beam widens as it gets brighter, as on a real tube
    vec3 sa=mix(vec3(.27),vec3(.46),pow(a,vec3(.42))), sb=mix(vec3(.27),vec3(.46),pow(b1,vec3(.42)));
    vec3 c=a*exp(-.5*f*f/(sa*sa))*.40/sa+b1*exp(-.5*(1.-f)*(1.-f)/(sb*sb))*.40/sb;
    vec3 flat_=mix(a,b1,smoothstep(.35,.65,f)); c=mix(flat_,c*1.32,smoothstep(2.,3.5,sc));
    // aperture grille: RGB phosphor stripes locked to physical pixels
    float ms=max(1.,floor(o.x/1500.)); float m=mod(floor(gl_FragCoord.x/ms),3.); vec3 g=m<.5?vec3(1.,.0,.0):m<1.5?vec3(0.,1.,0.):vec3(0.,0.,1.);
    vec3 mask=mix(vec3(.66),vec3(1.62),g); c*=mix(vec3(1.),mask,smoothstep(2.5,4.,sc)*.78);
    vec3 h=texture2D(b,vec2(uv.x,1.-uv.y)).rgb; c+=h*vec3(.115,.10,.12); c=c*1.13+h*h*.10;
    c*=1.-.24*dot(q*q,q*q)*.5; vec3 z=pow(clamp(c,0.,1.),vec3(1./2.2));
    // faint reflection of the picture in the bezel
    vec3 bz=vec3(0.); if(edge<1.){ vec2 rf=clamp(uv,.02,.98); bz=sqrt(texture2D(b,vec2(rf.x,1.-rf.y)).rgb)*.16*exp(-length(max(abs(q)-.985,0.))*26.); }
    gl_FragColor=vec4(mix(bz,z,edge),1.); }`);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const tex = (f) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, f], [gl.TEXTURE_MAG_FILTER, f], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); return t; }, src = tex(gl.NEAREST), A = tex(gl.LINEAR), B = tex(gl.LINEAR), fr = [A, B].map(t => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return f; }), size = () => { for (const t of [src, A, B]) { gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); } u8 = new Uint8Array(fb.buffer); }; let u8 = new Uint8Array(fb.buffer);
  const pass = (pr, fbo, w, h, t, d, k, b) => { gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, w, h); gl.useProgram(pr.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(pr.u.t, 0); if (b) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, b); gl.uniform1i(pr.u.b, 1); } if (pr.u.d) gl.uniform2f(pr.u.d, d[0], d[1]); if (pr.u.o) gl.uniform2f(pr.u.o, w, h); if (pr.u.k) gl.uniform1f(pr.u.k, k); if (pr.u.r) gl.uniform2f(pr.u.r, W, H); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  return { mode: size, show(on) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, src); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, u8); if (!on) return pass(copy, null, cv.width, cv.height, src, [0, 0], 0); pass(blur, fr[0], W, H, src, [1 / W, 0], 1); pass(blur, fr[1], W, H, A, [0, 1 / H], 0); pass(crt, null, cv.width, cv.height, src, [0, 0], 0, B); } };
})();
const flat2d = CRT ? null : cv.getContext('2d');
function layout() {
  const dpr = window.devicePixelRatio || 1, w = Math.max(1, Math.round(innerWidth * dpr)), h = Math.max(1, Math.round(innerHeight * dpr)); let cw, ch;
  if (store.d.crt && CRT) { const a = HD ? 16 / 9 : 4 / 3; ch = Math.min(h, Math.floor(w / a)); cw = Math.round(ch * a); }
  else if (HD) { const n = Math.max(1, Math.floor(Math.min(w / W, h / H))); cw = n * W; ch = n * H; } // square pixels, whole multiples
  else { let best = -1, bx = 1, by = 1; for (let x = 1; x * W <= w; x++) for (let y = x; y <= x * 1.5 && y * H <= h; y++) { const s = x * y * Math.exp(-7 * Math.abs(Math.log(y / x / 1.2))); if (s > best) { best = s; bx = x; by = y; } } cw = bx * W; ch = by * H; }
  // A small phone can be narrower than the HD grid with the CRT disabled.
  if (cw > w || ch > h) {
    const fit = Math.min(w / cw, h / ch);
    cw = Math.max(1, Math.floor(cw * fit)); ch = Math.max(1, Math.floor(ch * fit));
  }
  if (flat2d) { cv.width = W; cv.height = H; } else { cv.width = cw; cv.height = ch; } Object.assign(cv.style, { width: cw / dpr + 'px', height: ch / dpr + 'px', left: Math.floor((w - cw) / 2) / dpr + 'px', top: Math.floor((h - ch) / 2) / dpr + 'px' });
}
function present() { if (CRT) CRT.show(store.d.crt); else flat2d.putImageData(new ImageData(new Uint8ClampedArray(fb.buffer), W, H), 0, 0); }

// Menu hit boxes follow the actual canvas, including letterboxing and device scaling.
// Gameplay still accepts steering in the side margins on wide phones.
function screenTouch(e) {
  e.preventDefault();
  const box = cv.getBoundingClientRect();
  const point = t => [(t.clientX - box.left) / box.width, (t.clientY - box.top) / box.height];
  touch.on = touch.l = touch.r = touch.b = touch.g = 0;
  const driving = G.state === 'ready' || G.state === 'race' || G.state === 'flight';
  if (driving) for (const t of e.touches) {
    const [x, y] = point(t);
    if (y < 0 || y > 1 || (y < .13 && x > .38 && x < .62)) continue;
    touch.on = 1;
    if (x < .3) touch.l = 1;
    if (x > .7) touch.r = 1;
    if (G.state === 'flight') {
      if (y < .4) touch.g = 1;
      if (y > .65) touch.b = 1;
    } else if (x >= .3 && x <= .7 && y > .6) touch.b = 1;
  }
  if (e.type !== 'touchstart') return;
  audio.start();
  const [x, y] = point(e.changedTouches[0]);
  if (x < 0 || x > 1 || y < 0 || y > 1) return;
  if (driving) {
    if (y < .13 && x > .38 && x < .62) press.pause = 1;
    else if (G.tape && x > .8 && y < .18) press.ok = 1;
    return;
  }
  const row = y * 200;
  const direction = x < .39 ? 'l' : x > .61 ? 'r' : 'ok';
  if (G.state === 'title' && !G.page) {
    if (row < 89 || row > 180) return;
    G.menu = tourOrder[clamp(Math.floor((row - 89) / 11), 0, 7)];
    press[direction] = 1;
  } else if (G.state === 'routeMap') {
    press[row>=160 ? (x>.55?'esc':'ok') : direction]=1;
  } else if (G.state === 'interlude') {
    G.interlude.skip=false;
    press[G.interlude.done || x < .5 ? 'ok' : 'esc']=1;
  } else if (G.state === 'pause') {
    if (row < 104 || row > 146) return;
    G.menu = clamp(Math.floor((row - 104) / 14), 0, 2);
    press.ok = 1;
  } else if (G.state === 'result' || G.state === 'bonusResult') {
    if (row >= 151) press[x > .5 ? 'esc' : 'ok'] = 1;
    else press[direction] = 1;
  } else if (G.state === 'entry') {
    press[x < .3 ? 'd' : x > .7 ? 'u' : 'ok'] = 1;
  } else press.ok = 1;
}
