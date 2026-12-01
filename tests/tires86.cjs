const fs=require('fs'),vm=require('vm'),assert=require('assert');
const node=()=>({appendChild(){},value:'medium',style:{},classList:{add(){},remove(){},toggle(){}},addEventListener(){},setAttribute(){},getContext(){return{};}}),nodes={};
const c={assert,console,Math,performance:{now:()=>0},document:{createElement:node,getElementById:id=>nodes[id]??=node(),querySelector:node,querySelectorAll:()=>[],addEventListener(){},documentElement:{}},window:{matchMedia:()=>({matches:false,addEventListener(){}}),addEventListener(){}},requestAnimationFrame(){},lightMode(){},p2pBudget:()=>30,racecraftSpark(){},curve:()=>0};
vm.createContext(c);
for(const f of ['tracks','engine3d','career','game','rules','dynamics','pit-service'])vm.runInContext(fs.readFileSync('dist/'+f+'.js','utf8'),c);
vm.runInContext(`
selectedTrack='valeverde';Oval3D.setTrack(selectedTrack);const d=1300-OvalTracks.startLine();
assert.equal(tireSurface(d,17),0,'Paved apron stays clean');assert.equal(tireSurface(d,22),1,'Runoff gravel');assert.equal(tireSurface(d,40),2,'Grass beyond gravel');assert.equal(tireSurface(d,22,true),0,'Pit excluded');
const pit=OvalTracks.pit(selectedTrack);assert.equal(tireSurface((pit.paveStart+pit.paveEnd)/2-OvalTracks.startLine(),-27),0,'Pit paving excluded even before pit phase');
function dirty(hz,lane=22/14){const a=newAxleTires(90);for(let i=0;i<hz;i++)stepTireDirt(a,1/hz,180,d,lane,0);return a;}
const a=dirty(30),b=dirty(120);assert(a.front.dirt>.8);assert(Math.abs(a.front.dirt-b.front.dirt)<1e-8,'Rate independent');assert.equal(a.front.grass,0);
const grass=dirty(60,40/14);assert(grass.front.grass>.9);const still=JSON.stringify(a);stepTireDirt(a,4,0,d,0);assert.equal(JSON.stringify(a),still,'Stationary dirt remains');
const first=a.front.dirt;stepTireDirt(a,1,180,d,0);assert(a.front.dirt<first&&a.front.dirt>0,'Gradual cleaning');stepTireDirt(a,5,180,d,0);assert.equal(a.front.dirt,0,'Clean after sufficient distance');
const rotated=newAxleTires();stepTireDirt(rotated,1,180,d,17/14,Math.PI/2);assert(rotated.front.dirt>0&&rotated.rear.dirt===0,'Yaw places axles on different surfaces');
assert(tireDirtGrip(b.front,.35)>tireDirtGrip(b.front,1),'Smooth assistance');assert(tireDirtGrip({dirt:1},1)>=.9,'Loss bounded');
resetAxleTires(b);assert.equal(b.front.dirt,0);assert.equal(b.rear.grass,0,'New tyres clean');
selectedTrack='portazur';Oval3D.setTrack(selectedTrack);assert.equal(tireSurface(1200,22),0,'Urban walls do not create grass');
selectedTrack='indianapolis';Oval3D.setTrack(selectedTrack);for(const lane of [0,14.1,16.5])assert.equal(tireSurface(1200,lane),0,'Oval asphalt clean');
camera='chase';toggleCamera();assert.equal(camera,'close');toggleCamera();assert.equal(camera,'cockpit');toggleCamera();assert.equal(camera,'sky');toggleCamera();assert.equal(camera,'chase');
const near=Oval3D.drivingCamera('close'),far=Oval3D.drivingCamera('chase');assert(near.back<far.back&&near.height<far.height);
// Entire 5.2 m x 2.6 m car fits a 65-degree landscape projection at rest.
const eye=[0,near.height,-near.back],aim=[0,1.15,34],view=Oval3D.look(eye,aim),proj=Oval3D.perspective(65*Math.PI/180,16/9,.15,1450);
const mul=(m,v)=>[0,1,2,3].map(i=>m[i]*v[0]+m[i+4]*v[1]+m[i+8]*v[2]+m[i+12]*v[3]);
for(const x of [-1.3,1.3])for(const y of [0,1.8])for(const z of [-2.6,2.6]){const p=mul(proj,mul(view,[x,y,z,1]));assert(p[3]>0);assert(Math.abs(p[0]/p[3])<1&&Math.abs(p[1]/p[3])<1,'Whole car fits close camera '+JSON.stringify({x,y,z,p}));}
`,c);
console.log('PASS tyre surfaces, yaw, dirt/cleaning, stationary, timestep, assistance, replacement and close camera framing/cycle');
