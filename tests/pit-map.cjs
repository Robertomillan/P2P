const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
let dots=[],maps=[];
const ctx=new Proxy({},{get:()=>()=>{}});
const c={console,assert,ctx,circle:(...p)=>dots.push(p),cars:Array.from({length:32},(_,i)=>({d:i*90,color:'#ffffff'})),distance:120,LENGTH:3200,sessionType:'race',GRID_SIZE:33,lap:1,lapLimit:()=>3,format:()=>'',elapsed:0,lapStart:0,best:0,lastLap:Infinity,difficulty:'hard',pitRequested:true,speed:0,tireCondition:100,health:100,fuel:100,fuelLaps:()=>5,state:'paused',pitPhase:'',flash:0};
vm.createContext(c);vm.runInContext(fs.readFileSync('dist/tracks.js','utf8'),c);vm.runInContext(fs.readFileSync('dist/engine3d.js','utf8')+fs.readFileSync('dist/arcade.js','utf8'),c);
for(const id of ['indianapolis','daytona']){
 c.id=id;vm.runInContext(`Oval3D.setTrack(id);LENGTH=id==='daytona'?4023.36:3200;`,c);
 for(const width of [320,390,430,844,1280]){
  dots=[];c.width=width;vm.runInContext('viewport.width=width;responsiveHUD()',c);
  assert.equal(dots.length,34,'All 32 competitors, player and player outline visible at '+width);
 }
}
vm.runInContext(`for(let d=72;d<=680;d+=8){for(const l of [-33,-29.68,-25,-21.28,-20]){const p=Oval3D.point(d,l);assert.equal(p[1],0,'Pit floor level');assert.equal(p[5],0,'Car level with floor');}assert(Math.abs(Oval3D.point(d,-18)[1]-5*Math.tan(Oval3D.bank(d)))<1e-9);assert(Math.abs(Oval3D.point(d,-18-1e-6)[1]-Oval3D.point(d,-18+1e-6)[1])<1e-5);}const mesh=Oval3D.buildTrack();assert(mesh.data.every(Number.isFinite));`,c);
console.log('PASS: map draws all competitors at 320–1280px, flat Daytona pit/car alignment and continuous ramp to banked track');
