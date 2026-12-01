'use strict';
/* Race rules: pit-lane speed limit with a stop-and-go penalty, double-file restarts,
   and fuel mixture with a live "enough fuel to finish?" target. */
const PIT_LIMIT=120;
const MIX={lean:{power:.95,burn:.75,label:'ECONÔMICA'},normal:{power:1,burn:1,label:'NORMAL'},rich:{power:1.03,burn:1.25,label:'RICA'}};
const rules={penalty:0,serving:0,mix:'normal',fuelShort:false,doubleFile:false,marginAt:-1,margin:null};

function resetRules(){setPitLimiter(false);Object.assign(rules,{penalty:0,serving:0,fuelShort:false,doubleFile:false,marginAt:-1,margin:null});setMix('normal',true);}

/* ---------- Fuel mixture ---------- */
function mixPower(){return MIX[rules.mix].power;}
function mixBurn(){return MIX[rules.mix].burn;}
function setMix(mode,silent=false){rules.mix=MIX[mode]?mode:'normal';$('mix').textContent='MISTURA: '+MIX[rules.mix].label;if(!silent)notify('MISTURA '+MIX[rules.mix].label);}
function cycleMix(){if(state!=='running'&&state!=='countdown')return;const order=['lean','normal','rich'];setMix(order[(order.indexOf(rules.mix)+1)%order.length]);}
// Laps the tank covers at the current mixture, minus laps still to run. Null outside races.
function fuelMargin(){if(sessionType!=='race')return null;const left=Math.max(0,(lapLimit()*LENGTH-distance)/LENGTH);return fuelLaps(fuel)/mixBurn()-left;}
// Saving can only close a gap smaller than a quarter tank; beyond that the answer is pit stops.
function fullTankLaps(){return fuelLaps(100)/mixBurn();}
function fuelSavable(m){return m!=null&&m<0&&m>-.25*fullTankLaps();}
function fuelText(){const m=rules.margin,range=(fuelLaps(fuel)/mixBurn()).toFixed(1);if(m==null)return '~'+range+' V';if(m>=0)return 'SOBRA '+m.toFixed(1)+' V';if(fuelSavable(m))return 'FALTA '+(-m).toFixed(1)+' V';const stops=Math.ceil(-m/fullTankLaps());return '~'+range+' V · '+stops+(stops>1?' PARADAS':' PARADA');}
function fuelColor(){return fuelSavable(rules.margin)||fuelLaps(fuel)<1.3?'#ff975f':'#91eaff';}

/* ---------- Pit lane speed limit ---------- */
let pitLimiter=false;
function setPitLimiter(on){pitLimiter=!!on;const b=$('pit-limit');if(b){b.textContent=pitLimiter?PIT_LIMIT+' ON':'LIM '+PIT_LIMIT;b.setAttribute('aria-pressed',String(pitLimiter));}if(pitLimiter&&typeof p2p!=='undefined'){p2p.active=0;updateP2PButton();}}
function togglePitLimiter(){if(state!=='running')return;if(pitPhase)return;setPitLimiter(!pitLimiter);}
function limitPlayerSpeed(next,before,dt){return pitLimiter?Math.min(next,Math.max(PIT_LIMIT,before-145*dt)):next;}
$('pit-limit').onclick=togglePitLimiter;
window.addEventListener('keydown',e=>{if(e.repeat||['INPUT','SELECT'].includes(e.target?.tagName))return;if(e.key.toLowerCase()==='l')togglePitLimiter();});

// Checked at the pit entry line: arriving above the limit costs ten seconds held in the box.
function pitEntrySpeedCheck(){if(speed<=PIT_LIMIT+.5)return;rules.penalty+=10;notify('EXCESSO NA ENTRADA DO BOX · +10 s');say('Punição. Excesso de velocidade na entrada do box.',true);}
function applyPitPenalty(){const p=rules.penalty;rules.penalty=0;rules.serving=p;return p;}
function pitNoticePrefix(){return rules.serving&&pitTimer>playerServiceTotal-rules.serving?'PUNIÇÃO STOP & GO · ':'';}
function pitApproachGap(){if(!pitRequested||pitPhase)return null;const gap=((pitLayout().entry-trackPosition(distance))%LENGTH+LENGTH)%LENGTH;return gap<320?gap:null;}

/* ---------- Double-file restart ---------- */
// The five-second release phase forms pairs; occupied lanes still prevent forced movement.
function restartDoubleFile(){return sessionType==='race'&&neutralized()&&typeof pace!=='undefined'&&pace.active&&pace.phase==='return'&&pace.returnAt-pace.d<300&&!raceFlag().red;}
function neutralLimit(n,front,rowD){return rules.doubleFile?(n%2===0?front-8:rowD):front-7;}
function playerRestartLane(){const racers=raceControl.order.filter(c=>c.player?!pitPhase:!(c.retired||c.pitPhase));const n=racers.findIndex(c=>c.player);return n<0?null:n%2===0?'POR DENTRO':'POR FORA';}

/* ---------- Per-step checks ---------- */
function rulesStep(dt){
 if(pitPhase!=='service')rules.serving=0;
 const doubleFile=restartDoubleFile();
 if(doubleFile&&!rules.doubleFile){const lane=playerRestartLane();notify('RELARGADA EM FILA DUPLA'+(lane?' · '+lane:''));if(lane)say(`Relargada em fila dupla. Fique ${lane==='POR DENTRO'?'por dentro':'por fora'}.`,true);}
 rules.doubleFile=doubleFile;
 if(elapsed-rules.marginAt>=.5){rules.marginAt=elapsed;rules.margin=fuelMargin();
  if(rules.margin!=null&&!pitRequested&&!pitPhase){
   if(rules.margin<-.2&&fuelSavable(rules.margin)&&!rules.fuelShort){rules.fuelShort=true;notify('COMBUSTÍVEL NÃO FECHA · USE MISTURA ECONÔMICA OU BOX');say('Não fecha no combustível. Economize ou pare no box.',true);}
   else if(rules.margin>.3)rules.fuelShort=false;}}
}
function drawRulesHUD(w,t){
 const gap=pitApproachGap(),entering=pitPhase==='entry';
 if(gap==null&&!entering)return;
 const cx=w/2,cy=t+128,over=speed>PIT_LIMIT+.5;
 ctx.save();ctx.fillStyle='#f4f1e8';ctx.beginPath();ctx.arc(cx-54,cy,22,0,Math.PI*2);ctx.fill();ctx.lineWidth=6;ctx.strokeStyle='#d0302a';ctx.stroke();ctx.restore();
 arcadeText(String(PIT_LIMIT),cx-54,cy+7,17,'#141821','center');
 arcadeText(entering?'BOX':'ENTRADA DO BOX · '+Math.round(gap)+' m',cx-24,cy-4,13,'#fff');
 arcadeText(Math.round(speed)+' km/h',cx-24,cy+16,17,over?'#ff5c47':'#6dffbb');
}

/* ---------- Wiring ---------- */
$('mix').onclick=cycleMix;
window.addEventListener('keydown',e=>{if(['INPUT','SELECT'].includes(e.target?.tagName)||e.repeat)return;if(e.key.toLowerCase()==='f')cycleMix();});
