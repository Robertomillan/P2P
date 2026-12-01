// Run with node tests/pit-traffic.cjs. Exercise real physics without a browser.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');
function run(label,code){
 const node=()=>({appendChild(){},value:'medium',style:{},classList:{add(){},remove(){},toggle(){}},addEventListener(){},setAttribute(){},getContext(){return{};}}),nodes={};
 const context={assert,console,Math,performance:{now:()=>0},document:{createElement:node,getElementById:id=>nodes[id]??=node(),querySelector:node,querySelectorAll:()=>[],addEventListener(){},documentElement:{}},window:{matchMedia:()=>({matches:false,addEventListener(){}}),addEventListener(){}},requestAnimationFrame(){},lightMode(){},Oval3D:{curvature:()=>0,bank:()=>0},curve:()=>0};
 vm.createContext(context);vm.runInContext(fs.readFileSync(require('node:path').join(__dirname,'../dist/tracks.js'),'utf8'),context);vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/game.js'),'utf8'),context);
 vm.runInContext(`state='running';totalLaps=50;keys.ArrowUp=true;${code}`,context);console.log('PASS: '+label);
}
run('transit lane passes a parked player without contact',`
 selectedTrack='daytona';distance=180;x=PIT_STALL;pitEntry=0;pitPhase='service';pitTimer=8;pitHealth=100;
 const c=cars[0];cars=[c];Object.assign(c,{d:145,x:PIT_LANE,speed:80,pitPhase:'entry',pitBase:0,pitSlot:400,pitX:PIT_LANE});
 for(let i=0;i<120*4;i++){updateStep(1/120);if(Math.abs(c.d-distance)<8)assert(Math.abs(c.x-x)>.25);}
 assert(c.d>distance+10);assert.equal(pitPhase,'service');assert.equal(c.pitPhase,'entry');
`);
run('player passes parked AI and docks in separate stall',`
 selectedTrack='daytona';distance=130;x=PIT_LANE;speed=80;pitEntry=0;pitX=PIT_LANE;pitPhase='entry';
 const c=cars[0];cars=[c];Object.assign(c,{d:155,x:PIT_STALL,speed:0,pitPhase:'service',pitBase:0,pitTimer:8});
 for(let i=0;i<120*5;i++){updateStep(1/120);if(Math.abs(c.d-distance)<8)assert(Math.abs(c.x-x)>.25);}
 assert.equal(pitPhase,'service');assert.equal(distance,180);assert.equal(x,PIT_STALL);
`);
run('service exit yields to approaching traffic then rejoins',`
 selectedTrack='daytona';distance=180;x=PIT_STALL;pitPhase='releaseWait';pitEntry=0;
 const c=cars[0];cars=[c];Object.assign(c,{d:160,x:PIT_LANE,speed:80,pitPhase:'exit',pitBase:0});
 updateStep(1/120);assert.equal(pitPhase,'releaseWait');assert.equal(x,PIT_STALL);
 let released=false;for(let i=0;i<120*40;i++){updateStep(1/120);if(pitPhase==='release')released=true;if(pitPhase&&c.pitPhase&&Math.abs(c.d-distance)<8)assert(Math.abs(c.x-x)>.25);}
 assert(released);assert.equal(pitPhase,'');assert.equal(c.pitPhase,'');
`);
run('32 independent stalls clear without overlap on both tracks',`
 for(const id of ['indianapolis','daytona']){
  reset();selectedTrack=id;LENGTH=id==='daytona'?4023.36:3200;state='running';totalLaps=50;distance=1000;speed=300;
  const offset=startOffset();cars.forEach((c,i)=>Object.assign(c,{d:85-i*10-offset,x:PIT_LANE,speed:80,pitPhase:'entry',pitBase:-offset,pitX:PIT_LANE}));
  const completed=new Set();
  for(let step=0;step<60*160&&completed.size<32;step++){
   distance+=300/3.6/60;
   for(const c of cars){if(c.pitPhase)aiPitStep(c,1/60);else{completed.add(c);c.d+=300/3.6/60;c.x=.62;}}
   for(let i=0;i<cars.length;i++)for(let j=i+1;j<cars.length;j++)if(cars[i].pitPhase&&cars[j].pitPhase){const a=cars[i],b=cars[j];assert(Math.abs(a.d-b.d)>=5.7||Math.abs(a.x-b.x)>.22,'pit cars overlap');}
  }
  assert.equal(completed.size,32,'all cars must leave');
 }
`);
run('shifted Indianapolis entry and finish stay on physical line',`
 selectedTrack='indianapolis';assert.equal(trackPosition(0),350);assert.equal(trackPosition(LENGTH),350);assert.equal(trackPosition(LENGTH-265),85);
 distance=LENGTH-265;pitRequested=true;speed=180;cars=[];updateStep(1/120);assert.equal(pitPhase,'entry');assert.equal(pitEntry,LENGTH-350);
 selectedTrack='daytona';assert.equal(trackPosition(0),0);
`);
run('podium appears for top three only and clears on restart',`
 for(let place=1;place<=4;place++){elapsed=100;cars=Array.from({length:place-1},()=>({finishTime:99,d:0}));finish(false);assert.equal($('podium').hidden,place>3);if(place<=3)assert.equal($('podium-name-'+place).textContent,'VOCÊ');}
 cars=[];finish(true);assert($('podium').hidden);finish(false);assert(!$('podium').hidden);reset();assert($('podium').hidden);
 const c={d:LENGTH*totalLaps+1,finishTime:null};elapsed=100;recordFinish(c,LENGTH*totalLaps-1,.1);assert(Math.abs(c.finishTime-99.95)<1e-8);c.d=0;recordFinish(c,-1,.1);assert(Math.abs(c.finishTime-99.95)<1e-8);
`);
