// Sensacao de velocidade: campo de visao, desfoque e vento crescem com a velocidade, sem saltos.
const fs=require('fs'),assert=require('assert');
const {speedFeel}=new Function(fs.readFileSync('dist/tracks.js','utf8')+';'+fs.readFileSync('dist/engine3d.js','utf8')+';return Oval3D;')();
const z=speedFeel(0);assert.deepStrictEqual([z.fov,z.blur,z.wind],[0,0,0]);
assert.deepStrictEqual(speedFeel(-50),z);
const top=speedFeel(340);assert(Math.abs(top.fov-9)<1e-9&&Math.abs(top.blur-.55)<1e-9&&top.wind===1);
assert.deepStrictEqual(speedFeel(900),top);
let p=speedFeel(0);for(let v=1;v<=340;v++){const c=speedFeel(v);assert(c.fov>=p.fov&&c.blur>=p.blur&&c.wind>=p.wind,'cai em '+v);assert(c.fov-p.fov<.2,'salto em '+v);p=c;}
assert(speedFeel(150).fov>1&&speedFeel(150).blur>.05,'a 150 km/h ja precisa aparecer');
console.log('PASS speed-feel');
