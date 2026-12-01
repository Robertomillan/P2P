const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const c={assert,console};vm.createContext(c);for(const f of ['tracks','engine3d'])vm.runInContext(fs.readFileSync('dist/'+f+'.js','utf8'),c);
vm.runInContext(`
function drive(hz){const r=Oval3D.createRoadRubber(3200);for(let i=0;i<=hz*10;i++)r.visit(0,i/hz*80,-3,288);return r;}
const slow=drive(30),fast=drive(120);for(let i=0;i<slow.values.length;i++)assert(Math.abs(slow.values[i]-fast.values[i])<.00006,'30/120fps consistent');
assert(slow.sample(400,8)>slow.sample(400,15)*10,'Deposits follow actual lateral trajectory');
const r=Oval3D.createRoadRubber(3200);r.visit('p',3190,-3,200);r.visit('p',3210,-3,200);assert(r.sample(0,8)>0,'Continuous lap seam');
let sum=()=>r.values.reduce((a,b)=>a+b,0),before=sum();r.visit('p',3210,-3,200);assert.equal(sum(),before,'Paused distances do not deposit');
r.visit('p',3220,-30,80,false);r.visit('p',3230,-30,80,false);assert.equal(sum(),before,'Pit excluded');
r.visit('s',0,0,0);r.visit('s',20,0,0);assert.equal(sum(),before,'Stopped cars excluded');
r.visit('g',0,25,200);r.visit('g',30,25,200);assert.equal(sum(),before,'Grass excluded');
r.visit('t',0,0,200);r.visit('t',1000,0,200);assert.equal(sum(),before,'Teleports excluded');
for(let lap=0;lap<200;lap++)for(let d=0;d<=3200;d+=8)r.visit('traffic',lap*3200+d,-3,288);assert(Math.max(...r.values)<=.220001,'Darkening capped');
r.reset();assert.equal(sum(),0,'Race restart clears deposits');
for(const id of Object.keys(OvalTracks.definitions)){
 Oval3D.setTrack(id);const mesh=Oval3D.buildTrack(),len=OvalTracks.definitions[id].length,urban=OvalTracks.definitions[id].urban;
 const rr=Oval3D.createRoadRubber(len,d=>urban?OvalTracks.boundary(d):18);rr.values.fill(.2);
 for(const p of mesh.pavement){assert.equal(p.data.length,972);Oval3D.shadeRubberPatch(p,rr);for(let i=0;i<p.data.length;i++)assert(Math.abs(p.data[i]-p.base[i]*(i%9>=6?.8:1))<.00001,'Only asphalt RGB changes');}
 assert(mesh.pavement.length>100,id);console.log('PASS asphalt geometry and colour isolation:',id);
}
console.log('PASS: FPS, trajectory, lap seam, pause, pit, grass, teleports, cap and restart');
`,c);
