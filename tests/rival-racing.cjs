// Run with node tests/pit-traffic.cjs. Exercise real physics without a browser.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');
function run(label,code){
 const node=()=>({appendChild(){},value:'medium',style:{},classList:{add(){},remove(){},toggle(){}},addEventListener(){},setAttribute(){},getContext(){return{};}}),nodes={};
 const context={assert,console,Math,performance:{now:()=>0},document:{createElement:node,getElementById:id=>nodes[id]??=node(),querySelector:node,querySelectorAll:()=>[],addEventListener(){},documentElement:{}},window:{matchMedia:()=>({matches:false,addEventListener(){}}),addEventListener(){}},requestAnimationFrame(){},lightMode(){},Oval3D:{curvature:()=>0,bank:()=>0},curve:()=>0};
 vm.createContext(context);vm.runInContext(fs.readFileSync(require('node:path').join(__dirname,'../dist/tracks.js'),'utf8'),context);vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/game.js'),'utf8'),context);
 vm.runInContext(`state='running';totalLaps=50;keys.ArrowUp=true;${code}`,context);console.log('PASS: '+label);
}


run('recoverable spin does not neutralize race',`cars=cars.slice(0,1);cars[0].speed=160;cars[0].motion.time=1;playerMotion.time=1;speed=160;controlStep(.1);assert(!neutralized());`);
run('stalled damaged car causes yellow and removal',`cars=cars.slice(0,1);const c=cars[0];c.speed=0;c.disabled=true;speed=150;for(let i=0;i<50;i++){elapsed+=.1;controlStep(.1);}assert(neutralized());assert(c.retired);elapsed=c.removeAt+.1;controlStep(.1);assert(c.removed);`);
run('real rival contact separates cars and exchanges speed',`cars=cars.slice(0,2);const [a,b]=cars;a.d=100;b.d=104.6;a.x=0;b.x=.02;a.speed=300;b.speed=150;elapsed=5;aiContacts();assert(a.speed<300);assert(b.speed>150);assert(trafficGap(a.d,b.d)>=4.7);assert(neutralized());assert(a.bodyDamage.front===1&&b.bodyDamage.rear===1);`);
run('low-speed pileup triggers yellow',`cars=cars.slice(0,3);cars.forEach((c,i)=>{c.d=100+i*6;c.speed=40;c.lastContactUntil=10;});elapsed=5;speed=180;controlStep(.01);assert(neutralized());`);
run('clear track permits individual racing lines',`cars=cars.slice(0,2);distance=-1000;cars[0].d=100;cars[1].d=800;cars.forEach(c=>{c.x=0;c.baseX=0;c.trafficTimer=0;});elapsed=20;planTraffic(.01);assert.notEqual(cars[0].trafficTarget,cars[1].trafficTarget);assert(cars.every(c=>Math.abs(c.trafficTarget)<.8));`);
