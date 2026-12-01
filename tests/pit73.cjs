// Run with node tests/pit-traffic.cjs. Exercise real physics without a browser.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');
function run(label,code){
 if(process.argv[2]&&!label.includes(process.argv[2]))return;
 const node=()=>({appendChild(){},value:'medium',style:{},classList:{add(){},remove(){},toggle(){}},addEventListener(){},setAttribute(){},getContext(){return{};}}),nodes={};
 const context={assert,console,Math,performance:{now:()=>0},document:{createElement:node,getElementById:id=>nodes[id]??=node(),querySelector:node,querySelectorAll:()=>[],addEventListener(){},documentElement:{}},window:{matchMedia:()=>({matches:false,addEventListener(){}}),addEventListener(){}},requestAnimationFrame(){},lightMode(){},p2pBudget:()=>30,racecraftSpark(){},Oval3D:{curvature:()=>0,bank:()=>0},curve:()=>0};
 vm.createContext(context);vm.runInContext(fs.readFileSync(require('node:path').join(__dirname,'../dist/tracks.js'),'utf8'),context);vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/career.js'),'utf8'),context);vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/game.js'),'utf8'),context);
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/racecraft.js'),'utf8').split('/* ---------- Wiring ---------- */')[0],context);vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/rules.js'),'utf8'),context);
 vm.runInContext(`state='running';totalLaps=50;keys.ArrowUp=true;globalThis.raceWet=false;aiCornerLimit=(d,v)=>v;elapsed=20;distance=-1000;${code}`,context);console.log('PASS: '+label);
}





run('limiter progressively slows, caps acceleration, keeps braking and resets',`setPitLimiter(true);let v=300;for(let i=0;i<240;i++)v=limitPlayerSpeed(v+55/120,v,1/120);assert.equal(v,80);assert.equal(limitPlayerSpeed(70,80,.1),70);setPitLimiter(false);assert.equal(limitPlayerSpeed(200,190,.1),200);setPitLimiter(true);resetRules();assert(!pitLimiter);`);
run('pace car leaves and returns through the pit gates on all tracks without teleporting',`
 for(const track of Object.keys(TRACKS)){
 selectedTrack=track;LENGTH=TRACKS[track].length;OvalTracks.setTrack(track);cars=[];distance=0;x=.7;pitPhase='';elapsed=20;raceControl.yellowUntil=elapsed+8;Object.assign(pace,{active:false,phase:''});
 paceStep(.02);assert.equal(pace.phase,'outbound');assert.equal(pace.x,PIT_LANE);const seen=new Set([pace.phase]);let previous=pace.d;
 for(let i=0;i<40000&&pace.active;i++){
 elapsed+=.02;if(pace.phase==='track'||pace.phase==='return')distance=Math.min(pace.d-45,distance+120/3.6*.02);else distance+=95/3.6*.02;
 paceStep(.02);seen.add(pace.phase);assert(pace.d>=previous-1e-8);assert(pace.d-previous<1);previous=pace.d;
 if(pace.phase==='return')assert(pace.x>=-.65);if(pace.phase==='inbound'&&trackPosition(pace.d)>=pitLayout().wallStart)assert(pace.x<-1.3);
 }
 assert(!pace.active,track+' pace must park');for(const phase of ['track','return','inbound'])assert(seen.has(phase),track+' '+phase);assert(!neutralized());
 }
`);
run('fuel strategy completes 10 and 20 laps on every circuit for all 32 profiles',`
 Object.assign(pace,{active:false});raceControl.yellowUntil=0;let completed=0;
 for(const track of Object.keys(TRACKS))for(const laps of [10,20])for(let id=0;id<32;id++){
 selectedTrack=track;LENGTH=TRACKS[track].length;OvalTracks.setTrack(track);totalLaps=laps;distance=-1e7;pitPhase='';x=1;
 const c={id,d:0,x:-.68,speed:260,v:260,fuel:100,tires:100,pitThreshold:28+id%7*2,pitSlot:pitLayout().first+id*pitLayout().spacing,pitPhase:'',motion:{time:0},bodyDamage:freshDamage(),finishTime:null};cars=[c];
 let n=0;while(c.d<laps*LENGTH&&n++<30000){elapsed+=.1;const before=c.d;if(!aiPitStep(c,.1)){c.speed=c.pitPlanned?80:260;c.d+=c.speed/3.6*.1;c.fuel=consumeFuel(c.fuel,c.d-before);c.tires=wearTires(c.tires,c.d-before);}assert(c.fuel>0,track+' '+laps+' id '+id+' dry');}
 assert(c.d>=laps*LENGTH,track+' must finish');completed++;
 }assert.equal(completed,Object.keys(TRACKS).length*64);
`);
run('yellow stop opportunity and finish P2P reserve',`
 selectedTrack='indianapolis';LENGTH=3200;totalLaps=20;const c={id:0,d:3200,fuel:36,tires:100,pitThreshold:30};raceControl.yellowUntil=0;const probe=aiStrategy(c);c.fuel=(probe.toGate+1.45*LENGTH+probe.reserve)*100/FUEL_RANGE_METRES;const green=aiStrategy(c);raceControl.yellowUntil=elapsed+10;const yellow=aiStrategy(c);assert.equal(green.reason,'');assert.equal(yellow.reason,'yellow-fuel');assert(aiP2PReserve(c)>0);c.d=19*LENGTH;assert.equal(aiP2PReserve(c),0);c.fuel=20;assert(!aiNeedsPit(c));
`);
