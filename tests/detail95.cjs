const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const e=fs.readFileSync('dist/engine3d.js','utf8'),c={console};vm.createContext(c);
vm.runInContext(e.slice(e.indexOf(' const norm='),e.indexOf(' function makeCar('))+fs.readFileSync('dist/indy-model.js','utf8')+fs.readFileSync('dist/reference-car.js','utf8'),c);
const m=vm.runInContext('buildReferenceCar(Mesh)',c);
for(const w of m.wheels){const rings=m.materials.filter(r=>r.type===3.4&&r.begin>=w.begin&&r.end<=w.end);assert.equal(rings.length,2);for(const r of rings)for(let i=r.begin;i<r.end;i++){assert(m.data[i*9+3]*Math.sign(w.x)>.8,'outward sidewall normal');}}
const t={console};vm.createContext(t);for(const f of ['tracks','engine3d'])vm.runInContext(fs.readFileSync('dist/'+f+'.js','utf8'),t);
for(const id of ['portazur','indianapolis']){const mesh=vm.runInContext(`Oval3D.setTrack('${id}');Oval3D.buildTrack()`,t);assert(mesh.data.every(Number.isFinite));}
console.log('PASS outward wheel beads within animation ranges; finite urban/oval meshes');
