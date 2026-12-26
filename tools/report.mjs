// node tools/report.mjs steady|cosmic|intro LOG...    (tools/live.sh output)
// DRIVE/TAPE count fresh draws against wall time. SDL may present repeated frames.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const [mode, ...files] = process.argv.slice(2);
const scenarios = {steady:[1,2,3,4,5,6,7,8], cosmic:[8], intro:[1,2]};
const expected = scenarios[mode];
assert(Array.isArray(expected) && files.length, 'usage: node tools/report.mjs steady|cosmic|intro LOG...');
const marker = mode === 'intro' ? 'TAPE' : 'DRIVE';
const fmt = n => n.toFixed(2);
for (const file of files) {
  const parts = fs.readFileSync(file, 'utf8').split('END_BENCH');
  assert.equal(parts.length, 2, file+' requires exactly one completed benchmark');
  const log = parts[0];
  const windows = [...log.matchAll(/upload ([\d.]+) ms \((\d+)\), rendered ([\d.]+)\/s p95 ([\d.]+) ms/g)];
  assert(windows.length, file+' missing rendered frame statistics');
  const samples = [...log.matchAll(/(DRIVE|TAPE) (\d+) (\d+) ([\d.]+) ([\d.]+) (\w+)(?: (\d+))?/g)];
  assert.deepEqual(samples.map(m=>Number(m[2])),expected,file+' incomplete or wrong scenario');
  let ms=0, draws=0;
  const rates=[];
  for(const [,type,id,n,time,rate,state,stage] of samples) {
    assert.equal(type,marker);
    assert.equal(state,'race');
    if(type==='DRIVE') assert.equal(stage,id,'unexpected world');
    const duration = Number(time), count = Number(n);
    const target = mode==='cosmic' ? 50000 : mode==='intro' ? 4000 : 6000;
    assert(count > 0 && duration >= target*.9, 'invalid measurement');
    assert(Math.abs(1000*count/duration-Number(rate)) < .01, 'reported and measured rates differ');
    draws+=count; ms+=duration;
    rates.push(fmt(1000*count/duration));
  }
  const low=Math.min(...windows.map(m=>Number(m[3])));
  const high=Math.max(...windows.map(m=>Number(m[4])));
  const uploads=windows.reduce((sum,m)=>sum+Number(m[2]),0);
  const mean=windows.reduce((sum,m)=>sum+m[1]*m[2],0)/uploads;
  assert(uploads>0 && [low,high,mean].every(Number.isFinite));
  console.log(file, marker, rates.join(' '));
  console.log(draws+' images en '+fmt(ms/1000)+' s, '+fmt(1000*draws/ms)+' i/s');
  console.log(windows.length+' fenêtres avec transitions, minimum '+fmt(low)+' i/s, p95 maximal '+fmt(high)+' ms, transfert moyen '+fmt(mean)+' ms');
}
