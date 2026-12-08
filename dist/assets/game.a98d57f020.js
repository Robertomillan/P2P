'use strict';
const $=id=>document.getElementById(id),canvas=$('game'),ctx=canvas.getContext('2d');
const W=960,H=600,MAX=340,keys={},colors=['#ed5f40','#49a1ed','#f4dd59','#e8e7d8','#9d80da','#47cda5'];
let LENGTH=3200,selectedTrack='indianapolis';
const TRACKS=OvalTracks.definitions;
function selectTrack(){selectedTrack=TRACKS[$('track-choice').value]?$('track-choice').value:'indianapolis';LENGTH=TRACKS[selectedTrack].length;GRID_SIZE=TRACKS[selectedTrack].grid||33;ROLL_SPEED=TRACKS[selectedTrack].rollSpeed||180;Oval3D.setTrack(selectedTrack);aiLapCache.clear();aiRoadProfiles.clear();$('track-help').textContent=TRACKS[selectedTrack].help;$('start-mode').onchange?.();}
$('track-choice').onchange=selectTrack;
let resumeState='running';
let camera='chase',lastLap=Infinity,rpm=0;
ctx.imageSmoothingEnabled=true;
let state='ready',distance=0,x=0,speed=0,health=100,elapsed=0,lapStart=0,best=Infinity,lap=1,steer=0,flash=0,countdown=0,cars=[],last=0,noticeTime=0,muted=false,audio,osc,gain,collisionCooldown=0;
const LEVELS={easy:{ai:235,spread:42,drift:.38,damage:.55},medium:{ai:263,spread:45,drift:.65,damage:1},hard:{ai:290,spread:42,drift:.9,damage:1.4},superhard:{ai:330,spread:11,drift:.9,damage:1.4}};
let startMode='rolling',sessionType='race',qualPosition=33,qualTime=Infinity,wallCooldown=0;
const ROLL_SECONDS=3.5;let GRID_SIZE=33,ROLL_SPEED=180;
const PAINTS={'#ff8b08':'Laranja','#49a1ed':'Azul','#ed5f40':'Vermelho','#47cda5':'Verde','#f4dd59':'Amarelo','#e8e7d8':'Branco','#9d80da':'Roxo','#333b49':'Grafite'};
let playerColor='#ff8b08';
const playerMotion={time:0,duration:0,yaw:0,slip:0,turn:1};
// Player assistance is independent of rival difficulty and persists on this device.
const HANDLING={smooth:{impact:.42,free:.5,damping:1.8,oversteer:.35},balanced:{impact:.7,free:.75,damping:1.35,oversteer:.65},raw:{impact:1,free:1,damping:1,oversteer:1}};
let handlingMode='smooth';
try{const saved=localStorage.getItem('indy-handling');if(Object.hasOwn(HANDLING,saved))handlingMode=saved;}catch{}
function handlingProfile(){return HANDLING[handlingMode];}
function updateHandling(){
 const select=$('handling-mode');if(!select)return;
 select.value=handlingMode;
 $('handling-help').textContent={smooth:'Mais auxílio para segurar a traseira e recuperar toques. Recomendado para começar.',balanced:'Auxílio moderado. Toques fortes exigem correção.',raw:'Menos auxílio. Mantém a resposta mais exigente da versão 67.'}[handlingMode];
}
updateHandling();
if($('handling-mode'))$('handling-mode').onchange=()=>{const value=$('handling-mode').value;handlingMode=Object.hasOwn(HANDLING,value)?value:'smooth';try{localStorage.setItem('indy-handling',handlingMode);}catch{}updateHandling();};
// Impact response: angular momentum and lateral impulse decay with grip.
// Contact rotation keeps angular momentum until the tyres regain grip.
function setSpin(motion,direction,severity){const assist=motion===playerMotion?handlingProfile():HANDLING.raw;severity*=assist.impact;const strong=severity>=8;motion.omega=Math.max(-8,Math.min(8,(motion.omega||0)+direction*severity/(strong?6.5:15)));motion.time=1;motion.spinFree=Math.max(motion.spinFree||0,strong?Math.min(1.65,.35+severity*.035)*assist.free:0);motion.slip=(motion.slip||0)+direction*Math.min(.65,severity/150);}
function recoveryTraction(motion){return Math.max(0,Math.min(1,1-Math.abs(headingError(motion))/.9-Math.abs(motion.omega||0)*.12-Math.abs(motion.slip||0)*.3));}
function recoveryDrag(motion){return Math.min(65,Math.abs(Math.sin(headingError(motion)))*28+Math.abs(motion.omega||0)*4+Math.abs(motion.slip||0)*10);}
// So o jogador pode ficar virado: angulo em relacao ao sentido (normal ou contramao) mais proximo.
function headingError(motion){const y=motion.yaw||0;return motion===playerMotion&&Math.abs(y)>Math.PI/2?y-Math.sign(y)*Math.PI:y;}
function playerWay(){return playerMotion.reversed?-1:1;}
// Entra no pit quem pediu ou quem dirige para fora da linha interna na janela de entrada.
function wantsPit(){return !playerMotion.reversed&&(pitRequested||sessionType==='race'&&x<=-1.02);}
function advanceSpin(motion,dt,correction=0,braking=false,throttle=0){
 if(!motion.time)return;
 let yaw=motion.yaw||0,omega=motion.omega||0;const free=(motion.spinFree||0)>0;
 motion.spinFree=Math.max(0,(motion.spinFree||0)-dt*(braking?1.2:1));
 const assist=motion===playerMotion?handlingProfile():HANDLING.raw;
 const lift=1-Math.max(0,Math.min(1,throttle));
 const grip=(free?(braking?.95:.45):(braking?3.8:2.7))*assist.damping*(.85+.15*lift);
 // Countersteer can catch an early slide; it cannot instantly cancel a large spin.
 omega+=((free?0:-headingError(motion)*3.8)+correction*(free?2.8:1.1)*( .8+.2*lift))*dt;
 omega*=Math.exp(-grip*dt);yaw+=omega*dt;
 motion.yaw=Math.atan2(Math.sin(yaw),Math.cos(yaw));motion.omega=omega;motion.slip*=Math.exp(-grip*dt);
 if(!motion.spinFree&&Math.abs(headingError(motion))<.025&&Math.abs(omega)<.06&&Math.abs(motion.slip)<.015){motion.reversed=motion===playerMotion&&Math.abs(motion.yaw)>Math.PI/2;motion.time=0;motion.yaw=motion.reversed?Math.PI:0;motion.omega=0;motion.slip=0;}
}
// Shared player/AI response: speed, lever arm and rear-axle contact set the yaw impulse.
function contactSpin(motion,impact,arm,velocity,rearAxle=false){
 const leverage=Math.max(-1,Math.min(1,arm)),pace=Math.max(.12,Math.min(1.25,velocity/210));
 // Small taps cause displacement, not a sudden switch to a free spin.
 const severity=Math.max(0,impact-.6)*Math.abs(leverage)*4.2*pace*(rearAxle?1.3:1);
 if(severity<=1.2)return severity;
 const assist=motion===playerMotion?handlingProfile():HANDLING.raw,force=(severity-1.2)*assist.impact;
 const blend=Math.max(0,Math.min(1,(force-4)/8)),inverse=1/15+(1/6.5-1/15)*blend;
 motion.omega=Math.max(-8,Math.min(8,(motion.omega||0)+Math.sign(leverage)*force*inverse));
 motion.spinFree=Math.max(motion.spinFree||0,Math.min(1.65,Math.max(0,force-7)*.08)*assist.free);
 motion.slip=(motion.slip||0)+Math.sign(leverage)*Math.min(.65,force/150);motion.time=1;motion.reaction=.25;
 return severity;
}
// Same momentum transfer and lateral impulse for player/rival and rival/rival contact.
function resolveCarContact(a,b,impact,arm,front,side,longitudinal,rearA,rearB){
 const velocityA=a.speed,velocityB=b.speed;
 if(longitudinal){const impulse=impact*3.6*.5;a.speed=Math.max(0,a.speed-front*impulse);b.speed=Math.max(0,b.speed+front*impulse);}
 else{const push=Math.min(.65,impact/35);a.motion.slip=(a.motion.slip||0)+side*push;b.motion.slip=(b.motion.slip||0)-side*push;a.speed=Math.max(0,a.speed-impact*.35);b.speed=Math.max(0,b.speed-impact*.35);a.lateralV=(a.lateralV||0)+side*push;b.lateralV=(b.lateralV||0)-side*push;}
 contactSpin(a.motion,impact,arm,velocityA,rearA);contactSpin(b.motion,impact,arm,velocityB,rearB);
 if(!longitudinal)for(const c of [a,b])if(Math.abs(c.motion.slip)>.015)c.motion.time=1;
}
function rivalRecoveryControls(motion,dt){
 motion.reaction=Math.max(0,(motion.reaction||0)-dt);
 const yaw=motion.yaw||0,omega=motion.omega||0;
 return {steer:motion.reaction?0:Math.max(-1,Math.min(1,-yaw*1.3-omega*.45)),brake:Math.abs(yaw)>1.1,throttle:Math.abs(yaw)<.25&&Math.abs(omega)<.5?.6:0};
}
const touchPointers=new Map(),mobileInput=window.matchMedia('(pointer: coarse) and (hover: none)');
let autoAccelerate=false;
function held(key){return !!keys[key]||[...touchPointers.values()].includes(key);}
function clearControls(){Object.keys(keys).forEach(k=>keys[k]=false);touchPointers.clear();}
function throttle(){return !(held('ArrowDown')||held('s'))&&(held('ArrowUp')||held('w')||(mobileInput.matches&&autoAccelerate));}
function setAuto(value){autoAccelerate=!!value;$('auto-accelerate').checked=autoAccelerate;$('auto-toggle').textContent=autoAccelerate?'AUTO: ON':'AUTO: OFF';$('auto-toggle').setAttribute('aria-pressed',String(autoAccelerate));}
function mobileControls(){document.querySelectorAll('.mobile-auto').forEach(e=>e.hidden=!mobileInput.matches);if(!mobileInput.matches)clearControls();}
$('auto-accelerate').onchange=()=>setAuto($('auto-accelerate').checked);
$('auto-toggle').onclick=()=>setAuto(!autoAccelerate);
mobileInput.addEventListener?.('change',mobileControls);mobileControls();
$('car-color').onchange=()=>{const paint=$('car-color').value;playerColor=PAINTS[paint]?paint:'#ff8b08';$('paint-chip').style.backgroundColor=playerColor;};
// Arcade tire envelope: banking supports cornering, braking consumes grip.
let lateralVelocity=0,gripLoad=0,tireCondition=100,tireWarning=false;
const playerAero={draft:0,wake:0};
const PIT_SECONDS=8,FUEL_RANGE_METRES=24000;
const freshDamage=()=>({front:0,rear:0,left:0,right:0});let playerDamage=freshDamage(),playerServiceTotal=8,bodyDebris=[];
function repairDuration(d){return PIT_SECONDS+(d?Math.ceil(d.front*5+d.rear*7+(d.left+d.right)*2):0);}
function damageGrip(d){return d?Math.max(.6,1-d.front*.22-d.rear*.18):1;}
function damageDrag(d){return d?d.front*.012+d.rear*.018+(d.left+d.right)*.035:0;}
function hitBody(d,part,impact){if(!d||impact<3)return false;const before=d[part]||0;d[part]=Math.min(1,before+(impact-3)/(part==='front'||part==='rear'?25:38));const detached=before<1&&d[part]>=1;if(detached&&(part==='front'||part==='rear')){const source=d===playerDamage?{d:distance,x,speed}:cars.find(c=>c.bodyDamage===d);if(source){bodyDebris.push({d:source.d,x:source.x,speed:source.speed,born:elapsed,part});if(bodyDebris.length>12)bodyDebris.shift();if(Math.abs(source.x)<1.2){raceControl.debrisUntil=Math.max(raceControl.debrisUntil,elapsed+6);incident('DESTROÇOS NA PISTA');}}}return detached;}
function impactPart(longitudinal,front,side,yaw=0){const z=longitudinal?front:0,l=longitudinal?0:side,localZ=z*Math.cos(yaw)+l*Math.sin(yaw),localX=l*Math.cos(yaw)-z*Math.sin(yaw);return Math.abs(localZ)>Math.abs(localX)?(localZ>0?'front':'rear'):(localX>0?'right':'left');}

let fuel=100,fuelWarning=0,emptyFuelTime=0;
function consumeFuel(amount,metres,effort=1){return Math.max(0,amount-Math.max(0,metres)*100/FUEL_RANGE_METRES*(.72+.28*Math.max(0,Math.min(1,effort))));}
function fuelLaps(amount){return Math.max(0,amount)/100*FUEL_RANGE_METRES/LENGTH;}
// Shared condition assessment informs pace, braking, overtaking and pit planning.
function aiCondition(c){
 const front=c.axles?.front,rear=c.axles?.rear,tires=Math.max(0,Math.min(front?.condition??c.tires??100,rear?.condition??c.tires??100));
 const tempGrip=t=>t<50?.86:t<88?.86+.14*(t-50)/38:t<=108?1:Math.max(.8,1-(t-108)*.005);
 const thermal=Math.min(tempGrip(front?.temp??90)*tireDirtGrip(front),tempGrip(rear?.temp??90)*tireDirtGrip(rear));
 const wear=Math.max(0,(55-tires)/55),damage=1-damageGrip(c.bodyDamage),hot=Math.max(0,Math.max(front?.temp??90,rear?.temp??90)-108)/52;
 const caution=Math.min(1,wear*.65+damage*1.8+hot*.25+(1-thermal)*.8);
 return {tires,thermal,caution,braking:Math.max(9,16*(1-caution*.4)),attack:tires>38&&damage<.12&&thermal>.9};
}
// Worst-case fuel reserve includes a missed gate. Limited economy is allowed only near the finish.
function aiStrategy(c){
 const remaining=Math.max(0,lapLimit()*LENGTH-c.d),pos=trackPosition(c.d),layout=pitLayout();
 const toGate=pitAccessOpen(c.d)?0:(layout.entry-pos+LENGTH)%LENGTH,range=(c.fuel??100)*FUEL_RANGE_METRES/100;
 const reserve=Math.max(250,LENGTH*.12),style=c.id%4,condition=aiCondition(c);
 const economy=remaining<=2*LENGTH&&remaining>0&&range<remaining+reserve&&range>=remaining*.88+reserve;
 const finishSafe=range>=remaining+reserve||economy;
 const urgent=!finishSafe&&range<toGate+LENGTH+reserve+layout.end;
 const early=neutralized()&&!finishSafe&&range<toGate+LENGTH*(1.65+style*.2)+reserve;
 const projectedTires=condition.tires-16*(toGate+LENGTH)/LENGTH;
 const worn=condition.tires<(c.pitThreshold||32)&&remaining>LENGTH*.6||projectedTires<18+style*2&&remaining>toGate+LENGTH;
 const yellowTires=neutralized()&&condition.tires<48+style*3&&remaining>LENGTH*1.5;
 const d=c.bodyDamage,repair=!!d&&(d.front>.45||d.rear>.45||d.left+d.right>.8);
 c.strategy={remaining,range,toGate,reserve,finishSafe,urgent,economy,condition,reason:repair?'damage':urgent?'fuel':early?'yellow-fuel':worn||yellowTires?'tires':''};
 return c.strategy;
}
function aiNeedsPit(c){if(c.finishTime!=null||c.retired)return false;return !!aiStrategy(c).reason;}
function aiRacePlan(c){
 const strategy=c.strategy||aiStrategy(c),condition=aiCondition(c),saving=strategy.economy&&!strategy.reason&&!c.pitPlanned;
 return {condition,saving,attack:condition.attack&&!saving&&!c.pitPlanned&&!strategy.reason,pace:saving?.96:1,gap:1+condition.caution*.45+(saving?.12:0),effort:saving?4/7:1};
}
// Tighter inside radius reduces the safe speed; outside lanes never get a power bonus.
function insideLineFactor(curvature,lane){
 if(Math.abs(curvature)<=.001)return 1;
 const inside=Math.max(0,Math.sign(curvature)*Math.max(-.94,Math.min(.94,lane)))*14;
 return Math.sqrt(Math.max(.78,1-Math.abs(curvature)*inside));
}
function aiLineLimit(c,cruise,tires,condition){
 let limit=cruise;
 // Use actual position, not a reserved lane the car has not reached yet.
 for(const ahead of [0,45,90]){
  const factor=insideLineFactor(Oval3D.curvature(c.d+ahead),c.x??0);
  if(factor>=.9999)continue;
  const corner=aiCornerLimit(c.d+ahead,cruise,tires)*Math.sqrt(condition.thermal)*factor;
  limit=Math.min(limit,Math.sqrt((corner/3.6)**2+2*condition.braking*ahead)*3.6);
 }
 return limit;
}
// Damaged/worn cars anticipate corners with a reduced braking budget, retaining full straight speed.
function aiConditionSpeed(c,cruise,plan){
 const condition=plan.condition,tires=c.axles?.front.condition??c.tires;
 let limit=aiCornerLimit(c.d,cruise,tires)*Math.sqrt(condition.thermal);
 if(condition.caution>.02){for(const ahead of [45,90,150]){
  const target=aiCornerLimit(c.d+ahead,cruise,tires)*Math.sqrt(condition.thermal)*(1-condition.caution*.06);
  if(target<cruise-.5)limit=Math.min(limit,Math.sqrt((target/3.6)**2+2*condition.braking*ahead)*3.6);
 }}return Math.min(limit,aiLineLimit(c,cruise,tires,condition));
}

function pitStage(timer){if(typeof selectedPitStage==='function'&&pitPhase==='service'){const stage=selectedPitStage();if(stage)return stage;}const t=PIT_SECONDS-timer;if(timer>PIT_SECONDS)return 'REPARANDO CARRO';return t<1?'EQUIPE A POSTOS':t<3?'RETIRANDO PNEUS':t<5.8?'INSTALANDO PNEUS':t<7?'APERTANDO RODAS':'LIBERANDO CARRO';}
function wearTires(condition,metres,load=0,slide=0){return Math.max(0,condition-Math.max(0,metres)/LENGTH*(14+Math.min(8,Math.max(0,load-.85)*8)+Math.min(25,Math.abs(slide)*12)));}
function mergeClear(d,ignore=null){return cars.every(c=>c===ignore||c.removed||c.pitPhase||c.x>-.25||Math.abs(trafficGap(d,c.d))>35)&& (ignore===null||pitPhase||x>-.25||Math.abs(trafficGap(d,distance))>35);}
// Right-hand transit lane and independent left-hand service stalls.
const PIT_GAP=8,PIT_LANE=-1.52,PIT_STALL=-2.12;
function pitLayout(){return OvalTracks.pit(selectedTrack);}
function startOffset(){return TRACKS[selectedTrack].start;}
function trackPosition(d){return ((d+startOffset())%LENGTH+LENGTH)%LENGTH;}
function pitAccessOpen(d){const p=trackPosition(d),layout=pitLayout();return p>=layout.entry&&p<layout.admitEnd;}
function pitDividerActive(d){const p=trackPosition(d),layout=pitLayout();return p>=layout.wallStart&&p<=layout.wallEnd;}
function pitRoadLimit(){const p=pitLayout();return (-p.wallLateral-p.wallWidth/2-1.1)/14;}
function enforcePitDivider(){
 const limit=pitRoadLimit();
 if(!pitPhase&&pitDividerActive(distance)&&x<-limit){x=-limit;lateralVelocity=Math.max(.04,-lateralVelocity*.2);playerMotion.slip=Math.max(0,playerMotion.slip);speed=Math.max(0,speed-2);}
 for(const c of cars)if(!c.removed&&!c.pitPhase&&pitDividerActive(c.d)&&c.x<-limit){c.x=-limit;c.lateralV=Math.max(.04,-(c.lateralV||0)*.2);if(c.motion)c.motion.slip=Math.max(0,c.motion.slip||0);c.speed=Math.max(0,c.speed-2);}
}
function pitAdmission(d,ignore=null){
 if(!pitAccessOpen(d))return false;
 const lane=ignore?ignore.x:x,velocity=ignore?ignore.speed:speed;
 const blocked=(od,ox,phase,v)=>{
  if(phase==='service'||phase==='releaseWait')return false;
  const gap=trafficGap(d,od),future=gap+(v-velocity)/3.6*.6;
  if(phase&&ox>PIT_STALL+.3&&Math.abs(gap)<PIT_GAP+4)return true;
  // Reserve the entire entry sweep, including cars still on the racing surface.
  if(ox<Math.min(lane,PIT_LANE)-.24||ox>Math.max(lane,PIT_LANE)+.24)return false;
  return Math.min(gap,future)<12&&Math.max(gap,future)>-10;
 };
 if(cars.some(c=>c!==ignore&&!c.removed&&blocked(c.d,c.x,c.pitPhase,c.speed)))return false;
 if(ignore!==null&&blocked(distance,x,pitPhase,speed))return false;
 if(typeof pace!=='undefined'&&pace.active&&ignore!==pace&&blocked(pace.d,pace.x,pace.phase==='inbound'?'entry':'',pace.speed))return false;
 return true;
}
function pitReleaseClear(d,ignore){
 const clear=(od,ox,phase,v)=>{if(!phase||ox<PIT_STALL+.3&&phase!=='release')return true;const g=trafficGap(d,od),future=g+v/3.6*1.5;return Math.min(g,future)>10||Math.max(g,future)<-10;};
 return (typeof pace==='undefined'||!pace.active||clear(pace.d,pace.x,pace.phase==='inbound'||pace.phase==='outbound'?'exit':'',pace.speed))&&cars.every(c=>c===ignore||clear(c.d,c.x,c.pitPhase,c.speed))&&(ignore===null||clear(distance,x,pitPhase,speed));
}
function pitMove(d,v,lane,base,stop,dt,ignore=null,target=lane){
 const progress=d-base;let room=Math.max(0,stop-d),queued=false;
 const low=Math.min(lane,target)-.25,high=Math.max(lane,target)+.25;
 const check=(od,ox,phase)=>{const reserved=phase==='release'?PIT_LANE:ox;
  if(Math.max(ox,reserved)<low||Math.min(ox,reserved)>high)return;
  if(!phase&&progress<pitLayout().merge&&lane<-1.25&&target<-1.25)return;
  const gap=trafficGap(d,od);if(gap>=0&&gap-PIT_GAP<room){room=Math.max(0,gap-PIT_GAP);queued=true;}};
 for(const c of cars)if(c!==ignore&&!c.removed)check(c.d,c.x,c.pitPhase);
 if(typeof pace!=='undefined'&&pace.active&&ignore!==pace)check(pace.d,pace.x,pace.phase==='inbound'||pace.phase==='outbound'?'exit':'');
 if(ignore!==null)check(distance,x,pitPhase);
 if(progress<=pitLayout().merge&&!mergeClear(d,ignore)&&pitLayout().merge-progress<room){room=Math.max(0,pitLayout().merge-progress);queued=true;}
 const wanted=Math.min(PIT_LIMIT,Math.sqrt(2*20*room)*3.6);
 let nextSpeed=Math.min(PIT_LIMIT,Math.max(0,v+Math.max(-200*dt,Math.min(35*dt,wanted-v))));
 const step=Math.min(room,nextSpeed/3.6*dt);if(step>=room-1e-8)nextSpeed=0;
 return {d:d+step,speed:nextSpeed,waiting:queued&&nextSpeed<5};
}
// Player steers out of the stall; collision sweeps reserve the whole move.
function manualPitExit(c,dt){
 const layout=pitLayout(),progress=c.d-c.pitBase,dir=inputSteer();
 const gas=c.fuel>0?inputThrottle():0,brake=inputBrake();
 steer+=(dir-steer)*Math.min(1,dt*9);
 const v=Math.max(0,Math.min(PIT_LIMIT,c.speed+(gas*40-(1-gas)*12-brake*130)*dt));
 const outer=progress<=layout.wallEnd?(layout.wallLateral-layout.wallWidth/2-1.1)/14:1.19;
 let target=Math.max(-2.30,Math.min(outer,c.x+steer*v/3.6/14*.8*dt));
 for(const other of cars){if(other.removed)continue;
  if(Math.abs(trafficGap(c.d,other.d))<6&&Math.min(c.x,target)<other.x+.20&&Math.max(c.x,target)>other.x-.20){target=c.x;break;}}
 const origin=c.d,move=pitMove(c.d,v,c.x,c.pitBase,Infinity,dt,null,target);
 c.d=move.d;c.speed=Math.min(v,move.speed,PIT_LIMIT);c.x=target;c.waiting=move.waiting;
 // pitMove accelerates automatically for AI; manual motion uses the player's speed only.
 c.d=Math.min(c.d,origin+c.speed/3.6*dt);
 if(c.d-c.pitBase>=layout.end&&c.x>=-1.19){c.pitPhase='';playerMotion.yaw=0;}
}
function advancePit(c,dt,ignore){
 if(c.pitPhase==='manualExit'){manualPitExit(c,dt);return;}
 if(c.pitPhase==='service'&&c.service){selectedServiceStep(c,dt);return;}
 if(c.pitPhase==='service'){c.speed=0;const serviceStep=Math.min(dt,c.pitTimer);c.fuel=Math.min(100,(c.fuel??100)+100/PIT_SECONDS*serviceStep);c.pitTimer=Math.max(0,c.pitTimer-dt);if(c.pitTimer===0){c.fuel=100;c.tires=100;if(c.axles)resetAxleTires(c.axles);if(c.bodyDamage)Object.assign(c.bodyDamage,freshDamage());c.damage=0;c.p2p=p2pBudget(totalLaps);c.boostUntil=0;if(ignore===null){p2p.left=c.p2p;p2p.active=0;p2p.cooldown=0;updateP2PButton();}c.pitPhase='releaseWait';}return;}
 if(c.pitPhase==='releaseWait'){c.speed=0;if(pitReleaseClear(c.d,ignore)){c.pitPhase=ignore===null?'manualExit':'release';c.releaseTime=0;}else c.waiting=true;return;}
 if(c.pitPhase==='release'){c.speed=0;c.releaseTime=Math.min(1.5,c.releaseTime+dt);const t=c.releaseTime/1.5;c.x=PIT_STALL+(PIT_LANE-PIT_STALL)*t*t*(3-2*t);if(t>=1)c.pitPhase='exit';return;}
 const entering=c.pitPhase==='entry',stop=entering?c.pitBase+c.pitSlot:Infinity,progress=c.d-c.pitBase;
 const dockLength=pitLayout().spacing<10?pitLayout().spacing-5:8;const docking=entering&&progress>c.pitSlot-dockLength;
 const move=pitMove(c.d,c.speed,c.x,c.pitBase,stop,dt,ignore,docking?PIT_STALL:entering?PIT_LANE:c.x);c.d=move.d;c.speed=move.speed;c.waiting=move.waiting;
 const p=c.d-c.pitBase;
 if(entering){const approach=Math.min(1,Math.max(0,(p-(c.pitApproachStart??pitLayout().entry))/Math.max(1,pitLayout().entry+pitLayout().approach-(c.pitApproachStart??pitLayout().entry)))),dock=Math.min(1,Math.max(0,(p-c.pitSlot+dockLength)/dockLength));c.x=c.pitX+(PIT_LANE-c.pitX)*approach+(PIT_STALL-PIT_LANE)*dock*dock*(3-2*dock);
  if(c.d>=stop-1e-7){c.d=stop;c.x=PIT_STALL;c.speed=0;c.pitPhase='service';if(ignore===null&&typeof buildPitService==='function')c.service=buildPitService(c);c.serviceTotal=c.service?c.service.duration:repairDuration(c.bodyDamage);c.pitTimer=c.serviceTotal;c.pitStops=(c.pitStops||0)+1;}}
 else{c.x=PIT_LANE+Math.min(1,Math.max(0,(p-pitLayout().merge)/(pitLayout().end-pitLayout().merge)))*(-.55-PIT_LANE);if(p>=pitLayout().end){c.pitPhase='';c.trafficTarget=c.x;c.trafficTimer=0;}}
 if(c.pitPhase&&pitDividerActive(c.d))c.x=Math.min(c.x,(pitLayout().wallLateral-pitLayout().wallWidth/2-1.1)/14);
}
function aiPitStep(c,dt){const pos=trackPosition(c.d);
 if(c.retired)return false;
 if(!c.pitPhase&&aiNeedsPit(c))c.pitPlanned=true;
 c.waitingForPit=false;
 if(!c.pitPhase&&c.pitPlanned&&!c.motion.time&&c.x<=-.45&&pitAccessOpen(c.d)){
  if(pitAdmission(c.d,c)){c.pitPhase='entry';c.pitBase=c.d-pos;c.pitX=c.x;c.pitApproachStart=pos;c.pitPlanned=false;}
  else{c.waitingForPit=true;c.trafficSpeed=Math.min(c.trafficSpeed??PIT_LIMIT,PIT_LIMIT);}
 }
 if(!c.pitPhase)return false;advancePit(c,dt,c);return true;
}
function tireResponse(v,k,bank,braking,offroad,level,condition=100,wake=0,aero=1,share=1){const ms=v/3.6,demand=ms*ms*Math.abs(k),support=9.81*Math.sin(bank);const capacity=(17+ms*ms*.001*aero)*(level==='easy'?1.2:(level==='hard'||level==='superhard')?.92:1)*(.68+.32*Math.max(0,Math.min(100,condition))/100)*(offroad?.42:1)*(braking?.78:1)*share*(1-.14*Math.max(0,Math.min(1,wake)));const load=Math.max(0,demand-support)/capacity;return {load,grip:Math.max(.28,Math.min(1,1/Math.max(1,load))),excess:Math.max(0,demand-support-capacity),capacity};}
// Grip is shared with braking, scaled by tyre temperature and fuel load, and falls away once the tyre slides.
function tireStep(dt,brakeAmt,gasAmt){const k=Oval3D.curvature(distance),bank=Oval3D.bank(distance),tire=tireResponse(speed,k,bank,false,Math.abs(x)>1,difficulty,playerAxles().front.condition,playerAero.wake,setupAero()/playerMass(),gripShare(brakeAmt,gasAmt));const structural=damageGrip(playerDamage)*weatherGrip()*tireTempGrip();tire.load/=structural;tire.grip*=structural;tire.excess+=Math.max(0,speed*speed/12.96*Math.abs(k)*(1-structural));slideFalloff(tire,structural);gripLoad=tire.load;const shift=chassisStep(dt,tire,k,brakeAmt);const steering=steer*playerWay()*(.42+speed/230)*tire.grip*(1+.12*shift);const outward=-Math.sign(k)*(Math.abs(curve(distance))*Math.pow(speed/MAX,2)*LEVELS[difficulty].drift*.35+tire.excess*.045);const target=steering+outward-Math.sign(k)*chassis.rearSlide*.18;const response=(Math.abs(x)>1?2:7)*tire.grip*(1-playerDamage.rear*.25)*(1+.25*shift);lateralVelocity+=(target-lateralVelocity)*(1-Math.exp(-response*dt));x+=lateralVelocity*dt;speed=Math.max(0,speed-tire.excess*.12*dt);}
// Corner speed from the same tyre model the player drives (grip plus banking, minus downforce margin), scaled per difficulty.
function cornerSpeed(k,bank,tires=100){k=Math.abs(k);const den=k-.001;if(den<=1e-5)return Infinity;const skill={easy:.93,medium:1,hard:1.05,superhard:1.1}[difficulty]||1,grip=17*(.85+.15*tires/100)*weatherGrip();return Math.sqrt((grip+9.81*Math.sin(bank))/den)*3.6*skill;}
// Braking envelope follows the complete closed circuit, including the lap seam.
const aiRoadProfiles=new Map();
const ROAD_BRAKING={
 easy:{deceleration:9.5,cornerMargin:.88},
 medium:{deceleration:12,cornerMargin:.92},
 hard:{deceleration:14,cornerMargin:.95},
 superhard:{deceleration:15.5,cornerMargin:.97}
};
function roadCornerLimit(d,cruise,tires){
 const bucket=Math.floor(Math.max(0,Math.min(100,tires))/10)*10,key=selectedTrack+'|'+difficulty+'|'+weatherGrip()+'|'+bucket;
 let profile=aiRoadProfiles.get(key);
 if(!profile){
  const braking=ROAD_BRAKING[difficulty]||ROAD_BRAKING.medium;
  const n=Math.ceil(LENGTH/8),step=LENGTH/n,v=new Float64Array(n);
  for(let i=0;i<n;i++){
   const sample=i*step;
   v[i]=Math.min(MAX,cornerSpeed(Oval3D.curvature(sample),Oval3D.bank(sample),bucket)*braking.cornerMargin)/3.6;
  }
  for(let pass=0;pass<3;pass++)for(let i=n-1;i>=0;i--)v[i]=Math.min(v[i],Math.sqrt(v[(i+1)%n]**2+2*braking.deceleration*step));
  profile={v,step,n};aiRoadProfiles.set(key,profile);
 }
 const a=(((d%LENGTH)+LENGTH)%LENGTH)/profile.step,i=Math.min(profile.n-1,Math.floor(a));
 const before=profile.v[i],after=profile.v[(i+1)%profile.n];
 return Math.min(cruise,Math.sqrt(before**2+(after**2-before**2)*(a-i))*3.6);
}
function roadRacingLine(d,base=0){const k=Oval3D.curvature(d),ahead=Oval3D.curvature(d+65),turn=Math.abs(k)>.0015?k:0;return Math.max(-.65,Math.min(.65,(turn?Math.sign(turn)*.46:Math.abs(ahead)>.0015?-Math.sign(ahead)*.42:0)+base*.18));}
function aiCornerLimit(d,cruise,tires=100){
 if(TRACKS[selectedTrack].kind==='road')return roadCornerLimit(d,cruise,tires);
 let limit=cruise;
 for(const look of [0,25,50,90,140]){const k=Math.abs(Oval3D.curvature(d+look));if(k<=.001)continue;
  // Milwaukee keeps its original, hand-tuned grip table.
  const corner=selectedTrack==='milwaukee'?Math.sqrt((difficulty==='easy'?25:difficulty==='medium'?28:difficulty==='hard'?31:34)*(.85+.15*tires/100)/k)*3.6:cornerSpeed(k,Oval3D.bank(d+look),tires);
  limit=Math.min(limit,Math.sqrt((corner/3.6)**2+2*16*look)*3.6);}
 return limit;
}
// Qualifying estimate for a rival: integrate a flying lap at its cruise speed through every corner limit.
const aiLapCache=new Map();
function aiLapTime(v){const key=selectedTrack+difficulty+v;if(!aiLapCache.has(key)){let t=0;for(let d=0;d<LENGTH;d+=8)t+=8/(Math.min(v,aiCornerLimit(d,v))/3.6);aiLapCache.set(key,t);}return aiLapCache.get(key);}
function lapLimit(){return sessionType==='qualifying'?1:totalLaps;}
let difficulty='medium',totalLaps=5,pitRequested=false,pitPhase='',pitTimer=0,pitEntry=0,pitX=0,pitApproachStart=0,pitHealth=100,playerReleaseTime=0;
function requestPit(){if(state!=='running'||pitPhase||sessionType==='qualifying')return;pitRequested=!pitRequested;$('pit').textContent=pitRequested?'CANCELAR BOX':'PIT STOP';notify(pitRequested?(trackPosition(distance)>=pitLayout().admitEnd?'ENTRADA PERDIDA · BOX NA PRÓXIMA VOLTA':'BOX AGENDADO · PRÓXIMA ENTRADA'):'BOX CANCELADO');}
$('pit').onclick=requestPit;
$('world').addEventListener('webglcontextlost',e=>{e.preventDefault();graphicsUnavailable();});
function updateSetup(){const descriptions={easy:'Adversários mais lentos, direção assistida e menos dano.',medium:'Adversários competitivos e danos normais.',hard:'Adversários rápidos, menos assistência e mais dano.',superhard:'Pelotão de 330–340 km/h, reações rápidas e ritmo consistente. Use o vácuo para disputar posições.'};$('level-help').textContent=descriptions[$('difficulty').value];}
$('difficulty').onchange=updateSetup;
$('start-mode').onchange=()=>{$('mode-help').textContent={rolling:`Largada a ${ROLL_SPEED} km/h em ${GRID_SIZE}º, com todos em movimento.`,qualifying:'Uma volta lançada, sozinho. Seu tempo define a posição na corrida.',timetrial:'Sozinho na pista contra o fantasma da sua melhor volta. Combustível liberado.',surprise:`Largada em movimento, em uma posição sorteada de 1º a ${GRID_SIZE}º.`}[$('start-mode').value];};
for(let i=0;i<18;i++){const bar=document.createElement('i');if(i>13)bar.className='hot';$('bars').appendChild(bar)}
function reset(){if(typeof Oval3D!=='undefined'&&Oval3D.resetRoadRubber)Oval3D.resetRoadRubber();if(typeof playerService!=='undefined')playerService=null;bodyDebris=[];playerDamage=freshDamage();playerServiceTotal=PIT_SECONDS;playerAero.draft=0;playerAero.wake=0;raceControl={yellowUntil:0,debrisUntil:0,greenUntil:4,reason:'',order:[],gap:'',gapUntil:0};timing=new Map();fuel=100;fuelWarning=0;emptyFuelTime=0;playerReleaseTime=0;$('podium').hidden=true;tireCondition=100;tireWarning=false;lateralVelocity=0;gripLoad=0;distance=0;x=0;speed=0;health=100;elapsed=0;lapStart=0;best=Infinity;lap=1;lastLap=Infinity;steer=0;flash=0;collisionCooldown=0;wallCooldown=0;Object.assign(playerMotion,{reversed:false,time:0,yaw:0,slip:0,omega:0,spinFree:0});pitRequested=false;pitPhase="";pitTimer=0;$("pit").textContent="PIT STOP";cars=Array.from({length:GRID_SIZE-1},(_,i)=>({id:i,name:RIVALS[i].name,num:RIVALS[i].number,livery:{number:RIVALS[i].number,accent:RIVALS[i].accent,helmet:RIVALS[i].helmet,base:RIVALS[i].base,sponsor:Math.floor(i/2)%8},p2p:p2pBudget(totalLaps),boostUntil:0,bodyDamage:freshDamage(),fuel:100,pitStops:0,tires:100,pitThreshold:28+(i%7)*2,finishTime:null,pitSlot:pitLayout().first+i*pitLayout().spacing,pitPhase:'',d:45+i*34,x:((i%3)-1)*.53,v:LEVELS[difficulty].ai+(i*17%LEVELS[difficulty].spread),aggression:.25+(i*7%11)*.065,phase:i*1.73,color:RIVALS[i].base,speed:ROLL_SPEED,baseX:((i%3)-1)*.53,motion:{time:0,duration:0,yaw:0,slip:0,turn:1}}));if(typeof resetRacecraft==='function')resetRacecraft();}
function curve(s){if(selectedTrack!=='indianapolis')return Math.max(-1.3,Math.min(1.3,Oval3D.curvature(s)*286.48));const p=trackPosition(s);return p>=700&&p<1600||p>=2300?-1:0;}
function toggleCamera(){const modes=['chase','close','cockpit','sky'];camera=modes[(modes.indexOf(camera)+1)%modes.length];$('camera').textContent='CÂMERA: '+({chase:'ATRÁS',close:'ATRÁS · PERTO',cockpit:'COCKPIT',sky:'AÉREA'}[camera]);}
$('camera').onclick=toggleCamera;
function format(t){if(!isFinite(t))return '--:--.--';return Math.floor(t/60)+':'+(t%60).toFixed(2).padStart(5,'0')}
function notify(text){if(typeof postHudMessage==='function')postHudMessage(text);else{$('notice').textContent=text;noticeTime=1.2;}}
function startSession(gridPosition,qualifying=false,trial=false){
 if(typeof Diagnostics!=='undefined'&&Diagnostics.enabled)Diagnostics.reset();
 if(engineFailed){graphicsUnavailable();return;}
 $('pause-actions').hidden=true;
 resetFrameClock();reset();sessionType=qualifying?'qualifying':trial?'timetrial':'race';if(typeof Pilot!=='undefined')Pilot.start(selectedTrack,difficulty,sessionType);speed=ROLL_SPEED;distance=-ROLL_SPEED/3.6*ROLL_SECONDS;
 const playerSlot=gridPosition-1;
 const columns=TRACKS[selectedTrack].urban?2:3,gridLane=slot=>(slot%columns-(columns-1)/2)*.52;
 x=qualifying||trial?0:gridLane(playerSlot);
 if(qualifying||trial)cars=[];else{const grid=Array.from({length:GRID_SIZE},(_,i)=>i).filter(i=>i!==playerSlot);cars.forEach((car,i)=>{const slot=grid[i];car.d=distance+(Math.floor(playerSlot/columns)-Math.floor(slot/columns))*22+(playerSlot%columns-slot%columns)*1.6;car.x=gridLane(slot);car.baseX=car.x;});}
 unlockSound();$('setup').hidden=true;$('pit').disabled=qualifying||trial;state='countdown';countdown=ROLL_SECONDS;$('overlay').style.display='none';$('pause').textContent='MENU';clearControls();
}
function begin(){if(typeof Pilot!=='undefined'&&!Pilot.data.mode)return;racecraftBegin();selectTrack();difficulty=LEVELS[$('difficulty').value]?$('difficulty').value:'medium';totalLaps=Math.max(1,Math.min(50,Math.round(Number($('laps').value)||5)));$('laps').value=totalLaps;startMode=['rolling','qualifying','surprise','timetrial'].includes($('start-mode').value)?$('start-mode').value:'rolling';qualTime=Infinity;qualPosition=GRID_SIZE;applyCarLayout();startSession(startMode==='surprise'?1+Math.floor(Math.random()*GRID_SIZE):GRID_SIZE,startMode==='qualifying',startMode==='timetrial');}
function completeQualifying(){
 qualTime=elapsed;const settings=LEVELS[difficulty];const times=Array.from({length:GRID_SIZE-1},(_,i)=>aiLapTime(settings.ai+(i*17%settings.spread)));qualPosition=1+times.filter(t=>t<qualTime).length;
 if(typeof Pilot!=='undefined')Pilot.finish({best:qualTime,position:qualPosition});state='qualified';speed=0;best=qualTime;$('setup').hidden=true;$('title').textContent='Você larga em '+qualPosition+'º';$('description').textContent='Sua volta: '+format(qualTime)+'. Posição definida contra os tempos dos 32 adversários em '+difficulty.toUpperCase()+'.';$('start').textContent='LARGAR A CORRIDA · '+totalLaps+' VOLTAS';$('overlay').style.display='flex';if(typeof menuSync==='function')menuSync();
}
let raceControl={yellowUntil:0,debrisUntil:0,greenUntil:4,reason:'',order:[],gap:'',gapUntil:0},timing=new Map();
function neutralized(){return elapsed<raceControl.yellowUntil||(typeof pace!=='undefined'&&pace.active);}
function incident(reason){if(sessionType!=='race')return;if(!neutralized())raceControl.order=[...cars.filter(c=>!c.retired&&!c.pitPhase),{player:true,d:distance}].sort((a,b)=>b.d-a.d);raceControl.yellowUntil=Math.max(raceControl.yellowUntil,elapsed+8);raceControl.reason=reason;}
function retireCar(c,reason){if(c.retired||c.finishTime!=null)return;c.retired=true;c.retireReason=reason;c.removeAt=elapsed+8;c.speed=0;c.pitPhase='';incident(reason);}
function recordTiming(key,d){let h=timing.get(key);if(!h){h=[];timing.set(key,h);}const last=h[h.length-1];if(!last||elapsed-last.t>=.25&&d>last.d){h.push({d,t:elapsed});if(h.length>2048)h.splice(0,1024);}}
function passedAt(key,d){const h=timing.get(key);if(!h||h.length<2||d<h[0].d||d>h[h.length-1].d)return null;let lo=0,hi=h.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(h[m].d<d)lo=m;else hi=m;}const a=h[lo],b=h[hi];return a.t+(b.t-a.t)*(d-a.d)/(b.d-a.d);}
function lapInterval(){const order=cars.filter(c=>!c.retired).sort((a,b)=>b.d-a.d),ahead=order.filter(c=>c.d>distance).pop();const rival=ahead||order[0];if(!rival)return;const stamp=ahead?passedAt(rival,distance):passedAt('player',rival.d);const seconds=stamp==null?Math.abs(rival.d-distance)/Math.max(15,(ahead?rival.speed:speed)/3.6):elapsed-stamp;raceControl.gap=(ahead?'À FRENTE: ':'VANTAGEM: ')+(stamp==null?'~':'')+Math.max(0,seconds).toFixed(1)+' s';raceControl.gapUntil=elapsed+8;}
function controlStep(dt=0){
 for(const c of cars){if(c.retired&&!c.removed&&elapsed>=c.removeAt)c.removed=true;if(!c.retired&&!c.pitPhase&&c.finishTime==null&&c.fuel<=0&&c.speed<5)retireCar(c,'CARRO SEM COMBUSTÍVEL');}
 // A recoverable spin is not a full-course caution. Detect actual obstruction.
 const running=cars.filter(c=>!c.retired&&!c.pitPhase&&c.finishTime==null);
 for(const c of running){const queued=c.waitingForPit||running.some(o=>o!==c&&o.speed<12&&trafficGap(c.d,o.d)>0&&trafficGap(c.d,o.d)<16&&Math.abs(c.x-o.x)<.25);if(c.speed>15)c.stoppedHazard=false;const stopped=c.speed<5&&!queued&&(!neutralized()||c.disabled||c.stoppedHazard);c.stoppedFor=stopped?(c.stoppedFor||0)+dt:0;if(c.stoppedFor>1.5){c.stoppedHazard=true;incident('CARRO IMOBILIZADO');}if(c.stoppedFor>4&&c.disabled)retireCar(c,'ACIDENTE · RETIRADA');}
 const involved=running.filter(c=>(c.lastContactUntil||0)>elapsed&&c.speed<60);if(!pitPhase&&(raceControl.playerContactUntil||0)>elapsed&&speed<60)involved.push({d:distance});
 if(involved.some(c=>involved.filter(o=>Math.abs(trafficGap(c.d,o.d))<18).length>=3))incident('ENGAVETAMENTO');
 if(speed>15||pitPhase)raceControl.playerHazard=false;raceControl.playerStopped=!pitPhase&&speed<5&&(!neutralized()||raceControl.playerHazard)&&elapsed>5?(raceControl.playerStopped||0)+dt:0;
 if(raceControl.playerStopped>1.5){raceControl.playerHazard=true;incident('CARRO IMOBILIZADO');}
 if(cars.some(c=>c.retired&&!c.removed))incident('RETIRADA DE CARRO');
 if(neutralized()&&!pitPhase){const pending=cars.filter(c=>c.retired&&!c.removed);if(pending.length)$('notice').textContent='RETIRADA DE '+pending.length+' CARRO(S) · '+Math.max(0,Math.ceil(Math.max(...pending.map(c=>c.removeAt))-elapsed))+' s';}
 if(raceControl.order.length&&!neutralized()){for(const c of raceControl.order)if(!c.player&&!c.pitPhase&&!c.retired)c.restartReadyAt=elapsed+.12+(c.id%6)*.06;raceControl.order=[];raceControl.greenUntil=elapsed+4;notify('BANDEIRA VERDE · CORRIDA LIBERADA');}
}
function raceFlag(){
 if(state==='finished')return {name:health<=0||fuel<=0?'PRETA · FIM DE PROVA':'QUADRICULADA · CHEGADA',color:health<=0||fuel<=0?'#555':'#fff',checker:health>0&&fuel>0};
 if(neutralized()){const red=cars.filter(c=>c.retired&&!c.removed).length>=3;return {name:red?'VERMELHA · AGUARDE RETIRADA':'AMARELA · SEM ULTRAPASSAR',color:red?'#ff4338':'#ffdf25',red};}
 if(health<20)return {name:'PRETA · ENTRE PARA REPAROS',color:'#7d8999'};
 if(cars.some(c=>!c.retired&&c.d>distance+LENGTH*.8&&trafficGap(distance,c.d)<0&&trafficGap(distance,c.d)>-90))return {name:'AZUL · FACILITE A PASSAGEM',color:'#4799ff'};
 if(elapsed<raceControl.debrisUntil)return {name:'LISTRADA · ATENÇÃO À PISTA',color:'#ff9647',striped:true};
 if(lap===lapLimit())return {name:'BRANCA · ÚLTIMA VOLTA',color:'#fff'};
 return {name:elapsed<raceControl.greenUntil?'VERDE · PISTA LIBERADA':'',color:'#60ef9b'};
}
// Caution queue behind the pace car: single file, then pairs for the restart (leader inside).
function syncNeutralOrder(){
 const eligible=c=>c.player?!pitPhase:!c.retired&&!c.removed&&!c.pitPhase&&c.finishTime==null;
 const position=c=>c.player?distance:c.d;
 const order=raceControl.order.filter(eligible);
 const active=[...cars.filter(eligible)];if(!pitPhase)active.push(order.find(c=>c.player)||{player:true});
 // A pit entrant loses its reserved slot. Rejoin by current progress, preserving everyone else's order.
 for(const c of active)if(!order.some(o=>c.player?o.player:o===c)){
  const i=order.findIndex(o=>position(o)<position(c));order.splice(i<0?order.length:i,0,c);
 }
 raceControl.order=order;
}
// Anticipate the queue rather than driving at 120 until the position guard intervenes.
function cautionTarget(actor=null){
 const d=actor?actor.d:distance,order=raceControl.order;
 const i=order.findIndex(c=>actor?c===actor:c.player);
 let front=paceFront(),v=typeof pace!=='undefined'&&pace.active?pace.speed:110;
 const ahead=i-(rules.doubleFile?2:1);
 if(ahead>=0){const c=order[ahead];front=c.player?distance:c.d;v=c.player?speed:c.speed;}
 if(!Number.isFinite(front))return 120;
 const room=front-d-(ahead>=0?(rules.doubleFile?10:9):0);
 return Math.max(0,Math.min(120,v+(room-4)*1.8));
}
function cautionBrake(next,before,target,dt){return Math.min(next,Math.max(target,before-130*dt));}
function rivalRestartLimit(c){return elapsed<(c.restartReadyAt||0)?120:Infinity;}
function enforceNeutral(previousDistance,dt=.01){
 if(!neutralized())return;syncNeutralOrder();let front=paceFront(),rowD=Infinity,n=0;
 for(const c of raceControl.order){
  const limit=neutralLimit(n,front,rowD);let d;
  if(c.player){const proposed=distance;distance=Math.max(previousDistance,Math.min(distance,limit));if(distance<proposed)speed=Math.min(speed,Math.max(0,(distance-previousDistance)*3.6/dt));d=distance;}
  else{const proposed=c.d,before=c.stepBefore??c.d;c.d=Math.max(before,Math.min(c.d,limit));if(c.d<proposed)c.speed=Math.min(c.speed,Math.max(0,(c.d-before)*3.6/dt));d=c.d;}
  if(rules.doubleFile){if(n%2===0)rowD=d;else front=Math.min(rowD,d);}else front=d;n++;
 }
}
function recordFinish(c,before,dt){const line=totalLaps*LENGTH;if(!c.retired&&c.finishTime==null&&before<line&&c.d>=line)c.finishTime=elapsed-dt+dt*(line-before)/(c.d-before);}
function finish(crashed,reason=''){document.querySelector('.start-card').scrollTop=0;state='finished';$('setup').hidden=false;const pos=1+cars.filter(c=>c.finishTime!=null&&c.finishTime<=elapsed).length;if(typeof Pilot!=='undefined')Pilot.finish({crashed,best,position:pos});$('podium').hidden=true;$('title').textContent=crashed?'Fim de corrida.':pos===1?'🏁 A vitória é sua.':`🏁 Bandeirada em ${pos}º.`;$('description').textContent=crashed?(reason||'O carro não resistiu. Evite contatos e alivie nas curvas.'):`BANDEIRA QUADRICULADA · Tempo: ${format(elapsed)} · Melhor volta: ${format(best)}. Pronto para buscar mais posições?`;$('start').textContent='CORRER NOVAMENTE';racecraftFinish(pos,crashed);$('overlay').style.display='flex';if(typeof menuSync==='function')menuSync();}
function pause(){if(engineFailed&&state==='paused')return;if(state==='running'||state==='countdown'){resumeState=state;state='paused';audio?.silence?.();clearControls();resetFrameClock();$('pause-actions').hidden=false;$('setup').hidden=true;$('podium').hidden=true;$('results').hidden=true;document.querySelector('.start-card').scrollTop=0;$('title').textContent='CORRIDA PAUSADA';$('description').textContent='A corrida continua de onde você parou.';$('start').textContent='CONTINUAR';$('overlay').style.display='flex';$('pause').textContent='CONTINUAR';}else if(state==='paused'){$('pause-actions').hidden=true;state=resumeState;resetFrameClock();unlockSound();if(typeof calibrateTilt==='function')calibrateTilt();$('overlay').style.display='none';$('pause').textContent='MENU';}if(typeof menuSync==='function')menuSync();}
$('start').onclick=()=>{document.activeElement?.blur();state==='paused'?pause():state==='qualified'?startSession(qualPosition):begin();};$('pause').onclick=()=>{if(state==='ready'||state==='finished'||state==='qualified')returnToMenu();else pause();};

function returnToMenu(){
 clearControls();resetFrameClock();reset();state='ready';resumeState='running';
 $('pause-actions').hidden=true;$('setup').hidden=false;$('pit').disabled=false;$('results').hidden=true;
 $('title').textContent='PUSH TO PASS';$('description').textContent='Escolha a pista e as opções para uma nova corrida.';
 $('start').textContent='LARGAR';$('pause').textContent='MENU';$('overlay').style.display='flex';
 document.querySelector('.start-card').scrollTop=0;if(typeof menuSync==='function'){menuScreen='home';menuSync();}
}
$('restart-race').onclick=()=>{clearControls();begin();};
$('main-menu').onclick=returnToMenu;
const nativeApp=window.Capacitor?.isNativePlatform?.()?window.Capacitor.Plugins?.App:null;
if(nativeApp){
 $('exit-game').hidden=false;
 $('exit-game').onclick=async()=>{clearControls();if(state==='running'||state==='countdown')pause();try{await nativeApp.exitApp();}catch{notify('Não foi possível sair. Use o botão Início do Android.');}};
 nativeApp.addListener('backButton',()=>{if(state==='running'||state==='countdown')pause();else if(state==='paused')pause();else returnToMenu();});
 nativeApp.addListener('appStateChange',({isActive})=>{if(!isActive){clearControls();if(state==='running'||state==='countdown')pause();}});
}
function unlockSound(){if(muted)return;try{if(!audio)audio=new RaceAudio();$('sound').textContent='SOM ON';audio.resume().catch(()=>{$('sound').textContent='ATIVAR SOM';});}catch{notify('ÁUDIO INDISPONÍVEL');$('sound').textContent='TENTAR SOM';}}
for(const ev of ['touchend','click'])window.addEventListener(ev,()=>{if(audio&&!muted&&audio.context.state!=='running')audio.resume().catch(()=>{});},{passive:true});
function sound(){if(audio&&audio.context.state==='running'&&!muted){muted=true;audio.silence();}else{muted=false;unlockSound();}$('sound').textContent=muted?'SOM OFF':'SOM ON';}
$('sound').onclick=sound;
window.addEventListener('keydown',e=>{if(['INPUT','SELECT'].includes(e.target?.tagName))return;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key))e.preventDefault();keys[e.key]=true;if(['INPUT','SELECT'].includes(e.target?.tagName))return;if(e.repeat)return;if(e.key.toLowerCase()==='b')requestPit();if(e.key.toLowerCase()==='n'||e.key==='Shift')activateP2P();if(e.key.toLowerCase()==='c')toggleCamera();if(e.key.toLowerCase()==='p'||e.key==='Escape')pause();if(e.key.toLowerCase()==='r')begin();if(e.key.toLowerCase()==='m')sound();if(e.key==='Enter'&&(state==='ready'||state==='qualified'))$('start').onclick();});
window.addEventListener('keyup',e=>keys[e.key]=false);window.addEventListener('blur',()=>{clearControls();if(state==='running'||state==='countdown')pause();});document.addEventListener('visibilitychange',()=>{if(document.hidden&&(state==='running'||state==='countdown'))pause();});
// Each finger owns its input. Touch events avoid primary-pointer-only clicks in WebView.
const usesTouchEvents='ontouchstart' in window;
function releaseTouches(e){for(const t of e.changedTouches)touchPointers.delete('touch:'+t.identifier);}
document.querySelectorAll('[data-key]').forEach(b=>{
 b.addEventListener('contextmenu',e=>e.preventDefault());
 b.addEventListener('touchstart',e=>{e.preventDefault();if(state!=='running'&&state!=='countdown')return;for(const t of e.changedTouches)touchPointers.set('touch:'+t.identifier,b.dataset.key);},{passive:false});
 b.addEventListener('touchmove',e=>e.preventDefault(),{passive:false});
 for(const name of ['touchend','touchcancel'])b.addEventListener(name,releaseTouches,{passive:true});
 b.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&usesTouchEvents)return;e.preventDefault();if(state!=='running'&&state!=='countdown')return;touchPointers.set(e.pointerId,b.dataset.key);try{b.setPointerCapture(e.pointerId);}catch{}});
 for(const name of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(name,e=>touchPointers.delete(e.pointerId));
});
for(const name of ['touchend','touchcancel'])window.addEventListener(name,releaseTouches,{passive:true});
window.addEventListener('pointerup',e=>touchPointers.delete(e.pointerId));window.addEventListener('pointercancel',e=>touchPointers.delete(e.pointerId));
// Toolbar actions must also respond to a second finger while throttle is held.
document.querySelectorAll('header button').forEach(b=>{
 b.addEventListener('touchstart',e=>{if(b.disabled)return;e.preventDefault();b.click();},{passive:false});
 b.addEventListener('contextmenu',e=>e.preventDefault());
});
function update(dt){const steps=Math.max(1,Math.ceil(dt/.01));for(let i=0;i<steps;i++)updateStep(dt/steps);}
// Traffic decisions use one snapshot, plus lane reservations for this tick.
function trafficGap(a,b){return ((b-a+LENGTH/2)%LENGTH+LENGTH)%LENGTH-LENGTH/2;}
// Slipstream depends only on real proximity, alignment and motion.
function aeroSample(d,lane,v,traffic,ignore=null){
 const effect={draft:0,wake:0};if(v<100)return effect;
 const velocity=Math.max(0,Math.min(1,(v-100)/140));
 for(const other of traffic){
  if(other===ignore||other.car===ignore&&ignore!==null||other.pitPhase||other.retired||other.removed||other.motion?.time||other.speed<100)continue;
  const gap=trafficGap(d,other.d),offset=Math.abs(lane-other.x);if(gap<=5||gap>=110)continue;
  const entry=Math.min(1,(gap-5)/10),fall=Math.max(0,1-(gap-15)/95),width=.16+gap*.0008;
  effect.draft=Math.max(effect.draft,entry*fall*Math.max(0,1-offset/width)*velocity);
  effect.wake=Math.max(effect.wake,entry*Math.max(0,1-(gap-15)/65)*Math.max(0,1-offset/(width*1.4))*velocity);
 }return effect;
}
function smoothAero(actor,sample,dt){for(const k of ['draft','wake']){const old=actor[k]||0;actor[k]=old+(sample[k]-old)*(1-Math.exp(-dt/(sample[k]>old?.45:.7)));}return actor;}
function slipstream(d,lane,v,traffic){return aeroSample(d,lane,v,traffic).draft;}
// Stable personalities: racecraft varies independently from the selected pace difficulty.
const RIVAL_STYLES=[
 {name:'atacante',aggression:.82,commit:1.7,gap:.88,outside:3,risk:1.15},
 {name:'consistente',aggression:.52,commit:2.4,gap:1,outside:0,risk:.65},
 {name:'conservador',aggression:.31,commit:2.8,gap:1.14,outside:-2,risk:.45},
 {name:'oportunista',aggression:.67,commit:2.1,gap:.96,outside:6,risk:.85}
];
function rivalStyle(c){if(!c.raceStyle){c.raceStyle=RIVAL_STYLES[(c.id||0)%RIVAL_STYLES.length];c.aggression=c.raceStyle.aggression;c.mistakeCheck=24+(c.id||0)*1.7;c.mistakeSerial=0;}return c.raceStyle;}
function rivalError(c,dt,pressured,bend,clear){
 const style=rivalStyle(c);c.errorTime=Math.max(0,(c.errorTime||0)-dt);
 if(neutralized()||c.pitPlanned||c.motion.time||c.speed<100){c.errorTime=0;return 0;}
 c.mistakeCheck-=dt;
 if(c.mistakeCheck<=0){
  c.mistakeCheck=18+(c.id%7)*1.3;c.mistakeSerial++;
  const roll=(Math.sin((c.id+1)*127.1+c.mistakeSerial*311.7)*43758.5453)%1;const sample=roll-Math.floor(roll);
  const stress=(pressured?.08:0)+Math.max(0,65-c.tires)/250+(raceWet?.06:0);
  if(elapsed>(c.nextError||0)&&bend>.25&&stress>0&&sample<Math.min(.35,stress*style.risk)){
   const outside=-Math.sign(Oval3D.curvature(c.d+25)||-1),offset=outside*.10;
   if(clear(c.x+offset)){c.errorOffset=offset;c.errorTime=1.8;c.nextError=elapsed+65;c.raceIntent='recover';}
  }
 }
 return c.errorTime?Math.sin(Math.PI*c.errorTime/1.8):0;
}
// Pairwise tactical constraints use the same snapshot for AI and the player.
function duelRoom(self,traffic,target){
 let low=-Infinity,high=Infinity,overlap=false;
 for(const other of traffic){if(other===self||other.motion?.time)continue;
  const gap=trafficGap(self.d,other.d),future=gap+(other.speed-self.speed)/3.6*.35;
  if(Math.min(gap,future)>6||Math.max(gap,future)<-6)continue;
  const dx=other.x-self.x;if(Math.abs(dx)<.10||Math.abs(dx)>.65)continue;
  overlap=true;if(dx>0)high=Math.min(high,other.x-.25);else low=Math.max(low,other.x+.25);
 }
 // In a boxed-in group hold the current corridor instead of oscillating.
 return {target:low>high?self.x:Math.max(low,Math.min(high,target)),overlap};
}
function duelDefense(c,self,traffic,dt,clear){
 const rivals=traffic.filter(o=>o!==self&&o.speed>100&&!o.motion?.time);
 const current=rivals.find(o=>o.car===c.defenseOpponent);
 if(c.defenseUsed&&(!current||Math.abs(trafficGap(c.d,current.d))>85)){
  c.defenseReset=(c.defenseReset||0)+dt;if(c.defenseReset>3){c.defenseUsed=false;c.defenseOpponent=undefined;}
 }else c.defenseReset=0;
 if(c.defenseUsed||c.defendCooldown||duelRoom(self,traffic,c.x).overlap)return null;
 const trailer=rivals.filter(o=>{const g=trafficGap(c.d,o.d);return g< -18&&g> -65&&o.speed>c.speed+2;}).sort((a,b)=>trafficGap(c.d,b.d)-trafficGap(c.d,a.d))[0];
 if(!trailer)return null;
 // Protect the inside ahead of the corner; never mirror a late attacking move.
 const bend=Oval3D.curvature(c.d+Math.max(45,c.speed/3.6*.9));
 if(Math.abs(bend)<.001)return null;
 const defend=Math.sign(bend)*.48;
 if(Math.abs(defend-c.x)<.08||!clear(defend))return null;
 c.defenseUsed=true;c.defenseOpponent=trailer.car;c.defenseReset=0;
 return defend;
}
// A pass has a preparation, a committed side and a bounded retry interval.
function duelAttackStep(c,self,traffic,leader,gap,dt,enabled){
 c.attackRetry=Math.max(0,(c.attackRetry||0)-dt);
 if(!enabled){c.attackMove=null;return 'off';}
 if(c.attackMove){
  const move=c.attackMove,opponent=traffic.find(o=>o!==self&&o.car===move.opponent);
  move.time+=dt;
  const delta=opponent?trafficGap(self.d,opponent.d):Infinity;
  if(!opponent||delta< -9||delta>100||move.time>6){
   c.attackMove=null;c.attackRetry=delta< -9?1:3;c.laneHold=0;return 'cooldown';
  }
  return 'committed';
 }
 if(c.attackRetry)return 'cooldown';
 if(!leader||leader.speed<100)return 'ready';
 const closing=Math.max(0,(self.speed-leader.speed)/3.6);
 // Leave the wake early enough to move laterally, rather than braking at the bumper.
 const launchGap=Math.min(72,Math.max(38,self.speed/3.6*.55+closing*1.6));
 const straight=Math.abs(Oval3D.curvature(c.d+45))<.0015;
 return straight&&gap>launchGap&&gap<100?'prepare':'ready';
}
function planTraffic(dt){
 const traffic=cars.filter(c=>(!c.pitPhase||c.pitPhase==='entry'&&c.x>-1.25)&&!c.retired).map(c=>({car:c,d:c.d,x:c.x,speed:c.speed,target:c.trafficTarget??c.x,motion:c.motion}));
 for(const c of cars)if(c.retired&&!c.removed)traffic.push({car:null,d:c.d,x:c.x,speed:0,target:c.x,motion:{}});
 if(!pitPhase||pitPhase==='entry'&&x>-1.25)traffic.push({car:null,d:distance,x,speed:speed*playerWay(),target:x,motion:playerMotion});
 const clearPath=(self,target)=>traffic.every(other=>{if(other===self)return true;const low=Math.min(self.x,target)-.24,high=Math.max(self.x,target)+.24;const crosses=Math.max(other.x,other.target)>=low&&Math.min(other.x,other.target)<=high;if(!crosses)return true;const gap=trafficGap(self.d,other.d),future=gap+(other.speed-self.speed)/3.6*1.3;return Math.min(gap,future)>11||Math.max(gap,future)<-10;});
 for(const self of traffic){const c=self.car;if(!c||c.pitPhase)continue;if(aiNeedsPit(c))c.pitPlanned=true;const style=rivalStyle(c),plan=aiRacePlan(c);c.racePlan=plan;if(!plan.attack)c.boostUntil=Math.min(c.boostUntil||0,elapsed);c.trafficTimer=Math.max(0,(c.trafficTimer||0)-dt);c.laneHold=Math.max(0,(c.laneHold||0)-dt);c.defendCooldown=Math.max(0,(c.defendCooldown||0)-dt);
 const activeAero=!neutralized()&&!c.pitPlanned&&!c.motion.time;const aero=smoothAero(c.aero??=( {draft:0,wake:0}),activeAero?aeroSample(c.d,c.x,c.speed,traffic,self):{draft:0,wake:0},dt);
 if(c.motion.time){c.attackMove=null;c.trafficTarget=c.x;self.target=c.x;c.trafficSpeed=c.v;continue;}
 let leader=null,gap=Infinity;
 for(const other of traffic){if(other===self)continue;const g=trafficGap(self.d,other.d);if(g>0&&g<gap&&Math.abs(other.x-self.x)<.25){gap=g;leader=other;}}
 const attackStage=duelAttackStep(c,self,traffic,leader,gap,dt,plan.attack&&!neutralized()&&!c.pitPlanned&&!c.motion.time);
 let target=c.trafficTarget??c.x;
 if(attackStage==='committed'){target=c.attackMove.lane;c.laneHold=Math.max(c.laneHold,.3);}
 if(attackStage==='prepare'&&leader&&!(c.laneHold&&['defend','cleanAir','yield','alongside'].includes(c.raceIntent))&&clearPath(self,leader.x)){target=leader.x;c.raceIntent='prepare';c.laneHold=.25;}
 if(attackStage==='ready'&&(c.raceIntent==='prepare'||c.raceIntent==='draft'))c.laneHold=0;
 // A newly occupied corridor cancels a lane change before continuing across it.
 if(Math.abs(target-c.x)>.03&&!clearPath(self,target)){target=c.x;c.laneHold=.7;c.raceIntent='yield';if(c.attackMove){c.attackMove=null;c.attackRetry=3;}}
 if(!c.trafficTimer){if(!neutralized()&&!c.laneHold&&!c.pitPlanned){const preferred=TRACKS[selectedTrack].kind==='road'?roadRacingLine(c.d,c.baseX||0):Math.max(-.78,Math.min(.78,(c.baseX||0)+Math.sin(c.d/LENGTH*Math.PI*2+(c.phase||0))*.17+Math.sin(elapsed*.23+(c.phase||0))*.035));if(clearPath(self,preferred))target=preferred;}c.trafficTimer=difficulty==='superhard'?.08:.12+(1-(c.aggression??.5))*.12;
 if(attackStage==='ready'&&plan.attack&&!neutralized()&&!c.pitPlanned&&leader&&gap<(45+(c.aggression??.5)*40)&&c.v+12*aero.draft>leader.speed+(difficulty==='superhard'?1:4)&&!c.laneHold){
 const bias=Math.sin(c.phase||0)*.10;
 const limit=TRACKS[selectedTrack].urban||TRACKS[selectedTrack].half?Math.min(.78,(Math.min(OvalTracks.boundary(trackPosition(c.d)),OvalTracks.boundary(trackPosition(c.d+60)))-2)/14):.78;
 const options=[leader.x-.32,leader.x+.32,-.66+bias,bias,.66+bias].filter(lane=>Math.abs(lane)<=limit&&Math.abs(lane-c.x)>.25&&clearPath(self,lane));
 const room=lane=>{let front=110;for(const o of traffic){if(o===self)continue;const g=trafficGap(c.d,o.d);if(g>0&&Math.abs(lane-o.x)<.25)front=Math.min(front,g);}return front;};
 const turn=Math.sign(Oval3D.curvature(c.d+45));const score=lane=>room(lane)-Math.abs(lane-c.x)*12-turn*lane*style.outside;
 options.sort((a,b)=>score(b)-score(a));if(options.length){target=options[0];c.raceIntent='pass';c.attackMove={opponent:leader.car,lane:target,time:0};aiPushToPass(c,gap);c.laneHold=style.commit;}
 }
 }
 // Tactical changes happen only in a clear corridor, with commitment instead of weaving.
 if(!neutralized()&&!c.pitPlanned&&!c.laneHold){
  const bend=Math.min(1,Math.abs(Oval3D.curvature(c.d+30))*220);
  if(leader&&gap>30&&gap<95&&c.v+12*aero.draft<=leader.speed+4&&bend<.3&&clearPath(self,leader.x)){
   target=leader.x;c.raceIntent='draft';c.laneHold=.8+(1-c.aggression)*.8;
  }else if(leader&&gap<55&&aero.wake>.25&&bend>.3){
   const clean=[c.x-.3,c.x+.3].filter(l=>Math.abs(l)<.8&&clearPath(self,l));
   if(clean.length){target=clean.sort((a,b)=>Math.abs(b-leader.x)-Math.abs(a-leader.x))[0];c.raceIntent='cleanAir';c.laneHold=1.5;}
  }else if(plan.attack&&!c.defendCooldown&&style.aggression>.55){
   const defend=duelDefense(c,self,traffic,dt,t=>clearPath(self,t));
   if(defend!==null){target=defend;c.raceIntent='defend';c.laneHold=2.4;c.defendCooldown=12;}
  }
 }
 if(c.pitPlanned){const approach=(pitLayout().entry-trackPosition(c.d)+LENGTH)%LENGTH;if(approach<500||pitAccessOpen(c.d)){const lane=-Math.min(.68,(OvalTracks.boundary(trackPosition(c.d))-2)/14);if(clearPath(self,lane))target=lane;c.raceIntent='pit';}}
 if(typeof rules!=='undefined'&&rules.doubleFile&&!c.pitPlanned){const index=raceControl.order.indexOf(c);if(index>=0){const lane=index%2===0?-.32:.32;if(clearPath(self,lane))target=lane;}}
 if(TRACKS[selectedTrack].urban||TRACKS[selectedTrack].half){const width=Math.min(OvalTracks.boundary(trackPosition(c.d)),OvalTracks.boundary(trackPosition(c.d+60))),lim=Math.min(.8,(width-2)/14);target=Math.max(-lim,Math.min(lim,target));}
 const bendLoad=Math.min(1,Math.abs(Oval3D.curvature(c.d+25))*220);
 const pressure=traffic.some(o=>o!==self&&trafficGap(c.d,o.d)<-5&&trafficGap(c.d,o.d)>-32&&Math.abs(c.x-o.x)<.35);
 const error=rivalError(c,dt,pressure,bendLoad,t=>Math.abs(t)<Math.min(.78,(Math.min(OvalTracks.boundary(trackPosition(c.d)),OvalTracks.boundary(trackPosition(c.d+60)))-2)/14)&&clearPath(self,t));
 if(error){const miss=c.x+c.errorOffset*error;if(clearPath(self,miss))target=miss;}
 if(!neutralized()&&!c.pitPlanned){const room=duelRoom(self,traffic,target);target=room.target;
  if(room.overlap){c.raceIntent='alongside';c.laneHold=Math.max(c.laneHold,.6);
   if((target-c.x)*(c.lateralV||0)<0)c.lateralV*=Math.exp(-dt*12);
  }
 }
 c.trafficTarget=target;self.target=target;
 // Follow the leader until the current lane is actually clear, not just reserved.
 const desiredGap=neutralized()?6:9+c.speed/3.6*(difficulty==='easy'?.55:difficulty==='superhard'?.2:difficulty==='hard'?.3:.42)*(1.15-(c.aggression??.5)*.3)*style.gap*plan.gap;
 const draft=aero.draft;const rhythm=Math.sin(elapsed*.17+(c.phase||0))*(difficulty==='superhard'?.35:1.5);const cruise=(Math.min(MAX,c.v+rhythm)+12*draft+aiBoost(c))*(.9+.1*c.tires/100)*(raceWet?.93:1)*plan.pace;c.trafficSpeed=aiConditionSpeed(c,cruise,plan);
 const cornerWake=Math.min(1,Math.abs(Oval3D.curvature(c.d+20))*220)*aero.wake;c.trafficSpeed*=(1-.045*cornerWake)*(1-damageDrag(c.bodyDamage));c.trafficSpeed*=1-(1-damageGrip(c.bodyDamage))*Math.min(1,Math.abs(Oval3D.curvature(c.d+20))*220)*.3;
 c.trafficSpeed*=1-error*.07;
 if(c.pitPlanned){const gap=pitAccessOpen(c.d)?0:(pitLayout().entry-trackPosition(c.d)+LENGTH)%LENGTH;c.trafficSpeed=Math.min(c.trafficSpeed,Math.sqrt((PIT_LIMIT/3.6)**2+2*14*gap)*3.6);}
 if(neutralized())c.trafficSpeed=Math.min(c.trafficSpeed,cautionTarget(c));else c.trafficSpeed=Math.min(c.trafficSpeed,rivalRestartLimit(c));
 if(leader&&gap<100){const follow=leader.speed+(gap-desiredGap)*2.2;c.trafficSpeed=Math.max(0,Math.min(c.trafficSpeed,follow));}
 }
}
function contactLateralSpeed(c){return c.motion.time?(c.motion.slip||0)+Math.sin(c.motion.yaw||0)*c.speed/3.6/14*.24:(c.lateralV||0);}
function aiContacts(){
 const active=cars.filter(c=>!c.retired&&!c.pitPhase&&c.finishTime==null);
 for(let i=0;i<active.length;i++)for(let j=i+1;j<active.length;j++){
  const a=active[i],b=active[j],gap=trafficGap(a.d,b.d),dx=b.x-a.x;
  if(Math.abs(gap)>=4.7||Math.abs(dx)>=.18)continue;
  const front=Math.sign(gap)||1,side=Math.sign(dx)||1,rear=(4.7-Math.abs(gap))/4.7<(.18-Math.abs(dx))/.18;
  const closing=rear?Math.max(0,(a.speed-b.speed)*front)/3.6:Math.max(Math.max(0,(contactLateralSpeed(a)-contactLateralSpeed(b))*side)*14,Math.abs(a.speed-b.speed)/3.6*.18);
  if(rear){const push=(4.7-Math.abs(gap)+.005)/2;a.d-=front*push;b.d+=front*push;}else{const push=(.18-Math.abs(dx)+.001)/2;a.x-=side*push;b.x+=side*push;}
  if(elapsed<Math.max(a.aiHitUntil||0,b.aiHitUntil||0)||closing<.2)continue;
  hitBody(a.bodyDamage??=freshDamage(),impactPart(rear,front,side,a.motion.yaw),closing);racecraftSpark(a.d+front*2.3,(a.x+b.x)/2,0,closing*1.5,a.speed);hitBody(b.bodyDamage??=freshDamage(),impactPart(rear,-front,-side,b.motion.yaw),closing);a.aiHitUntil=b.aiHitUntil=elapsed+.3;a.lastContactUntil=b.lastContactUntil=elapsed+3;
  const arm=rear?front*dx/.18:-side*gap/4.7;
  resolveCarContact(a,b,closing,arm,front,-side,rear,gap<0,gap>0);
  for(const car of [a,b]){car.damage=(car.damage||0)+closing*1.5;if(car.damage>100)car.disabled=true;}
 }
}
function updateStep(dt){
 if(state==='countdown'){const step=Math.min(dt,Math.max(0,countdown));const movement=ROLL_SPEED/3.6*step;distance+=movement;cars.forEach(c=>c.d+=movement);countdown-=step;$('notice').textContent=countdown>0?'EM MOVIMENTO · '+Math.ceil(countdown):'BANDEIRA VERDE!';if(countdown<=.000001){state='running';distance=0;noticeTime=1.4;}return;}
 if(state!=='running')return;
 const previousDistance=distance,previousSpeed=speed;elapsed+=dt;bodyDebris=bodyDebris.filter(p=>elapsed-p.born<6);controlStep(dt);const caution=neutralized(),redFlag=caution&&raceFlag().red;if(caution)syncNeutralOrder();wallCooldown=Math.max(0,wallCooldown-dt);collisionCooldown=Math.max(0,collisionCooldown-dt);flash=Math.max(0,flash-dt);if(noticeTime>0){noticeTime-=dt;if(noticeTime<=0)$('notice').textContent='';}
 const settings=LEVELS[difficulty],gasAmt=fuel>0?inputThrottle():0,gas=gasAmt>.02,brakeAmt=inputBrake(),brake=brakeAmt>.05,dir=inputSteer();
 const aeroActive=!pitPhase&&!playerMotion.time&&!playerMotion.reversed&&!caution;smoothAero(playerAero,aeroActive?aeroSample(distance,x,speed,cars):{draft:0,wake:0},dt);const playerDraft=aeroActive?playerAero.draft:0;
 const pos=trackPosition(distance);
 if(wantsPit()&&!pitPhase&&!playerMotion.time&&pitAccessOpen(distance)&&pitAdmission(distance)){pitEntrySpeedCheck();setPitLimiter(true);pitPhase='entry';pitEntry=distance-pos;pitX=x;pitApproachStart=pos;pitRequested=false;$('pit').textContent='NOS BOXES';}
 if(pitPhase){
  lateralVelocity=0;gripLoad=0;
  const before=pitPhase,actor={d:distance,x,speed,pitPhase,pitBase:pitEntry,pitX,pitApproachStart,pitSlot:pitLayout().player,pitTimer,fuel,tires:tireCondition,axles:playerAxles(),releaseTime:playerReleaseTime,bodyDamage:playerDamage,serviceTotal:playerServiceTotal,health,service:typeof playerService!=='undefined'?playerService:null};
  advancePit(actor,redFlag?0:dt,null);if(typeof playerService!=='undefined')playerService=actor.service||null;if(redFlag)actor.speed=0;distance=actor.d;x=actor.x;speed=actor.speed;pitPhase=actor.pitPhase;pitTimer=actor.pitTimer;playerServiceTotal=actor.serviceTotal||PIT_SECONDS;playerReleaseTime=actor.releaseTime||0;tireCondition=actor.tires;fuel=actor.fuel;
  if(before!=='service'&&pitPhase==='service'){pitHealth=health;const pen=applyPitPenalty();pitTimer+=pen;playerServiceTotal+=pen;}
  if(before==='service'){const service=actor.service,repair=service?service.repairs:true;const progress=service?(service.repairTime?Math.max(0,(service.elapsed-service.base)/service.repairTime):service.elapsed/service.duration):1-pitTimer/playerServiceTotal;if(repair)health=pitHealth+(100-pitHealth)*Math.min(1,progress);if(!pitTimer){if(repair)health=100;if(!service||service.tires)tireWarning=false;fuelWarning=0;emptyFuelTime=0;}}
  if(!pitPhase){setPitLimiter(false);collisionCooldown=2;$('pit').textContent='PIT STOP';notify('BOX CONCLUÍDO · ACELERE');}
  if(pitPhase!=='manualExit')steer*=.85;
  if(pitPhase)$('notice').textContent=pitPhase==='service'?pitNoticePrefix()+pitStage(pitTimer)+' · '+pitTimer.toFixed(1)+' s':pitPhase==='releaseWait'?'AGUARDANDO PASSAGEM LIVRE':actor.waiting?'TRÁFEGO NOS BOXES · AGUARDE':pitPhase==='manualExit'?'LIMITE '+PIT_LIMIT+' · DIREÇÃO LIVRE':'PIT LANE · PILOTO AUTOMÁTICO';
 }else{
  // Cavalo de pau: quase parado, acelerador e volante todo para um lado.
  if(speed<25&&gasAmt>.6&&Math.abs(dir)>.9){playerMotion.time=1;playerMotion.omega=dir*3;playerMotion.slip=0;speed=Math.min(speed,20);}
  if(playerMotion.time){const faced=playerWay();advanceSpin(playerMotion,dt,dir,brake,gasAmt);
   // shortcut: o embalo se perde ao assentar no outro sentido; simular re se fizer falta.
   if(faced!==playerWay())speed=Math.min(speed,10);const traction=recoveryTraction(playerMotion);speed=Math.max(0,speed+(gasAmt*55*(1-speed/420)*traction-(1-gasAmt)*16-brakeAmt*140-recoveryDrag(playerMotion))*dt);lateralVelocity+=(Math.sin(playerMotion.yaw)*speed/3.6/14*.24+playerMotion.slip+dir*playerWay()*.16-lateralVelocity)*(1-Math.exp(-(brake?3.8:2.2)*dt));x+=lateralVelocity*dt;}else speed+=(gasAmt*(55*playerAccel()*rearDriveFactor()*gearTraction()*mixPower()*(1-speed/420)+p2pBoost()*20)/playerMass()+(gas?playerDraft*5:0)-(1-gasAmt)*16-brakeAmt*140*weatherBrake()*brakeMassFactor())*dt;const top=playerTopSpeed();if(speed>top+12*playerDraft)speed=Math.max(top+12*playerDraft,speed-18*dt);speed=Math.max(0,Math.min(top+12,speed));steer+=(dir-steer)*Math.min(1,dt*9);
  speed=Math.max(0,speed+(OvalTracks.slopeAcceleration(distance)*playerWay()-speed*damageDrag(playerDamage)*.25)*dt);if(!playerMotion.time)tireStep(dt,brakeAmt,gasAmt);
  if(Math.abs(x)>1){x-=Math.sign(x)*.34*dt;speed=Math.max(0,speed-25*dt);if(speed>70&&noticeTime<=0)notify('FORA DA PISTA');}
  const wallLimit=x<0&&pitDividerActive(distance)?pitRoadLimit():(OvalTracks.boundary(pos)-1.34)/14;
  if(Math.abs(x)>wallLimit){const side=Math.sign(x),normal=Math.max(0,side*lateralVelocity);x=side*(wallLimit-.001);lateralVelocity=-side*Math.min(.3,normal*.2);playerMotion.slip=-side*Math.min(.45,normal*.25);steer=Math.min(0,steer*side)*side;speed=Math.max(0,speed-(12+normal*30)*dt);if(speed>60&&Math.random()<dt*22)racecraftSpark(distance,side*(wallLimit+.095),side,2,speed);if(wallCooldown===0&&normal>.15){const impact=normal*14;racecraftSpark(distance,side*(wallLimit+.095),side,impact,speed);hitBody(playerDamage,impactPart(false,0,side,playerMotion.yaw),impact);health-=Math.min(12,impact*.22)*settings.damage;speed=Math.max(0,speed-impact*.45);if(impact>18)setSpin(playerMotion,-side,impact);wallCooldown=.35;flash=.12;notify(impact>18?'IMPACTO NO MURO':'RASPÃO NO MURO');}}
  if(typeof limitPlayerSpeed==='function')speed=limitPlayerSpeed(speed,previousSpeed,dt);if(caution)speed=redFlag?0:cautionBrake(speed,previousSpeed,cautionTarget(),dt);distance+=playerWay()*speed/3.6*dt*(playerMotion.time?.35+.65*Math.abs(Math.cos(playerMotion.yaw)):1);
 }
 stepTireDirt(playerAxles(),dt,speed,distance,x,playerMotion.yaw,!!pitPhase);
 if(!pitPhase){stepAxleTires(playerAxles(),dt,speed,gripLoad,brakeAmt,gasAmt,playerMotion.yaw+chassis.rearSlide);tireCondition=axleAverage(playerAxles(),'condition');if(tireCondition<35&&!tireWarning){tireWarning=true;notify('PNEUS GASTOS · AGENDE O BOX');}}
 if(!pitPhase){fuel=consumeFuel(fuel,Math.abs(distance-previousDistance)*mixBurn(),.15+.85*gasAmt);
  const reserve=fuelLaps(fuel),warning=reserve<.65?2:reserve<1.3?1:0;
  if(warning>fuelWarning){fuelWarning=warning;notify(warning===2?'COMBUSTÍVEL CRÍTICO · ENTRE NO BOX':'RESERVA · AGENDE O BOX');}
  if(fuel===0){emptyFuelTime+=dt;if(speed<1||emptyFuelTime>25){finish(true,'Sem combustível. Agende o box ao receber o aviso de reserva.');return;}}
 }
 if(playerMotion.reversed&&!pitPhase&&speed>5&&noticeTime<=0)notify('CONTRAMÃO');
 planTraffic(dt);
 for(const c of cars){
  c.stepBefore=c.d;if(c.retired){if(!c.removed&&!pitPhase&&Math.abs(x-c.x)<.2&&Math.abs(trafficGap(distance,c.d))<4.8){distance=c.d-Math.round((c.d-distance)/LENGTH)*LENGTH-4.8;speed=0;}continue;}if(redFlag){c.speed=0;continue;}const beforeD=c.d;if(aiPitStep(c,dt)){continue;}
  c.axles??=newAxleTires();stepTireDirt(c.axles,dt,c.speed,c.d,c.x,c.motion.yaw);const aiBrake=c.trafficSpeed<c.speed-3?1:0;stepAxleTires(c.axles,dt,c.speed,.9+c.aggression*.25,aiBrake,aiBrake?0:1,c.motion.yaw);c.tires=axleAverage(c.axles,'condition');
  if(c.motion.time){const recovery=rivalRecoveryControls(c.motion,dt);advanceSpin(c.motion,dt,recovery.steer,recovery.brake,recovery.throttle);const traction=recoveryTraction(c.motion),wanted=c.fuel>0&&!c.disabled?(c.trafficSpeed??c.v):0;c.speed=Math.max(0,c.speed+Math.max(-125*dt,Math.min(22*traction*recovery.throttle*dt,wanted-c.speed))-(recoveryDrag(c.motion)+(recovery.brake?85:0))*dt);c.x=Math.max(-.94,Math.min(.94,c.x+(c.motion.slip+Math.sin(c.motion.yaw)*c.speed/3.6/14*.24)*dt));}
  else{const wanted=c.fuel>0&&!c.disabled?(c.trafficSpeed??c.v):0;c.speed+=Math.max(-125*dt,Math.min((difficulty==='superhard'?30:22)*(c.axles?.rear?.condition!=null ? .85+.15*axleGrip(c.axles.rear):1)*dt,wanted-c.speed));const move=(c.trafficTarget??c.x)-c.x,limit=.22+(c.aggression??.5)*.12;c.lateralV=((c.lateralV||0)+(Math.max(-limit,Math.min(limit,move*2.2))-(c.lateralV||0))*(1-Math.exp(-dt*4)));c.x+=c.lateralV*dt;}
  const aiWall=TRACKS[selectedTrack].urban||TRACKS[selectedTrack].half?Math.min(.94,(OvalTracks.boundary(trackPosition(c.d))-1.5)/14):.94;c.x=Math.max(-aiWall,Math.min(aiWall,c.x));
  c.speed=Math.max(0,c.speed+OvalTracks.slopeAcceleration(c.d)*dt);if(redFlag)c.speed=0;c.d+=c.speed/3.6*dt*(c.motion.time?.4+.6*Math.abs(Math.cos(c.motion.yaw)):1);
  // An occupied or missed gate means another lap, never stopping across the entry.
  // Cars past the checkered flag keep circulating without running dry and blocking finishers.
  if(c.finishTime==null)c.fuel=consumeFuel(c.fuel,Math.max(0,c.d-beforeD),caution?.25:(c.racePlan?.effort??1));

  c.contactCooldown=Math.max(0,(c.contactCooldown||0)-dt);
  const diff=((c.d-distance+LENGTH/2)%LENGTH+LENGTH)%LENGTH-LENGTH/2,lateral=x-c.x;
  if(!pitPhase&&Math.abs(diff)<4.7&&Math.abs(lateral)<.19){
   const side=Math.sign(lateral)||1,front=Math.sign(diff)||1;
   const rel=(speed*playerWay()-c.speed)*front;
   const playerVX=lateralVelocity;
   const aiVX=c.motion.time?(c.motion.slip+Math.sin(c.motion.yaw)*c.speed/3.6/14*.24):(c.lateralV||0);
   const lateralClosing=Math.max(0,-side*(playerVX-aiVX))*14;
   const endContact=(4.7-Math.abs(diff))/4.7 < (.19-Math.abs(lateral))/.19;
   // Separate along the shallowest overlap; no sideways teleport on rear bumps.
   if(endContact){const push=(4.7-Math.abs(diff)+.01)/2;distance-=front*push;c.d+=front*push;}
   else{const push=(.19-Math.abs(lateral)+.001)/2;x+=side*push;c.x-=side*push;}
   if(!c.contactCooldown){
    const impact=endContact?Math.max(0,rel)/3.6:Math.max(lateralClosing,Math.abs(speed*playerWay()-c.speed)/3.6*.18);
    if(impact>.2){
     hitBody(playerDamage,impactPart(endContact,front,-side,playerMotion.yaw),impact);racecraftSpark(distance+front*2.3,(x+c.x)/2,0,impact*1.5,speed);hitBody(c.bodyDamage??=freshDamage(),impactPart(endContact,-front,side,c.motion.yaw),impact);
     const arm=endContact?-front*lateral/.19:side*diff/4.7;
     const torque=impact*arm;
     const playerActor={speed,motion:playerMotion,lateralV:lateralVelocity};
     resolveCarContact(playerActor,c,impact,arm,front,side,endContact,diff<0,diff>0);speed=playerActor.speed;lateralVelocity=playerActor.lateralV;if(playerMotion.reversed&&endContact)speed*=.3;
     health-=Math.min(24,impact*.65)*settings.damage;flash=.15;c.lastContactUntil=elapsed+3;raceControl.playerContactUntil=elapsed+3;if(impact>28){c.disabled=true;raceControl.debrisUntil=elapsed+12;}
     notify(Math.abs(torque)>9?'DESEQUILÍBRIO · ALIVIE E CORRIJA':endContact?'CONTATO TRASEIRO':'CONTATO LATERAL');
    }
    c.contactCooldown=.18;
   }
  }

 }

 racecraftStep(dt);aiContacts();enforceNeutral(previousDistance,dt);enforcePitDivider();for(const c of cars)if(!c.retired)recordFinish(c,c.stepBefore,dt);recordTiming('player',distance);for(const c of cars)if(!c.retired)recordTiming(c,c.d);
 const nextLap=Math.floor(distance/LENGTH)+1;if(nextLap>lap){lapInterval();lastLap=elapsed-lapStart;best=Math.min(best,lastLap);lapStart=elapsed;lap=nextLap;if(lap>lapLimit()){if(sessionType==='qualifying')completeQualifying();else{elapsed-=dt*(1-Math.max(0,Math.min(1,(lapLimit()*LENGTH-previousDistance)/(distance-previousDistance))));finish(false);}return;}notify('VOLTA '+lap);}
 if(health<=0){health=0;finish(true);}
}
function polygon(points,color){ctx.fillStyle=color;ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath();ctx.fill();}
const PHYSICS_STEP=1/120,MAX_CATCHUP=.1;
let accumulator=0,clockStamp=null,previousPose=null;
const pacing={seconds:0,frames:0,cooldown:3,averageMs:0,droppedSeconds:0};
function capturePose(){return {distance,x,steer,yaw:playerMotion.yaw,carsRef:cars,cars:cars.map(c=>({d:c.d,x:c.x,yaw:c.motion.yaw}))};}
function resetFrameClock(){if(typeof Diagnostics!=='undefined')Diagnostics.gap();accumulator=0;clockStamp=null;previousPose=null;pacing.seconds=0;pacing.frames=0;pacing.cooldown=3;}
function tuneResolution(dt){if(engineFailed||state!=='running'||dt<=0||dt>.1){pacing.seconds=0;pacing.frames=0;return;}pacing.cooldown=Math.max(0,pacing.cooldown-dt);pacing.seconds+=dt;pacing.frames++;if(pacing.seconds<2)return;pacing.averageMs=pacing.seconds*1000/pacing.frames;if(!pacing.cooldown){const before=worldQuality;if(pacing.averageMs>22)worldQuality=Math.max(.6,worldQuality-.1);else if(pacing.averageMs<17.3)worldQuality=Math.min(1,worldQuality+.05);if(worldQuality!==before)pacing.cooldown=5;}pacing.seconds=0;pacing.frames=0;}
function advanceClock(ts){const raw=clockStamp===null?0:Math.max(0,(ts-clockStamp)/1000);clockStamp=ts;if(state!=='running'&&state!=='countdown'){accumulator=0;previousPose=null;return 1;}tuneResolution(raw);const dt=Math.min(raw,MAX_CATCHUP);pacing.droppedSeconds+=Math.max(0,raw-dt);accumulator+=dt;let steps=0;while(accumulator+1e-10>=PHYSICS_STEP&&steps<12){previousPose=capturePose();updateStep(PHYSICS_STEP);accumulator=Math.max(0,accumulator-PHYSICS_STEP);steps++;if(state!=='running'&&state!=='countdown'){accumulator=0;previousPose=null;break;}}return Math.min(1,accumulator/PHYSICS_STEP);}
function drawInterpolated(alpha,draw){const previous=previousPose;if(!previous||previous.carsRef!==cars){draw();return;}const current=capturePose(),liveCars=cars;
 const mix=(a,b)=>a+(b-a)*alpha,angle=(a,b)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*alpha;
 try{if(Math.abs(current.distance-previous.distance)<12){distance=mix(previous.distance,current.distance);x=mix(previous.x,current.x);steer=mix(previous.steer,current.steer);playerMotion.yaw=angle(previous.yaw,current.yaw);}
 cars=liveCars.map((c,i)=>{const p=previous.cars[i];if(!p||Math.abs(c.d-p.d)>12)return c;return {...c,d:mix(p.d,c.d),x:mix(p.x,c.x),motion:{...c.motion,yaw:angle(p.yaw,c.motion.yaw)}};});draw();
 }finally{distance=current.distance;x=current.x;steer=current.steer;playerMotion.yaw=current.yaw;cars=liveCars;}}
const raceFeedback={draft:0,skid:0,sound:0,front:0,rear:0,at:null};
function gripSignals(load,yaw,slip,rearSlide,velocity){
 const clamp=v=>Math.max(0,Math.min(1,v)),moving=clamp((velocity-25)/45);
 return {front:clamp((load-.78)/.72)*moving,rear:clamp(Math.max(Math.abs(yaw)*.65,Math.abs(slip)*.6,rearSlide*.8))*moving};
}
function resetGripFeedback(){Object.assign(raceFeedback,{draft:0,skid:0,sound:0,front:0,rear:0,at:null});}
function updateFeedback(){
 const active=state==='running'&&!pitPhase,dt=raceFeedback.at===null?0:Math.max(0,Math.min(.1,elapsed-raceFeedback.at));raceFeedback.at=elapsed;
 raceFeedback.draft=active&&!playerMotion.time&&!neutralized()?playerAero.draft:0;
 if(!active){raceFeedback.skid=raceFeedback.sound=raceFeedback.front=raceFeedback.rear=0;return;}
 const signals=gripSignals(gripLoad,playerMotion.yaw,playerMotion.slip,chassis.rearSlide,speed);
 for(const key of ['front','rear']){const target=signals[key],rate=target>raceFeedback[key]?12:5;raceFeedback[key]+=(target-raceFeedback[key])*(1-Math.exp(-dt*rate));}
 raceFeedback.sound=Math.max(raceFeedback.front,raceFeedback.rear);
 raceFeedback.skid=Math.max(Math.max(0,Math.min(1,(gripLoad-1)*2)),raceFeedback.rear);
}
function frame(ts){
 requestAnimationFrame(frame);
 const diagnosticActive=state==='running'&&!document.hidden,diagnosticStart=typeof Diagnostics!=='undefined'&&Diagnostics.enabled?performance.now():0,diagnosticDropped=pacing.droppedSeconds;
 const beforeHealth=health,alpha=advanceClock(ts);updateFeedback();
 if(state==='running'&&beforeHealth>health&&typeof haptic==='function')haptic(beforeHealth-health);
 if(audio){try{if(!muted&&state==='running'&&beforeHealth>health)audio.impact(beforeHealth-health);audio.traffic(cars,distance,x*14,speed,playerMotion.yaw,LENGTH,state==='running'&&!muted);audio.surface(distance,x*14,speed,state==='running'&&!muted&&!pitPhase);audio.update(speed,state==='replay'?1:inputThrottle(),state==='running'||state==='countdown'||state==='replay',muted,pitPhase,raceFeedback.sound,p2pBoost(),manualRpm());}catch(error){try{audio.master.gain.value=0;audio.trafficBus.gain.value=0;}catch{}audio=null;muted=true;$('sound').textContent='ATIVAR SOM';}}
 if(state==='replay'){replayFrame(ts);return;}
 try{drawInterpolated(alpha,render);}catch(error){graphicsUnavailable(error);}
 if(typeof Diagnostics!=='undefined'&&Diagnostics.enabled)Diagnostics.sample(ts,diagnosticActive,{track:selectedTrack,camera,quality:typeof gfxQuality==='function'?gfxQuality():'',scale:worldQuality,lap,speed},performance.now()-diagnosticStart,(pacing.droppedSeconds-diagnosticDropped)*1000);
}

reset();if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>requestAnimationFrame(frame),{once:true});else requestAnimationFrame(frame);

const fullscreenButton=$('fullscreen');
if(document.documentElement.requestFullscreen){fullscreenButton.hidden=false;fullscreenButton.addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch(error){notify('A tela já ocupa a área disponível do navegador.');}});document.addEventListener('fullscreenchange',()=>{fullscreenButton.textContent=document.fullscreenElement?'SAIR DA TELA CHEIA':'TELA CHEIA';});}
