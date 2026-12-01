// Run with node tests/pit-traffic.cjs. Exercise real physics without a browser.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');
function run(label,code){
 const node=()=>({appendChild(){},value:'medium',style:{},classList:{add(){},remove(){},toggle(){}},addEventListener(){},setAttribute(){},getContext(){return{};}}),nodes={};
 const context={assert,console,Math,performance:{now:()=>0},document:{createElement:node,getElementById:id=>nodes[id]??=node(),querySelector:node,querySelectorAll:()=>[],addEventListener(){},documentElement:{}},window:{matchMedia:()=>({matches:false,addEventListener(){}}),addEventListener(){}},requestAnimationFrame(){},lightMode(){},Oval3D:{curvature:()=>0,bank:()=>0},curve:()=>0};
 vm.createContext(context);vm.runInContext(fs.readFileSync(require('node:path').join(__dirname,'../dist/tracks.js'),'utf8'),context);vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/game.js'),'utf8'),context);
 vm.runInContext(`state='running';totalLaps=50;keys.ArrowUp=true;${code}`,context);console.log('PASS: '+label);
}



run('light contact retains power before spin state clears',`cars=[];distance=500;speed=150;playerMotion.time=1;playerMotion.yaw=.03;playerMotion.omega=.03;playerMotion.slip=.03;updateStep(.01);assert(speed>150);assert(recoveryTraction(playerMotion)>.9);`);
run('strong spin restricts traction and returns it with alignment',`assert.equal(recoveryTraction({yaw:1.4,omega:1,slip:.3}),0);assert(recoveryTraction({yaw:.15,omega:.1,slip:.03})>.8);const m={time:1,yaw:.15,omega:.1,slip:.1};for(let i=0;i<360;i++)advanceSpin(m,1/120);assert.equal(m.time,0);`);
run('mobile automatic throttle survives light contact and brake overrides it',`keys.ArrowUp=false;mobileInput.matches=true;autoAccelerate=true;playerMotion.time=1;assert(throttle());keys.ArrowDown=true;assert(!throttle());`);
run('empty fuel and brake still prevent acceleration during recovery',`cars=[];distance=500;speed=150;fuel=0;playerMotion.time=1;playerMotion.yaw=.1;updateStep(.01);assert(speed<150);fuel=100;speed=150;keys.ArrowDown=true;updateStep(.01);assert(speed<150);`);
