const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const c={assert,console};vm.createContext(c);for(const f of ['tracks','engine3d'])vm.runInContext(fs.readFileSync('dist/'+f+'.js','utf8'),c);
vm.runInContext(`
Oval3D.setTrack('portazur');
const start=OvalTracks.startLine();assert.equal(OvalTracks.elevation(1280),36);
for(const d of [0,220,700,1920,2100,2300,2700,3799,3800,-1])assert.equal(OvalTracks.elevation(d),0);
assert(OvalTracks.slopeAcceleration(1000-start)<0);assert(OvalTracks.slopeAcceleration(1600-start)>0);
const mesh=Oval3D.buildTrack();
for(const patch of mesh.pavement)for(let i=0;i<patch.data.length;i+=9){assert(Number.isFinite(patch.data[i+1]));assert(Math.abs(Math.hypot(...patch.data.slice(i+3,i+6))-1)<.00001);}
const body=Oval3D.createBodyMotion();
for(let raw=0;raw<3800;raw+=2){
 const d=raw-start,p=Oval3D.point(d),mat=Oval3D.carTransform(p);
 assert(Math.abs(p[6])<.11);assert(Math.abs(OvalTracks.elevation(raw+.01)-OvalTracks.elevation(raw-.01))<.003);
 for(const yaw of [0,.7,1.8]){const M=Oval3D.carTransform(p,yaw);for(let j=0;j<3;j++)assert(Math.abs(Math.hypot(...M.slice(j*4,j*4+3))-1)<1e-6);}
 assert(Math.abs(mat[9]/Math.hypot(mat[8],mat[10])-p[6])<1e-6);
 for(const [x,z] of [[-1.08,1.42],[1.08,1.42],[-1.08,-1.34],[1.08,-1.34]]){
  const y=mat[13]+mat[1]*x+mat[9]*z,ground=Oval3D.point(d+z,x)[1];assert(Math.abs(y-ground)<.04,'Car remains on hill');
 }
 const b=body.update(d,180,0,raw/100);assert(Math.abs(b.pitch)<.036);assert(Math.abs(b.heave)<.05,'Hill must not become suspension displacement');
}
for(const id of Object.keys(OvalTracks.definitions).filter(id=>!OvalTracks.definitions[id].hill)){Oval3D.setTrack(id);for(let d=0;d<1000;d+=100){assert.equal(OvalTracks.elevation(d),0);assert(Math.abs(OvalTracks.slopeAcceleration(d))===0);}}
console.log('PASS: hill height/grade/seam, flat pits and harbour, uphill/downhill force, pavement normals, vehicle orientation and tyre contact, suspension and unchanged other tracks');
`,c);
