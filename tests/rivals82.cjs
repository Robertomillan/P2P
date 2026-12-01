const fs=require('fs'),vm=require('vm'),assert=require('assert');
const node=()=>({appendChild(){},value:'medium',style:{},classList:{add(){},remove(){},toggle(){}},addEventListener(){},setAttribute(){},getContext(){return{};}}),nodes={};
const c={assert,console,Math,performance:{now:()=>0},document:{createElement:node,getElementById:id=>nodes[id]??=node(),querySelector:node,querySelectorAll:()=>[],addEventListener(){},documentElement:{}},window:{matchMedia:()=>({matches:false,addEventListener(){}}),addEventListener(){}},requestAnimationFrame(){},lightMode(){},p2pBudget:()=>30,racecraftSpark(){},curve:()=>0};
vm.createContext(c);for(const f of ['tracks','engine3d','career','game','rules','dynamics','audio'])vm.runInContext(fs.readFileSync('dist/'+f+'.js','utf8'),c);
vm.runInContext(`
state='running';totalLaps=10;elapsed=40;globalThis.raceWet=false;globalThis.raceTime='day';globalThis.weatherGrip=()=>1;
for(const id of Object.keys(TRACKS)){
 selectedTrack=id;LENGTH=TRACKS[id].length;Oval3D.setTrack(id);
 const car={id:0,d:0,fuel:100,tires:100,pitThreshold:32,bodyDamage:freshDamage(),axles:newAxleTires(90)};
 const healthy=aiCondition(car);assert(healthy.attack);assert.equal(healthy.braking,16);
 car.axles.rear.condition=20;assert(!aiCondition(car).attack);assert(aiCondition(car).braking<healthy.braking);assert.equal(aiStrategy(car).reason,'tires');
 car.axles=newAxleTires(90);car.bodyDamage.rear=.6;assert.equal(aiStrategy(car).reason,'damage');assert(!aiRacePlan(car).attack);
 car.bodyDamage=freshDamage();car.d=9*LENGTH;const remaining=LENGTH,reserve=Math.max(250,LENGTH*.12);car.fuel=(remaining*.94+reserve)/FUEL_RANGE_METRES*100;
 let strategy=aiStrategy(car),plan=aiRacePlan(car);assert(strategy.economy&&strategy.finishSafe);assert(plan.saving&&!plan.attack&&plan.pace<1);assert(!strategy.reason);
 const after=consumeFuel(car.fuel,remaining,plan.effort);assert(after>0);assert(consumeFuel(100,1000,plan.effort)>consumeFuel(100,1000,1));
 car.fuel=1;strategy=aiStrategy(car);assert(!strategy.economy&&strategy.reason==='fuel');
 car.fuel=100;car.d=0;car.axles.front.temp=150;aiStrategy(car);assert(!aiRacePlan(car).attack);
 car.axles=newAxleTires(90);aiStrategy(car);const freshPlan=aiRacePlan(car);let observed=false,limited=false;
 for(let d=0;d<LENGTH;d+=40){car.d=d;const normal=aiConditionSpeed(car,320,freshPlan);if(normal<319)limited=true;car.axles.front.condition=20;car.axles.rear.condition=20;aiStrategy(car);const slow=aiConditionSpeed(car,320,aiRacePlan(car));assert(Number.isFinite(slow)&&slow<=normal+.00001,id+' worn car no faster');if(slow<normal-1)observed=true;car.axles=newAxleTires(90);}
 if(limited)assert(observed,id+' worn tires reduce corner approach speed');
 car.finishTime=1;assert(!aiNeedsPit(car));
}
`,c);console.log('PASS all 12 tracks: condition-aware braking/attacks, worst axle, repairs, finish economy and emergency fuel');
vm.runInContext(fs.readFileSync('dist/indy-model.js','utf8'),c);
for(const f of ['racecraft','experience'])vm.runInContext(fs.readFileSync('dist/'+f+'.js','utf8').split('/* ---------- Wiring ---------- */')[0].split('\n').filter(l=>!l.startsWith('for(const [key,layout]')).join('\n'),c);
vm.runInContext(`
selectedTrack='indianapolis';LENGTH=TRACKS[selectedTrack].length;Oval3D.setTrack(selectedTrack);totalLaps=10;reset();elapsed=20;state='running';distance=-100000;pitPhase='service';cars=cars.slice(0,8);const field=[...cars];
for(const car of cars){car.d=-car.id*30;car.x=-.65;car.speed=240;car.axles=newAxleTires(90);}
for(let step=0;step<20000&&cars.length;step++){
 const dt=.05;elapsed+=dt;planTraffic(dt);
 for(const car of cars){const before=car.d;if(!aiPitStep(car,dt)){
  car.speed=Math.max(0,car.speed+Math.max(-125*dt,Math.min(22*dt,car.trafficSpeed-car.speed)));
  car.x+=(car.trafficTarget-car.x)*(1-Math.exp(-dt*2));car.d+=car.speed/3.6*dt;
  car.fuel=consumeFuel(car.fuel,Math.max(0,car.d-before),car.racePlan?.effort??1);
  stepAxleTires(car.axles,dt,car.speed,1,0,1,0);car.tires=axleAverage(car.axles,'condition');
  assert(car.fuel>0,'no dry tank before finish');
 }if(car.d>=10*LENGTH)car.finishTime=elapsed;
 }cars=cars.filter(car=>car.finishTime==null);
}
assert.equal(cars.length,0,'all eight rivals finish ten laps');assert(field.every(car=>car.pitStops>0),'every rival refuels');
`,c);console.log('PASS ten-lap traffic/strategy simulation: eight finishers, pit stops, no dry tanks');
