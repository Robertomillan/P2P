// Run with node tests/pit-traffic.cjs. Exercise real physics without a browser.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');
function run(label,code){
 const node=()=>({appendChild(){},value:'medium',style:{},classList:{add(){},remove(){},toggle(){}},addEventListener(){},setAttribute(){},getContext(){return{};}}),nodes={};
 const context={assert,console,Math,performance:{now:()=>0},document:{createElement:node,getElementById:id=>nodes[id]??=node(),querySelector:node,querySelectorAll:()=>[],addEventListener(){},documentElement:{}},window:{matchMedia:()=>({matches:false,addEventListener(){}}),addEventListener(){}},requestAnimationFrame(){},lightMode(){},p2pBudget:()=>30,racecraftSpark(){},Oval3D:{curvature:()=>0,bank:()=>0},curve:()=>0};
 vm.createContext(context);vm.runInContext(fs.readFileSync(require('node:path').join(__dirname,'../dist/tracks.js'),'utf8'),context);vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/career.js'),'utf8'),context);vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/game.js'),'utf8'),context);
 vm.runInContext(`state='running';totalLaps=50;keys.ArrowUp=true;globalThis.raceWet=false;globalThis.aiBoost=()=>0;globalThis.aiPushToPass=()=>{};aiCornerLimit=(d,v)=>v;elapsed=20;distance=-1000;${code}`,context);console.log('PASS: '+label);
}




run('four repeatable styles and independent handling',`const modes=cars.slice(0,4).map(c=>rivalStyle(c).name);assert.equal(new Set(modes).size,4);assert.equal(handlingMode,'smooth');const a=rivalStyle(cars[0]);reset();assert.equal(rivalStyle(cars[0]),a);`);
run('blocked corridor cancels pass and reduces following speed',`cars=cars.slice(0,2);const [a,b]=cars;Object.assign(a,{d:100,x:0,speed:270,v:290,trafficTarget:.65,laneHold:2});Object.assign(b,{d:104,x:.18,speed:200,v:200});planTraffic(.01);assert.equal(a.raceIntent,'yield');assert.equal(a.trafficTarget,0);assert(a.trafficSpeed<200);`);
run('clear passing corridor selected without teleport',`cars=cars.slice(0,2);const [a,b]=cars;Object.assign(a,{d:100,x:0,speed:250,v:300});Object.assign(b,{d:145,x:0,speed:210,v:210});planTraffic(.01);assert.equal(a.raceIntent,'pass');assert(Math.abs(a.trafficTarget)>.25);assert.equal(a.x,0);assert(a.laneHold>1);`);
run('side-by-side rival does not defend across occupied lane',`cars=cars.slice(0,2);const [a,b]=cars;Object.assign(a,{d:100,x:0,speed:240,v:260,trafficTarget:0});Object.assign(b,{d:98,x:.32,speed:260,v:270});planTraffic(.01);assert.notEqual(a.raceIntent,'defend');`);
run('errors require stress and space, stop under caution, and recover',`const c=cars[0];rivalStyle(c);c.speed=250;c.tires=100;for(let i=0;i<100;i++){c.mistakeCheck=0;elapsed+=20;assert.equal(rivalError(c,.01,false,1,()=>true),0);}c.tires=20;let found=false;for(let i=0;i<100;i++){c.mistakeCheck=0;elapsed+=20;rivalError(c,.01,true,1,()=>true);if(c.errorTime){found=true;break;}}assert(found);assert(c.nextError>elapsed+60);for(let i=0;i<250;i++)rivalError(c,.01,false,0,()=>true);assert.equal(c.errorTime,0);c.errorTime=1;raceControl.yellowUntil=elapsed+20;assert.equal(rivalError(c,.01,true,1,()=>true),0);`);
run('crowded grid remains finite with bounded targets over 60 seconds',`for(let t=0;t<600;t++){elapsed+=.1;planTraffic(.1);for(const c of cars){assert(Number.isFinite(c.trafficSpeed));assert(Math.abs(c.trafficTarget)<=.8);c.speed+=(c.trafficSpeed-c.speed)*.1;c.d+=c.speed/3.6*.1;c.x+=(c.trafficTarget-c.x)*.03;}}`);
