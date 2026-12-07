'use strict';
/* Racecraft layer: push-to-pass, spotter, pace car, live timing tower, results and championship.
   Runs on top of the simulation in game.js and reads its globals; it never replaces the physics. */
const p2p={left:0,active:0,cooldown:0};
const pace={active:false,leaving:false,phase:"",d:0,x:0,t:0,speed:0,base:0,returnAt:0};
const spotter={left:false,right:false,pendingClear:false,clearTimer:0,clearFlash:0,flag:'',lap:1,check:0,fuel:0,tires:false};
const fx={fov:0,shake:0};
let carSetup=CarSetup.read(5,'medium'),seasonRace=false,raceOutcome=null,towerCache={rows:[],playerIndex:0,at:-1},spotterVoice=true;

function resetRacecraft(){
 p2p.left=p2pBudget(totalLaps);p2p.active=0;p2p.cooldown=0;
 Object.assign(pace,{active:false,leaving:false,phase:"",d:0,x:0,t:0,speed:0,base:0,returnAt:0});
 Object.assign(spotter,{left:false,right:false,pendingClear:false,clearTimer:0,clearFlash:0,flag:'',lap:1,check:0,fuel:0,tires:false});
 fx.fov=0;fx.shake=0;raceOutcome=null;towerCache={rows:[],playerIndex:0,at:-1};
 for(const c of cars){c.p2p=p2pBudget(totalLaps);c.boostUntil=0;const key=['scarlet','heritage','papaya','emerald','midnight'][c.id%5],layout=CAR_LAYOUTS[key];c.layout=key;c.color=layout.base;c.livery={...c.livery,...layout};}
 $('results').hidden=true;updateP2PButton();if(typeof experienceReset==='function')experienceReset();
}

/* ---------- Car setup ---------- */
function playerTopSpeed(){return MAX+carSetup.top+(p2p.active>0?22:0)+(mixPower()-1)*100;}
function playerAccel(){return carSetup.accel;}
function p2pBoost(){return p2p.active>0?1:0;}
function setupAero(){return carSetup.aero;}
function updateSetupHelp(){
 const s=CarSetup.read($('setup-wing').value,$('setup-gear').value),track=TRACKS[$('track-choice').value]?$('track-choice').value:'indianapolis',[aw,ag]=CarSetup.advice[track]||CarSetup.advice.indianapolis;
 const sign=v=>(v>=0?'+':'')+v;
 $('wing-value').textContent=s.wing;
 $('setup-help').textContent=`Vel. máxima ≈ ${Math.round(MAX+s.top)} km/h · aderência em curva ${sign(Math.round((s.aero-1)*33))}% · aceleração ${sign(Math.round((s.accel-1)*100))}%. Sugestão para ${TRACKS[track].name}: asa ${aw}, relação ${CarSetup.gears[ag].label}.`;
}

/* ---------- Push-to-pass (IndyCar) / nitro (Need for Speed) ---------- */
function activateP2P(){
 if(state!=='running')return;
 if(p2p.active>0){p2p.active=0;p2p.cooldown=1.5;notify('PUSH-TO-PASS DESLIGADO');updateP2PButton();return;}
 if(sessionType!=='race'){notify(sessionType==='qualifying'?'SEM P2P NA CLASSIFICAÇÃO':'SEM P2P NO CONTRA O RELÓGIO');return;}
 if(pitPhase||pitLimiter||neutralized()){notify('P2P BLOQUEADO');return;}
 if(p2p.cooldown>0){notify('P2P RECARREGANDO');return;}
 if(p2p.left<1){notify('PUSH-TO-PASS ESGOTADO');return;}
 p2p.active=Math.min(10,p2p.left);notify('PUSH-TO-PASS!');try{if(!muted)audio?.whoosh();}catch{}updateP2PButton();
}
let p2pLabel='';
function updateP2PButton(){const b=$('p2p-touch');if(!b)return;const label=p2p.active>0?'P2P ON':'P2P '+Math.ceil(p2p.left)+'s';if(label!==p2pLabel){b.textContent=label;p2pLabel=label;}b.classList.toggle('on',p2p.active>0);b.disabled=p2p.left<1;}
// Rivals spend the same energy budget when they commit to a pass.
function aiPushToPass(c,gap){if(!aiRacePlan(c).attack)return;const reserve=aiP2PReserve(c);if((c.p2p||0)-6<reserve||c.pitPlanned||elapsed<12||c.boostUntil>elapsed||elapsed-(c.boostUntil||0)<8||(c.p2p||0)<6||gap>30||c.aggression<.35||neutralized())return;if(hashNoise(c.id*13.1+Math.floor(elapsed))>.3)return;c.boostUntil=elapsed+6;c.p2p-=6;}
function aiP2PReserve(c){const left=Math.max(0,totalLaps*LENGTH-c.d);return left<=2*LENGTH?0:Math.min(12,p2pBudget(totalLaps)*.25);}
function aiBoost(c){return c.boostUntil>elapsed?16:0;}
const hashNoise=n=>{const s=Math.sin(n*12.9898)*43758.5453;return s-Math.floor(s);};

/* ---------- Pace car (NASCAR-style caution) ---------- */
function fieldLeader(){let lead=pitPhase?-Infinity:distance;for(const c of cars)if(!c.retired&&!c.pitPhase&&c.finishTime==null)lead=Math.max(lead,c.d);return lead;}
// Arcade dispatch/release: independent of pit entry location and pit queues.
const PACE_RESTART_SECONDS=5;
function paceStep(dt){
 const lead=fieldLeader(),hazard=elapsed<raceControl.yellowUntil;
 if(!pace.active){
  if(sessionType!=='race'||!hazard||!Number.isFinite(lead))return;
  // Check physical gaps too, including lapped cars, before placing the pace car.
  let spawn=null;
  for(let ahead=80;ahead<=320;ahead+=20){
   const d=lead+ahead;
   const blocked=cars.some(c=>!c.removed&&Math.abs(trafficGap(d,c.d))<18&&Math.abs(c.x)<.35)||Math.abs(trafficGap(d,distance))<18&&Math.abs(x)<.35;
   if(!blocked){spawn=d;break;}
  }
  if(spawn===null)return;
  Object.assign(pace,{active:true,leaving:false,phase:'track',d:spawn,x:0,base:spawn,speed:110,t:0,returnAt:Infinity});
 }
 if(raceFlag().red){pace.speed=0;return;}
 pace.speed=110;pace.x=0;
 if(hazard){pace.phase='track';pace.leaving=false;pace.t=0;pace.returnAt=Infinity;}
 else if(pace.phase!=='return'){
  pace.phase='return';pace.leaving=true;pace.t=0;
  pace.returnAt=pace.d+pace.speed/3.6*PACE_RESTART_SECONDS;
 }
 pace.d+=pace.speed/3.6*dt;
 if(pace.phase==='return'){
  pace.t+=dt;
  if(pace.t>=PACE_RESTART_SECONDS){pace.active=false;pace.phase='';pace.leaving=false;pace.speed=0;}
 }
}
function paceFront(){return pace.active&&(pace.phase==='track'||pace.phase==='return')?pace.d-18:Infinity;}

/* ---------- Spotter (NASCAR Racing) ---------- */
let ptVoice=null;
function pickVoice(){try{const list=speechSynthesis.getVoices();ptVoice=list.find(v=>/pt[-_]BR/i.test(v.lang))||list.find(v=>/^pt/i.test(v.lang))||null;}catch{}}
if('speechSynthesis' in window){pickVoice();speechSynthesis.addEventListener?.('voiceschanged',pickVoice);}
function say(text,urgent=false,side=0){
 if(!spotterVoice||muted||state!=='running')return;
 const synth=window.speechSynthesis;
 if(synth&&typeof SpeechSynthesisUtterance==='function'&&synth.getVoices().length){
  if(synth.speaking){if(!urgent)return;synth.cancel();}
  const u=new SpeechSynthesisUtterance(text);u.lang='pt-BR';u.rate=1.25;u.pitch=.9;u.volume=1;if(ptVoice)u.voice=ptVoice;synth.speak(u);return;
 }
 // No voice engine (common in Android WebView): short radio tones instead.
 if(side)try{audio?.beep(side<0?520:880,2);}catch{}
}
function spotterStep(dt){
 spotter.clearFlash=Math.max(0,spotter.clearFlash-dt);
 if(state!=='running'||sessionType!=='race'||pitPhase){spotter.left=spotter.right=spotter.pendingClear=false;return;}
 let left=false,right=false;
 for(const c of cars){if(c.retired||c.removed||c.pitPhase)continue;if(Math.abs(trafficGap(distance,c.d))>6.2)continue;const dx=c.x-x;if(dx<-.09&&dx>-.6)left=true;else if(dx>.09&&dx<.6)right=true;}
 if(left!==spotter.left||right!==spotter.right){
  const had=spotter.left||spotter.right;
  if(left&&right)say('Três lado a lado!',true);
  else if(left&&!spotter.left)say('Carro à esquerda.',true,-1);
  else if(right&&!spotter.right)say('Carro à direita.',true,1);
  spotter.left=left;spotter.right=right;
  if(left||right)spotter.pendingClear=false;else if(had){spotter.pendingClear=true;spotter.clearTimer=.4;}
 }
 if(spotter.pendingClear){spotter.clearTimer-=dt;if(spotter.clearTimer<=0){spotter.pendingClear=false;spotter.clearFlash=1;say('Limpo.');}}
 spotter.check-=dt;if(spotter.check>0)return;spotter.check=.25;
 const flag=raceFlag(),key=flag.name?flag.name.split(' ')[0]:'';
 if(key!==spotter.flag){
  if(key==='VERDE')say('Verde, verde, verde!',true);
  else if(key==='AMARELA')say('Amarela, amarela. Pace car na pista, segure a posição.',true);
  else if(key==='VERMELHA')say('Bandeira vermelha. Pare o carro.',true);
  else if(key==='BRANCA')say('Bandeira branca. Última volta!',true);
  else if(key==='AZUL')say('Bandeira azul. Líder chegando, facilite.');
  else if(key==='PRETA')say('Carro muito danificado. Box, box.',true);
  spotter.flag=key;
 }
 if(lap!==spotter.lap){spotter.lap=lap;if(lap>1&&lap<lapLimit()&&!neutralized())say(`Posição ${towerCache.playerIndex+1}. Faltam ${lapLimit()-lap+1} voltas.`);}
 if(fuelWarning>spotter.fuel){spotter.fuel=fuelWarning;say(fuelWarning===2?'Combustível crítico. Box nesta volta!':'Entrou na reserva de combustível.',true);}
 if(tireWarning&&!spotter.tires){spotter.tires=true;say('Pneus no fim. Programe o box.');}
}

/* ---------- Live order and timing tower ---------- */
function playerName(){return typeof Pilot!=='undefined'&&Pilot.data.mode==='pilot'&&Pilot.data.profile?Pilot.data.profile.name:'Você';}
function playerNumber(){return typeof Pilot!=='undefined'&&Pilot.data.mode==='pilot'?Pilot.data.profile?.number:null;}
function liveOrder(){
 const rows=cars.map(c=>({key:'r'+c.id,car:c,name:c.name,label:c.name.split(' ').pop().toUpperCase(),short:RIVALS[c.id].short,number:c.num,color:c.color,d:c.d,finish:c.finishTime,out:!!c.retired,pit:!!c.pitPhase}));
 rows.push({key:'player',player:true,name:playerName(),label:playerName().toUpperCase().slice(0,10),short:'VOC',number:playerNumber(),color:playerColor,d:distance,finish:raceOutcome&&!raceOutcome.crashed?raceOutcome.time:null,out:!!raceOutcome?.crashed,pit:!!pitPhase});
 const group=r=>r.finish!=null?0:r.out?2:1;
 return rows.sort((a,b)=>group(a)-group(b)||(group(a)===0?a.finish-b.finish:b.d-a.d));
}
function timingKey(r){return r.player?'player':r.car;}
function gapTo(r,lead){
 if(r===lead)return null;
 const leadD=lead.finish!=null?totalLaps*LENGTH:lead.d,laps=Math.floor((leadD-r.d)/LENGTH);
 if(laps>=1)return {laps};
 const t=passedAt(timingKey(lead),r.d);return t==null?null:{seconds:Math.max(0,elapsed-t)};
}
function towerStep(){
 if(sessionType!=='race'){towerCache.rows=[];return;}
 const order=liveOrder(),lead=order[0];
 towerCache.rows=order.map(r=>{let gap='';if(r===lead)gap='LÍDER';else if(r.out)gap='ABAND.';else if(r.pit)gap='BOX';else if(r.finish!=null&&lead.finish!=null)gap='+'+(r.finish-lead.finish).toFixed(1);else{const g=gapTo(r,lead);gap=!g?'—':g.laps?'+'+g.laps+'V':'+'+g.seconds.toFixed(1);}return {label:r.label,short:r.short,color:r.color,player:!!r.player,gap};});
 towerCache.playerIndex=order.findIndex(r=>r.player);towerCache.at=elapsed;
 const live=order.filter(r=>!r.out),i=live.findIndex(r=>r.player),near=(r,ahead)=>{const g=r&&ahead&&gapTo(r,ahead);return !g?'':g.laps?g.laps+' v':g.seconds.toFixed(1)+' s';};
 towerCache.ahead=near(live[i],live[i-1]);towerCache.behind=i<0?'':near(live[i+1],live[i]);
}

/* ---------- Per-step hook ---------- */
function racecraftStep(dt){
 if(p2p.active>0){const use=Math.min(dt,p2p.active,p2p.left);p2p.active-=dt;p2p.left=Math.max(0,p2p.left-use);if(pitPhase||neutralized()||p2p.left<=0||p2p.active<=0){p2p.active=0;p2p.cooldown=2;}}
 else p2p.cooldown=Math.max(0,p2p.cooldown-dt);
 const boost=p2p.active>0?1:0;
 fx.fov+=(boost*9-fx.fov)*(1-Math.exp(-dt*4));
 fx.shake=Math.max(0,Math.min(1,(speed-290)/60))*.45+boost*.55+(flash>0?1.4:0);
 paceStep(dt);spotterStep(dt);
 if(elapsed-towerCache.at>=.3||towerCache.at<0)towerStep();
 experienceStep(dt);
}
function racecraftExtras(){const running=state==='running'&&!pitPhase;return {tireDirt:tireDirtVisual(playerAxles()),rubberActive:state==='running',playerInPit:!!pitPhase,motionStrength:CAMERA_MOTION[cameraMotionSetting],motionEnabled:running,wingBoost:p2p.active>0&&!pitPhase,...(typeof pitWorkFlags==='function'?pitWorkFlags():{repair:pitPhase==='service'&&pitTimer>PIT_SECONDS}),fov:fx.fov,shake:running?fx.shake:0,reverse:!!playerMotion.reversed,pace:pace.active?{d:pace.d,x:pace.x,lights:!pace.leaving}:null,quality:gfxQuality(),emit:emitters(),bursts:fxBursts.splice(0),playerLivery:playerLivery(),ghost:ghostPose(),brakeGlow:chassis.brakeHeat||0,view:typeof menuCamera==='function'?menuCamera():null,blur:running?Math.min(1.2,(p2p.active>0?1:0)+Math.max(0,(speed-300)/40)*.25):0};}

/* ---------- HUD ---------- */
function drawSpeedLines(w,h){
 if(state!=='running'||pitPhase||camera==='sky')return;
 const boost=p2p.active>0?1:0,k=Math.max(0,Math.min(1,(speed-240)/110))*.55+boost*.45;if(k<.04)return;
 const cx=w/2,cy=h*.47,R=Math.hypot(w,h)/2,seed=Math.floor(elapsed*30);
 ctx.save();ctx.lineCap='round';
 for(let i=0;i<34;i++){const r1=hashNoise(i*7.13+seed),r2=hashNoise(i*3.7+seed*1.3),a=i/34*Math.PI*2+r1*.18,inner=R*(.45+r2*.25),len=R*(.08+.22*k*r1);
  ctx.strokeStyle=boost?`rgba(150,215,255,${.3*k})`:`rgba(255,255,255,${.18*k})`;ctx.lineWidth=1+2*r2;ctx.beginPath();ctx.moveTo(cx+Math.cos(a)*inner,cy+Math.sin(a)*inner*.72);ctx.lineTo(cx+Math.cos(a)*(inner+len),cy+Math.sin(a)*(inner+len)*.72);ctx.stroke();}
 if(boost){const g=ctx.createRadialGradient(cx,cy,R*.4,cx,cy,R);g.addColorStop(0,'rgba(80,140,255,0)');g.addColorStop(1,'rgba(110,90,255,.24)');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);}
 ctx.restore();
}
function drawSpotter(w,h){
 if(state!=='running'||sessionType!=='race')return;
 const top=h*.34,height=h*.3,pulse=.65+.35*Math.sin(elapsed*14);
 for(const [on,side] of [[spotter.left,-1],[spotter.right,1]]){if(!on)continue;const x0=side<0?0:w-18,g=ctx.createLinearGradient(side<0?0:w,0,side<0?18:w-18,0);g.addColorStop(0,`rgba(255,72,50,${.85*pulse})`);g.addColorStop(1,'rgba(255,72,50,0)');ctx.fillStyle=g;ctx.fillRect(x0,top,18,height);arcadeText(side<0?'◀ CARRO':'CARRO ▶',side<0?6:w-6,top+height+18,14,'#ff6a50',side<0?'left':'right');}
 if(spotter.clearFlash>0&&!spotter.left&&!spotter.right){ctx.save();ctx.globalAlpha=Math.min(1,spotter.clearFlash*2);arcadeText('LIMPO',w/2,h*.62,18,'#6dffbb','center');ctx.restore();}
}
function drawP2P(pad,t,b,w){
 if(sessionType!=='race')return;
 const active=p2p.active>0,budget=p2pBudget(totalLaps),barW=Math.min(132,w*.34),color=active?'#ff7cf4':p2p.left<1?'#7d8999':'#d7c2ff';
 // Short landscape screens: the left column is full, so sit above the speedometer instead.
 const crowded=b-166<t+140,left=crowded?w-12-barW:pad,y=crowded?b-86:b-166;
 arcadeText(active?'P2P ATIVO '+p2p.active.toFixed(1)+' s':crowded?'P2P '+Math.ceil(p2p.left)+' s':'PUSH-TO-PASS '+Math.ceil(p2p.left)+' s'+(mobileInput.matches?'':'  [N]'),crowded?w-12:pad,y,13,color,crowded?'right':'left');
 ctx.fillStyle='#334658';ctx.fillRect(left,y+6,barW,5);ctx.fillStyle=active?'#ff7cf4':'#b28cff';ctx.fillRect(left,y+6,barW*Math.max(0,p2p.left)/budget,5);
}
function drawTower(w,t,small){
 if(sessionType!=='race'||!towerCache.rows.length||pitPhase==='service')return;
 const rows=towerCache.rows,pi=towerCache.playerIndex,wide=!small&&w>=860;let pick;
 if(wide){pick=[0,1,2];if(pi>4)pick.push(-1);for(const i of [pi-1,pi,pi+1])if(i>=0&&i<rows.length&&!pick.includes(i))pick.push(i);}
 else pick=[pi-1,pi,pi+1].filter(i=>i>=0&&i<rows.length);
 const rowH=small?17:19,bw=small?128:196,left=w-bw-12,top=wide?t+92:small?t+226:t+88;
 ctx.fillStyle='#071326d9';ctx.fillRect(left,top,bw,pick.length*rowH+8);
 pick.forEach((i,n)=>{const y=top+4+n*rowH;if(i<0){arcadeText('···',left+bw/2,y+rowH-6,12,'#8fa3bb','center');return;}const r=rows[i];
  if(r.player){ctx.fillStyle='#ffdf2530';ctx.fillRect(left,y,bw,rowH);}
  arcadeText(String(i+1),left+22,y+rowH-5,12,r.player?'#ffdf25':'#fff','right');ctx.fillStyle=r.color;ctx.fillRect(left+27,y+4,4,rowH-8);
  arcadeText(small?r.short:r.label,left+36,y+rowH-5,12,r.player?'#ffdf25':'#f3f5fa');arcadeText(r.gap,left+bw-6,y+rowH-5,11,'#b9cadc','right');});
}
function racecraftUnderlay(w,h){drawRain(w,h);drawSpeedLines(w,h);}
function racecraftHUD(w,h,t,b,small){drawSpotter(w,h);drawP2P(16,t,b,w);drawTower(w,t,small);updateP2PButton();experienceHUD(w,h,t,b);}
function livePosition(){return sessionType==='race'&&towerCache.rows.length?towerCache.playerIndex+1:1+cars.filter(c=>!c.retired&&c.d>distance).length;}

/* ---------- Results and championship ---------- */
function eventMode(){return $('event-mode').value==='season'?'season':'single';}
function trackName(id){return TRACKS[id]?.name||id;}
function updateEventUI(){
 const season=eventMode()==='season',choice=$('track-choice');choice.disabled=season;$('season-reset').hidden=!season;
 if(season){
  if(Season.complete){choice.value=Season.calendar[0];$('event-help').textContent='Temporada encerrada. Largue para começar uma nova.';}
  else{choice.value=Season.track();const mine=Season.table().find(e=>e.key==='player')?.points||0;$('event-help').textContent=`Etapa ${Season.round+1}/${Season.calendar.length} · ${trackName(Season.track())} · você tem ${mine} pts. Calendário: ${Season.calendar.map(trackName).join(' → ')}.`;}
  if(state==='ready')selectTrack();
 }else $('event-help').textContent='Pista livre. O resultado não conta para o campeonato.';
 updateSetupHelp();
}
function racecraftBegin(){
 seasonRace=eventMode()==='season';
 if(seasonRace){if(Season.complete)Season.reset();$('track-choice').value=Season.track();}
 carSetup=CarSetup.read($('setup-wing').value,$('setup-gear').value);
 experienceBegin();
}
function resultRow(pos,color,name,number,detail,mine,extra=''){
 const li=document.createElement('li');if(mine)li.className='you';
 const p=document.createElement('b');p.textContent=pos;const chip=document.createElement('i');chip.style.background=color||'#8fa3bb';
 const n=document.createElement('span');n.textContent=(number?'#'+number+' ':'')+name;const d=document.createElement('small');d.textContent=detail;
 li.append(p,chip,n,d);if(extra){const e=document.createElement('em');e.textContent=extra;li.append(e);}return li;
}
function finalGap(r,lead){
 if(r===lead)return format(r.finish??elapsed);if(r.out)return 'ABANDONO';
 if(r.finish!=null&&lead.finish!=null)return '+'+(r.finish-lead.finish).toFixed(3)+' s';
 const g=gapTo(r,lead);return !g?'EM PISTA':g.laps?'+'+g.laps+(g.laps>1?' voltas':' volta'):'+'+g.seconds.toFixed(1)+' s';
}
function racecraftFinish(pos,crashed){
 raceOutcome={crashed,time:elapsed};experienceFinish();
 if(sessionType==='timetrial'){trialLapDone(trial.lap,lastLap);$('podium').hidden=true;$('results').hidden=true;
  $('title').textContent=trial.record?'⏱ Novo recorde!':'⏱ Sessão encerrada.';
  $('description').textContent=`Melhor volta: ${format(best)} · Recorde da pista: ${format(trial.ghost?.time)}. ${trial.record?'O fantasma foi atualizado.':'Volte para bater o fantasma.'}`;return;}
 if(sessionType!=='race'){$('results').hidden=true;return;}
 const order=liveOrder(),lead=order[0],pi=order.findIndex(r=>r.player),list=$('results-list');list.replaceChildren();
 if(!crashed&&pi>=0&&pi<3&&order.length>=3){const stage=$('podium');stage.innerHTML=victoryStage(order.slice(0,3),trackName(selectedTrack));stage.hidden=false;beginFinishFilm(order.slice(0,3));}
 order.forEach((r,i)=>{if(i>=10&&i!==pi)return;if(i===pi&&pi>=10){const more=document.createElement('li');more.className='more';more.textContent='···';list.append(more);}list.append(resultRow(i+1,r.color,r.name,r.number,finalGap(r,lead),r.player));});
 $('results-title').textContent='CLASSIFICAÇÃO · '+trackName(selectedTrack);
 const box=$('season-box');box.hidden=!seasonRace;
 if(seasonRace){
  const round=Season.round,earned=Season.award(order),mine=earned.find(e=>e.key==='player'),names=new Map(order.map(r=>[r.key,r])),table=Season.table(),season=$('season-list');season.replaceChildren();
  const myIndex=table.findIndex(e=>e.key==='player');
  table.forEach((e,i)=>{if(i>=8&&i!==myIndex)return;if(i===myIndex&&i>=8){const more=document.createElement('li');more.className='more';more.textContent='···';season.append(more);}const r=names.get(e.key),gain=earned.find(x=>x.key===e.key)?.points||0;season.append(resultRow(i+1,r?.color,r?.name||e.key,r?.number,e.points+' pts',e.key==='player','+'+gain));});
  const done=Season.complete,champion=done&&table[0]?.key==='player';
  $('season-title').textContent=done?'CAMPEONATO · RESULTADO FINAL':`CAMPEONATO · APÓS ETAPA ${round+1}/${Season.calendar.length}`;
  $('description').textContent+=` Etapa ${round+1}: +${mine?.points||0} pts.`;
  if(done){$('title').textContent=champion?'🏆 Campeão da temporada!':`Temporada encerrada em ${myIndex+1}º.`;$('start').textContent='NOVA TEMPORADA';}
  else $('start').textContent='PRÓXIMA ETAPA · '+trackName(Season.track());
  updateEventUI();
 }
 $('results').hidden=false;
}

/* ---------- Wiring ---------- */
$('event-mode').onchange=updateEventUI;
$('season-reset').onclick=()=>{if(!confirm('Zerar os pontos e voltar para a etapa 1?'))return;Season.reset();updateEventUI();};
$('setup-wing').oninput=updateSetupHelp;$('setup-wing').onchange=updateSetupHelp;$('setup-gear').onchange=updateSetupHelp;
$('track-choice').addEventListener('change',updateSetupHelp);
$('spotter-voice').onchange=()=>{spotterVoice=$('spotter-voice').checked;if(typeof Pilot!=='undefined')Pilot.settings({spotterVoice});};
if(typeof Pilot!=='undefined'&&typeof Pilot.data.settings.spotterVoice==='boolean'){spotterVoice=Pilot.data.settings.spotterVoice;$('spotter-voice').checked=spotterVoice;}
{const b=$('p2p-touch');b.addEventListener('touchstart',e=>{e.preventDefault();activateP2P();},{passive:false});b.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&'ontouchstart' in window)return;e.preventDefault();activateP2P();});b.addEventListener('contextmenu',e=>e.preventDefault());}
resetRacecraft();updateEventUI();
