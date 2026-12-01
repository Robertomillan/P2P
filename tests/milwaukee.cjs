// Run with node tests/pit-traffic.cjs. Exercise real physics without a browser.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');
function run(label,code){
 const node=()=>({appendChild(){},value:'medium',style:{},classList:{add(){},remove(){},toggle(){}},addEventListener(){},setAttribute(){},getContext(){return{};}}),nodes={};
 const context={assert,console,Math,performance:{now:()=>0},document:{createElement:node,getElementById:id=>nodes[id]??=node(),querySelector:node,querySelectorAll:()=>[],addEventListener(){},documentElement:{}},window:{matchMedia:()=>({matches:false,addEventListener(){}}),addEventListener(){}},requestAnimationFrame(){},lightMode(){},Oval3D:{curvature:()=>0,bank:()=>0},curve:()=>0};
 vm.createContext(context);vm.runInContext(fs.readFileSync(require('node:path').join(__dirname,'../dist/tracks.js'),'utf8'),context);vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/game.js'),'utf8'),context);
 vm.runInContext(`state='running';totalLaps=50;keys.ArrowUp=true;${code}`,context);console.log('PASS: '+label);
}
run('Milwaukee: all 32 pit stalls clear without overlap',`
 for(const id of ['milwaukee']){
  selectedTrack=id;LENGTH=TRACKS[id].length;reset();state='running';totalLaps=50;distance=1000;speed=300;
  const offset=startOffset();cars.forEach((c,i)=>Object.assign(c,{d:pitLayout().entry+5-i*10-offset,x:PIT_LANE,speed:80,pitPhase:'entry',pitBase:-offset,pitX:PIT_LANE}));
  const completed=new Set();
  for(let step=0;step<60*160&&completed.size<32;step++){
   distance+=300/3.6/60;
   for(const c of cars){if(c.pitPhase)aiPitStep(c,1/60);else{completed.add(c);c.d+=300/3.6/60;c.x=.62;}}
   for(let i=0;i<cars.length;i++)for(let j=i+1;j<cars.length;j++)if(cars[i].pitPhase&&cars[j].pitPhase){const a=cars[i],b=cars[j];assert(Math.abs(a.d-b.d)>=5.7||Math.abs(a.x-b.x)>.22,JSON.stringify({step,i,j,a:{d:a.d,x:a.x,phase:a.pitPhase,slot:a.pitSlot},b:{d:b.d,x:b.x,phase:b.pitPhase,slot:b.pitSlot}}));}
  }
  assert.equal(completed.size,32,'all cars must leave');
 }
`);
run('short oval closes, banking stays finite and AI slows for turns',`
 selectedTrack='milwaukee';LENGTH=TRACKS[selectedTrack].length;OvalTracks.setTrack(selectedTrack);Oval3D.curvature=OvalTracks.curvature;Oval3D.bank=OvalTracks.bank;
 const a=OvalTracks.point(0),b=OvalTracks.point(LENGTH);assert(Math.hypot(a[0]-b[0],a[2]-b[2])<1e-6);
 for(let d=0;d<LENGTH;d+=5){assert(OvalTracks.point(d).every(Number.isFinite));assert(OvalTracks.bank(d)>0&&OvalTracks.bank(d)<.17);}
 assert(pitLayout().end<TRACKS[selectedTrack].straight);assert(pitLayout().first+31*pitLayout().spacing<pitLayout().merge);
 reset();state='running';difficulty='superhard';distance=-700;pitPhase='';const car=cars[0];cars=[car];car.v=335;car.speed=250;car.x=0;car.trafficTarget=0;car.d=TRACKS[selectedTrack].straight-startOffset()+60;
 planTraffic(.1);const turnSpeed=car.trafficSpeed;car.d=80-startOffset();car.trafficTimer=0;planTraffic(.1);assert(turnSpeed<230);assert(car.trafficSpeed>turnSpeed+30);
`);
