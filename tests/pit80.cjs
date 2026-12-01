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






run('pit rival loses old caution slot and cannot freeze player on rejoin',`
 const a=cars[0],b=cars[1];cars=[a,b];distance=1000;a.d=1020;b.d=980;raceControl.yellowUntil=elapsed+100;raceControl.order=[a,{player:true},b];
 a.pitPhase='service';enforceNeutral(999);assert(!raceControl.order.includes(a));
 a.pitPhase='';a.d=900;a.stepBefore=900;b.stepBefore=980;distance=1002;enforceNeutral(1000);assert.equal(distance,1002);assert.equal(raceControl.order.at(-1),a);assert.equal(a.d,900);
 // The player also loses its old position when entering the pit.
 pitPhase='entry';enforceNeutral(1002);assert(!raceControl.order.some(c=>c.player));pitPhase='';distance=850;enforceNeutral(849);assert(raceControl.order.at(-1).player);
`);
run('pace returns at first entry even when leader never catches it',`
 for(const track of Object.keys(TRACKS)){
 selectedTrack=track;LENGTH=TRACKS[track].length;OvalTracks.setTrack(track);cars=[];distance=-10000;x=.7;elapsed=20;raceControl.yellowUntil=28;Object.assign(pace,{active:false,phase:''});paceStep(.02);const base=pace.base;
 for(let i=0;i<30000&&pace.active;i++){elapsed+=.02;paceStep(.02);}
 assert(!pace.active,track);assert(pace.d<=base+LENGTH+pitLayout().player+.01,track+' more than one lap');assert(!neutralized());
 }
`);
run('pit entry sweep rejects side-by-side traffic and admits a spaced queue',`
 const a=cars[0],b=cars[1];cars=[a,b];distance=-1000;const d=pitLayout().entry-startOffset()+5;Object.assign(a,{d,x:-.65,speed:120,pitPlanned:true});Object.assign(b,{d:d+1,x:-.85,speed:120});assert(!pitAdmission(d,a));
 b.d=d+30;b.x=PIT_LANE;b.pitPhase='entry';assert(pitAdmission(d,a));aiPitStep(a,.01);assert.equal(a.pitPhase,'entry');b.d=a.d+5;assert(!pitAdmission(b.d,b));
`);
run('missed gate never makes AI stop across the racing lane',`
 const c=cars[0];cars=[c];distance=-1000;Object.assign(c,{d:pitLayout().entry-startOffset()+5,x:.65,speed:120,pitPlanned:true});assert(!aiPitStep(c,.01));assert(!c.waitingForPit);assert(!c.pitPhase);
`);
run('approaching pit aligns safely and formation cannot override it',`
 const c=cars[0];cars=[c];distance=-1000;Object.assign(c,{d:pitLayout().entry-startOffset()-200,x:0,pitPlanned:true,fuel:50});raceControl.yellowUntil=elapsed+100;planTraffic(.01);assert(c.trafficTarget<-.45);rules.doubleFile=true;raceControl.order=[c];c.stepBefore=c.d;const target=c.trafficTarget;enforceNeutral(distance);assert.equal(c.trafficTarget,target);
`);
run('eight cars enter and service in order without overlap',`
 const original=cars.slice(0,8);for(const track of Object.keys(TRACKS)){selectedTrack=track;LENGTH=TRACKS[track].length;OvalTracks.setTrack(track);const base=-startOffset();cars=original;distance=-10000;x=.7;Object.assign(pace,{active:false});raceControl.yellowUntil=0;
 cars.forEach((c,i)=>Object.assign(c,{d:base+pitLayout().entry-100-i*18,x:-.68,speed:120,pitPlanned:true,pitPhase:'',pitStops:0,pitSlot:pitLayout().first+i*pitLayout().spacing,fuel:70,tires:70}));
 for(let t=0;t<6000;t++){elapsed+=.02;planTraffic(.02);for(const c of cars){if(!aiPitStep(c,.02)){c.speed=Math.min(PIT_LIMIT,c.trafficSpeed);c.x+=(c.trafficTarget-c.x)*.04;c.d+=c.speed/3.6*.02;}}
 for(let i=0;i<cars.length;i++)for(let j=i+1;j<cars.length;j++)if(cars[i].pitPhase&&cars[j].pitPhase)assert(!(Math.abs(trafficGap(cars[i].d,cars[j].d))<4.7&&Math.abs(cars[i].x-cars[j].x)<.18),'pit overlap');
 }assert(cars.every(c=>c.pitStops>=1),track+' all requested stops served');}
`);

run('active obstruction postpones return while clear track releases it',`cars=[];distance=0;raceControl.yellowUntil=elapsed+30;Object.assign(pace,{active:true,phase:'track',d:999.9,returnAt:1000,t:0});paceStep(.02);assert.equal(pace.returnAt,1000+LENGTH);assert.equal(pace.phase,'track');raceControl.yellowUntil=0;paceStep(.02);assert.equal(pace.phase,'return');`);
