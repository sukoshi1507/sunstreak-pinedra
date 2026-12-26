// Rasterize the dashboard only. The car, sky and road are drawn in-game.
// Each frame is a list of (run length, pixel) pairs with zero for transparent.
import vm from 'node:vm';
import {deflateSync} from 'node:zlib';
export function deck(files,hd) {
  const src = files['00_util'] + '\n' + files['01_font'].split('const F2 =')[0] +
    '\n' + files['11_intro'].split('// Pull back')[0];
  const render = vm.runInNewContext(src + (hd ?
    '\nHD=1;K=1.8;W=640;H=360;N=W*H;CX=320;fb=new Uint32Array(N);' : '') +
    '\nf=>{fb.fill(0);drawDeck(f);return fb}');
  const data = Array(102).fill(0);
  for(let f=0;f<=100;f++) {
    data[f]=data.length;
    const pixels=render(f);
    for(let i=0,j;i<pixels.length;i=j) {
      j=i+1;
      while(j<pixels.length && pixels[j]===pixels[i]) j++;
      data.push(j-i,pixels[i]);
    }
  }
  data[101]=data.length;
  const raw=Buffer.alloc(data.length*4);
  data.forEach((v,i)=>raw.writeUInt32LE(v,4*i));
  return 'nat.deckLoad("'+deflateSync(raw,{level:9}).toString('hex')+'",'+raw.length+');';
}
