let racingEngine=null,engineFailed=false,worldQuality=1;
const viewport={width:960,height:600,dpr:1,top:60,bottom:12};
function fitViewport(){
 const box=canvas.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,2);
 viewport.width=Math.max(1,box.width);viewport.height=Math.max(1,box.height);viewport.dpr=dpr;
 for(const surface of [canvas,$('world')]){const ratio=surface===canvas?dpr:Math.min(dpr,1.5)*worldQuality,w=Math.round(viewport.width*ratio),h=Math.round(viewport.height*ratio);if(surface.width!==w||surface.height!==h){surface.width=w;surface.height=h;}}
 viewport.top=document.querySelector('header').getBoundingClientRect().bottom+12;
 const touch=document.querySelector('.touch'),bounds=touch.getBoundingClientRect();viewport.bottom=bounds.height?viewport.height-bounds.top+12:18;
 ctx.setTransform(dpr,0,0,dpr,0,0);
}
function responsiveHUD(){
 // Menus (start, pause, results) sit over a clean 3D scene: no race HUD behind them.
 if(state==='ready'||(state!=='running'&&state!=='countdown'&&$('overlay').style.display!=='none')){if(typeof menuIdle==='function')menuIdle();return;}
 const w=viewport.width,h=viewport.height,t=viewport.top,b=h-viewport.bottom,small=w<600;
 const pad=16,pos=livePosition();racecraftUnderlay(w,h);
 arcadeText(sessionType==='qualifying'?'QUALI':sessionType==='timetrial'?'TEMPO':pos+' / '+GRID_SIZE,pad,t+32,small?30:44);
 arcadeText('VOLTA '+Math.min(lap,lapLimit())+' / '+lapLimit(),w-pad,t+28,small?22:32,'#ffdf25','right');
 arcadeText('TOTAL '+format(elapsed),pad,t+58,16);
 arcadeText('ATUAL '+format(elapsed-lapStart),pad,t+82,16,'#ffdf25');
 arcadeText('MELHOR '+format(best),pad,t+106,14);
 if(isFinite(lastLap))arcadeText('ANTERIOR '+format(lastLap),pad,t+128,14);
 drawArcadeMap(small?w-78:w/2,small?t+116:t+36,small?108:145,small?42:56);
 arcadeText(difficulty==='superhard'?'SUPER HARD':difficulty.toUpperCase(),w-pad,t+55,14,'#ffdf25','right');
 if(pitRequested)arcadeText('BOX AGENDADO',w-pad,t+79,14,'#6dffbb','right');
 ctx.fillStyle='#08172caa';ctx.fillRect(w-158,b-74,146,74);
 arcadeText(Math.round(speed),w-23,b-28,42,'#ffdf25','right');
 arcadeText('km/h  •  '+(speed<5?'N':currentGear())+'ª',w-23,b-8,14,'#fff2de','right');
 arcadeText('PNEUS '+Math.ceil(tireCondition)+'% · '+Math.round(chassis.temp)+'°C',pad,b-36,14,tireCondition<35?'#ff6950':tireTempColor());
 const damageLabel=playerDamage.front>.45&&playerDamage.rear>.45?'AEROFÓLIOS DANIFICADOS':playerDamage.front>.45?'ASA DIANTEIRA DANIFICADA':playerDamage.rear>.45?'ASA TRASEIRA DANIFICADA':'CARRO '+Math.ceil(health)+'%';arcadeText(damageLabel,pad,b-12,damageLabel.length>18?12:14,health<35||playerDamage.front>.45||playerDamage.rear>.45?'#ff975f':'#fff2de');
 arcadeText('COMB. '+Math.ceil(fuel)+'% · '+fuelText()+(rules.mix!=='normal'?' · '+MIX[rules.mix].label:''),pad,b-139,14,fuelColor());
 if(state==='running'&&!pitPhase){
  const meterW=Math.min(132,w*.34),draft=raceFeedback.draft,skid=raceFeedback.skid;
  ctx.fillStyle='#08172cbb';ctx.fillRect(pad-5,b-117,meterW+10,63);
  arcadeText(draft>.05?'VÁCUO ATIVO':'VÁCUO',pad,b-99,14,draft>.05?'#78ebff':'#c1d2e0');
  ctx.fillStyle='#334658';ctx.fillRect(pad,b-91,meterW,5);ctx.fillStyle='#78ebff';ctx.fillRect(pad,b-91,meterW*draft,5);
  arcadeText(skid>.25?'PNEUS: DESLIZANDO':'PNEUS: ADERÊNCIA',pad,b-64,12,skid>.25?'#ffbb55':'#d4e7db');
 }
 if(pitPhase==='service'){
  const panelW=Math.min(w-24,420),left=(w-panelW)/2,yy=t+222;
  ctx.fillStyle='#08172cdd';ctx.fillRect(left,yy,panelW,70);
  arcadeText(pitStage(pitTimer),w/2,yy+24,small?15:19,'#ffdf25','center');
  arcadeText(pitTimer.toFixed(1)+' s · PNEUS + COMB. '+Math.ceil(fuel)+'%',w/2,yy+46,13,'#fff2de','center');
  ctx.fillStyle='#334658';ctx.fillRect(left+12,yy+56,panelW-24,5);ctx.fillStyle='#6dffbb';ctx.fillRect(left+12,yy+56,(panelW-24)*(1-pitTimer/playerServiceTotal),5);
 }
 const flag=typeof raceFlag==='function'?raceFlag():null;
 if(flag?.name){const fw=Math.min(w-24,350),fy=t+153;ctx.fillStyle='#071326e8';ctx.fillRect((w-fw)/2,fy,fw,28);ctx.fillStyle=flag.color;ctx.fillRect((w-fw)/2+5,fy+6,22,16);if(flag.checker||flag.striped){for(let row=0;row<2;row++)for(let col=0;col<4;col++)if((row+col)%2===0){ctx.fillStyle=flag.striped?'#d22':'#111';ctx.fillRect((w-fw)/2+5+col*5.5,fy+6+row*8,5.5,8);}}arcadeText(flag.name,w/2+13,fy+19,small?12:14,flag.color,'center');}
 if(typeof raceControl!=='undefined'&&raceControl.gap&&elapsed<raceControl.gapUntil){ctx.fillStyle='#071326dd';ctx.fillRect(w/2-120,t+186,240,28);arcadeText(raceControl.gap,w/2,t+206,16,'#fff','center');}
 racecraftHUD(w,h,t,b,small);
 if(flash){ctx.fillStyle='#f3482438';ctx.fillRect(0,0,w,h);}
}

function arcadeText(value,x,y,size,color='#f9f4e7',align='left'){ctx.save();ctx.shadowColor='#0b152b';ctx.shadowBlur=0;ctx.shadowOffsetX=3;ctx.shadowOffsetY=3;ctx.font=`900 italic ${size}px Arial`;ctx.textAlign=align;ctx.fillStyle=color;ctx.fillText(value,x,y);ctx.restore();}
// A rotation of the world top view, never a reflection. Shared by path and markers.
function mapWorldPoint(p){return [p[2],p[0]];}
function drawArcadeMap(cx=847,cy=91,mapWidth=145,mapHeight=56){ctx.save();ctx.translate(cx,cy);ctx.fillStyle='#08172ccc';ctx.fillRect(-mapWidth/2-10,-mapHeight/2-9,mapWidth+20,mapHeight+18);const points=Array.from({length:129},(_,i)=>Oval3D.point(i/128*LENGTH));const xs=points.map(p=>p[2]),ys=points.map(p=>p[0]),minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys),scale=Math.min(mapWidth/(maxX-minX),mapHeight/(maxY-minY));const xy=p=>{const q=mapWorldPoint(p);return [(q[0]-(minX+maxX)/2)*scale,(q[1]-(minY+maxY)/2)*scale];};ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(...xy(p)):ctx.moveTo(...xy(p)));ctx.strokeStyle='#22324baa';ctx.lineWidth=10;ctx.stroke();ctx.strokeStyle='#edeaf4';ctx.lineWidth=2;ctx.stroke();if(pace.active){const p=xy(Oval3D.point(pace.d));circle(p[0],p[1],3.5,'#fff');}for(const c of [...cars.filter(c=>!c.removed),{d:distance,player:true}]){const p=xy(Oval3D.point(c.d));if(c.player){const ahead=xy(Oval3D.point(c.d+8)),angle=Math.atan2(ahead[1]-p[1],ahead[0]-p[0]);ctx.save();ctx.translate(...p);ctx.rotate(angle);ctx.beginPath();ctx.moveTo(7,0);ctx.lineTo(-4,-4);ctx.lineTo(-2,0);ctx.lineTo(-4,4);ctx.closePath();ctx.fillStyle='#ffda28';ctx.strokeStyle='#071326';ctx.lineWidth=2;ctx.stroke();ctx.fill();ctx.restore();}else circle(p[0],p[1],2,c.color);}ctx.restore();}
function drawArcadeSpeed(){const cx=786,cy=582,r=118;ctx.save();ctx.lineWidth=16;ctx.strokeStyle='#151e3299';ctx.beginPath();ctx.arc(cx,cy,r,Math.PI*1.06,Math.PI*1.88);ctx.stroke();ctx.strokeStyle=speed>310?'#dded2c':'#27e52a';ctx.beginPath();ctx.arc(cx,cy,r,Math.PI*1.06,Math.PI*(1.06+.82*speed/MAX));ctx.stroke();ctx.lineWidth=2;ctx.strokeStyle='#edf4e9';ctx.beginPath();ctx.arc(cx,cy,r+11,Math.PI*1.06,Math.PI*1.88);ctx.stroke();for(let i=0;i<15;i++){const a=Math.PI*(1.06+.82*i/14);line(cx+Math.cos(a)*(r+7),cy+Math.sin(a)*(r+7),cx+Math.cos(a)*(r+16),cy+Math.sin(a)*(r+16),'#edf4e9',2);}
 arcadeText(Math.round(speed),823,560,55,'#ffdf25','right');arcadeText('km/h',828,558,19,'#ffdf25');arcadeText(speed<5?'N':currentGear(),932,563,65,'#ff3831','right');
 for(let i=0;i<6;i++){rect(710+i*34,580,31,8,i<Math.ceil(speed/58)?'#f7f3e5':'#6d7482');text(i+1,725+i*34,578,10,'#edf3ea','center');}ctx.restore();}
function graphicsUnavailable(error){
 if(!engineFailed)console.error("Falha no renderizador 3D:",error);
 engineFailed=true;
 clearControls();
 if(state==='running'||state==='countdown')pause();
 if(state==='replay'&&typeof exitReplay==='function')exitReplay();
 $('world').style.display='none';
 ctx.clearRect(0,0,viewport.width,viewport.height);
 if(document.getElementById('graphics-error'))return;
 const panel=document.createElement('section');panel.id='graphics-error';panel.setAttribute('role','alertdialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-labelledby','graphics-error-title');
 panel.style.cssText='position:fixed;inset:0;z-index:10000;background:#08111ff5;display:grid;place-content:center;padding:28px;text-align:center;color:#fff;font:16px system-ui';
 panel.innerHTML='<h2 id="graphics-error-title">Não foi possível iniciar o 3D</h2><p>Recarregue o jogo para tentar novamente.<br>Se continuar, abra em um navegador com suporte a WebGL.</p><button type="button">RECARREGAR JOGO</button>';
 panel.querySelector('button').onclick=()=>location.reload();document.body.appendChild(panel);panel.querySelector('button').focus();
 console.warn('3D indisponível:',error?.message||'Contexto gráfico perdido');
}
function render(){fitViewport();if(engineFailed)return;
 if(!racingEngine){try{racingEngine=Oval3D.create($('world'));if(!racingEngine)throw Error('WebGL indisponível');}catch(error){graphicsUnavailable(error);return;}}
 if(typeof introFilm!=="undefined"&&introFilm){try{if(drawIntroFilm())return;}catch(e){console.warn("Abertura",e);endIntroFilm();}}
 if(typeof finishFilm!=="undefined"&&finishFilm){try{if(drawFinishFilm())return;}catch(e){console.warn("Cerimônia",e);endFinishFilm();}}
 try{racingEngine.render(distance,x,speed,steer,state==='ready'?'chase':camera,cars,playerColor,playerMotion.yaw,elapsed,pitPhase==='service'?(typeof pitAnimationTime==='function'?pitAnimationTime():Math.max(0,PIT_SECONDS-pitTimer)):-1,playerDamage,bodyDebris,racecraftExtras());}catch(error){graphicsUnavailable(error);return;}ctx.clearRect(0,0,viewport.width,viewport.height);
 if(camera==='cockpit'&&pitPhase!=='service'&&state!=='ready'){ctx.save();const scale=Math.min(viewport.width/W,viewport.height/430);const lift=viewport.height>viewport.width?Math.min(150,viewport.height*.17):0;ctx.translate((viewport.width-W*scale)/2,viewport.height-H*scale-lift);ctx.scale(scale,scale);cockpit();ctx.restore();cockpitMirrors();}
 responsiveHUD();
}
