const fs=require('fs'),vm=require('vm'),assert=require('assert');const c={console,window:{}};vm.createContext(c);vm.runInContext(fs.readFileSync('dist/tracks.js','utf8')+fs.readFileSync('dist/engine3d.js','utf8'),c);
const run=s=>vm.runInContext(s,c);run("Oval3D.setTrack('indianapolis')");
for(let d=-100;d<6500;d+=.7){const h=run(`OvalTracks.surfaceHeight(${d},0)`);assert(h>=0&&h<.05);assert(Math.abs(h-run(`OvalTracks.surfaceHeight(${d+3200},0)`))<1e-9);assert.equal(run(`OvalTracks.surfaceHeight(${d},-25)`),0);}
assert(Math.abs(run('OvalTracks.surfaceHeight(3199.999,0)-OvalTracks.surfaceHeight(.001,0)'))<1e-6);
// Every midpoint agrees with the rendered eight-metre pavement interpolation.
for(let d=0;d<3200;d+=8)assert(Math.abs(run(`OvalTracks.surfaceHeight(${d+4})-(OvalTracks.trackPoint(${d})[1]+OvalTracks.trackPoint(${d+8})[1])/2`))<1e-9);
function drive(fps){return run(`(()=>{const m=Oval3D.createBodyMotion();let p;for(let i=0;i<=${fps*4};i++)p=m.update(20+i/${fps}*80,288,0,i/${fps},false,0);return {...p};})()`);}
const a=drive(30),b=drive(120);for(const k of ['pitch','roll','heave'])assert(Math.abs(a[k]-b[k])<.003,`${k} frame dependence`);
run("Oval3D.setTrack('daytona')");assert.equal(run('OvalTracks.surfaceHeight(400)'),0);
// Test sound event scheduling without an AudioContext/device.
vm.runInContext(fs.readFileSync('dist/audio.js','utf8'),c);
const result=run(`(()=>{Oval3D.setTrack('indianapolis');let hits=0;const param={setTargetAtTime(){},cancelScheduledValues(){},setValueAtTime(){hits++}};const a=Object.create(RaceAudio.prototype);a.context={currentTime:1};a.roadGain={gain:param};a.roadFilter={frequency:param};a.jointGain={gain:param};a.surface(30,0,200,true);a.surface(40,0,200,true);a.surface(40,0,0,false);a.surface(40,0,200,true);return hits;})()`);assert.equal(result,1,'One joint hit, no resume or stopped hit');
console.log('PASS contact78: relief bounds, lap seam, mesh agreement, pit exclusion, frame rates, audio crossing and pause');
