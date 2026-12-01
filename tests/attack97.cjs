const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const s=fs.readFileSync('dist/game.js','utf8'),ctx={assert,LENGTH:4000,Oval3D:{curvature:()=>0}};vm.createContext(ctx);
vm.runInContext(s.slice(s.indexOf('function trafficGap('),s.indexOf('// Slipstream'))+s.slice(s.indexOf('function duelAttackStep('),s.indexOf('function planTraffic(')),ctx);
vm.runInContext(`
const c={d:100,x:0,speed:270},self={car:c,d:100,x:0,speed:270},op={car:{id:2},d:180,x:0,speed:250};
assert.equal(duelAttackStep(c,self,[self,op],op,80,.1,true),'prepare');
op.d=140;assert.equal(duelAttackStep(c,self,[self,op],op,40,.1,true),'ready');
c.attackMove={opponent:op.car,lane:.32,time:0};
assert.equal(duelAttackStep(c,self,[self,op],null,Infinity,.1,true),'committed','retain side outside current leader lane');
assert.equal(c.attackMove.lane,.32);assert.equal(c.speed,270,'no speed modification');
op.d=90;assert.equal(duelAttackStep(c,self,[self,op],null,Infinity,.1,true),'cooldown');assert.equal(c.attackRetry,1);
c.attackRetry=0;op.d=110;c.attackMove={opponent:op.car,lane:-.32,time:5.95};
assert.equal(duelAttackStep(c,self,[self,op],null,Infinity,.1,true),'cooldown');assert.equal(c.attackRetry,3);
assert.equal(duelAttackStep(c,self,[self,op],op,10,.1,true),'cooldown');
c.attackMove={opponent:op.car,lane:.32,time:0};assert.equal(duelAttackStep(c,self,[self,op],op,10,.1,false),'off');assert.equal(c.attackMove,null);
c.attackRetry=0;op.car=null;self.d=3990;op.d=20;c.attackMove={opponent:null,lane:.32,time:0};
assert.equal(duelAttackStep(c,self,[self,op],null,Infinity,.1,true),'committed','player across lap seam');
assert.equal(duelAttackStep(c,self,[self],null,Infinity,.1,true),'cooldown','opponent enters pits');
`,ctx);console.log('PASS preparation, launch, commitment, completion, timeout/retry, neutralization, player and lap seam');
