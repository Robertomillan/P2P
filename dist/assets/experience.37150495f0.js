'use strict';
/* Presentation layer: graphics quality and FPS, time of day and weather, manual gearbox,
   time trial with ghost and TV-style replay. Reads the simulation globals; never changes race rules. */

/* ---------- Graphics quality and FPS ---------- */
let cameraMotionSetting='subtle';
const CAMERA_MOTION={off:0,subtle:.45,full:1};
let gfxSetting='auto',autoQuality=mobileInput.matches?'medium':'high',showFps=false,musicOn=true;
const QUALITY_LABEL={high:'ALTA',medium:'MÉDIA',low:'BAIXA'};
const perf={last:0,frames:0,acc:0,fps:0,lowFor:0};
function gfxQuality(){return gfxSetting==='auto'?autoQuality:gfxSetting;}
function measureFps(){
 const now=performance.now();
 if(perf.last){const dt=(now-perf.last)/1000;if(dt<1){perf.acc+=dt;perf.frames++;}
  if(perf.acc>=.5){perf.fps=perf.frames/perf.acc;perf.acc=0;perf.frames=0;
   // Auto quality steps down after five seconds below 40 FPS during a race.
   if(gfxSetting==='auto'&&state==='running'&&!document.hidden){perf.lowFor=perf.fps<40?perf.lowFor+.5:Math.max(0,perf.lowFor-.25);
    if(perf.lowFor>=5&&autoQuality!=='low'){autoQuality=autoQuality==='high'?'medium':'low';perf.lowFor=0;notify('QUALIDADE AJUSTADA: '+QUALITY_LABEL[autoQuality]);}}}}
 perf.last=now;
}

/* ---------- Time of day and weather ---------- */
const TIME_AUTO={indianapolis:'day',milwaukee:'day',pocono:'dusk',daytona:'night'},TIME_LABEL={day:'dia',dusk:'fim de tarde',night:'noite'};
let raceWet=false,raceTime='day';
function resolveTime(track){const v=$('time-of-day').value;return v==='auto'?OvalTracks.definitions[track]?.time||'day':v;}
function applyAtmosphere(track,wet){raceTime=resolveTime(track);Oval3D.setAtmosphere(raceTime,wet);}
function previewAtmosphere(){
 const track=TRACKS[$('track-choice').value]?$('track-choice').value:'indianapolis',w=$('weather').value;
 if(state==='ready')applyAtmosphere(track,w==='rain');
 $('atmo-help').textContent=`${TIME_LABEL[resolveTime(track)][0].toUpperCase()+TIME_LABEL[resolveTime(track)].slice(1)}${$('time-of-day').value==='auto'?' (padrão da pista)':''} · ${w==='rain'?'pista molhada: menos aderência, frenagem mais longa e spray':w==='random'?'35% de chance de chuva':'pista seca'}.`;
}
function weatherGrip(){return raceWet?.84:1;}
function weatherBrake(){return raceWet?.8:1;}
function drawRain(w,h){
 if(!raceWet||!['running','countdown','replay'].includes(state))return;
 const now=performance.now()/1000,slant=Math.min(.5,speed/700),n=gfxQuality()==='low'?40:90;
 ctx.save();ctx.strokeStyle='rgba(200,215,235,.28)';ctx.lineWidth=1.2;ctx.beginPath();
 for(let i=0;i<n;i++){const sp=600+hashNoise(i*3.1)*500,y=(hashNoise(i*5.3)*h+now*sp)%(h+60)-30,len=14+hashNoise(i*7.7)*18,xx=((hashNoise(i*1.7)*w+y*slant)%w+w)%w;ctx.moveTo(xx,y);ctx.lineTo(xx-len*slant,y-len);}
 ctx.stroke();ctx.restore();
}

/* ---------- Manual gearbox ---------- */
let gearbox='auto',manualGear=4;
function autoGear(v){return v<5?0:Math.min(6,Math.floor(v/58)+1);}
function gearTops(){const top=MAX+carSetup.top;return [1,.3,.45,.6,.74,.88,1.1].map(k=>k*top);}
function manualActive(){return gearbox==='manual'&&state==='running'&&!pitPhase;}
function currentGear(){return manualActive()?manualGear:autoGear(speed);}
function gearRatio(){return speed/gearTops()[manualGear];}
// Power band: weak when lugging, a small reward near the top of each gear, nothing on the limiter.
function gearTraction(){if(!manualActive())return 1;const r=gearRatio();return r>=1?0:r<.3?.4:r<.55?.72:r>.78?1.06:1;}
function manualRpm(){return manualActive()?Math.min(1.02,gearRatio()):null;}
function shiftGear(dir){
 if(!manualActive())return;const next=Math.max(1,Math.min(6,manualGear+dir));if(next===manualGear)return;
 if(dir<0&&speed>gearTops()[next]*1.06){notify('GIRO ALTO · REDUÇÃO BLOQUEADA');return;}manualGear=next;
}
function gearStep(dt){if(gearbox!=='manual')return;if(!manualActive()){manualGear=Math.max(1,autoGear(speed));return;}const limit=gearTops()[manualGear];if(speed>limit)speed=Math.max(limit,speed-40*dt);}

/* ---------- Time trial and ghost ---------- */
const trial={samples:[],lap:1,ghost:null,delta:null,deltaAt:-1,recAt:-1,done:new Set(),record:false};
const ghostKey=track=>'indy-retro-racing.ghost.v1.'+track;
function loadGhost(track){try{const g=JSON.parse(localStorage.getItem(ghostKey(track))||'null');if(g&&Number.isFinite(g.time)&&Array.isArray(g.t)&&g.t.length>10&&[g.d,g.x,g.y].every(a=>Array.isArray(a)&&a.length===g.t.length))return g;}catch{}return null;}
function searchSorted(arr,v){let lo=0,hi=arr.length-2;while(lo<hi){const m=(lo+hi+1)>>1;if(arr[m]<=v)lo=m;else hi=m-1;}return Math.max(0,lo);}
function trialLapDone(n,time){
 if(trial.done.has(n)||!Number.isFinite(time)||trial.samples.length<20)return;trial.done.add(n);
 if(trial.ghost&&time>=trial.ghost.time)return;
 const r=v=>Math.round(v*1000)/1000;trial.ghost={time,t:trial.samples.map(s=>r(s[0])),d:trial.samples.map(s=>r(s[1])),x:trial.samples.map(s=>r(s[2])),y:trial.samples.map(s=>r(s[3]))};
 try{localStorage.setItem(ghostKey(selectedTrack),JSON.stringify(trial.ghost));}catch{}
 trial.record=true;notify('NOVO RECORDE · FANTASMA SALVO');say('Novo recorde!',true);
}
function trialStep(){
 if(sessionType!=='timetrial')return;
 fuel=100;
 if(lap!==trial.lap){trialLapDone(trial.lap,lastLap);trial.lap=lap;trial.samples=[];trial.delta=null;tireCondition=100;resetAxleTires(playerAxles(),72);tireWarning=false;}
 if(elapsed-trial.recAt>=.05){trial.recAt=elapsed;trial.samples.push([elapsed-lapStart,distance-(lap-1)*LENGTH,x,steer*.06+playerMotion.yaw]);}
 const g=trial.ghost;
 if(g&&elapsed-trial.deltaAt>=.1){trial.deltaAt=elapsed;const dl=distance-(lap-1)*LENGTH;if(dl>=g.d[0]&&dl<=g.d[g.d.length-1]){const i=searchSorted(g.d,dl),k=(dl-g.d[i])/((g.d[i+1]-g.d[i])||1);trial.delta=(elapsed-lapStart)-(g.t[i]+(g.t[i+1]-g.t[i])*k);}}
}
function ghostPose(){
 if(sessionType!=='timetrial'||!trial.ghost||state!=='running')return null;
 const g=trial.ghost,t=elapsed-lapStart;if(t>g.t[g.t.length-1])return null;
 const i=searchSorted(g.t,t),k=Math.max(0,Math.min(1,(t-g.t[i])/((g.t[i+1]-g.t[i])||1))),lerp=a=>a[i]+(a[i+1]-a[i])*k;
 return {d:lerp(g.d)+(lap-1)*LENGTH,x:lerp(g.x),yaw:lerp(g.y)};
}
function drawTrialHUD(w,t){
 if(sessionType!=='timetrial'||state!=='running')return;
 const y=t+118;ctx.fillStyle='#071326d9';ctx.fillRect(w/2-110,y-20,220,44);
 arcadeText(trial.ghost?'RECORDE '+format(trial.ghost.time):'SEM FANTASMA · FAÇA UMA VOLTA',w/2,y-4,12,'#c9d6e6','center');
 if(trial.delta!=null)arcadeText((trial.delta<0?'−':'+')+Math.abs(trial.delta).toFixed(2)+' s',w/2,y+18,18,trial.delta<0?'#6dffbb':'#ff7a5c','center');
}

/* ---------- Effects fed to the renderer ---------- */
const fxBursts=[];
function racecraftSpark(d,lane,side,strength,v){if(fxBursts.length<24)fxBursts.push({d,x:lane,side,strength,speed:v});}
function selectedCarLayout(){return CAR_LAYOUTS[$('car-layout')?.value]||null;}
function applyCarLayout(){const layout=selectedCarLayout();if(layout)playerColor=layout.base;else $('car-color').onchange();$('paint-chip').style.backgroundColor=playerColor;$('car-color').disabled=!!layout;for(const b of document.querySelectorAll('[data-paint]'))b.setAttribute('aria-pressed',String(b.dataset.paint===$('car-layout').value));}
$('car-layout').onchange=applyCarLayout;
for(const [key,layout] of Object.entries(CAR_LAYOUTS)){const b=document.createElement('button');b.type='button';b.dataset.paint=key;b.className='paint-card';b.setAttribute('aria-pressed',String(key===$('car-layout').value));const label=[...$('car-layout').options].find(o=>o.value===key).textContent;b.textContent=label;b.style.setProperty('--paint-base',layout?.base||'#ff8b08');b.style.setProperty('--paint-accent',layout?.pod!==layout?.base?layout?.pod:layout?.accent||'#edf2fa');b.onclick=()=>{$('car-layout').value=key;$('car-layout').dispatchEvent(new Event('change',{bubbles:true}));};$('paint-options').appendChild(b);}

function playerLivery(){const layout=selectedCarLayout();if(layout)return {...layout,number:playerNumber()??1,helmet:layout.accent,sponsor:3};const hex=playerColor,lum=(.299*parseInt(hex.slice(1,3),16)+.587*parseInt(hex.slice(3,5),16)+.114*parseInt(hex.slice(5,7),16))/255;return {number:playerNumber()??1,accent:lum>.55?'#1b2a44':'#f4f1e8',helmet:'#ffd23a',base:playerColor,sponsor:3};}
function carSkid(c){return c.motion?.time?Math.min(1,Math.abs(c.motion.yaw||0)*1.2+Math.abs(c.motion.slip||0)*2+.2):0;}
function emitters(){
 const list=[],brake=held('ArrowDown')||held('s');
 if(!pitPhase)list.push({key:'p',d:distance,x,yaw:steer*.06+playerMotion.yaw,speed,skid:Math.max(raceFeedback.skid,state==='running'&&brake&&speed>220?.3:0),wet:raceWet});
 for(const c of cars){if(c.removed||c.pitPhase)continue;const skid=carSkid(c);if(skid>.2||raceWet)list.push({key:'c'+c.id,d:c.d,x:c.x,yaw:c.motion?.yaw||0,speed:c.speed,skid,wet:raceWet});}
 return list;
}

/* ---------- Replay with TV cameras ---------- */
const replay={frames:[],active:false,t:0,t0:0,t1:0,rate:1,paused:false,cam:0,saved:null,last:null,recAt:-1};
const REPLAY_CAMS=['tv','chase','heli','onboard'],CAM_LABEL={tv:'TV',chase:'ATRÁS',heli:'HELICÓPTERO',onboard:'ONBOARD'};
function recordReplay(){
 if(elapsed-replay.recAt<.05)return;replay.recAt=elapsed;
 const c=new Float32Array(cars.length*4);cars.forEach((car,i)=>{c[i*4]=car.removed?NaN:car.d;c[i*4+1]=car.x;c[i*4+2]=car.motion?.yaw||0;c[i*4+3]=carSkid(car);});
 replay.frames.push({tireDirt:tireDirtVisual(playerAxles()),carTireDirt:cars.map(car=>tireDirtVisual(car.axles)),pitWork:typeof pitWorkFlags==='function'?pitWorkFlags():null,damage:{...playerDamage},carDamage:cars.map(car=>({...car.bodyDamage})),debris:bodyDebris.map(part=>({...part})),t:elapsed,d:distance,x,yaw:steer*.06+playerMotion.yaw,speed,skid:raceFeedback.skid,pit:pitPhase==='service'?(typeof pitAnimationTime==='function'?pitAnimationTime():Math.max(0,PIT_SECONDS-pitTimer)):-1,c,pace:pace.active?[pace.d,pace.x,pace.leaving?0:1]:null});
 if(replay.frames.length>2400)replay.frames.splice(0,600);
}
function startReplay(){
 if(replay.frames.length<20||!racingEngine||engineFailed){notify('REPLAY INDISPONÍVEL');return;}
 replay.saved={state,speed,cars};replay.t1=replay.frames[replay.frames.length-1].t;replay.t0=Math.max(replay.frames[0].t,replay.t1-60);
 Object.assign(replay,{t:replay.t0,paused:false,rate:1,last:null,active:true});
 state='replay';clearControls();$('notice').textContent='';noticeTime=0;$('overlay').style.display='none';$('replay-bar').hidden=false;updateReplayBar();
}
function exitReplay(){if(!replay.active)return;replay.active=false;speed=replay.saved.speed;state=replay.saved.state;$('replay-bar').hidden=true;$('overlay').style.display='flex';}
function updateReplayBar(){const bar=$('replay-bar');bar.querySelector('[data-r=pause]').textContent=replay.paused?'▶ CONTINUAR':'❚❚ PAUSAR';bar.querySelector('[data-r=cam]').textContent='CÂMERA: '+CAM_LABEL[REPLAY_CAMS[replay.cam]];bar.querySelector('[data-r=speed]').textContent=replay.rate===1?'1×':'½×';}
function replayCamera(mode,pd,px){
 const target=Oval3D.point(pd,px*14),aim=[target[0],target[1]+.8,target[2]];
 if(mode==='tv'){const n=Math.max(6,Math.round(LENGTH/230)),spacing=LENGTH/n,camD=Math.round((pd+spacing*.35)/spacing)*spacing,p=Oval3D.point(camD,-22),eye=[p[0],p[1]+6.5,p[2]],dist=Math.hypot(aim[0]-eye[0],aim[1]-eye[1],aim[2]-eye[2]);return {eye,aim,fov:Math.max(8,Math.min(50,2*Math.atan(8/dist)*180/Math.PI))};}
 if(mode==='heli'){const back=Oval3D.point(pd-40,px*14-26);return {eye:[back[0],back[1]+38,back[2]],aim,fov:36};}
 return null;
}
function replayFrame(ts){
 const dt=replay.last==null?0:Math.min(.1,(ts-replay.last)/1000);replay.last=ts;
 if(!replay.paused){replay.t+=dt*replay.rate;if(replay.t>replay.t1)replay.t=replay.t0;}
 const F=replay.frames,i=Math.min(F.length-2,Math.max(0,(()=>{let lo=0,hi=F.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(F[m].t<=replay.t)lo=m;else hi=m;}return lo;})())),a=F[i],b=F[i+1];
 const k=b.t>a.t?Math.max(0,Math.min(1,(replay.t-a.t)/(b.t-a.t))):0,mix=(p,q)=>p+(q-p)*k,ang=(p,q)=>p+Math.atan2(Math.sin(q-p),Math.cos(q-p))*k;
 const pd=Math.abs(b.d-a.d)<30?mix(a.d,b.d):a.d,px=mix(a.x,b.x),pyaw=ang(a.yaw,b.yaw);speed=mix(a.speed,b.speed);
 const list=[],emit=[{key:'p',d:pd,x:px,yaw:pyaw,speed,skid:a.skid,wet:raceWet}];
 replay.saved.cars.forEach((c,n)=>{const d0=a.c[n*4],d1=b.c[n*4];if(Number.isNaN(d0))return;const d=Number.isNaN(d1)||Math.abs(d1-d0)>30?d0:mix(d0,d1),cx=mix(a.c[n*4+1],b.c[n*4+1]),yaw=ang(a.c[n*4+2],b.c[n*4+2]);
  list.push({...c,tireDirt:a.carTireDirt?.[n]||[0,0,0,0],bodyDamage:a.carDamage[n],d,x:cx,removed:false,trafficTarget:cx,motion:{...c.motion,yaw}});if(a.c[n*4+3]>.2||raceWet)emit.push({key:'c'+c.id,d,x:cx,yaw,speed:c.speed,skid:a.c[n*4+3],wet:raceWet});});
 const mode=REPLAY_CAMS[replay.cam];
 try{fitViewport();racingEngine.render(pd,px,speed,0,mode==='onboard'?'cockpit':'chase',list,playerColor,pyaw,replay.t,a.pit,a.damage,a.debris,{tireDirt:a.tireDirt||[0,0,0,0],...(a.pitWork||{}),quality:gfxQuality(),view:replayCamera(mode,pd,px),pace:a.pace?{d:a.pace[0],x:a.pace[1],lights:!!a.pace[2]}:null,emit,bursts:[],playerLivery:playerLivery(),blur:0,shake:0});}
 catch(error){console.warn('Replay failed:',error.message);exitReplay();return;}
 ctx.clearRect(0,0,viewport.width,viewport.height);drawReplayHUD();
}
function drawReplayHUD(){
 measureFps();const w=viewport.width,t=viewport.top,b=viewport.height-viewport.bottom;
 if(Math.floor(performance.now()/500)%2){ctx.fillStyle='#ff3b30';ctx.beginPath();ctx.arc(26,t+22,7,0,Math.PI*2);ctx.fill();}
 arcadeText('REPLAY',40,t+30,24,'#fff');arcadeText('CÂMERA '+CAM_LABEL[REPLAY_CAMS[replay.cam]]+(replay.rate<1?' · CÂMERA LENTA':''),16,t+54,13,'#ffdf25');
 arcadeText(playerName().toUpperCase()+(playerNumber()?' · #'+playerNumber():''),16,t+76,13,'#e6eef8');
 const span=Math.max(.001,replay.t1-replay.t0),barW=Math.min(420,w-32),left=(w-barW)/2,y=b-70;
 ctx.fillStyle='#071326cc';ctx.fillRect(left,y,barW,6);ctx.fillStyle='#ff5c47';ctx.fillRect(left,y,barW*(replay.t-replay.t0)/span,6);
 if(showFps)arcadeText('FPS '+Math.round(perf.fps),w-16,t+30,12,'#9fffb0','right');
}

/* ---------- Hooks called from racecraft.js ---------- */
function experienceReset(){
 if(typeof clearHudMessages==='function')clearHudMessages();
 if(typeof resetGripFeedback==='function')resetGripFeedback();
 manualGear=4;fxBursts.length=0;if(typeof resetChassis==='function')resetChassis();if(typeof resetRules==='function')resetRules();if(typeof calibrateTilt==='function')calibrateTilt();
 Object.assign(trial,{samples:[],lap:1,delta:null,deltaAt:-1,recAt:-1,record:false});trial.done.clear();
 replay.frames=[];replay.recAt=-1;replay.active=false;$('replay-bar').hidden=true;$('replay-start').hidden=true;
}
function experienceBegin(){
 const track=TRACKS[$('track-choice').value]?$('track-choice').value:'indianapolis',w=$('weather').value;
 raceWet=w==='rain'||(w==='random'&&Math.random()<.35);applyAtmosphere(track,raceWet);
 gearbox=$('gearbox').value==='manual'?'manual':'auto';document.body.classList.toggle('manual-gearbox',gearbox==='manual');
 trial.ghost=$('start-mode').value==='timetrial'?loadGhost(track):null;
}
function experienceStep(dt){gearStep(dt);trialStep();recordReplay();dynamicsStep(dt);rulesStep(dt);plankSparks(dt);}
// Titanium skid blocks under the floor spark when a car bottoms out at speed.
function plankSparks(dt){if(state!=='running')return;if(!pitPhase&&speed>285&&Math.random()<dt*(speed-270)/40)racecraftSpark(distance-1.9,x,0,2.2,speed*.8);for(const c of cars){if(c.removed||c.pitPhase||c.speed<285)continue;if(Math.abs(trafficGap(distance,c.d))<140&&Math.random()<dt*.5)racecraftSpark(c.d-1.9,c.x,0,2,c.speed*.8);}}
function experienceFinish(){$('replay-start').hidden=replay.frames.length<20||engineFailed;}
function experienceHUD(w,h,t,b){
 measureFps();drawTrialHUD(w,t);controlsHUD(w,h,t,b);drawRulesHUD(w,t);
 if(showFps)arcadeText('FPS '+Math.round(perf.fps)+' · '+QUALITY_LABEL[gfxQuality()]+' · RES '+Math.round(worldQuality*100)+'%',16,t+150,12,'#9fffb0');
 if(gearbox==='manual'&&manualActive()){const r=gearRatio();if(r>.9){const on=Math.min(5,Math.floor((r-.9)/.1*5)+1);for(let i=0;i<5;i++){ctx.fillStyle=i<on?(i<3?'#6dffbb':'#ff4d3a'):'#23344a';ctx.fillRect(w/2-60+i*24,t+4,20,6);}}}
 if(typeof RaceMusic!=='undefined')RaceMusic.sync(state==='running'||state==='countdown'||state==='replay'?'race':'menu',musicOn&&!muted);
}

/* ---------- Wiring ---------- */
window.addEventListener('keydown',e=>{
 if(['INPUT','SELECT'].includes(e.target?.tagName))return;const k=e.key.toLowerCase();
 if(state==='replay'){e.stopImmediatePropagation();e.preventDefault();
  if(k==='escape'||k==='p'||k==='v'||k==='enter')exitReplay();else if(k===' ')replay.paused=!replay.paused;else if(k==='c')replay.cam=(replay.cam+1)%REPLAY_CAMS.length;
  else if(k==='arrowleft')replay.t=Math.max(replay.t0,replay.t-5);else if(k==='arrowright')replay.t=Math.min(replay.t1,replay.t+5);else if(k==='arrowdown'||k==='arrowup')replay.rate=replay.rate===1?.5:1;
  updateReplayBar();return;}
 if(k==='v'&&state==='finished'&&!$('replay-start').hidden){e.stopImmediatePropagation();startReplay();return;}
 if(e.repeat)return;if(k==='z')shiftGear(-1);else if(k==='x')shiftGear(1);
},true);
$('replay-start').onclick=startReplay;
$('replay-bar').addEventListener('click',e=>{const r=e.target.closest('[data-r]')?.dataset.r;if(!r)return;
 if(r==='exit')exitReplay();else if(r==='pause')replay.paused=!replay.paused;else if(r==='cam')replay.cam=(replay.cam+1)%REPLAY_CAMS.length;else if(r==='back')replay.t=Math.max(replay.t0,replay.t-5);else if(r==='speed')replay.rate=replay.rate===1?.5:1;
 if(replay.active)updateReplayBar();});
for(const [id,dir] of [['gear-down',-1],['gear-up',1]]){const b=$(id);b.addEventListener('touchstart',e=>{e.preventDefault();shiftGear(dir);},{passive:false});b.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&'ontouchstart' in window)return;e.preventDefault();shiftGear(dir);});b.addEventListener('contextmenu',e=>e.preventDefault());}
function saveExperienceSettings(){if(typeof Pilot!=='undefined')Pilot.settings({gfx:gfxSetting,fps:showFps,music:musicOn,cameraMotion:cameraMotionSetting});}
$('gfx-quality').onchange=()=>{gfxSetting=['auto','high','medium','low'].includes($('gfx-quality').value)?$('gfx-quality').value:'auto';if(gfxSetting==='auto')autoQuality=mobileInput.matches?'medium':'high';saveExperienceSettings();};
$('camera-motion').onchange=()=>{const value=$('camera-motion').value;cameraMotionSetting=Object.hasOwn(CAMERA_MOTION,value)?value:'subtle';saveExperienceSettings();};
$('show-fps').onchange=()=>{showFps=$('show-fps').checked;saveExperienceSettings();};
$('music-on').onchange=()=>{musicOn=$('music-on').checked;saveExperienceSettings();};
$('gearbox').onchange=()=>{$('gearbox-help').textContent=$('gearbox').value==='manual'?'Z reduz, X sobe (no celular, botões − e +). Limitador corta a potência; acelere perto do fim de cada marcha para ganhar tempo.':'Trocas automáticas.';};
$('time-of-day').onchange=previewAtmosphere;$('weather').onchange=previewAtmosphere;
for(const id of ['track-choice','event-mode'])$(id).addEventListener('change',previewAtmosphere);
{const s=typeof Pilot!=='undefined'?Pilot.data.settings:{};
 if(['auto','high','medium','low'].includes(s.gfx)){gfxSetting=s.gfx;$('gfx-quality').value=s.gfx;}
 if(Object.hasOwn(CAMERA_MOTION,s.cameraMotion)){cameraMotionSetting=s.cameraMotion;$('camera-motion').value=s.cameraMotion;}
 if(typeof s.fps==='boolean'){showFps=s.fps;$('show-fps').checked=showFps;}
 if(typeof s.music==='boolean'){musicOn=s.music;$('music-on').checked=musicOn;}}
$('gearbox').onchange();previewAtmosphere();
