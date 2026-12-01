const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const c={assert,console};vm.createContext(c);vm.runInContext(fs.readFileSync('dist/tracks.js','utf8'),c);vm.runInContext(fs.readFileSync('dist/engine3d.js','utf8'),c);
vm.runInContext(`
Oval3D.setTrack('indianapolis');
function run(hz){const m=Oval3D.createBodyMotion();let p;for(let i=0;i<=hz;i++)p=m.update(0,100+36*i/hz,0,i/hz);return {...p};}
const slow=run(30),fast=run(120);assert(slow.pitch<0,'Acceleration lifts nose');assert(Math.abs(slow.pitch-fast.pitch)<.0002,'Response independent of render rate');
const m=Oval3D.createBodyMotion();m.update(0,220,0,0);let p;for(let i=1;i<=60;i++)p=m.update(0,220-60*i/60,0,i/60);assert(p.pitch>0,'Braking dips nose');
const frozen={...p};assert.deepEqual({...m.update(0,160,0,1)},frozen,'Pause freezes suspension');assert.deepEqual({...m.update(0,0,0,1.1,true)},{pitch:0,roll:0,heave:0},'Service resets motion');
assert.deepEqual({...m.update(0,200,0,0)},{pitch:0,roll:0,heave:0},'Restart clears old velocity');
Oval3D.setTrack('daytona');for(let i=0;i<1200;i++){p=m.update(i*3,350,Math.sin(i/60),i/120);assert(Object.values(p).every(Number.isFinite));assert(Math.abs(p.pitch)<.036);assert(Math.abs(p.roll)<.026);assert(Math.abs(p.heave)<.007);}
for(let i=1200;i<1560;i++)p=m.update(3600,0,0,i/120);const resting={...p};for(let i=1560;i<1680;i++)p=m.update(3600,0,0,i/120);assert(Object.keys(resting).every(k=>Math.abs(resting[k]-p[k])<.00001),'Stopped car settles on its four road contacts');
`,c);console.log('PASS: acceleration/braking direction, 30/120 Hz response, pause, service, restart, limits and settling');
