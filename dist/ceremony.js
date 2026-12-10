// A single illustrated stage; no drawing loop while the result sheet is open.
function victoryStage(rows,venue){
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const mine=rows.findIndex(r=>r.player),medals=['#ffc75c','#cbd9ed','#df9e79'],win=mine===0;
 // Win only: a hostess walks in, climbs the top step and hands the cup over (see .hostess in style.css).
 const cupArt='<path d="M-8 -20H-14Q-16 -10 -6 -9M8 -20H14Q16 -10 6 -9" fill="none" stroke="#ffe09a" stroke-width="2.5"/><path d="M-9 -23H9Q9 -8 2 -7V-3L7 0H-7L-2 -3V-7Q-9 -8 -9 -23" fill="url(#gold)"/>';
 const skin='#dfae86',hostess=`<g class="hostess"><g class="hl2"><path d="M3 -34V-3" stroke="${skin}" stroke-width="5"/><path d="M-1 -2H7" stroke="#161616" stroke-width="4" stroke-linecap="round"/></g><g class="hl1"><path d="M-3 -34V-3" stroke="${skin}" stroke-width="5"/><path d="M-7 -2H1" stroke="#161616" stroke-width="4" stroke-linecap="round"/></g><path d="M7 -60L10 -44" stroke="${skin}" stroke-width="4" stroke-linecap="round" fill="none"/><path d="M-9 -62Q0 -66 9 -62L15 -28Q0 -24 -15 -28Z" fill="#c8323c" stroke="#7b1e25" stroke-width="1.5"/><path d="M-8 -62L12 -30" stroke="#fff" stroke-width="3" opacity=".9"/><path d="M-2 -69V-62" stroke="${skin}" stroke-width="4"/><ellipse cy="-75" rx="7.5" ry="8.5" fill="${skin}"/><path d="M-8 -77Q-6 -87 4 -85Q10 -81 8 -71L12 -57Q5 -62 5 -71Q-2 -73 -8 -77Z" fill="#2b1d18"/><g class="harm"><path d="M-7 -60L-21 -50" stroke="${skin}" stroke-width="4" stroke-linecap="round" fill="none"/><g transform="translate(-22 -51)"><g class="hcup"><g transform="scale(.55)">${cupArt}</g></g></g></g></g>`;
 function driver(i,x,y){
 const r=rows[i],paint=/^#[0-9a-f]{3,8}$/i.test(r.color)?r.color:'#417dba';
 return `<g transform="translate(${x} ${y})"><ellipse cy="1" rx="26" ry="4" fill="#070b13"/><g stroke-linejoin="round" stroke-linecap="round"><path d="M-9 -35L-12 -4H-19 M8 -35L12 -4H19" fill="none" stroke="#202f42" stroke-width="11"/><path d="M-13 -60Q0 -66 13 -60L11 -31H-11Z" fill="${paint}" stroke="#182130" stroke-width="2"/><path d="M-10 -58L0 -47L11 -58M-11 -36H11" fill="none" stroke="#f0f3ee" stroke-width="3"/><ellipse cy="-76" rx="13" ry="14" fill="${paint}"/><path d="M-12 -80Q0 -84 12 -79L10 -72Q0 -69 -10 -73Z" fill="#14212d"/><path d="M-9 -79L6 -80" stroke="#b3daeb" stroke-width="2"/><path d="M-12 -56L-21 -43L-15 -37" fill="none" stroke="${paint}" stroke-width="9"/><g class="${r.player?'lift':''}"><path d="M12 -56L21 -65L25 -76" fill="none" stroke="${paint}" stroke-width="9"/><circle cx="25" cy="-76" r="4" fill="#233347"/></g></g>
 ${r.player?`<g class="presenter" transform="translate(0 0)"><path d="M78 -56L57 -59L41 -65" fill="none" stroke="#344b64" stroke-width="9"/><path d="M44 -64L38 -65" stroke="#dcae87" stroke-width="5" stroke-linecap="round"/></g><g class="cup"><g transform="translate(25 -78)"><path d="M-8 -20H-14Q-16 -10 -6 -9M8 -20H14Q16 -10 6 -9" fill="none" stroke="#ffe09a" stroke-width="2.5"/><path d="M-9 -23H9Q9 -8 2 -7V-3L7 0H-7L-2 -3V-7Q-9 -8 -9 -23" fill="url(#gold)"/></g></g><g class="pop"><g transform="translate(-16 -39) rotate(-45)"><path d="M-5 4V-10L-2 -15V-21H2V-15L5 -10V4Z" fill="#317454" stroke="#153e33"/><path d="M-4 -7H4V0H-4Z" fill="#f6ce80"/><path d="M-2 -21H2" stroke="#f9d893" stroke-width="3"/></g><g class="cork"><path d="M-33 -55l4 -3 -3 -4 -4 3z" fill="#b99059"/></g><g class="foam" fill="none" stroke="#fff4d6" stroke-linecap="round"><path d="M-32 -55Q-58 -93 -94 -70M-33 -55Q-69 -84 -85 -61" stroke-dasharray="2 5"/><path d="M-33 -56Q-57 -82 -75 -76" stroke-width="2.6"/></g></g>`:''}
 <path d="M-51 3H51V${196-y}H-51Z" fill="url(#block)"/><path d="M-51 3H51" stroke="${medals[i]}" stroke-width="3"/><text y="24" fill="${medals[i]}" font-size="19" font-weight="900">0${i+1}</text></g>`;
 }
 const names=[1,0,2].map((i,j)=>`<text x="${[67,180,293][j]}" y="211" fill="${rows[i].player?'#ffd275':'#d6dfeb'}" font-size="10" font-weight="bold">${esc(Array.from(rows[i].name).slice(0,17).join(''))}</text>`).join('');
 return `<div class="victory-card${win?' win':''}"><small>PARQUE FECHADO · ${esc(venue)}</small><h2>${['VITÓRIA!','SEGUNDO LUGAR','TERCEIRO LUGAR'][mine]}</h2><svg viewBox="0 0 360 220" role="img" aria-label="Premiação dos três primeiros. ${esc(rows[mine].name)} recebe a taça${win?' das mãos de uma modelo':''} e comemora com champanhe." text-anchor="middle" font-family="system-ui,sans-serif"><defs><linearGradient id="gold"><stop stop-color="#aa681e"/><stop offset=".4" stop-color="#fff0ab"/><stop offset="1" stop-color="#c98928"/></linearGradient><linearGradient id="block" x2="0" y2="1"><stop stop-color="#35475d"/><stop offset="1" stop-color="#101c2b"/></linearGradient><pattern id="checks" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M0 0h10v10H0zM10 10h10v10H10z" fill="#8391a4" opacity=".12"/></pattern></defs><rect x="4" y="10" width="352" height="139" rx="8" fill="url(#checks)"/><path d="M8 4L100 147H148L17 4M342 4L220 147H266L352 4" fill="#fff3ba" opacity=".07"/>${driver(1,67,157)}${driver(2,293,165)}${driver(0,180,133)}${names}${win?hostess:''}</svg></div>`;
}

let finishFilm=null;
function endFinishFilm(){
 if(!finishFilm)return;
 const f=finishFilm;finishFilm=null;f.panel.remove();document.body.classList.remove('show-finish-film');
 if(!f.preview&&state==='finished')$('start').focus({preventScroll:true});
}
function beginFinishFilm(rows,preview=false){
 endFinishFilm();
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const panel=document.createElement('section');panel.className='finish-film';panel.setAttribute('aria-label','Comemoração da chegada');
 panel.innerHTML='<div class="film-caption"><small>BANDEIRA QUADRICULADA</small><b></b></div><div class="track-podium"></div><button type="button">Ver resultado ›</button>';
 panel.querySelector('button').onclick=endFinishFilm;if(preview)panel.querySelector('button').textContent='Voltar ao jogo';
 document.body.append(panel);document.body.classList.add('show-finish-film');
 const secs=OvalTracks.architecture(selectedTrack).sections;
 const stand=(secs.find(([a,b])=>b-a>60)||secs[0]||[0,96]);
 finishFilm={panel,rows,preview,start:performance.now(),skip:reduced?6:0,phase:-1,d:preview?0:distance,v:Math.max(12,Math.min(68,(preview?190:speed)/3.6)),lane:preview?0:x,stand:(stand[0]+stand[1])/2-OvalTracks.startLine()};
 panel.querySelector('button').focus({preventScroll:true});
}
function drawFinishFilm(){
 const f=finishFilm;if(!f)return false;
 if(!f.preview&&state!=='finished'){endFinishFilm();return false;}
 const t=f.skip+(performance.now()-f.start)/1000,phase=t<2?0:t<6?1:2;
 if(t>=(f.rows[0].player?18:13.5)){endFinishFilm();return false;}
 if(f.phase!==phase){f.phase=phase;f.panel.dataset.phase=phase;f.panel.querySelector('b').textContent=['Na linha de chegada','O piloto agradece à torcida','Cerimônia de premiação'][phase];if(phase===2)f.panel.querySelector('.track-podium').innerHTML=victoryStage(f.rows,trackName(selectedTrack));}
 const roll=u=>f.v*3*(1-Math.exp(-u/3)),d=f.d+roll(t),lat=f.lane*14;
 const at=(s,l,h)=>{const p=OvalTracks.point(s,l);return [p[0],p[1]+h,p[2]];};
 let view;
 if(!phase)view={eye:at(f.d+roll(1.45),lat+8,2.2),aim:at(d,lat,.84),fov:45};
 else if(phase===1)view={eye:at(d+2.9,lat-2.6,1.68),aim:at(d,lat,1.02),fov:32};
 else view={eye:at(f.stand-2,-9,1.35),aim:at(f.stand,24,3.1),fov:50};
 const list=phase===2||f.preview?[]:cars.map(c=>({...c,d:c.d+(c.retired||c.pitPhase?0:(c.speed||0)/3.6*3*(1-Math.exp(-t/3)))}));
 racingEngine.render(phase===2?f.stand+85:d,f.lane,phase===2?0:f.v*3.6*Math.exp(-t/3),0,'chase',list,playerColor,0,elapsed+t,-1,playerDamage,[],{quality:gfxQuality(),view,cheer:phase===1?t-2:-1,playerLivery:playerLivery(),blur:0,shake:0});
 ctx.clearRect(0,0,viewport.width,viewport.height);return true;
}

/* ---------- Opening film (v131): a scripted overtake and the chequered flag on the real track, behind the title ---------- */
let introFilm=null;
const INTRO_AT=1.2,INTRO_LEN=7.2,INTRO_CROSS=5.4; // seconds: starts as the studio mark fades; the winner crosses the line at INTRO_CROSS
// Pure script: where the cars are at film time t on a track of length L (distance 0 = the line). The player passes the leader at t=4.5 and wins by 3.6 m.
function introScene(t,L){
 const sm=(u,a,b)=>{const s=Math.min(1,Math.max(0,(u-a)/(b-a)));return s*s*(3-2*s);},P=L+74*(t-INTRO_CROSS);
 const car=(d,x,v)=>({d,x,speed:v*3.6}),lane=u=>.05-.3*sm(u,2.2,3.4)+.25*sm(u,4.8,5.8);
 return {player:{...car(P,lane(t),74),steer:(lane(t+.05)-lane(t))/.05*2},rivals:[car(P+18-4*t,.05,70),car(P-26,.3,72),car(P-44,-.3,72)]};
}
function beginIntroFilm(){
 if(window.matchMedia('(prefers-reduced-motion: reduce)').matches||state!=='ready'||typeof RIVALS==='undefined')return false;
 // shortcut: own rival objects (same fields as reset() in game.js), so it works before the first grid exists; keep both in step.
 introFilm={start:performance.now(),cars:[0,5,9].map((n,i)=>{const r=RIVALS[n];return {id:100+i,livery:{number:r.number,accent:r.accent,helmet:r.helmet,base:r.base,sponsor:i},bodyDamage:freshDamage(),tires:100,color:r.base,boostUntil:0,pitPhase:'',phase:i*1.73,motion:{time:0,duration:0,yaw:0,slip:0,turn:1}};})};
 return true;
}
function endIntroFilm(){introFilm=null;}
function drawIntroFilm(){
 const f=introFilm;if(!f)return false;
 const t=(performance.now()-f.start)/1000-INTRO_AT;
 if(t<0)return false; // still behind the studio mark: the normal menu scene
 if(t>=INTRO_LEN||state!=='ready'){introFilm=null;return false;}
 const L=LENGTH,S=introScene(t,L),at=(s,l,h)=>{const p=OvalTracks.point(s,l);return [p[0],p[1]+h,p[2]];};
 // Long lens that zooms out as the cars come at it, so they stay the same size on screen.
 const tele=(eye,aim)=>({eye,aim,fov:Math.max(9,Math.min(55,2*Math.atan(6/Math.hypot(aim[0]-eye[0],aim[1]-eye[1],aim[2]-eye[2]))*57.3))});
 let view=null;
 if(t<2.4)view=tele(at(introScene(2.4,L).player.d+20,9,1.1),at(S.player.d+8,0,.7));
 else if(t>=4.9)view=tele(at(L+40,13,2.2),at(S.player.d,S.player.x*14,.6));
 const list=f.cars.map((c,i)=>({...c,d:S.rivals[i].d,x:S.rivals[i].x,speed:S.rivals[i].speed}));
 racingEngine.render(S.player.d,S.player.x,S.player.speed,S.player.steer,'chase',list,playerColor,0,t,-1,playerDamage,[],{quality:gfxQuality(),view,playerLivery:playerLivery(),blur:view?0:Oval3D.speedFeel(S.player.speed).blur,shake:0});
 ctx.clearRect(0,0,viewport.width,viewport.height);return true;
}
