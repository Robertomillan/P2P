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







run('caution braking is gradual and preserves stronger driver braking',`assert.equal(cautionBrake(301,300,120,.01),298.7);assert.equal(cautionBrake(110,120,120,.01),110);let v=300;for(let i=0;i<240;i++)v=cautionBrake(v+55/120,v,120,1/120);assert.equal(v,120);`);
run('queue approach target responds to real spacing and pit return',`const a=cars[0],b=cars[1];cars=[a,b];distance=-1000;Object.assign(pace,{active:false});rules.doubleFile=false;raceControl.order=[a,b];a.d=120;a.speed=90;b.d=100;const roomy=cautionTarget(b);b.d=110;assert(cautionTarget(b)<roomy);a.pitPhase='service';syncNeutralOrder();assert.equal(cautionTarget(b),120);`);
run('formation does not force sideways movement through occupied space',`const a=cars[0],b=cars[1];cars=[a,b];distance=-1000;raceControl.yellowUntil=elapsed+50;rules.doubleFile=true;raceControl.order=[a,b];Object.assign(a,{d:100,x:.32,speed:100,trafficTarget:.32});Object.assign(b,{d:100,x:0,speed:100,trafficTarget:0});planTraffic(.01);assert.equal(a.trafficTarget,.32);const x0=a.x;a.stepBefore=a.d;b.stepBefore=b.d;enforceNeutral(distance);assert.equal(a.x,x0);`);
run('green flag gives bounded varied AI reactions and then full pace',`const a=cars[0],b=cars[1];cars=[a,b];distance=-1000;raceControl.order=[a,b];raceControl.yellowUntil=0;Object.assign(pace,{active:false});a.speed=b.speed=100;controlStep(.01);assert(a.restartReadyAt>elapsed);assert(b.restartReadyAt>a.restartReadyAt);assert.equal(rivalRestartLimit(a),120);elapsed+=.5;assert.equal(rivalRestartLimit(a),Infinity);assert.equal(rivalRestartLimit(b),Infinity);`);
