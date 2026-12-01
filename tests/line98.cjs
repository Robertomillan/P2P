const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const s=fs.readFileSync('dist/game.js','utf8'),ctx={assert,Oval3D:{curvature:()=>.01},aiCornerLimit:()=>180};vm.createContext(ctx);
vm.runInContext(s.slice(s.indexOf('function insideLineFactor('),s.indexOf('// Damaged/worn cars')),ctx);
vm.runInContext(`
assert.equal(insideLineFactor(0,.8),1);
assert.equal(insideLineFactor(.01,-.6),1);
assert.equal(insideLineFactor(-.01,.6),1);
assert.equal(insideLineFactor(.01,.6),insideLineFactor(-.01,-.6));
assert(insideLineFactor(.01,.8)<insideLineFactor(.01,.3));
assert(insideLineFactor(.1,10)>=Math.sqrt(.78));
const condition={thermal:1,braking:12};
const inner=aiLineLimit({d:0,x:.6},300,100,condition),outer=aiLineLimit({d:0,x:-.6},300,100,condition);
assert(inner<180);assert.equal(outer,300);
assert.equal(aiLineLimit({d:0,x:-.6,trafficTarget:.6},300,100,condition),outer,'actual lane only');
assert(aiLineLimit({d:0,x:.6},300,100,{thermal:.8,braking:8})<inner);
Oval3D.curvature=d=>d>=45?.01:0;
const approach=aiLineLimit({d:0,x:.6},300,100,condition);assert(approach>inner&&approach<300);
Oval3D.curvature=()=>0;assert.equal(aiLineLimit({d:0,x:.6},300,100,condition),300);
`,ctx);console.log('PASS symmetry, inside penalty, unchanged outside/straight, actual position, condition and anticipatory braking');
