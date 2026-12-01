// Run with node tests/pit-traffic.cjs. Exercise real physics without a browser.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');
function run(label,code){
 const node=()=>({appendChild(){},value:'medium',style:{},classList:{add(){},remove(){},toggle(){}},listeners:{},addEventListener(n,f){(this.listeners[n]??=[]).push(f)},click(){this.onclick?.()},setAttribute(){},getContext(){return{};}}),nodes={};
 const controls=['ArrowUp','ArrowLeft','ArrowRight','ArrowDown'].map(key=>Object.assign(node(),{dataset:{key}}));const handlers={},app={addListener:(name,fn)=>handlers[name]=fn,exitApp:()=>{context.exited=true;return Promise.resolve()}};const context={assert,console,Math,handlers,controls,performance:{now:()=>0},document:{createElement:node,getElementById:id=>nodes[id]??=node(),querySelector:node,querySelectorAll:sel=>sel==='[data-key]'?controls:sel==='header button'?[nodes.pause??=node()]:[],addEventListener(){},documentElement:{}},window:{ontouchstart:null,Capacitor:{isNativePlatform:()=>true,Plugins:{App:app}},matchMedia:()=>({matches:false,addEventListener(){}}),addEventListener(){}},requestAnimationFrame(){},lightMode(){},Oval3D:{curvature:()=>0,bank:()=>0},curve:()=>0};
 vm.createContext(context);vm.runInContext(fs.readFileSync(require('node:path').join(__dirname,'../dist/tracks.js'),'utf8'),context);vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/game.js'),'utf8'),context);
 vm.runInContext(`state='running';totalLaps=50;keys.ArrowUp=true;${code}`,context);console.log('PASS: '+label);
}



run('two-finger steering, intermittent throttle, cancellation and pause',`
 keys.ArrowUp=false;
 const fire=(b,n,ids)=>{const e={changedTouches:ids.map(identifier=>({identifier})),preventDefault(){}};for(const fn of b.listeners[n]||[])fn(e)};
 const gas=controls[0],left=controls[1];fire(gas,'touchstart',[1]);fire(left,'touchstart',[2]);assert(held('ArrowUp')&&held('ArrowLeft'));
 fire(gas,'touchend',[1]);assert(!held('ArrowUp')&&held('ArrowLeft'));fire(gas,'touchstart',[3]);assert(held('ArrowUp')&&held('ArrowLeft'));
 fire(left,'touchcancel',[2]);assert(held('ArrowUp')&&!held('ArrowLeft'));
 fire($('pause'),'touchstart',[4]);assert.equal(state,'paused');assert(!held('ArrowUp'));assert.equal(touchPointers.size,0);
 fire(gas,'touchend',[3]);pause();assert.equal(state,'running');assert(!held('ArrowUp'));
`);
