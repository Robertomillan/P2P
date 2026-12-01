// Run with node tests/pit-traffic.cjs. Exercise real physics without a browser.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');
function run(label,code){
 const node=()=>({appendChild(){},value:'medium',style:{},classList:{add(){},remove(){},toggle(){}},addEventListener(){},setAttribute(){},getContext(){return{};}}),nodes={};
 const context={assert,console,Math,performance:{now:()=>0},document:{createElement:node,getElementById:id=>nodes[id]??=node(),querySelector:node,querySelectorAll:()=>[],addEventListener(){},documentElement:{}},window:{matchMedia:()=>({matches:false,addEventListener(){}}),addEventListener(){}},requestAnimationFrame(){},lightMode(){},Oval3D:{curvature:()=>0,bank:()=>0},curve:()=>0};
 vm.createContext(context);vm.runInContext(fs.readFileSync(require('node:path').join(__dirname,'../dist/tracks.js'),'utf8'),context);vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/game.js'),'utf8'),context);
 vm.runInContext(`state='running';totalLaps=50;keys.ArrowUp=true;${code}`,context);console.log('PASS: '+label);
}

run('blocked pit entry is held instead of skipping another lap',`
 const c=cars[0],other=cars[1];cars=[c,other];c.d=129-startOffset();c.fuel=5;c.tires=100;c.x=-.6;other.d=c.d;other.pitPhase='entry';other.x=PIT_LANE;assert(!aiPitStep(c,.1));assert(c.pitPlanned&&c.waitingForPit);assert.equal(c.trafficSpeed,0);other.x=PIT_STALL;assert(aiPitStep(c,.01));assert.equal(c.pitPhase,'entry');
`);
run('dry car triggers yellow, is removed, and racing resumes',`
 const c=cars[0];cars=[c];c.fuel=0;c.speed=0;controlStep();assert(c.retired);assert(neutralized());assert(!c.removed);elapsed=9;controlStep();assert(c.removed);assert(!neutralized());assert(raceFlag().name.includes('VERDE'));assert.equal(c.finishTime,null);
`);
run('yellow limits speed and preserves order outside pits',`
 const c=cars[0];cars=[c];distance=500;c.d=520;speed=300;c.speed=300;incident('TESTE');updateStep(.01);assert(speed<=120);assert(c.speed<=120);distance=600;enforceNeutral(500);assert(distance<=c.d-7);
`);
run('red flag for multiple disabled cars and white/checkered/blue flags',`
 cars=cars.slice(0,3);cars.forEach(c=>retireCar(c,'ACIDENTE'));assert(raceFlag().red);speed=250;updateStep(.01);assert.equal(speed,0);elapsed=30;controlStep();lap=totalLaps;assert(raceFlag().name.includes('BRANCA'));state='finished';assert(raceFlag().checker);state='running';lap=1;cars[0].retired=false;cars[0].d=distance+LENGTH-30;assert(raceFlag().name.includes('AZUL'));
`);
run('split uses elapsed passage time for car ahead and leader advantage',`
 const c=cars[0];cars=[c];distance=100;c.d=110;elapsed=10;timing.set(c,[{d:90,t:7},{d:110,t:9}]);lapInterval();assert.equal(raceControl.gap,'À FRENTE: 2.0 s');c.d=90;timing.set('player',[{d:80,t:6},{d:100,t:10}]);lapInterval();assert.equal(raceControl.gap,'VANTAGEM: 2.0 s');
`);
run('removed cars no longer obstruct pit merge',`
 cars=cars.slice(0,1);const c=cars[0];c.d=distance;c.x=-.5;c.removed=true;c.retired=true;assert(mergeClear(distance));reset();assert.equal(raceControl.gap,'');assert.equal(timing.size,0);
`);

run('empty tank in service is refueled instead of retired',`cars=cars.slice(0,1);const c=cars[0];c.fuel=0;c.speed=0;c.pitPhase='service';c.pitTimer=8;controlStep();assert(!c.retired);advancePit(c,1,c);assert(c.fuel>0);`);
