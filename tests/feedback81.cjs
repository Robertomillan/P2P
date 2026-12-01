const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');const c={assert,console};vm.createContext(c);for(const f of ['tracks','engine3d'])vm.runInContext(fs.readFileSync('dist/'+f+'.js','utf8'),c);
const game=fs.readFileSync('dist/game.js','utf8');vm.runInContext(game.slice(game.indexOf('function gripSignals('),game.indexOf('function resetGripFeedback(')),c);
vm.runInContext(`
const body={pitch:-.03,roll:.025,heave:.02};
function run(hz){const m=Oval3D.createCameraMotion();let p;for(let i=0;i<=hz;i++)p=m.update(body,i/hz,'cockpit',.45,true);return {...p};}
const a=run(30),b=run(120);for(const k of Object.keys(a))assert(Math.abs(a[k]-b[k])<1e-8,'frame independent '+k);assert(a.pitch>0&&a.pitch<.016);assert(a.roll>0&&a.roll<.009);
const m=Oval3D.createCameraMotion();m.update(body,0,'cockpit',1,true);const p=m.update(body,.1,'cockpit',1,true);assert(p.pitch>0);const snapshot={...p};assert.deepEqual({...m.update(body,.1,'cockpit',1,true)},snapshot,'pause');assert.deepEqual({...m.update(body,.2,'cockpit',0,true)},{pitch:0,roll:0,heave:0},'off');m.update(body,.3,'cockpit',1,true);assert.equal(m.update(body,.4,'chase',1,true).pitch,0,'camera change reset');assert.equal(m.update(body,.5,'chase',1,false).pitch,0,'pit disabled');assert.equal(m.update(body,0,'chase',1,true).pitch,0,'restart');
const cold=gripSignals(.6,0,0,0,250),near=gripSignals(.9,0,0,0,250),slide=gripSignals(1.3,0,0,0,250);assert.equal(cold.front,0);assert(near.front>0&&near.front<slide.front);assert.equal(gripSignals(1.5,1,1,1,0).front,0);assert(gripSignals(.7,.5,.5,.7,250).rear>.5);
for(const v of [-1,0,50,300])for(const load of [0,.9,1.5,5]){const s=gripSignals(load,1,1,1,v);assert(Object.values(s).every(v=>Number.isFinite(v)&&v>=0&&v<=1));}
`,c);console.log('PASS camera bounds, 30/120 Hz response, pause/off/reset, progressive grip signals');
