'use strict';
window.referenceStudio=true;window.referencePrototype=true;
function selectedCarLayout(){return {base:'#e5e9e6',pod:'#123c69',nose:'#e5e9e6',wing:'#123c69',accent:'#d93636'};}
const canvas=document.getElementById('studio');let engine,angle=.7,height=2.5,radius=7.1,view='front',orbit=false,stamp=0,frames=0,measureStart=0,frameTimes=[];
function fit(){const scale=Math.min(devicePixelRatio||1,1.5);canvas.width=Math.round(innerWidth*scale);canvas.height=Math.round(innerHeight*scale);}
function fail(error){console.error(error);document.getElementById('error').hidden=false;document.getElementById('error').style.display='grid';}
try{Oval3D.setTrack('indianapolis');Oval3D.setAtmosphere('day',false);fit();engine=Oval3D.create(canvas);if(!engine)throw Error('WebGL indisponível');}catch(e){fail(e)}
function selectModel(value){window.referencePrototype=value;document.getElementById('new').setAttribute('aria-pressed',String(value));document.getElementById('old').setAttribute('aria-pressed',String(!value));document.getElementById('model-title').textContent=value?'R01 · novo protótipo':'Modelo atual · versão 60';frameTimes=[];}
document.getElementById('new').onclick=()=>selectModel(true);document.getElementById('old').onclick=()=>selectModel(false);
for(const b of document.querySelectorAll('[data-view]'))b.onclick=()=>{view=b.dataset.view;angle=view==='front'?.7:view==='rear'?2.5:Math.PI;radius=view==='race'?9:7.1;height=view==='race'?3.9:2.5;for(const t of document.querySelectorAll('[data-view]'))t.setAttribute('aria-pressed',String(t===b));};
document.getElementById('orbit').onclick=()=>{orbit=!orbit;document.getElementById('orbit').setAttribute('aria-pressed',String(orbit));};
document.getElementById('light').onchange=e=>Oval3D.setAtmosphere(e.target.value,false);
addEventListener('resize',fit);addEventListener('visibilitychange',()=>{stamp=0;frameTimes=[];});let drag=null;
canvas.onpointerdown=e=>{drag={x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);};canvas.onpointermove=e=>{if(!drag)return;angle+=(e.clientX-drag.x)*.009;height=Math.max(.7,Math.min(5,height+(e.clientY-drag.y)*.014));drag={x:e.clientX,y:e.clientY};};canvas.onpointerup=canvas.onpointercancel=()=>drag=null;canvas.onwheel=e=>{e.preventDefault();radius=Math.max(4.8,Math.min(12,radius+e.deltaY*.004));};
function draw(ts){if(!engine)return;const raw=stamp?(ts-stamp)/1000:0,dt=Math.min(.08,raw);stamp=ts;if(orbit&&!drag)angle+=dt*.23;
 const d=180-OvalTracks.definitions.indianapolis.start,lane=-2.12,p=Oval3D.point(d,lane*14),wide=innerWidth/innerHeight,r=radius*(wide<1?1.3:1),f=Math.cos(angle)*r,right=Math.sin(angle)*r;
 const eye=[p[0]+p[3]*f+p[4]*right,p[1]+height,p[2]+p[4]*f-p[3]*right],aim=[p[0],p[1]+.65,p[2]];
 const extras={quality:document.getElementById('quality').value,view:{eye,aim,fov:wide<1?48:40},vignette:.12};
 if(view==='race'&&!orbit&&!drag)delete extras.view;
 extras.playerLivery={...selectedCarLayout(),number:1,helmet:'#e5e9e6',sponsor:3};
 try{engine.render(d,lane,0,0,'chase',[],'#e5e9e6',0,ts/1000,-1,null,[],extras);}catch(e){fail(e);return;}
 if(raw>0){frameTimes.push(raw*1000);if(frameTimes.length>120)frameTimes.shift();}frames++;if(ts-measureStart>1000){const mean=frameTimes.reduce((a,b)=>a+b,0)/Math.max(1,frameTimes.length);document.getElementById('performance').textContent=Math.round(frames*1000/(ts-measureStart))+' FPS · '+mean.toFixed(1)+' ms';measureStart=ts;frames=0;}requestAnimationFrame(draw);
}
requestAnimationFrame(draw);
