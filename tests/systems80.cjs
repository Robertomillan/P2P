const fs=require('fs'),vm=require('vm'),assert=require('assert');
const node=()=>({appendChild(){},value:'medium',style:{},classList:{add(){},remove(){},toggle(){}},addEventListener(){},setAttribute(){},getContext(){return{};}}),nodes={};
const c={assert,console,Math,performance:{now:()=>0},document:{createElement:node,getElementById:id=>nodes[id]??=node(),querySelector:node,querySelectorAll:()=>[],addEventListener(){},documentElement:{}},window:{matchMedia:()=>({matches:false,addEventListener(){}}),addEventListener(){}},requestAnimationFrame(){},lightMode(){},p2pBudget:()=>30,racecraftSpark(){},curve:()=>0};
vm.createContext(c);for(const f of ['tracks','engine3d','career','game','rules','dynamics','audio'])vm.runInContext(fs.readFileSync('dist/'+f+'.js','utf8'),c);
vm.runInContext(`
const near=(a,b)=>assert(Math.abs(a-b)<1e-5,a+' vs '+b);
state='running';totalLaps=10;globalThis.raceWet=false;globalThis.raceTime='day';globalThis.say=()=>{};elapsed=20;cars=[];
setPitLimiter(true);let v=300;for(let i=0;i<360;i++)v=limitPlayerSpeed(v+55/120,v,1/120);near(v,120);near(limitPlayerSpeed(90,100,.1),90);setPitLimiter(false);near(limitPlayerSpeed(150,149,.01),150);
speed=120;rules.penalty=0;pitEntrySpeedCheck();assert.equal(rules.penalty,0);speed=121;pitEntrySpeedCheck();assert.equal(rules.penalty,10);
distance=-1000;const move=pitMove(200,300,PIT_LANE,0,Infinity,.01);assert(move.speed<=120);assert(move.d-200<=120/3.6*.01+1e-9);
const a=newAxleTires(90);for(let i=0;i<1200;i++)stepAxleTires(a,1/120,200,1,1,0,0);assert(a.front.temp>a.rear.temp);assert(a.front.condition<a.rear.condition);
const b=newAxleTires(90);for(let i=0;i<1200;i++)stepAxleTires(b,1/120,80,.6,0,1,0);assert(b.rear.temp>b.front.temp);assert(b.rear.condition<b.front.condition);
assert(axleGrip({temp:90,condition:100})>axleGrip({temp:150,condition:10}));resetAxleTires(b);assert.equal(b.rear.condition,100);assert.equal(b.front.temp,58);
resetChassis();assert.equal(playerAxles().front.condition,100);assert.equal(chassis.rearSlide,0);
for(const id of Object.keys(OvalTracks.definitions)){Oval3D.setTrack(id);for(let d=0;d<500;d+=5){const wheels=Oval3D.wheelContacts(d,13.2,.2);assert.equal(wheels.length,4);assert(wheels.every(v=>Number.isFinite(v)&&Math.abs(v)<=.10001));}}
Oval3D.setTrack('indianapolis');const leftEdge=Oval3D.wheelContacts(45,17,0);assert(Math.abs(leftEdge[0]-leftEdge[1])>.00001,'independent lateral wheel contacts');
const targets=trafficAudioTargets([{id:0,d:5,x:-.4,speed:250},{id:1,d:5,x:.4,speed:250},{id:2,d:-10,x:0,speed:280},{id:3,d:9,x:0,speed:200,removed:true}],0,0,250,0,3200);
assert(targets.find(c=>c.id===0).side<0);assert(targets.find(c=>c.id===1).side>0);assert(targets.find(c=>c.id===2).forward<0);assert(!targets.some(c=>c.id===3));
const many=Array.from({length:33},(_,id)=>({id,d:id,x:0,speed:250}));assert.equal(trafficAudioTargets(many,0,0,250,0,3200).length,4);
assert.equal(trafficAudioTargets([{id:1,d:150,x:0,speed:300}],0,0,250,0,3200).length,0);
`,c);console.log('PASS limiter, axle heat/wear, four-wheel contact and positional audio selection');
vm.runInContext(fs.readFileSync('dist/indy-model.js','utf8'),c);
for(const f of ['racecraft','experience'])vm.runInContext(fs.readFileSync('dist/'+f+'.js','utf8').split('/* ---------- Wiring ---------- */')[0].split('\n').filter(l=>!l.startsWith('for(const [key,layout]')).join('\n'),c);
vm.runInContext(`
globalThis.inputThrottle=()=>1;globalThis.inputBrake=()=>0;globalThis.inputSteer=()=>0;
reset();resetChassis();state='running';speed=180;elapsed=20;
for(let i=0;i<1200;i++)updateStep(1/120);
assert(Number.isFinite(speed)&&Number.isFinite(distance));assert(cars.every(c=>Number.isFinite(c.d)&&c.axles&&Number.isFinite(c.axles.front.temp)));
assert(playerAxles().rear.condition<100);
const serviced=cars[0];serviced.pitPhase='service';serviced.pitTimer=.01;serviced.axles.front.condition=12;serviced.axles.rear.temp=150;advancePit(serviced,.02,serviced);assert.equal(serviced.axles.front.condition,100);assert.equal(serviced.axles.rear.temp,58);
`,c);console.log('PASS ten-second real simulation with 32 rivals and pit tire reset');
class Param{constructor(){this.value=0;}setTargetAtTime(v){this.value=v;}setValueAtTime(v){this.value=v;}cancelScheduledValues(){}}
const audioNode=()=>({gain:new Param(),frequency:new Param(),Q:new Param(),threshold:new Param(),knee:new Param(),ratio:new Param(),positionX:new Param(),positionY:new Param(),positionZ:new Param(),connect(){},start(){},setPeriodicWave(){}});
c.window.AudioContext=class{constructor(){this.currentTime=0;this.sampleRate=100;this.destination={};}createGain(){return audioNode();}createDynamicsCompressor(){return audioNode();}createBiquadFilter(){return audioNode();}createPeriodicWave(){return{};}createOscillator(){return audioNode();}createBuffer(){return {getChannelData:()=>new Float32Array(200)};}createBufferSource(){return audioNode();}createPanner(){return audioNode();}};
vm.runInContext(`const audioTest=new RaceAudio();audioTest.traffic([{id:7,d:5,x:.4,speed:250}],0,0,250,0,3200,true);assert.equal(audioTest.trafficVoices.length,4);const voice=audioTest.trafficVoices.find(v=>v.id===7);assert(voice&&voice.gain.gain.value>0&&voice.panner.positionX.value>0);audioTest.silence();assert.equal(audioTest.trafficBus.gain.value,0);assert.equal(audioTest.master.gain.value,0);`,c);
console.log('PASS four pooled audio voices, position and immediate mute');
