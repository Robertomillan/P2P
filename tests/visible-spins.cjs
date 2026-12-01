// Run with node tests/pit-traffic.cjs. Exercise real physics without a browser.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');
function run(label,code){
 const node=()=>({appendChild(){},value:'medium',style:{},classList:{add(){},remove(){},toggle(){}},addEventListener(){},setAttribute(){},getContext(){return{};}}),nodes={};
 const context={assert,console,Math,performance:{now:()=>0},document:{createElement:node,getElementById:id=>nodes[id]??=node(),querySelector:node,querySelectorAll:()=>[],addEventListener(){},documentElement:{}},window:{matchMedia:()=>({matches:false,addEventListener(){}}),addEventListener(){}},requestAnimationFrame(){},lightMode(){},p2pBudget:()=>30,racecraftSpark(){},Oval3D:{curvature:()=>0,bank:()=>0},curve:()=>0};
 vm.createContext(context);vm.runInContext(fs.readFileSync(require('node:path').join(__dirname,'../dist/tracks.js'),'utf8'),context);vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/career.js'),'utf8'),context);vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/game.js'),'utf8'),context);
 vm.runInContext(`state='running';totalLaps=50;keys.ArrowUp=true;${code}`,context);console.log('PASS: '+label);
}



run('strong impact rotates visibly before recovering',`const m={time:0,yaw:0,omega:0,slip:0};setSpin(m,1,40);let angle=0;for(let i=0;i<120;i++){advanceSpin(m,1/120);angle=Math.max(angle,Math.abs(m.yaw));}assert(angle>Math.PI/2);for(let i=0;i<1200;i++)advanceSpin(m,1/120);assert.equal(m.time,0);`);
run('rivals spin on offset rear impact without immediate yellow',`cars=cars.slice(0,2);const [a,b]=cars;a.d=100;b.d=104.6;a.x=0;b.x=.1;a.speed=250;b.speed=220;elapsed=5;aiContacts();assert(a.motion.spinFree>0&&b.motion.spinFree>0);let peak=0;for(let i=0;i<120;i++){advanceSpin(a.motion,1/120);peak=Math.max(peak,Math.abs(a.motion.yaw));}assert(peak>1);assert(!neutralized());`);
run('centered rear bump does not invent rotation',`cars=cars.slice(0,2);const [a,b]=cars;a.d=100;b.d=104.6;a.x=b.x=0;a.speed=230;b.speed=200;elapsed=5;aiContacts();assert.equal(a.motion.time,0);assert.equal(b.motion.time,0);`);
run('reset removes residual free spin',`playerMotion.spinFree=1;reset();assert.equal(playerMotion.spinFree,0);`);

run('quarter-panel contact spins at race speed but a parking-speed tap does not',`const fast={yaw:0,slip:0},slow={yaw:0,slip:0};contactSpin(fast,4,.8,260,true);contactSpin(slow,4,.8,25,true);let peak=0,low=0;for(let i=0;i<240;i++){advanceSpin(fast,1/120);advanceSpin(slow,1/120);peak=Math.max(peak,Math.abs(fast.yaw));low=Math.max(low,Math.abs(slow.yaw));}assert(peak>1.5);assert(low<.4);`);
run('countersteering catches a moderate slide, steering into it worsens it',`const a={yaw:0,slip:0},b={yaw:0,slip:0};setSpin(a,1,10);setSpin(b,1,10);let pa=0,pb=0;for(let i=0;i<60;i++){advanceSpin(a,1/120,-1);advanceSpin(b,1/120,1);pa=Math.max(pa,Math.abs(a.yaw));pb=Math.max(pb,Math.abs(b.yaw));}assert(pa<pb*.7);`);
run('step size does not determine spin outcome',`const a={yaw:0,slip:0},b={yaw:0,slip:0};setSpin(a,1,18);setSpin(b,1,18);for(let i=0;i<120;i++)advanceSpin(a,1/120);for(let i=0;i<60;i++)advanceSpin(b,1/60);assert(Math.abs(a.yaw-b.yaw)<.06);`);

run('mirrored rear-quarter sides produce mirrored rotation',`function hit(sign){reset();cars=cars.slice(0,2);const [a,b]=cars;a.d=100;b.d=97;a.x=0;b.x=sign*.179;a.speed=b.speed=250;a.lateralV=sign*.3;b.lateralV=0;elapsed=5;aiContacts();return a.motion.omega;}const left=hit(-1),right=hit(1);assert(Math.abs(right)>.5);assert(Math.abs(left+right)<1e-9);`);
run('smooth default and increasing player difficulty without changing rivals',`assert.equal(handlingMode,'smooth');const peaks=[];for(const mode of ['smooth','balanced','raw']){handlingMode=mode;Object.assign(playerMotion,{time:0,yaw:0,omega:0,slip:0,spinFree:0});setSpin(playerMotion,1,18);let peak=0;for(let i=0;i<240;i++){advanceSpin(playerMotion,1/120);peak=Math.max(peak,Math.abs(playerMotion.yaw));}peaks.push(peak);const ai={};setSpin(ai,1,18);assert.equal(ai.omega,18/6.5);}assert(peaks[0]<.4);assert(peaks[1]>peaks[0]*2);assert(peaks[2]>peaks[1]);`);
run('menu choice persists and can be changed while paused',`state='paused';const saved={};globalThis.localStorage={setItem:(k,v)=>saved[k]=v};$('handling-mode').value='balanced';$('handling-mode').onchange();assert.equal(handlingMode,'balanced');assert.equal(saved['indy-handling'],'balanced');assert($('handling-help').textContent.includes('moderado'));reset();assert.equal(handlingMode,'balanced');`);
