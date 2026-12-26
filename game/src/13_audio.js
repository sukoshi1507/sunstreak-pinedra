// ---------------------------------------------------------------- audio glue
const audio = (() => {
  let ctx = null, post = null; const q = [], cache = {}; let cur = null, engT = 0; const send = m => post ? post(m) : q.length < 60 && q.push(m);
  const decode = s => { const b = atob(s), o = new Float32Array(b.length * 2), IX = [-1, -1, -1, -1, 2, 4, 6, 8]; const ST = [7]; while (ST.length < 89) { const l = ST[ST.length - 1]; ST.push(Math.max(l + 1, Math.floor(l * 1.1))); } ST[88] = 32767; let p = 0, i = 0; for (let k = 0; k < o.length; k++) { const c = b.charCodeAt(k >> 1) >> (k & 1 ? 4 : 0) & 15, st = ST[i]; let d = st >> 3; if (c & 4) d += st; if (c & 2) d += st >> 1; if (c & 1) d += st >> 2; p = clamp(c & 8 ? p - d : p + d, -32768, 32767); i = clamp(i + IX[c & 7], 0, 88); o[k] = p / 32768; } return o; };
  const vols = () => send({ mus: Math.pow(store.d.mus / 10, 1.4) * 1.05, vol: Math.pow(store.d.sfx / 10, 1.3) * .95 });
  return {
    async start() {
      if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; } const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; try { ctx = new AC({ sampleRate: 32000, latencyHint: 'interactive' }); } catch (e) { ctx = new AC(); } ctx.resume();
      const src = SynthCore.toString(); try { const js = `${src};registerProcessor('fm',class extends AudioWorkletProcessor{constructor(){super();this.s=SynthCore(sampleRate);this.port.onmessage=e=>this.s.msg(e.data)}process(i,o){const c=o[0];this.s.render(c[0],c[1]||new Float32Array(c[0].length));return true}})`; try { await ctx.audioWorklet.addModule('data:text/javascript;base64,' + btoa(unescape(encodeURIComponent(js)))); } catch (e) { await ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([js], { type: 'text/javascript' }))); } const n = new AudioWorkletNode(ctx, 'fm', { numberOfInputs: 0, outputChannelCount: [2] }); n.connect(ctx.destination); post = m => n.port.postMessage(m); }
      catch (e) { const s = SynthCore(ctx.sampleRate), n = ctx.createScriptProcessor(2048, 0, 2); n.onaudioprocess = e => s.render(e.outputBuffer.getChannelData(0), e.outputBuffer.getChannelData(1)); n.connect(ctx.destination); this.keep = n; post = m => s.msg(m); }
      const pcm = {}; for (const k in VOICE) pcm[k] = decode(VOICE[k]); post({ pcm }); vols(); while (q.length) post(q.shift());
    },
    tape() { cur = 's0'; send({ tape: cache.s0 || (cache.s0 = compile(SONGS.s0)) }); },
    cueTape(skip) { if (skip) send({ skip: true }); },
    holdTape(hold) { send({ hold }); },
    song(k) { const id = typeof k === 'number' ? 's' + k : k; if (id === cur) return; cur = id; send({ song: id ? cache[id] || (cache[id] = compile(SONGS[id])) : null }); }, fade(v) { send({ fade: v }); }, sfx(n, a) { if (!G.demo || G.state === 'title' && /move|sel|coin/.test(n)) send({ sfx: n, arg: a }); }, voice(n, w = 0) { send({ say: n, wait: w }); }, vols,
    engine(on) { if (++engT % 2) return; send({ eng: { on: on ? 1 : 0, rpm: Pl.rpm, v: Pl.v / VMAX, gas: Pl.gas ? 1 : 0, skid: Pl.skid, off: Pl.off ? 1 : 0, tun: V.tunnel ? 1 : 0 } }); }, suspend(b) { if (ctx) b ? ctx.suspend() : ctx.resume(); }, get ctx() { return ctx; }
  };
})();
