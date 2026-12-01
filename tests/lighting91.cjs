const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const c={console};vm.createContext(c);for(const f of ['tracks','engine3d'])vm.runInContext(fs.readFileSync('dist/'+f+'.js','utf8'),c);
for(const id of vm.runInContext('Object.keys(OvalTracks.definitions)',c)){
 vm.runInContext(`Oval3D.setTrack(${JSON.stringify(id)})`,c);
 for(const time of ['day','dusk','night'])for(const wet of [false,true]){
  vm.runInContext(`Oval3D.setAtmosphere('${time}',${wet})`,c);
  for(const d of [0,300,1000,2500]){
   const a=vm.runInContext(`Oval3D.projectedCarShadow(${d},.4,0)`,c);
   const b=vm.runInContext(`Oval3D.projectedCarShadow(${d},.4,1.2)`,c);
   assert([a.x,a.z,a.opacity,b.x,b.z].every(Number.isFinite));assert(Math.hypot(a.x,a.z)<3);
   assert(Math.abs(b.x*Math.cos(1.2)+b.z*Math.sin(1.2)-a.x)<1e-8);
   assert(Math.abs(b.z*Math.cos(1.2)-b.x*Math.sin(1.2)-a.z)<1e-8);
   assert(a.opacity>0&&a.opacity<=.24);if(wet)assert(a.opacity<.1);
  }
 }
 console.log('PASS world-aligned shadow, yaw, weather:',id);
}
