'use strict';
/* Front end: title sequence, main menu with one screen per mode, and a live 3D showroom behind it.
   Moves no race logic; it only chooses which existing controls are visible and sets mode selects. */
const SCREENS={
 home:{},
 race:{eyebrow:'CORRIDA RÁPIDA',title:'Corrida rápida',desc:'Escolha pista, largada e condições. O resultado não conta para o campeonato.',fields:['paint','track','start','rules','pitstrategy','handling','atmo'],start:()=>'LARGAR'},
 season:{eyebrow:'TEMPORADA',title:'Temporada',desc:'Dez etapas em ovais de todos os tipos, todo classificado pontua, como nas categorias de topo.',fields:['paint','calendar','start','rules','pitstrategy','handling','atmo'],start:()=>Season.complete?'NOVA TEMPORADA · ETAPA 1':`CORRER ETAPA ${Season.round+1} · ${trackName(Season.track())}`},
 trial:{eyebrow:'CONTRA O RELÓGIO',title:'Contra o relógio',desc:'Sozinho na pista, contra o fantasma da sua melhor volta.',fields:['paint','track','trial','rules','pitstrategy','handling','atmo'],start:()=>'ENTRAR NA PISTA'},
 garage:{eyebrow:'GARAGEM',title:'Garagem',desc:'Pintura e acerto valem para todos os modos.',fields:['paint','setup']},
 settings:{eyebrow:'CONFIGURAÇÕES',title:'Configurações',desc:'Gráficos, som e controles.',fields:['pitstrategy','handling','graphics','radio','controls','diagnostics']}
};
let menuScreen='home',lastHomeItem=null,lastRaceStart='rolling';
const fields=[...document.querySelectorAll('#setup [data-field]')];

/* ---------- Sounds ---------- */
function menuBlip(kind){if(!muted&&typeof RaceMusic!=='undefined')RaceMusic.blip(kind);}

/* ---------- Screens ---------- */
function openScreen(name){
 if(name==='pilot'){menuBlip('ok');$('pilot-edit').click();return;}
 if(!SCREENS[name])return;
 const trialOption=[...$('start-mode').options].find(o=>o.value==='timetrial');
 if(name==='race'||name==='season'){$('event-mode').value=name==='season'?'season':'single';if($('start-mode').value==='timetrial')$('start-mode').value=lastRaceStart;trialOption.hidden=trialOption.disabled=true;}
 if(name==='trial'){$('event-mode').value='single';if($('start-mode').value!=='timetrial')lastRaceStart=$('start-mode').value;trialOption.hidden=trialOption.disabled=false;$('start-mode').value='timetrial';}
 if(['race','season','trial'].includes(name)){$('event-mode').onchange();$('start-mode').onchange();previewAtmosphere();}
 if(name==='home'&&menuScreen!=='home')menuBlip('back');else if(name!=='home')menuBlip('ok');
 menuScreen=name;menuSync();
 const first=name==='home'?(lastHomeItem||document.querySelector('#home-menu .home-item')):document.querySelector('#setup [data-field]:not([hidden]) select, #setup [data-field]:not([hidden]) input, #menu-back');
 first?.focus({preventScroll:true});document.querySelector('.start-card').scrollTop=0;
}
function menuSync(){
 if(typeof Diagnostics!=='undefined')Diagnostics.refresh?.();
 if(typeof syncPitOptions==='function')syncPitOptions();
 const ready=state==='ready',paused=state==='paused';
 if(!ready&&!(paused&&menuScreen==='settings'))menuScreen='home';
 const sub=menuScreen!=='home',cfg=SCREENS[menuScreen];
 $('home-menu').hidden=!(ready&&!sub);
 $('setup').hidden=!sub;
 for(const f of fields)f.hidden=!(sub&&cfg.fields.includes(f.dataset.field));
 syncFieldNav(sub);
 $('menu-back').hidden=!sub;
 $('title').classList.toggle('screen-title',sub);
 if(ready&&!sub){
  $('menu-eyebrow').textContent='MENU PRINCIPAL';$('title').innerHTML='PUSH TO PASS<br><em>RETRO OPEN-WHEEL RACING</em>';
  $('description').textContent=Pilot.data.mode==='pilot'&&Pilot.data.profile?`Bem-vindo de volta, ${Pilot.data.profile.name}. Escolha como quer correr.`:'Escolha como quer correr.';
  refreshHome();syncTrackPicker();
 }else if(sub){
  $('menu-eyebrow').textContent=paused?'PAUSA · CONFIGURAÇÕES':cfg.eyebrow;$('title').textContent=cfg.title;$('description').textContent=cfg.desc;
  if(menuScreen==='season'){renderSeasonScreen();decorateCalendar();}if(menuScreen==='trial')renderTrialRecord();syncTrackPicker(true);
 }else if(paused){$('menu-eyebrow').textContent='PAUSA';$('title').textContent='CORRIDA PAUSADA';$('description').textContent='A corrida continua de onde você parou.';}
 else $('menu-eyebrow').textContent=state==='finished'?'FIM DE PROVA':state==='qualified'?'CLASSIFICAÇÃO':'';
 if(ready)$('start').textContent=sub&&cfg.start?cfg.start():'LARGAR';
 $('start').hidden=ready?!(sub&&cfg.start):paused&&sub;
 if(paused)$('pause-actions').hidden=sub;
 $('finish-menu').hidden=!(state==='finished'||state==='qualified');
 $('exit-game').hidden=!(ready&&!sub&&nativeApp);
}
// Section shortcuts for long screens: one chip per visible card, pinned under the title.
const FIELD_NAMES={paint:'Pintura',track:'Pista',calendar:'Calendário',start:'Largada',trial:'Fantasma',rules:'Regras',pitstrategy:'Box',handling:'Pilotagem',atmo:'Clima',setup:'Acerto',graphics:'Gráficos',radio:'Som',controls:'Controles',diagnostics:'Diagnóstico'};
function syncFieldNav(sub){let nav=$('field-nav');if(!nav){nav=document.createElement('nav');nav.id='field-nav';nav.setAttribute('aria-label','Seções');$('setup').before(nav);nav.addEventListener('click',e=>{const b=e.target.closest('button[data-target]');if(!b)return;const f=document.querySelector(`#setup [data-field="${b.dataset.target}"]`);f?.scrollIntoView({behavior:'smooth',block:'start'});nav.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));menuBlip('move');});}
 const shown=fields.filter(f=>!f.hidden&&FIELD_NAMES[f.dataset.field]);nav.hidden=!sub||shown.length<4;if(nav.hidden)return;
 nav.replaceChildren(...shown.map((f,i)=>{const b=document.createElement('button');b.type='button';b.dataset.target=f.dataset.field;b.textContent=FIELD_NAMES[f.dataset.field];if(!i)b.className='on';return b;}));}
function refreshHome(){
 const track=TRACKS[$('track-choice').value]?.name||'',level={easy:'Easy',medium:'Medium',hard:'Hard',superhard:'Super Hard'}[$('difficulty').value],mine=Season.table().find(e=>e.key==='player')?.points||0;
 $('home-race-sub').textContent=`${track} · ${$('laps').value} ${+$('laps').value===1?'volta':'voltas'} · ${level}`;
 $('home-season-sub').textContent=Season.complete?'Temporada encerrada · comece outra':`Etapa ${Season.round+1}/${Season.calendar.length} · ${trackName(Season.track())} · ${mine} pts`;
 const records=Object.keys(TRACKS).filter(t=>loadGhost(t)).length;$('home-trial-sub').textContent=records?`Recordes com fantasma em ${records} de ${Object.keys(TRACKS).length} pistas`:'Bata a sua melhor volta';
 $('home-garage-sub').textContent=`${selectedCarLayout()?$('car-layout').selectedOptions[0].textContent:$('car-color').selectedOptions[0]?.textContent||''} · asa ${$('setup-wing').value} · câmbio ${$('gearbox').value==='manual'?'manual':'automático'}`;
 const p=Pilot.data.profile;$('home-pilot-sub').textContent=Pilot.data.mode==='pilot'&&p?`${p.avatar} ${p.name} · #${p.number}`:'Convidado · crie seu piloto para salvar recordes';
 $('home-settings-sub').textContent=`Qualidade ${QUALITY_LABEL[gfxQuality()]?.toLowerCase()||''} · som ${muted?'desligado':'ligado'}`;
}
function renderSeasonScreen(){
 const cal=$('season-calendar'),hist=Season.history();cal.replaceChildren();
 Season.calendar.forEach((t,i)=>{const li=document.createElement('li'),n=document.createElement('b'),name=document.createElement('span'),tag=document.createElement('small'),done=hist[i];
  li.className=done?'done':i===Season.round?'next':'';n.textContent=i+1;name.textContent=trackName(t);tag.textContent=done?(done.position?done.position+'º':'—'):i===Season.round?'PRÓXIMA':'';li.append(n,name,tag);cal.append(li);});
 const table=Season.table(),list=$('season-standings'),names=new Map([['player',{name:playerName(),color:playerColor,number:playerNumber()}],...RIVALS.map((r,i)=>['r'+i,{name:r.name,color:r.base,number:r.number}])]);list.replaceChildren();
 const me=table.findIndex(e=>e.key==='player');
 table.forEach((e,i)=>{if(i>=5&&i!==me)return;const r=names.get(e.key);list.append(resultRow(i+1,r?.color,r?.name||e.key,r?.number,e.points+' pts',e.key==='player'));});
 $('season-standings-box').hidden=!table.length;
}
function renderTrialRecord(){const g=loadGhost(TRACKS[$('track-choice').value]?$('track-choice').value:'indianapolis');$('trial-record').textContent=g?`Recorde nesta pista: ${format(g.time)}. O fantasma dessa volta corre com você.`:'Sem recorde nesta pista. Sua primeira volta completa vira o fantasma.';}

/* ---------- Live 3D showroom behind the menu ---------- */
function menuCamera(){
 if(state!=='ready')return null;
 const garage=menuScreen==='garage',t=performance.now()/1000,p=Oval3D.point(distance,x*14),r=garage?5.4:7.6,a=t*(garage?.32:.16)+.8,h=garage?1.5:2.3;
 const eye=[p[0]+Math.cos(a)*r,p[1]+h,p[2]+Math.sin(a)*r],aim=[p[0],p[1]+.5,p[2]];
 // Keep the car clear of the panel: to the right in landscape, above it in portrait.
 const f=[aim[0]-eye[0],0,aim[2]-eye[2]],len=Math.hypot(f[0],f[2])||1,right=[f[2]/len,0,-f[0]/len];
 if(portraitMenu.matches){aim[1]-=r*.5;return {eye,aim,fov:garage?28:33};}
 const k=-r*.36;aim[0]+=right[0]*k;aim[2]+=right[2]*k;
 return {eye,aim,fov:garage?44:50};
}
const portraitMenu=window.matchMedia('(orientation: portrait) and (max-width: 760px)');
function menuIdle(){if(typeof RaceMusic!=='undefined')RaceMusic.sync('menu',musicOn&&!muted);}

/* ---------- Track sketches (v112): plan view drawn from the same geometry as the 3D road ---------- */
const TrackArt={
 svg(id,{w=200,h=120,pad=12,mini=false}={}){
  const o=typeof OvalTracks!=='undefined'&&OvalTracks.outline?OvalTracks.outline(id):null;if(!o)return '';
  const xs=o.pts.map(p=>p[0]),ys=o.pts.map(p=>p[1]),minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
  const k=Math.min((w-pad*2)/(maxX-minX||1),(h-pad*2)/(maxY-minY||1)),cx=(minX+maxX)/2,cy=(minY+maxY)/2;
  const P=p=>[(w/2+(p[0]-cx)*k).toFixed(1),(h/2+(p[1]-cy)*k).toFixed(1)];
  const d='M'+o.pts.map(p=>P(p).join(' ')).join('L')+'Z';
  const sw=mini?3.2:5;
  let extra='';
  if(!mini){
   // Start/finish: a short chequered bar across the road; direction: a chevron a little after it.
   const [sx,sy]=P(o.start).map(Number),dl=Math.hypot(...o.dir)||1,tx=o.dir[0]/dl,ty=o.dir[1]/dl,nx=-ty,ny=tx,L=7;
   extra+=`<line x1="${(sx-nx*L).toFixed(1)}" y1="${(sy-ny*L).toFixed(1)}" x2="${(sx+nx*L).toFixed(1)}" y2="${(sy+ny*L).toFixed(1)}" stroke="#f4f1e8" stroke-width="3.2"/>`;
   extra+=`<line x1="${(sx-nx*L).toFixed(1)}" y1="${(sy-ny*L).toFixed(1)}" x2="${(sx+nx*L).toFixed(1)}" y2="${(sy+ny*L).toFixed(1)}" stroke="#0b1424" stroke-width="3.2" stroke-dasharray="2.3 2.3"/>`;
   const [ax,ay]=P(o.arrow.at).map(Number),al=Math.hypot(...o.arrow.dir)||1,ux=o.arrow.dir[0]/al,uy=o.arrow.dir[1]/al,vx=-uy,vy=ux,s=5.5;
   extra+=`<path d="M${(ax+ux*s).toFixed(1)} ${(ay+uy*s).toFixed(1)}L${(ax-ux*s+vx*s).toFixed(1)} ${(ay-uy*s+vy*s).toFixed(1)}M${(ax+ux*s).toFixed(1)} ${(ay+uy*s).toFixed(1)}L${(ax-ux*s-vx*s).toFixed(1)} ${(ay-uy*s-vy*s).toFixed(1)}" stroke="#ff8b08" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
  }
  return `<svg class="track-svg" viewBox="0 0 ${w} ${h}" aria-hidden="true"><path d="${d}" fill="none" stroke="#020611" stroke-opacity=".55" stroke-width="${sw+5}" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#2c4564" stroke-width="${sw+2}" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${mini?'#c9d6e6':'#e6edf6'}" stroke-width="${sw-1.6}" stroke-linejoin="round"/>${extra}</svg>`;
 },
 facts(id){const t=TRACKS[id];if(!t)return [];const kind=t.urban?'Urbano':t.kind==='road'?'Misto':id==='daytona'?'Trioval':id==='pocono'?'Triângulo':'Oval';
  return [kind,(t.length/1000).toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1})+' km',id==='neon'?'Strip iluminada':id==='serramar'?'Serra e praia · BÔNUS':t.urban?'Subida e túnel':t.kind==='road'?'Curvas dos dois lados':t.banked?'Curvas inclinadas':'Curvas planas',(t.grid||33)+' carros'];}
};
function buildTrackPicker(){
 const field=document.querySelector('#setup [data-field=track]'),sel=$('track-choice');if(!field||$('track-hero'))return;
 sel.classList.add('visually-hidden');sel.tabIndex=-1;
 const hero=document.createElement('div');hero.id='track-hero';hero.innerHTML='<button type="button" class="th-nav prev" aria-label="Pista anterior">‹</button><div class="th-art"></div><button type="button" class="th-nav next" aria-label="Próxima pista">›</button><div class="th-copy"><b class="th-name"></b><span class="th-facts"></span></div>';
 const strip=document.createElement('div');strip.id='track-strip';strip.setAttribute('role','listbox');strip.setAttribute('aria-label','Pistas');
 for(const o of sel.options){const b=document.createElement('button');b.type='button';b.className='ts-item';b.dataset.id=o.value;b.setAttribute('role','option');b.innerHTML=TrackArt.svg(o.value,{w:96,h:60,pad:7,mini:true})+`<span>${TRACKS[o.value]?.label||o.textContent}</span>`;strip.append(b);}
 const label=sel.closest('label');label.after(hero,strip);
 const pick=id=>{if(!TRACKS[id]||sel.value===id){syncTrackPicker();return;}sel.value=id;sel.dispatchEvent(new Event('change',{bubbles:true}));menuBlip('move');syncTrackPicker(true);};
 strip.addEventListener('click',e=>{const b=e.target.closest('.ts-item');if(b)pick(b.dataset.id);});
 const step=dir=>{const ids=[...sel.options].map(o=>o.value),i=ids.indexOf(sel.value);pick(ids[(i+dir+ids.length)%ids.length]);};
 hero.querySelector('.prev').onclick=()=>step(-1);hero.querySelector('.next').onclick=()=>step(1);
 strip.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();e.stopPropagation();step(e.key==='ArrowRight'?1:-1);strip.querySelector('.ts-item.on')?.focus({preventScroll:true});}});
 sel.addEventListener('change',()=>syncTrackPicker());
}
function syncTrackPicker(scroll=false){
 const sel=$('track-choice'),id=sel.value,hero=$('track-hero');
 if(hero){hero.querySelector('.th-art').innerHTML=TrackArt.svg(id,{w:260,h:150,pad:16});hero.querySelector('.th-name').textContent=TRACKS[id]?.label||'';hero.querySelector('.th-facts').replaceChildren(...TrackArt.facts(id).map(f=>{const s=document.createElement('i');s.textContent=f;return s;}));
  for(const b of document.querySelectorAll('#track-strip .ts-item')){const on=b.dataset.id===id;b.classList.toggle('on',on);b.setAttribute('aria-selected',on);if(on&&scroll)b.scrollIntoView({block:'nearest',inline:'center',behavior:'smooth'});}}
 const homeArt=$('home-race-art');if(homeArt)homeArt.innerHTML=TrackArt.svg(id,{w:120,h:70,pad:6,mini:true});
}
function decorateCalendar(){for(const [i,li] of [...document.querySelectorAll('#season-calendar li')].entries()){const t=Season.calendar[i];if(!t||li.querySelector('.track-svg'))continue;const s=document.createElement('span');s.className='cal-art';s.innerHTML=TrackArt.svg(t,{w:60,h:36,pad:4,mini:true});li.insertBefore(s,li.children[1]);}}

/* ---------- Title sequence ---------- */
const Intro={active:false,queue:[],onDone(f){this.active?this.queue.push(f):f();}};
function startIntro(){const el=$('intro');Intro.active=true;el.hidden=false;document.body.classList.add('intro-on');el.classList.remove('play','ready','leaving','film');const film=typeof beginIntroFilm==='function'&&beginIntroFilm();if(film)el.classList.add('film');document.body.classList.toggle('intro-film',!!film);void el.offsetWidth;el.classList.add('play');setTimeout(()=>{if(Intro.active)el.classList.add('ready');},film?9000:3300);}
function skipIntro(){
 if(!Intro.active)return;Intro.active=false;if(typeof endIntroFilm==='function')endIntroFilm();const el=$('intro');el.classList.add('leaving');menuBlip('start');
 setTimeout(()=>{el.hidden=true;el.classList.remove('leaving','play','ready');document.body.classList.remove('intro-on','intro-film');},480);
 for(const f of Intro.queue.splice(0))f();
 if(!$('pilot-dialog').open)document.querySelector('#home-menu .home-item')?.focus({preventScroll:true});
}
$('intro').addEventListener('pointerdown',e=>{e.preventDefault();skipIntro();});

/* ---------- Wiring ---------- */
$('home-menu').addEventListener('click',e=>{const item=e.target.closest('[data-screen]');if(!item)return;lastHomeItem=item;openScreen(item.dataset.screen);});
$('menu-back').onclick=()=>openScreen('home');
$('finish-menu').onclick=()=>{menuBlip('back');returnToMenu();};
$('pause-settings').onclick=()=>{menuScreen='settings';menuBlip('ok');menuSync();document.querySelector('#menu-back').focus({preventScroll:true});};
$('replay-intro').onclick=()=>{menuScreen='home';menuSync();startIntro();};
$('track-choice').addEventListener('change',()=>{if(menuScreen==='trial')renderTrialRecord();});
window.addEventListener('keydown',e=>{
 if(Intro.active){e.preventDefault();e.stopImmediatePropagation();skipIntro();return;}
 if($('pilot-dialog').open)return;
 const inField=['INPUT','SELECT','TEXTAREA'].includes(e.target?.tagName),sub=menuScreen!=='home';
 if(state==='paused'&&sub&&e.key==='Escape'){e.stopImmediatePropagation();openScreen('home');return;}
 if(state!=='ready')return;
 if((e.key==='Escape'||(e.key==='Backspace'&&!inField))&&sub){e.preventDefault();e.stopImmediatePropagation();openScreen('home');return;}
 if(e.key==='Enter'&&!inField){const onButton=e.target?.tagName==='BUTTON'&&e.target.id!=='start';if(!sub||onButton||!SCREENS[menuScreen].start)e.stopImmediatePropagation();return;}
 if(!sub&&['ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();e.stopImmediatePropagation();const items=[...document.querySelectorAll('#home-menu .home-item:not([hidden])')],i=items.indexOf(document.activeElement);const next=items[(i+(e.key==='ArrowDown'?1:-1)+items.length)%items.length]||items[0];next.focus();menuBlip('move');}
 if(!sub&&!inField&&e.key.length===1&&!e.ctrlKey&&!e.metaKey)e.stopImmediatePropagation();
},true);
document.querySelectorAll('#home-menu .home-item').forEach(b=>b.addEventListener('mouseenter',()=>{if(document.activeElement!==b){b.focus({preventScroll:true});menuBlip('move');}}));
portraitMenu.addEventListener?.('change',()=>menuSync());
/* ---------- Web app install ---------- */
// iOS has no install prompt: explain Share > Add to Home Screen. Chrome and Android get a real button.
{const standalone=['standalone','fullscreen'].some(m=>window.matchMedia(`(display-mode: ${m})`).matches)||navigator.standalone===true,nativeShell=!!window.Capacitor?.isNativePlatform?.(),isIOS=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 let installPrompt=null;
 if(!standalone&&!nativeShell&&isIOS&&location.protocol.startsWith('http'))$('install-hint').hidden=false;
 window.addEventListener('beforeinstallprompt',e=>{if(nativeShell)return;e.preventDefault();installPrompt=e;$('install-app').hidden=false;});
 window.addEventListener('appinstalled',()=>{installPrompt=null;$('install-app').hidden=true;});
 $('install-app').onclick=async()=>{if(!installPrompt)return;menuBlip('ok');installPrompt.prompt();await installPrompt.userChoice.catch(()=>{});installPrompt=null;$('install-app').hidden=true;};}
// The race toolbar belongs to driving; hide it whenever a menu covers the track.
new MutationObserver(()=>document.body.classList.toggle('menu-open',$('overlay').style.display!=='none')).observe($('overlay'),{attributes:true,attributeFilter:['style']});document.body.classList.toggle('menu-open',$('overlay').style.display!=='none');
buildTrackPicker();addEventListener('load',()=>{if(state==='ready')menuSync();});menuSync();{let seen=false;try{seen=sessionStorage.getItem('irr-intro')==='1';sessionStorage.setItem('irr-intro','1');}catch(e){}if(seen)$('intro').hidden=true;else startIntro();}
// Saved preferences are restored by pilot-ui.js after this file; refresh the preview once everything has loaded.
setTimeout(()=>{previewAtmosphere();menuSync();},0);
