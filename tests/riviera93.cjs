const fs=require('fs'),vm=require('vm'),assert=require('assert');const c={};vm.createContext(c);for(const f of ['tracks','engine3d'])vm.runInContext(fs.readFileSync('dist/'+f+'.js','utf8'),c);const m=vm.runInContext("Oval3D.setTrack('portazur');Oval3D.buildTrack()",c);
assert(m.data.every(Number.isFinite));assert.equal(new Set(m.riviera.map(b=>b.style)).size,3);assert(m.data.length/27<180000);
for(const b of m.riviera){assert(b.elevation>=0&&b.elevation<=36.1);assert(b.end>b.begin);for(let i=b.begin*9;i<b.end*9;i+=9){assert(m.data[i+1]>=-.001);assert(m.data[i+1]<=b.elevation+b.height+4);}}
for(const r of m.materials)assert(r.begin>=0&&r.end<=m.data.length/9);
console.log('PASS:',m.riviera.length,'buildings; 3 styles; foundations, finite geometry, materials and budget;',m.data.length/27,'triangles');
