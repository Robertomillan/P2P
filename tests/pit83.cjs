const fs=require('fs'),vm=require('vm'),assert=require('assert');
const node=()=>({appendChild(){},value:'medium',style:{},classList:{add(){},remove(){},toggle(){}},addEventListener(){},setAttribute(){},getContext(){return{};}}),nodes={};
const c={assert,console,Math,performance:{now:()=>0},document:{createElement:node,getElementById:id=>nodes[id]??=node(),querySelector:node,querySelectorAll:()=>[],addEventListener(){},documentElement:{}},window:{matchMedia:()=>({matches:false,addEventListener(){}}),addEventListener(){}},requestAnimationFrame(){},lightMode(){},p2pBudget:()=>30,racecraftSpark(){},curve:()=>0};
vm.createContext(c);for(const f of ['tracks','engine3d','career','game','rules','dynamics','audio'])vm.runInContext(fs.readFileSync('dist/'+f+'.js','utf8'),c);
vm.runInContext(fs.readFileSync('dist/indy-model.js','utf8'),c);
for(const f of ['racecraft','experience'])vm.runInContext(fs.readFileSync('dist/'+f+'.js','utf8').split('/* ---------- Wiring ---------- */')[0].split('\n').filter(l=>!l.startsWith('for(const [key,layout]')).join('\n'),c);
vm.runInContext(fs.readFileSync('dist/pit-service.js','utf8'),c);
vm.runInContext(`
state='running';totalLaps=10;elapsed=20;globalThis.inputThrottle=()=>0;globalThis.inputBrake=()=>0;globalThis.inputSteer=()=>0;
const actor=()=>({d:0,fuel:20,health:60,tires:35,axles:newAxleTires(130),bodyDamage:{front:.6,rear:.3,left:.2,right:0},pitPhase:'service',speed:0});
const a=actor();a.service=buildPitService(a,{mode:'custom',fuel:'50',tires:false,repairs:false});a.pitTimer=a.service.duration;assert.equal(a.service.target,50);assert(a.pitTimer<8);const damage=JSON.stringify(a.bodyDamage);advancePit(a,1,null);assert(a.fuel>20&&a.fuel<50);advancePit(a,20,null);assert.equal(a.fuel,50);assert.equal(a.tires,35);assert.equal(a.axles.front.temp,130);assert.equal(JSON.stringify(a.bodyDamage),damage);assert.equal(a.pitPhase,'releaseWait');
const b=actor();b.service=buildPitService(b,{mode:'full'});b.pitTimer=b.service.duration+10;advancePit(b,9,null);assert.equal(b.fuel,20);assert.equal(b.service.elapsed,0);advancePit(b,2,null);assert.equal(b.service.elapsed,1);assert.equal(b.fuel,32.5);advancePit(b,100,null);assert.equal(b.fuel,100);assert.equal(b.tires,100);assert.equal(b.axles.rear.temp,58);assert.equal(b.bodyDamage.front,0);
const skip=actor();skip.fuel=80;const none=buildPitService(skip,{mode:'custom',fuel:'none',tires:false,repairs:false});assert.equal(none.duration,2);assert.equal(none.target,80);assert.equal(buildPitService(skip,{mode:'custom',fuel:'50',tires:false,repairs:false}).target,80);
const finalCar=actor();finalCar.d=9.5*LENGTH;finalCar.fuel=0;const target=buildPitService(finalCar,{mode:'custom',fuel:'finish',tires:false,repairs:false});assert(target.target<100&&target.target>0);finalCar.d=0;assert(buildPitService(finalCar,{mode:'custom',fuel:'finish',tires:false,repairs:false}).finishShort);
// Dirt is preserved without a tyre change and removed by a selected replacement.
const dirty=actor();dirty.axles.front.dirt=.8;dirty.axles.rear.dirt=.6;dirty.service=buildPitService(dirty,{mode:'custom',fuel:'none',tires:false,repairs:false});dirty.pitTimer=dirty.service.duration;advancePit(dirty,100,null);assert.equal(dirty.axles.front.dirt,.8);assert.equal(dirty.axles.rear.dirt,.6);
dirty.pitPhase='service';dirty.service=buildPitService(dirty,{mode:'full'});dirty.pitTimer=dirty.service.duration;advancePit(dirty,100,null);assert.equal(dirty.axles.front.dirt,0);assert.equal(dirty.axles.rear.dirt,0);
// Exercise the actual player update path, preserving unselected damage and worn tyres.
cars=[];pitPhase='service';fuel=20;health=60;pitHealth=60;tireCondition=35;playerDamage={front:.6,rear:.3,left:.2,right:0};playerService=buildPitService({d:0,fuel,health,bodyDamage:playerDamage},{mode:'custom',fuel:'50',tires:false,repairs:false});pitTimer=playerService.duration;playerServiceTotal=pitTimer;const initialDamage=JSON.stringify(playerDamage);
for(let i=0;i<100&&pitPhase==='service';i++)updateStep(.05);
assert.equal(pitPhase,'releaseWait');assert.equal(health,60);assert.equal(fuel,50);assert.equal(tireCondition,35);assert.equal(JSON.stringify(playerDamage),initialDamage);
// Fully repaired stop restores health only after service, including penalty time.
pitPhase='service';pitHealth=health;playerService=buildPitService({d:0,fuel,health,bodyDamage:playerDamage},{mode:'full'});pitTimer=playerService.duration+10;playerServiceTotal=pitTimer;
updateStep(1);assert.equal(health,60);assert.equal(fuel,50);
for(let i=0;i<800&&pitPhase==='service';i++)updateStep(.05);
assert.equal(health,100);assert.equal(fuel,100);assert.equal(tireCondition,100);assert.equal(playerDamage.front,0);
`,c);console.log('PASS pit83: selective services, timing, fuel targets, penalties, preserved tires/damage and actual player health/service completion');
