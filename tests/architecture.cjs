const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),cp=require('node:child_process');
function model(source){const c={console};vm.createContext(c);vm.runInContext(fs.readFileSync('dist/tracks.js','utf8')+fs.readFileSync('dist/indy-model.js','utf8')+source,c);return c}
const old=model(cp.execFileSync('git',['show','5c5779661708c0eb0a85a3978a15ee8271c45a65:dist/engine3d.js'],{encoding:'utf8'})),next=model(fs.readFileSync('dist/engine3d.js','utf8'));
for(const id of ['indianapolis','daytona','pocono','milwaukee']){
 const count=c=>vm.runInContext(`Oval3D.setTrack('${id}');{const m=Oval3D.buildTrack();m.data.length+m.details.data.length+m.shadows.data.length}`,c);
 const before=count(old),after=count(next);assert(after<before*1.5,`${id} geometry grew excessively`);console.log(id+': '+(after/before).toFixed(2)+'x previous geometry');
}
vm.runInContext(`if(OvalTracks.architecture('milwaukee').rows>=OvalTracks.architecture('daytona').rows)throw Error('Missing height contrast');`,next);
// Exercise actual light-mode projection with finite coordinates on all four circuits.
const ctx=new Proxy({},{get:()=>()=>{}});Object.assign(next,{ctx,assert,Math,W:960,H:600,camera:'cockpit',distance:0,x:0,cars:[],selectedTrack:'indianapolis',LENGTH:3200,curve:()=>0,trackPosition:d=>((d%next.LENGTH)+next.LENGTH)%next.LENGTH,pitLayout:()=>vm.runInContext(`OvalTracks.pit('${next.selectedTrack}')`,next)});
vm.runInContext(fs.readFileSync('dist/render.js','utf8'),next);
vm.runInContext(`polygon=points=>assert(points.flat().every(Number.isFinite));rect=(...v)=>assert(v.slice(0,4).every(Number.isFinite));line=(...v)=>assert(v.slice(0,4).every(Number.isFinite));`,next);
for(const id of ['indianapolis','daytona','pocono','milwaukee']){next.selectedTrack=id;next.LENGTH=vm.runInContext(`OvalTracks.definitions['${id}'].length`,next);for(const d of [0,200,900]){next.distance=d;vm.runInContext('prepareRoad();scenery();track();',next)}}
console.log('PASS: differentiated architecture, bounded mesh size and finite light-mode geometry');
