// Run with node tests/pit-traffic.cjs. Exercise real physics without a browser.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');
function run(label,code){
 const node=()=>({appendChild(){},value:'medium',style:{},classList:{add(){},remove(){},toggle(){}},addEventListener(){},setAttribute(){},getContext(){return{};}}),nodes={};
 const context={assert,console,Math,performance:{now:()=>0},document:{createElement:node,getElementById:id=>nodes[id]??=node(),querySelector:node,querySelectorAll:()=>[],addEventListener(){},documentElement:{}},window:{matchMedia:()=>({matches:false,addEventListener(){}}),addEventListener(){}},requestAnimationFrame(){},lightMode(){},Oval3D:{curvature:()=>0,bank:()=>0},curve:()=>0};
 vm.createContext(context);vm.runInContext(fs.readFileSync(require('node:path').join(__dirname,'../dist/tracks.js'),'utf8'),context);vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/game.js'),'utf8'),context);
 vm.runInContext(`state='running';totalLaps=50;keys.ArrowUp=true;${code}`,context);console.log('PASS: '+label);
}



run('contact orientation and threshold select the damaged component',`
 const d=freshDamage();hitBody(d,'front',2);assert.equal(d.front,0);hitBody(d,'front',15);assert(d.front>0&&d.front<1);assert.equal(d.rear,0);assert.equal(impactPart(true,1,0),'front');assert.equal(impactPart(true,1,0,Math.PI),'rear');assert.equal(impactPart(false,0,-1),'left');hitBody(d,'front',40);assert.equal(d.front,1);assert(damageGrip(d)<1);assert(damageDrag(d)>0);
`);
run('player and AI contacts lose wings and create bounded temporary debris',`
 elapsed=10;hitBody(playerDamage,'front',40);assert.equal(bodyDebris.length,1);assert(neutralized());hitBody(playerDamage,'front',40);assert.equal(bodyDebris.length,1);for(const c of cars)hitBody(c.bodyDamage,'rear',40);assert.equal(bodyDebris.length,12);assert(cars.every(c=>c.bodyDamage.rear===1));reset();assert.equal(bodyDebris.length,0);assert.equal(playerDamage.front,0);assert(cars.every(c=>c.bodyDamage.rear===0));
`);
run('repairs extend service, preserve damage until completion, and restore it',`
 cars=[];const c={d:180,x:PIT_STALL,pitPhase:'service',speed:0,fuel:10,tires:30,bodyDamage:{front:1,rear:.5,left:1,right:0},damage:35};c.serviceTotal=repairDuration(c.bodyDamage);c.pitTimer=c.serviceTotal;assert(c.pitTimer>8);advancePit(c,8,c);assert.equal(c.pitPhase,'service');assert.equal(c.bodyDamage.front,1);advancePit(c,20,c);assert.equal(c.pitPhase,'releaseWait');assert.equal(c.bodyDamage.front,0);assert.equal(c.damage,0);assert.equal(c.fuel,100);
`);
run('AI plans repairs even with fresh tires and full fuel',`
 const c=cars[0];c.d=0;c.fuel=100;c.tires=100;c.bodyDamage.front=.7;assert(aiNeedsPit(c));
`);
run('light contact does not trigger yellow or detach parts',`
 hitBody(playerDamage,'left',5);assert(playerDamage.left>0&&playerDamage.left<.1);assert.equal(bodyDebris.length,0);assert(!neutralized());
`);
