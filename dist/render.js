let roadPoints=[];
function prepareRoad(){roadPoints=[];let lateral=0,heading=0;for(let z=0;z<=3200;z+=20){const sc=170/(z+170);heading+=curve(distance+z)*.00055*20;lateral+=heading*20;roadPoints.push({y:(camera==='sky'?95:214)+(camera==='sky'?620:440)*sc,w:(camera==='sky'?390:680)*sc,c:480-x*(camera==='sky'?270:680)*sc+lateral*sc*1.75,scale:sc});}}
function project(z){z=Math.max(0,Math.min(3180,z));const i=Math.floor(z/20),t=z/20-i,a=roadPoints[i],b=roadPoints[i+1];return {y:a.y+(b.y-a.y)*t,w:a.w+(b.w-a.w)*t,c:a.c+(b.c-a.c)*t,scale:a.scale+(b.scale-a.scale)*t};}
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h));}
function line(x,y,xx,yy,c,width=2){ctx.strokeStyle=c;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(xx,yy);ctx.stroke();}
function text(t,x,y,size=18,c='#e9e9df',align='left'){ctx.fillStyle=c;ctx.font=`bold ${size}px monospace`;ctx.textAlign=align;ctx.fillText(t,x,y);}
function circle(x,y,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();}
function drawCarAt(cx,cy,s,color,top=false,damage={}){const w=104*s,h=(top?135:58)*s;
 rect(cx-w*.62,cy-h*.6,w*1.24,h*.67,'#242124');
 for(const side of [-1,1]){rect(cx+side*w*.48-w*.16,cy-h*.57,w*.29,h*.6,'#101016');rect(cx+side*w*.48-w*.12,cy-h*.55,w*.035,h*.54,'#62616a');if(top)rect(cx+side*w*.4-w*.11,cy-h*1.14,w*.23,h*.29,'#16161c');}
 polygon([[cx-w*.32,cy],[cx-w*.23,cy-h*.75],[cx-w*.08,cy-h*1.2],[cx+w*.08,cy-h*1.2],[cx+w*.23,cy-h*.75],[cx+w*.32,cy]],color);
 if((damage.rear||0)<1){rect(cx-w*.55,cy-h*.2,w*1.1,h*.14,damage.rear>.3?'#35404a':color);rect(cx-w*.5,cy-h*.23,w,h*.04,'#eee6d7');}rect(cx-w*.11,cy-h*.83,w*.22,h*.3,'#252338');circle(cx,cy-h*.84,w*.08,'#eee5bc');
 if(damage.left>.2)rect(cx-w*.25,cy-h*.65,w*.12,h*.35,'#26313a');if(damage.right>.2)rect(cx+w*.13,cy-h*.65,w*.12,h*.35,'#26313a');if(top){if((damage.front||0)<1)rect(cx-w*.37,cy-h*1.09,w*.74,h*.07,damage.front>.3?'#35404a':color);line(cx,cy-h*.64,cx,cy-h*.26,'#efe9d3',2*s);}else{rect(cx-w*.2,cy-h*.4,w*.4,h*.3,'#25202b');rect(cx-w*.09,cy-h*.32,w*.18,h*.13,'#92909b');}}
function drawCar(c,z){const p=project(z);ctx.save();ctx.translate(p.c+c.x*p.w,p.y);ctx.rotate(c.motion?.yaw||0);drawCarAt(0,0,p.scale*(camera==='sky'?1:1.15),c.color,camera==='sky',c.bodyDamage);ctx.restore();}
function scenery(){rect(0,0,960,600,camera==='sky'?'#17794e':'#63bfdc');if(camera==='sky')return;
 // Nuvens pixeladas, horizonte e arquibancada distante.
 for(let n=0;n<4;n++){let cx=((n*297+120-distance*.018)%1250+1250)%1250-80;let y=100+(n%2)*44;rect(cx,y,64,8,'#eae5ef');rect(cx+11,y-7,42,8,'#f4eff5');rect(cx+25,y-13,17,8,'#f4eff5');rect(cx+6,y+8,45,3,'#b0aec3');}
 rect(0,211,960,15,'#a4a097');for(let i=0;i<420;i++){let px=(i*73)%960,py=215+(i*31)%12;rect(px,py,3,3,['#f8d954','#eceae2','#d44b3d','#315aad','#1c713f'][i%5]);}
}
function track(){const arch=OvalTracks.architecture(selectedTrack);for(let i=159;i>0;i--){const a=roadPoints[i-1],b=roadPoints[i],z=(i-1)*20,phase=Math.floor((distance+z)/30)%2;
 polygon([[0,a.y],[960,a.y],[960,b.y],[0,b.y]],'#198250');
 polygon([[a.c-a.w*1.05,a.y],[a.c+a.w*1.11,a.y],[b.c+b.w*1.11,b.y],[b.c-b.w*1.05,b.y]],'#dddcd3');
 polygon([[a.c-a.w,a.y],[a.c+a.w,a.y],[b.c+b.w,b.y],[b.c-b.w,b.y]],phase?'#a69a9a':'#a49898');
 // Linha amarela interna e área de escape.
 polygon([[a.c-a.w*.99,a.y],[a.c-a.w*.975,a.y],[b.c-b.w*.975,b.y],[b.c-b.w*.99,b.y]],'#f4d451');
 polygon([[a.c-a.w*1.27,a.y],[a.c-a.w*1.07,a.y],[b.c-b.w*1.07,b.y],[b.c-b.w*1.27,b.y]],'#6c8572');
 const physical=trackPosition(distance+z);if(physical>=pitLayout().paveStart&&physical<pitLayout().paveEnd){polygon([[a.c-a.w*2.5,a.y],[a.c-a.w*1.28,a.y],[b.c-b.w*1.28,b.y],[b.c-b.w*2.5,b.y]],'#727c87');line(a.c-a.w*1.78,a.y,b.c-b.w*1.78,b.y,'#f1f0dd',Math.max(1,a.scale*2));}
 if(physical>=pitLayout().player-30&&physical<pitLayout().merge-10&&physical%arch.garageStep<20){const left=a.c-a.w*2.9,h=arch.garageHeight*7*a.scale;rect(left,a.y-h,Math.max(2,55*a.scale),h,arch.wall);rect(left-3*a.scale,a.y-h-4*a.scale,Math.max(2,61*a.scale),4*a.scale,arch.roof);}
 const ax=a.c+a.w*1.12,bx=b.c+b.w*1.12;
 // Grandstand fora do oval, com público fixo no mundo e paralaxe.
 if(OvalTracks.hasStand(physical,selectedTrack)){const height=arch.rows*arch.rise*14,width=arch.rows*arch.depth*5;polygon([[ax,a.y],[ax+width*a.scale,a.y-height*a.scale],[bx+width*b.scale,b.y-height*b.scale],[bx,b.y]],arch.seats[0]);if(arch.roofed)polygon([[ax,a.y-height*a.scale],[ax+width*a.scale,a.y-(height+10)*a.scale],[bx+width*b.scale,b.y-(height+10)*b.scale],[bx,b.y-height*b.scale]],arch.roof);
 if(i%2===0){for(let row=0;row<Math.min(8,arch.rows);row++){const sc=a.scale;for(let col=0;col<8;col++){const px=ax+(row*43+col*18)*sc,py=a.y-(row*25+14)*sc;const seed=(Math.floor((distance+z)/40)*19+row*31+col*7);rect(px,py,Math.max(2,5*sc),Math.max(2,8*sc),['#ffcb27','#edeee2','#e74335','#3157b7','#ecebdc','#168052'][((seed%6)+6)%6]);}}}
 }
 polygon([[ax,a.y],[bx,b.y],[bx,b.y-29*b.scale],[ax,a.y-29*a.scale]],phase?'#e7e5dc':'#d9d5d2');
 if(Math.floor((distance+z)/20)%5===0){line(ax,a.y-28*a.scale,ax,a.y-95*a.scale,'#373945',Math.max(1,3*a.scale));line(ax,a.y-95*a.scale,ax+25*a.scale,a.y-107*a.scale,'#373945',Math.max(1,3*a.scale));}
 const pos=(distance+z)%LENGTH;if(pos<20){for(let j=0;j<24;j++)polygon([[a.c-a.w+j*a.w/12,a.y],[a.c-a.w+(j+1)*a.w/12,a.y],[b.c-b.w+(j+1)*b.w/12,b.y],[b.c-b.w+j*b.w/12,b.y]],j%2?'#f4eee3':'#4a444a');}
 }
 cars.filter(c=>!c.removed).map(c=>({c,z:((c.d-distance)%LENGTH+LENGTH)%LENGTH})).filter(o=>o.z>3&&o.z<3000).sort((a,b)=>b.z-a.z).forEach(o=>drawCar(o.c,o.z));
}
function dial(cx,cy,r,label,value,max,step,unit){circle(cx,cy,r+7,'#12131c');circle(cx,cy,r+4,'#a7b1bb');circle(cx,cy,r,'#363b49');circle(cx,cy,r-4,'#080b12');
 for(let n=0;n<=max;n+=step/5){const a=Math.PI*.75+n/max*Math.PI*1.5,major=Math.abs(n/step-Math.round(n/step))<.01;const rr=r-(major?13:8);line(cx+Math.cos(a)*(r-5),cy+Math.sin(a)*(r-5),cx+Math.cos(a)*rr,cy+Math.sin(a)*rr,n>max*.86?'#f16551':'#e3e2dd',major?3:1);if(major){text(String(Math.round(n)),cx+Math.cos(a)*(r-25),cy+Math.sin(a)*(r-25)+5,r>80?17:14,'#e8e7de','center');}}
 text(label,cx,cy-12,r>80?19:16,'#dddde0','center');text(unit,cx,cy+15,14,'#c9c9d2','center');const a=Math.PI*.75+Math.min(1,value/max)*Math.PI*1.5;line(cx-Math.cos(a)*13,cy-Math.sin(a)*13,cx+Math.cos(a)*(r-19),cy+Math.sin(a)*(r-19),'#f0f0dc',4);circle(cx,cy,7,'#b9bcc3');circle(cx,cy,3,'#464959');}
function mirror(mx,side){rect(mx-5,412,130,60,'#1c202e');rect(mx-2,415,124,53,'#798499');rect(mx+2,418,116,21,'#69bada');rect(mx+2,439,116,23,'#a79999');line(mx+4,460,mx+45,439,'#e4e4de',2);line(mx+114,460,mx+70,439,'#e4e4de',2);
 ctx.save();ctx.beginPath();ctx.rect(mx+2,418,116,45);ctx.clip();cars.filter(c=>!c.removed).map(c=>({c,behind:((distance-c.d)%LENGTH+LENGTH)%LENGTH})).filter(o=>o.behind>0&&o.behind<300&&(side<0?o.c.x<x+.3:o.c.x>x-.3)).sort((a,b)=>b.behind-a.behind).forEach(o=>{const sc=22/(o.behind+40);drawCarAt(mx+60-(o.c.x-x)*44,443+18*sc,sc*.68,o.c.color);});ctx.restore();rect(mx+10,466,15,36,'#414965');}
// 2D fallback (no WebGL): flat cockpit drawing kept as it was.
function cockpitClassic(){
 const wheels=racingEngine?.getSuspension?.().wheels;
 for(const side of [-1,1]){const tx=480+side*396,offset=(wheels?.[side<0?0:1]||0)*85;ctx.save();ctx.translate(tx,431-offset);ctx.rotate(steer*.05);polygon([[-74,86],[-68,-21],[-42,-50],[30,-57],[61,-36],[75,86]],'#12151e');for(let j=0;j<6;j++)line(-54+j*21,-24,-46+j*20,65,j%2?'#424958':'#262c3b',7);line(-47,-38,34,-43,'#8896a5',4);ctx.restore();line(480+side*190,491,tx,450-offset,'#afb4bf',8);line(480+side*210,507,tx,475-offset,'#353c50',12);}
 polygon([[0,555],[120,497],[270,449],[480,428],[690,449],[840,497],[960,555],[960,600],[0,600]],'#111923');
 line(270,449,480,428,playerColor,4);line(480,428,690,449,playerColor,4);
 mirror(8,-1);mirror(832,1);
 const box=(x,y,w,h,r,color)=>{ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.quadraticCurveTo(x+w,y,x+w,y+r);ctx.lineTo(x+w,y+h-r);ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);ctx.lineTo(x+r,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-r);ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.fill();};
 const label=(v,x,y,size,color='#eef7ff',align='left')=>{ctx.fillStyle=color;ctx.font='600 '+size+'px system-ui, Arial, sans-serif';ctx.textAlign=align;ctx.fillText(v,x,y);};
 box(264,444,432,151,20,playerColor);box(267,447,426,145,18,'#273442');box(278,458,404,123,12,'#080f18');
 const gear=speed<5?'N':currentGear(),rev=manualRpm()!=null?manualRpm()*12000:speed<5?1100:(5.8+(speed%58)/58*5.4)*1000,lit=Math.max(0,Math.min(16,Math.round(rev/12000*16)));
 for(let i=0;i<16;i++)box(290+i*24,465,18,5,2,i<lit?(i<9?'#59e2b0':i<13?'#fbd858':'#ff635e'):'#233443');
 label('COMBUSTÍVEL',292,492,10,'#8eabbf');label(Math.round(fuel)+'%',292,518,23);box(292,527,94,4,2,'#233443');box(292,527,94*Math.max(0,fuel)/100,4,2,'#5bdab0');
 label('MARCHA',433,491,10,'#8eabbf','center');label(gear,433,538,45,'#f2f8ff','center');
 label(String(Math.round(speed)).padStart(3,'0'),654,530,48,'#f2f8ff','right');label('km/h',654,543,10,'#8eabbf','right');
 const axles=playerAxles();label('D '+Math.round(axles.front.temp)+'° · '+Math.round(axles.front.condition)+'%',292,568,12,axles.front.temp>115?'#ff976d':'#8bd9ef');label('T '+Math.round(axles.rear.temp)+'° · '+Math.round(axles.rear.condition)+'%',445,568,12,axles.rear.temp>115?'#ff976d':'#8bd9ef');
 if(pitLimiter||pitPhase){box(590,548,76,26,7,'#153d35');label('LIM '+PIT_LIMIT,628,566,13,'#78efb8','center');}else if(p2p.active>0){label('P2P ATIVO',666,566,12,'#ffd56b','right');}
}
function miniMap(){rect(20,515,155,65,'#000000');ctx.strokeStyle='#747988';ctx.lineWidth=8;ctx.beginPath();ctx.ellipse(95,548,57,21,0,0,Math.PI*2);ctx.stroke();for(const c of [...cars,{d:distance,player:true}]){let a=c.d/LENGTH*Math.PI*2-Math.PI/2;circle(95+57*Math.cos(a),548+21*Math.sin(a),c.player?4:2,c.player?'#f7cd32':'#efeee8');}}
function renderClassic(){prepareRoad();scenery();track();if(camera==='cockpit')cockpitClassic();else{ctx.save();ctx.translate(480,420);ctx.rotate(playerMotion.yaw);drawCarAt(0,52,1.12,playerColor,true,playerDamage);ctx.restore();rect(0,505,960,95,'#080a11');for(let i=0;i<24;i++)rect(i*40,505,20,13,'#626879');text('PUSH TO PASS',206,556,32,'#fbd22e');text('SKY CAM',935,545,23,'#eeeeea','right');text(Math.round(speed)+' KM/H  '+(Math.ceil(health))+'% CARRO',935,578,18,'#b4bbc9','right');miniMap();}
 rect(0,0,960,69,'#050508');text(sessionType==='qualifying'?'QUALI':'RACE',18,27,20,'#ed5345');text('PUSH TO PASS',18,53,16,'#c6ccd2');text('VOLTA',176,25,17,'#f2cd32');text(Math.min(lap,lapLimit())+' / '+lapLimit(),277,25,20);text('ÚLTIMA',176,52,17,'#f2cd32');text(format(lastLap),277,52,20);text('TEMPO',423,25,17,'#f2cd32');text(format(elapsed),522,25,20);text('MELHOR',423,52,17,'#f2cd32');text(format(best),522,52,20);text('POS',737,25,17,'#f2cd32');text((1+cars.filter(c=>c.d>distance).length)+' / '+GRID_SIZE,940,25,20,'#eee','right');text('CARRO',737,52,17,'#f2cd32');text(Math.ceil(health)+'%',940,52,20,health<35?'#ef5440':'#eee','right');
 if(flash){ctx.fillStyle='#ef4f303d';ctx.fillRect(0,69,W,H-69);}
}
// v112 onboard view: the 3D car is drawn from the driver's helmet; this adds the steering wheel with its
// digital display and paints the rear view inside the car's real mirror glass.
function cockpit(){
 const rr=(x,y,w,h,r)=>{ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();};
 const label=(v,x,y,size,color='#eef7ff',align='left',weight=700)=>{ctx.fillStyle=color;ctx.font=weight+' '+size+'px system-ui, Arial, sans-serif';ctx.textAlign=align;ctx.fillText(v,x,y);};
 const gear=speed<5?'N':String(currentGear()),rev=manualRpm()!=null?manualRpm()*12000:speed<5?1100:(5.8+(speed%58)/58*5.4)*1000,lit=Math.max(0,Math.min(15,Math.round(rev/12000*15)));
 ctx.save();ctx.translate(480,612);ctx.rotate(Math.max(-1,Math.min(1,steer))*.62);
 // Rubber grips with the driver's gloves.
 for(const s of [-1,1]){ctx.save();ctx.translate(s*152,-60);ctx.rotate(s*.1);
  rr(-27,-66,54,136,24);ctx.fillStyle='#13161c';ctx.fill();ctx.lineWidth=2;ctx.strokeStyle='#2b313b';ctx.stroke();
  ctx.strokeStyle='#1f242c';ctx.lineWidth=2;for(let k=-52;k<=56;k+=9){ctx.beginPath();ctx.moveTo(-20,k);ctx.lineTo(20,k);ctx.stroke();}
  rr(-31,-30,62,66,24);const gl=ctx.createLinearGradient(-31,0,31,0);gl.addColorStop(0,'#1a1f28');gl.addColorStop(.5,'#2c3442');gl.addColorStop(1,'#1a1f28');ctx.fillStyle=gl;ctx.fill();
  ctx.fillStyle='#ff8b08';ctx.fillRect(-31,-3,62,6);rr(s<0?14:-40,-24,26,46,11);ctx.fillStyle='#262d39';ctx.fill();ctx.restore();}
 // Carbon body of the wheel.
 ctx.beginPath();ctx.moveTo(-148,-122);ctx.lineTo(148,-122);ctx.quadraticCurveTo(170,-122,168,-98);ctx.lineTo(150,14);ctx.lineTo(-150,14);ctx.lineTo(-168,-98);ctx.quadraticCurveTo(-170,-122,-148,-122);ctx.closePath();
 const body=ctx.createLinearGradient(0,-122,0,14);body.addColorStop(0,'#2a303a');body.addColorStop(1,'#10141a');ctx.fillStyle=body;ctx.fill();ctx.lineWidth=2;ctx.strokeStyle='#3d4553';ctx.stroke();
 ctx.save();ctx.clip();ctx.globalAlpha=.07;ctx.strokeStyle='#ffffff';ctx.lineWidth=1;for(let k=-300;k<300;k+=7){ctx.beginPath();ctx.moveTo(k,-122);ctx.lineTo(k+136,14);ctx.stroke();}ctx.restore();
 // Shift lights.
 for(let i=0;i<15;i++){const col=i<6?'#3df29a':i<11?'#ffd23a':i<14?'#ff4d4d':'#4da3ff',on=i<lit;ctx.beginPath();ctx.arc(-112+i*16,-108,5,0,Math.PI*2);ctx.fillStyle=on?col:'#1b2129';if(on){ctx.shadowColor=col;ctx.shadowBlur=9;}ctx.fill();ctx.shadowBlur=0;}
 // Digital display.
 rr(-94,-94,188,86,8);ctx.fillStyle='#03060b';ctx.fill();ctx.lineWidth=1.5;ctx.strokeStyle='#ff8b0866';ctx.stroke();
 label(gear,0,-30,54,'#f4f1e8','center',900);
 label(String(Math.round(speed)),-84,-56,26,'#f4f1e8','left',800);label('KM/H',-84,-40,9,'#7f93ad');
 label(Math.max(0,Math.round(fuel))+'%',84,-56,22,fuel<15?'#ff8a5b':'#f4f1e8','right',800);label('COMB.',84,-40,9,'#7f93ad','right');
 const ax=playerAxles();label('D '+Math.round(ax.front.temp)+'°',-84,-18,11,ax.front.temp>115?'#ff976d':'#8bd9ef');label('T '+Math.round(ax.rear.temp)+'°',84,-18,11,ax.rear.temp>115?'#ff976d':'#8bd9ef','right');
 if(pitLimiter||pitPhase){rr(-34,-90,68,16,4);ctx.fillStyle='#153d35';ctx.fill();label('LIM '+PIT_LIMIT,0,-78,10,'#78efb8','center',800);}
 else if(p2p.active>0){rr(-34,-90,68,16,4);ctx.fillStyle='#3b2470';ctx.fill();label('P2P '+p2p.active.toFixed(1),0,-78,10,'#e2d0ff','center',800);}
 // Buttons and rotaries.
 const btn=(x,y,c)=>{ctx.beginPath();ctx.arc(x,y,8,0,Math.PI*2);ctx.fillStyle=c;ctx.fill();ctx.lineWidth=2;ctx.strokeStyle='#0009';ctx.stroke();};
 btn(-120,-66,'#ff8b08');btn(-120,-40,'#2e6fd8');btn(120,-66,'#2fbf71');btn(120,-40,'#e8443a');
 for(const s of [-1,1]){ctx.beginPath();ctx.arc(s*58,-2,11,0,Math.PI*2);ctx.fillStyle='#1d232c';ctx.fill();ctx.strokeStyle='#596273';ctx.lineWidth=2;ctx.stroke();ctx.beginPath();ctx.moveTo(s*58,-2);ctx.lineTo(s*58+s*6,-10);ctx.strokeStyle='#ffae40';ctx.stroke();}
 ctx.restore();
}
function cockpitMirrors(){
 const quads=racingEngine?.getCockpitMirrors?.();if(!quads?.length)return;const W2=viewport.width,H2=viewport.height,night=typeof Oval3D!=='undefined'&&$('time-of-day')?.value==='night';
 for(const q of quads){const P=k=>[q[k][0]*W2,q[k][1]*H2],TL=P('tl'),TR=P('tr'),BR=P('br'),BL=P('bl'),side=q.left?-1:1;
  ctx.save();ctx.beginPath();ctx.moveTo(...TL);ctx.lineTo(...TR);ctx.lineTo(...BR);ctx.lineTo(...BL);ctx.closePath();ctx.clip();
  ctx.transform((TR[0]-TL[0])/120,(TR[1]-TL[1])/120,(BL[0]-TL[0])/46,(BL[1]-TL[1])/46,TL[0],TL[1]);
  const sky=ctx.createLinearGradient(0,0,0,22);sky.addColorStop(0,night?'#0b1426':'#5f8fbd');sky.addColorStop(1,night?'#1c2a44':'#a9c4dc');ctx.fillStyle=sky;ctx.fillRect(0,0,120,22);
  ctx.fillStyle=night?'#1a1e25':'#3d434c';ctx.fillRect(0,22,120,24);ctx.strokeStyle='#e9e6dc';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(60-side*58,46);ctx.lineTo(60-side*10,22);ctx.stroke();
  cars.filter(c=>!c.removed).map(c=>({c,behind:((distance-c.d)%LENGTH+LENGTH)%LENGTH})).filter(o=>o.behind>0&&o.behind<300&&(side<0?o.c.x<x+.3:o.c.x>x-.3)).sort((a,b)=>b.behind-a.behind).forEach(o=>{const sc=22/(o.behind+40);drawCarAt(60-(o.c.x-x)*44,25+18*sc,sc*.68,o.c.color);});
  const sheen=ctx.createLinearGradient(0,0,120,46);sheen.addColorStop(0,'#ffffff26');sheen.addColorStop(.45,'#ffffff00');ctx.fillStyle=sheen;ctx.fillRect(0,0,120,46);
  ctx.restore();ctx.beginPath();ctx.moveTo(...TL);ctx.lineTo(...TR);ctx.lineTo(...BR);ctx.lineTo(...BL);ctx.closePath();ctx.lineWidth=2;ctx.strokeStyle='#07090d';ctx.stroke();}
}
