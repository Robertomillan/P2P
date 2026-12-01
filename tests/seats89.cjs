const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const c={console};vm.createContext(c);for(const f of ['tracks','engine3d'])vm.runInContext(fs.readFileSync('dist/'+f+'.js','utf8'),c);
for(const id of vm.runInContext('Object.keys(OvalTracks.definitions)',c)){
 const mesh=vm.runInContext(`Oval3D.setTrack(${JSON.stringify(id)});Oval3D.buildTrack()`,c),details=mesh.details;
 const seats=details.materials.filter(r=>r.type===7.1);
 assert(seats.length>0,id+' has textured seats');
 for(const r of seats){assert.equal(r.end-r.begin,12);assert(r.begin>=0&&r.end<=details.data.length/9);}
 assert.equal(details.materials[0].type,7);console.log('PASS seat material ranges:',id,seats.length);
}
