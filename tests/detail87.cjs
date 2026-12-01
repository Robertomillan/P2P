const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const e=fs.readFileSync('dist/engine3d.js','utf8'),c={assert,console};vm.createContext(c);
vm.runInContext(e.slice(e.indexOf(' const norm='),e.indexOf(' function makeCar('))+fs.readFileSync('dist/indy-model.js','utf8')+fs.readFileSync('dist/reference-car.js','utf8'),c);
vm.runInContext(`
for(const [detail,budget] of [[1,36000],[.3,8000],[.16,3500],[.1,3000]]){
 const m=buildReferenceCar(Mesh,'#e5e9e6',detail,CAR_LAYOUTS.r01);assert((m.data.length+m.glass.data.length)/27<budget,'LOD budget');
 for(const w of m.wheels){assert(w.end>w.begin);assert(w.end<=m.data.length/9);}
 const axleCounts=m.wheels.map(w=>w.end-w.begin);assert.equal(axleCounts[0],axleCounts[1]);assert.equal(axleCounts[2],axleCounts[3]);
 if(detail>=.3)for(const w of m.wheels){assert(m.materials.some(r=>r.type===5&&r.begin>=w.begin&&r.end<=w.end),'Centre lock remains within wheel rotation tag');}
 for(const r of m.materials){assert(r.begin>=0&&r.end<=m.data.length/9&&r.end>=r.begin);}
}
`,c);console.log('PASS detail87: polygon budgets, symmetric wheels, rotating centre locks and valid material ranges');
