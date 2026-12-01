// Run with node tests/pit-traffic.cjs. Exercise real physics without a browser.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');
function run(label,code){
 const node=()=>({appendChild(){},value:'medium',style:{},classList:{add(){},remove(){},toggle(){}},addEventListener(){},setAttribute(){},getContext(){return{};}}),nodes={};
 const context={assert,console,Math,performance:{now:()=>0},document:{createElement:node,getElementById:id=>nodes[id]??=node(),querySelector:node,querySelectorAll:()=>[],addEventListener(){},documentElement:{}},window:{matchMedia:()=>({matches:false,addEventListener(){}}),addEventListener(){}},requestAnimationFrame(){},lightMode(){},Oval3D:{curvature:()=>0,bank:()=>0},curve:()=>0};
 vm.createContext(context);vm.runInContext(fs.readFileSync(require('node:path').join(__dirname,'../dist/tracks.js'),'utf8'),context);vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/game.js'),'utf8'),context);
 vm.runInContext(`state='running';totalLaps=50;keys.ArrowUp=true;${code}`,context);console.log('PASS: '+label);
}



run('wake follows alignment, speed, distance and lap wrap',`
 const lead={d:40,x:0,speed:280};const a=aeroSample(0,0,280,[lead]);assert(a.draft>0&&a.wake>0);assert.equal(aeroSample(0,.6,280,[lead]).draft,0);assert.equal(aeroSample(0,0,80,[lead]).draft,0);assert.equal(aeroSample(50,0,280,[lead]).draft,0);assert(aeroSample(LENGTH-20,0,280,[{...lead,d:20}]).draft>0);
 for(const invalid of [{pitPhase:'service'},{retired:true},{removed:true},{motion:{time:1}},{speed:0}])assert.equal(aeroSample(0,0,280,[{...lead,...invalid}]).draft,0);
`);
run('aero transitions are smooth, bounded and independent of step size',`
 const a={draft:0,wake:0},b={draft:0,wake:0};for(let i=0;i<120;i++)smoothAero(a,{draft:1,wake:1},1/120);for(let i=0;i<60;i++)smoothAero(b,{draft:1,wake:1},1/60);assert(Math.abs(a.draft-b.draft)<1e-10);assert(a.draft>0&&a.draft<1);const before=a.draft;smoothAero(a,{draft:0,wake:0},1/120);assert(a.draft<before&&a.draft>before*.9);reset();assert.equal(playerAero.draft,0);
`);
run('dirty air reduces corner margin without random yaw or straight penalty',`
 const clean=tireResponse(280,.003,0,false,false,'medium',100,0),dirty=tireResponse(280,.003,0,false,false,'medium',100,1);assert(dirty.load>clean.load);assert(dirty.grip<=clean.grip);assert(dirty.load<clean.load*1.17);assert.equal(tireResponse(280,0,0,false,false,'medium',100,1).load,0);
`);
run('rival uses tow when unable to pass and commits to clear overtake',`
 elapsed=20;distance=-1000;cars=cars.slice(0,2);const [a,b]=cars;a.d=100;a.x=0;a.v=265;a.speed=270;a.aggression=.5;b.d=150;b.x=.1;b.v=280;b.speed=280;planTraffic(.1);assert.equal(a.raceIntent,'draft');assert.equal(a.trafficTarget,b.x);
 a.laneHold=0;a.trafficTimer=0;a.v=320;a.speed=300;b.speed=230;planTraffic(.1);assert.equal(a.raceIntent,'pass');assert(Math.abs(a.trafficTarget-a.x)>.3);
`);
run('yellow prevents tactical attacks and occupied lanes cannot be crossed',`
 elapsed=20;distance=-1000;cars=cars.slice(0,3);const [a,b,c]=cars;a.d=100;a.x=0;a.v=320;a.speed=280;a.trafficTarget=0;b.d=160;b.x=0;b.speed=270;c.d=100;c.x=.65;c.speed=280;raceControl.yellowUntil=elapsed+10;planTraffic(.1);assert.equal(a.trafficTarget,0);assert(!a.raceIntent);raceControl.yellowUntil=0;a.trafficTimer=0;planTraffic(.1);assert(a.trafficTarget<0,'occupied right lane must not be selected');
`);
