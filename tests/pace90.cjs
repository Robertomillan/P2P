// Run with node tests/pit-traffic.cjs. Exercise real physics without a browser.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');
function run(label,code){
 if(process.argv[2]&&!label.includes(process.argv[2]))return;
 const node=()=>({appendChild(){},value:'medium',style:{},classList:{add(){},remove(){},toggle(){}},addEventListener(){},setAttribute(){},getContext(){return{};}}),nodes={};
 const context={assert,console,Math,performance:{now:()=>0},document:{createElement:node,getElementById:id=>nodes[id]??=node(),querySelector:node,querySelectorAll:()=>[],addEventListener(){},documentElement:{}},window:{matchMedia:()=>({matches:false,addEventListener(){}}),addEventListener(){}},requestAnimationFrame(){},lightMode(){},p2pBudget:()=>30,racecraftSpark(){},Oval3D:{curvature:()=>0,bank:()=>0},curve:()=>0};
 vm.createContext(context);vm.runInContext(fs.readFileSync(require('node:path').join(__dirname,'../dist/tracks.js'),'utf8'),context);vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/career.js'),'utf8'),context);vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/game.js'),'utf8'),context);
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/racecraft.js'),'utf8').split('/* ---------- Wiring ---------- */')[0],context);vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/rules.js'),'utf8'),context);
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/dynamics.js'),'utf8'),context);
 vm.runInContext(`state='running';totalLaps=50;keys.ArrowUp=true;globalThis.raceWet=false;aiCornerLimit=(d,v)=>v;elapsed=20;distance=-1000;${code}`,context);console.log('PASS: '+label);
}








run('short release independent of all track pit layouts',`for(const id of Object.keys(OvalTracks.definitions)){
 selectedTrack=id;LENGTH=OvalTracks.definitions[id].length;cars=[];distance=LENGTH-25;speed=110;pitPhase='';elapsed=20;raceControl.yellowUntil=28;pace.active=false;
 pitMove=()=>{throw Error('Pace car must not use pit traffic')};pitAdmission=()=>{throw Error('No pit admission')};
 paceStep(.1);assert.equal(pace.phase,'track');assert(pace.d>distance+79);assert.equal(pace.x,0);
 for(let i=0;i<79;i++){elapsed+=.1;paceStep(.1);assert(pace.active);}
 elapsed=28.01;paceStep(.1);assert.equal(pace.phase,'return');assert(restartDoubleFile());
 for(let i=0;i<51;i++){elapsed+=.1;paceStep(.1);}
 assert(!pace.active,id);assert(!neutralized());
}`);
run('new obstruction cancels release and red flag holds pace',`cars=[];distance=100;speed=110;elapsed=20;raceControl.yellowUntil=21;pace.active=false;paceStep(.1);elapsed=22;paceStep(.1);assert.equal(pace.phase,'return');raceControl.yellowUntil=40;paceStep(.1);assert.equal(pace.phase,'track');assert.equal(pace.t,0);cars=[0,1,2].map(id=>({id,d:0,x:0,retired:true,removed:false}));let old=pace.d;paceStep(1);assert.equal(pace.d,old);assert.equal(pace.speed,0);`);
run('dispatch avoids lapped traffic and ignores pit queue',`distance=100;cars=[{d:180-LENGTH,x:0,speed:100}];elapsed=20;raceControl.yellowUntil=30;pace.active=false;paceStep(.01);assert(pace.d>=200);assert(Math.abs(trafficGap(pace.d,cars[0].d))>=18);`);
run('qualifying does not dispatch pace',`sessionType='qualifying';pace.active=false;raceControl.yellowUntil=100;paceStep(.1);assert(!pace.active);`);
