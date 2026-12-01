// Run with node tests/pit-traffic.cjs. Exercise real physics without a browser.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');
function run(label,code){
 const node=()=>({appendChild(){},value:'medium',style:{},classList:{add(){},remove(){},toggle(){}},addEventListener(){},setAttribute(){},getContext(){return{};}}),nodes={};
 const handlers={},app={addListener:(name,fn)=>handlers[name]=fn,exitApp:()=>{context.exited=true;return Promise.resolve()}};const context={assert,console,Math,handlers,performance:{now:()=>0},document:{createElement:node,getElementById:id=>nodes[id]??=node(),querySelector:node,querySelectorAll:()=>[],addEventListener(){},documentElement:{}},window:{Capacitor:{isNativePlatform:()=>true,Plugins:{App:app}},matchMedia:()=>({matches:false,addEventListener(){}}),addEventListener(){}},requestAnimationFrame(){},lightMode(){},Oval3D:{curvature:()=>0,bank:()=>0},curve:()=>0};
 vm.createContext(context);vm.runInContext(fs.readFileSync(require('node:path').join(__dirname,'../dist/tracks.js'),'utf8'),context);vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/game.js'),'utf8'),context);
 vm.runInContext(`state='running';totalLaps=50;keys.ArrowUp=true;${code}`,context);console.log('PASS: '+label);
}



run('pause menu, resume, restart and return to setup',`
 state='running';distance=500;elapsed=12;pause();assert.equal(state,'paused');assert.equal($('pause-actions').hidden,false);assert.equal($('setup').hidden,true);
 pause();assert.equal(state,'running');assert.equal(distance,500);assert.equal(elapsed,12);assert.equal($('pause-actions').hidden,true);
 state='countdown';countdown=2;pause();pause();assert.equal(state,'countdown');assert.equal(countdown,2);
 pause();returnToMenu();assert.equal(state,'ready');assert.equal($('setup').hidden,false);assert.equal(distance,0);assert.equal($('pause-actions').hidden,true);
 Oval3D.setTrack=()=>{};$('track-choice').value='pocono';$('laps').value=10;$('difficulty').value='hard';$('start-mode').value='rolling';
 $('restart-race').onclick();assert.equal(state,'countdown');assert.equal(selectedTrack,'pocono');assert.equal(totalLaps,10);assert.equal(difficulty,'hard');assert.equal(cars.length,32);assert.equal($('overlay').style.display,'none');
`);
run('Android back, background pause and exit hook',`
 assert.equal($('exit-game').hidden,false);state='running';handlers.backButton();assert.equal(state,'paused');handlers.backButton();assert.equal(state,'running');handlers.appStateChange({isActive:false});assert.equal(state,'paused');$('exit-game').onclick();assert.equal(exited,true);
`);
