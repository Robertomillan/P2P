// Run with node tests/pit-traffic.cjs. Exercise real physics without a browser.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');
function run(label,code){
 const node=()=>({appendChild(){},value:'medium',style:{},classList:{add(){},remove(){},toggle(){}},addEventListener(){},setAttribute(){},getContext(){return{};}}),nodes={};
 const context={assert,console,Math,performance:{now:()=>0},document:{createElement:node,getElementById:id=>nodes[id]??=node(),querySelector:node,querySelectorAll:()=>[],addEventListener(){},documentElement:{}},window:{matchMedia:()=>({matches:false,addEventListener(){}}),addEventListener(){}},requestAnimationFrame(){},lightMode(){},Oval3D:{curvature:()=>0,bank:()=>0},curve:()=>0};
 vm.createContext(context);vm.runInContext(fs.readFileSync(require('node:path').join(__dirname,'../dist/tracks.js'),'utf8'),context);vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/game.js'),'utf8'),context);
 vm.runInContext(`state='running';totalLaps=50;keys.ArrowUp=true;${code}`,context);console.log('PASS: '+label);
}
run('fuel consumption, coasting economy and short-race range',`
 assert.equal(consumeFuel(100,0),100);assert.equal(consumeFuel(100,FUEL_RANGE_METRES),0);assert(consumeFuel(100,3200,.15)>consumeFuel(100,3200,1));
 for(const length of [3200,4023.36]){LENGTH=length;assert(consumeFuel(100,LENGTH*5)>0);assert(fuelLaps(100)>5);}
`);
run('refueling is progressive and fills tank only in service',`
 cars=[];const c={d:180,x:PIT_STALL,pitPhase:'service',pitTimer:8,speed:0,fuel:10,tires:30};
 advancePit(c,2,c);assert.equal(c.fuel,35);assert.equal(c.tires,30);advancePit(c,6,c);assert.equal(c.fuel,100);assert.equal(c.tires,100);assert.equal(c.pitPhase,'releaseWait');
 c.fuel=50;advancePit(c,.1,c);assert.equal(c.fuel,50);
`);
run('AI fuel strategy distinguishes reaching finish from next stop',`
 totalLaps=15;const c=cars[0];c.tires=100;c.d=10*LENGTH;c.fuel=8;assert(aiNeedsPit(c));c.d=totalLaps*LENGTH-100;assert(!aiNeedsPit(c));c.fuel=80;c.d=5*LENGTH;assert(!aiNeedsPit(c));
`);
run('empty tank cannot accelerate, ends race and resets cleanly',`
 cars=[];fuel=0;speed=0;distance=1000;updateStep(1/120);assert.equal(state,'finished');assert.equal(speed,0);assert($('description').textContent.includes('Sem combustível'));assert($('podium').hidden);reset();assert.equal(fuel,100);assert.equal(fuelWarning,0);assert.equal(emptyFuelTime,0);
`);
run('reserve warnings, pause and qualification keep fuel state consistent',`
 cars=[];fuel=10;distance=1000;speed=100;updateStep(1/120);assert(fuelWarning>0);state='paused';const before=fuel;updateStep(2);assert.equal(fuel,before);reset();sessionType='qualifying';assert(fuelLaps(fuel)>1);
`);
run('finished cars do not run dry and obstruct remaining racers',`
 const c=cars[0];cars=[c];distance=1000;c.d=totalLaps*LENGTH+50;c.finishTime=1;c.fuel=.001;c.speed=300;elapsed=100;
 updateStep(.05);assert.equal(c.fuel,.001);assert(c.speed>0);
`);
