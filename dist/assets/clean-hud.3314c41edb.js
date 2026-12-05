'use strict';
/* A single reserved message lane. No queue: outdated race advice must not resurface. */
let hudDetails=false;
try{hudDetails=!!Pilot.data.settings.hudDetails;}catch{}
const hudMessages={text:'',priority:0,until:0,seen:new Map()};
function clearHudMessages(){hudMessages.text='';hudMessages.until=0;hudMessages.seen.clear();$('notice').textContent='';noticeTime=0;}
function postHudMessage(text){
 const now=performance.now()/1000;
 // Contact is conveyed by the car, sound and damage indicators, not a banner.
 if(/^(VOLTA \d|RASPÃO|CONTATO|DESEQUILÍBRIO|IMPACTO NO MURO|FORA DA PISTA)/.test(text))return;
 const priority=/CRÍTICO|INDISPONÍVEL|PNEUS GASTOS|EXCESSO|NÃO FECHA|RELARGADA/.test(text)?2:1;
 if(now-(hudMessages.seen.get(text)??-Infinity)<8)return;
 if(now<hudMessages.until&&priority<hudMessages.priority)return;
 hudMessages.seen.set(text,now);
 if(hudMessages.seen.size>40)hudMessages.seen.delete(hudMessages.seen.keys().next().value);
 Object.assign(hudMessages,{text,priority,until:now+(priority===2?4:2.5)});
 noticeTime=priority===2?4:2.5;
}
function hudMessage(){
 const flag=raceFlag(),now=performance.now()/1000;
 if(state==='countdown')return {text:'Largada em movimento · '+Math.max(1,Math.ceil(countdown)),color:'#9fd9ff'};
 if(flag?.name&&/^(AMARELA|VERMELHA)/.test(flag.name))return {text:flag.red?flag.name:rules.doubleFile?'Relargada próxima · mantenha sua fila':pace.active&&pace.phase==='inbound'?'Pace car recolhendo · aguarde a verde':'Amarela · mantenha distância',color:flag.color};
 if(pitPhase==='service')return {text:pitNoticePrefix()+pitStage(pitTimer)+' · '+pitTimer.toFixed(1)+' s',color:'#8ce5bc',progress:Math.max(0,Math.min(1,1-pitTimer/playerServiceTotal))};
 const pitGap=pitApproachGap();
 if(pitGap!=null||pitPhase==='entry')return {text:'Entrada do box · limite '+PIT_LIMIT+' km/h · '+Math.round(speed)+' km/h',color:speed>PIT_LIMIT+5?'#ffc17b':'#8ce5bc'};
 if(pitPhase)return {text:pitPhase==='releaseWait'?'Saída dos boxes · aguardando passagem':pitPhase==='manualExit'?'Direção livre · limitador 120 km/h':'Pit lane · piloto automático',color:'#8ce5bc'};
 if(fuelLaps(fuel)/mixBurn()<.6)return {text:'Combustível crítico · entre nos boxes',color:'#ffc17b'};
 if(flag?.name&&/^(PRETA|LISTRADA|AZUL)/.test(flag.name))return {text:flag.name,color:flag.color};
 if(now<hudMessages.until&&hudMessages.priority>=2)return {text:hudMessages.text,color:'#ffc17b'};
 if(raceControl.gap&&elapsed<raceControl.gapUntil)return {text:raceControl.gap,color:'#e6edf7'};
 if(now<hudMessages.until)return {text:hudMessages.text,color:'#c5deef'};
 if(flag?.name&&(/^(VERDE)/.test(flag.name)||(/^BRANCA/.test(flag.name)&&elapsed-lapStart<3)))return {text:flag.name,color:flag.color};
 return null;
}
function hudText(value,x,y,size=14,color='#edf3fa',align='left'){
 ctx.save();ctx.font=`600 ${size}px system-ui, Arial, sans-serif`;ctx.textAlign=align;ctx.fillStyle=color;
 ctx.shadowColor='#07101acc';ctx.shadowBlur=3;ctx.shadowOffsetY=1;ctx.fillText(value,x,y);ctx.restore();
}
function hudPanel(x,y,w,h){ctx.fillStyle='rgba(7,18,30,.64)';ctx.beginPath();if(ctx.roundRect)ctx.roundRect(x,y,w,h,10);else ctx.rect(x,y,w,h);ctx.fill();}
function drawCleanSpotter(w,h){
 if(state!=='running'||sessionType!=='race')return;
 ctx.fillStyle='#ffbf77';
 for(const [on,side] of [[spotter.left,-1],[spotter.right,1]])if(on){const x=side<0?7:w-7,y=h*.53;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-side*7,y-10);ctx.lineTo(x-side*7,y+10);ctx.closePath();ctx.fill();}
}
function responsiveHUD(){
 if(state==='ready'||(state!=='running'&&state!=='countdown'&&$('overlay').style.display!=='none')){if(typeof menuIdle==='function')menuIdle();return;}
 const w=viewport.width,h=viewport.height,t=viewport.top,b=h-viewport.bottom,pad=14,short=h<500,small=w<600;
 drawRain(w,h); // No speed streaks or flashing "clear" text across the racing line.
 const mapW=small?86:112,mapX=w-pad-mapW/2-8;
 hudPanel(pad-5,t-3,small?176:224,58);
 hudText(sessionType==='race'?livePosition()+' / '+GRID_SIZE:sessionType==='qualifying'?'CLASSIFICAÇÃO':'CONTRA O RELÓGIO',pad,t+19,sessionType==='race'?24:12);
 const lastLap=sessionType==='race'&&lap>=lapLimit();
 hudText(lastLap?'ÚLTIMA VOLTA':'Volta '+Math.min(lap,lapLimit())+' / '+lapLimit(),pad,t+43,14,lastLap?'#fff':'#b7c8d9');
 if(sessionType==='race'){const right=pad+(small?156:204);
  if(towerCache.ahead)hudText('▲ '+towerCache.ahead,right,t+19,13,'#ffc17b','right');
  if(towerCache.behind)hudText('▼ '+towerCache.behind,right,t+43,13,'#8ce5bc','right');}
 drawArcadeMap(mapX,t+26,mapW,32);
 const flag=raceFlag();
 if(flag?.name){ctx.fillStyle=flag.color;ctx.fillRect(pad+(small?164:212),t+3,4,43);}
 const msg=hudMessage(),laneY=t+65;
 if(msg){const mw=Math.min(w-pad*2,480),left=(w-mw)/2;hudPanel(left,laneY,mw,32);
  ctx.save();ctx.beginPath();ctx.rect(left+9,laneY,mw-18,32);ctx.clip();
  let size=13;ctx.font=`600 ${size}px system-ui`;while(size>10&&ctx.measureText(msg.text).width>mw-28){size--;ctx.font=`600 ${size}px system-ui`;}
  hudText(msg.text,w/2,laneY+21,size,msg.color,'center');ctx.restore();
  if(msg.progress!=null){ctx.fillStyle=msg.color;ctx.fillRect(left+8,laneY+29,(mw-16)*msg.progress,2);}
 }
 // Persistent essentials sit immediately above the controls, leaving the apex visible.
 // Onboard, the steering wheel display carries speed, gear and fuel; keep only the warnings.
 const onboard=camera==='cockpit'&&pitPhase!=='service'&&w>h;
 if(!onboard){hudPanel(w-116,b-61,102,58);hudText(Math.round(speed),w-24,b-29,29,'#fff','right');
 hudText('km/h · '+(speed<5?'N':currentGear()+'ª'),w-24,b-10,12,'#b7c8d9','right');
 hudPanel(pad-5,b-61,Math.min(181,w-141),58);}
 if(!onboard)hudText('Comb. '+Math.ceil(fuel)+'%  ·  ~'+(fuelLaps(fuel)/mixBurn()).toFixed(1)+' v',pad,b-39,12,fuelLaps(fuel)<1.3?'#ffc17b':'#b7c8d9');
 if(!onboard)hudText('Pneus '+Math.ceil(tireCondition)+'% · Carro '+Math.ceil(health)+'%',pad,b-19,11,tireCondition<35||health<35?'#ffc17b':'#b7c8d9');
 if(playerDamage.front>.45||playerDamage.rear>.45)hudText('Asa danificada · box',pad,b-69,12,'#ffc17b');
 else if(pitRequested)hudText('Box agendado',pad,b-69,12,'#8ce5bc');
 if(p2p.active>0)hudText('P2P '+p2p.active.toFixed(1)+' s',w-24,b-69,12,'#d9bfff','right');
 else if(!mobileInput.matches&&sessionType==='race')hudText('P2P '+Math.ceil(p2p.left)+' s [N]',w-24,b-69,12,'#b7c8d9','right');
 if(sessionType==='timetrial'&&trial.delta!=null)hudText((trial.delta<0?'−':'+')+Math.abs(trial.delta).toFixed(2)+' s',pad,t+115,16,trial.delta<0?'#8ce5bc':'#ffc17b');
 if(rules.penalty>0)hudText('Box: punição +'+rules.penalty+' s',w/2,b-81,12,'#ffc17b','center');
 if(hudDetails&&!short){
  hudText('Pneus D '+Math.round(playerAxles().front.temp)+'° / T '+Math.round(playerAxles().rear.temp)+'° · '+fuelText(),pad,t+162,12,'#b7c8d9');
  hudText('Atual '+format(elapsed-lapStart)+' · Melhor '+format(best),pad,t+122,12,'#b7c8d9');
  if(!small){hudText('Total '+format(elapsed),pad,t+144,12,'#b7c8d9');drawTower(w,t+40,false);}
 }
 drawCleanSpotter(w,h);updateP2PButton();measureFps();
 if(showFps)hudText(Math.round(perf.fps)+' FPS',w-20,t+115,11,'#b7c8d9','right');
 if(manualActive()&&gearRatio()>.9){ctx.fillStyle='#8ce5bc';ctx.fillRect(w-103,b-58,76,3);}
 if(typeof RaceMusic!=='undefined')RaceMusic.sync(state==='running'||state==='countdown'?'race':'menu',musicOn&&!muted);
 if(flash){ctx.save();ctx.strokeStyle='#ef775a66';ctx.lineWidth=4;ctx.strokeRect(2,2,w-4,h-4);ctx.restore();}
}
$('hud-details').checked=hudDetails;
$('hud-details').onchange=()=>{hudDetails=$('hud-details').checked;Pilot.settings({hudDetails});};
