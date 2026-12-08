'use strict';
// SERRA DO MAR scenery: terrain under the climb, sea, beach, trees, village and lookout. Original, fictional place.
const SERRA_CELL=14;
// Ground height at (x,z) from road samples [x,y,z,halfWidth]: inside the loop the mountain rises above the
// high road, outside it falls away; always below the asphalt wherever a grid triangle could reach it.
function serraHeight(x,z,road){
 let h=0,cap=Infinity,near=Infinity,rise=0,inside=false;
 for(let i=0,j=road.length-1;i<road.length;j=i++){
  const [rx,ry,rz,half,drop=1.2]=road[i],[qx,,qz]=road[j];
  if(rz>z!==qz>z&&x<(qx-rx)*(z-rz)/(qz-rz)+rx)inside=!inside;
  const gap=Math.hypot(x-rx,z-rz),under=ry-drop,reach=half+SERRA_CELL+6;
  if(gap<reach)cap=Math.min(cap,under);
  h=Math.max(h,under-Math.max(0,gap-reach)*.55);
  if(gap-reach<near){near=gap-reach;rise=under+Math.min(34,Math.max(0,near)*.6)*Math.max(0,Math.min(1,ry/15));}
 }
 return Math.max(0,Math.min(inside?Math.max(h,rise):h,cap));
}
function buildSerraMar({m,trackPoint,alignedBox,band,sign,foliage,TOTAL}){
 const def=OvalTracks.definitions.serramar,within=(d,[a,b])=>d>=a&&d<b;
 const road=[];for(let d=0;d<TOTAL;d+=8){const p=trackPoint(d);road.push([p[0],p[1],p[2],OvalTracks.boundary(d),within(d,def.bridge)?24:1.2]);}
 const tagged=(type,fn)=>{const begin=m.data.length/9;fn();(m.materials??=[]).push({begin,end:m.data.length/9,type});};
 const clear=(x,z,r)=>road.every(([rx,,rz,half])=>Math.hypot(x-rx,z-rz)>half+r);
 const xs=road.map(p=>p[0]),zs=road.map(p=>p[2]),x0=Math.min(...xs)-260,x1=Math.max(...xs)+60,z0=Math.min(...zs)-260,z1=Math.max(...zs)+260;
 const nx=Math.ceil((x1-x0)/SERRA_CELL),nz=Math.ceil((z1-z0)/SERRA_CELL),H=[];
 for(let i=0;i<=nx;i++){H.push([]);for(let j=0;j<=nz;j++)H[i].push(serraHeight(x0+i*SERRA_CELL,z0+j*SERRA_CELL,road));}
 tagged(1.6,()=>{for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
  const q=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]].map(([a,b])=>[x0+a*SERRA_CELL,H[a][b]-.14,z0+b*SERRA_CELL]),top=Math.max(...q.map(v=>v[1]));
  if(top<.2)continue;
  const tones=top<14?['#5c8a46','#639049']:top<48?['#4b7a3d','#528241']:['#78805f','#848468'];
  m.quad(...q,tones[(i*7+j*3)%2]);
 }});
 // Retaining face from each road edge down into the terrain, so the climb never floats.
 for(let d=0;d<TOTAL;d+=8){const dd=Math.min(TOTAL,d+8);for(const side of [-1,1]){
  const a=trackPoint(d,side*OvalTracks.boundary(d)),b=trackPoint(dd,side*OvalTracks.boundary(dd));
  if(a[1]<.3&&b[1]<.3||within(d,def.bridge))continue;
  const foot=p=>Math.max(-.1,Math.min(p[1]-9,serraHeight(p[0],p[2],road)-1));
  m.quad([a[0],foot(a),a[2]],[b[0],foot(b),b[2]],[b[0],b[1],b[2]],[a[0],a[1],a[2]],'#8b7a62');
 }}
 // Beach and sea lie outside the main straight (+x side).
 const shore=Math.max(...xs)+28,far=shore+3200,za=z0-1500,zb=z1+1500;
 tagged(1.4,()=>m.quad([shore-14,-.07,za],[shore+20,-.07,za],[shore+20,-.07,zb],[shore-14,-.07,zb],'#dcc88f'));
 tagged(14,()=>m.quad([shore+20,-.05,za],[far,-.05,za],[far,-.05,zb],[shore+20,-.05,zb],'#1f7f96'));
 m.box(shore+20,-.04,(za+zb)/2,2.4,.05,zb-za,'#eef6f2');
 for(let i=0,z=z0;z<z1;z+=190,i++){ // beach umbrellas and boats
  const ux=shore+6+(i%3)*5;if(clear(ux,z,8)){m.box(ux,0,z,.15,2.4,.15,'#d9d4c4');m.box(ux,2.4,z,3.2,.25,3.2,['#d9503f','#f0c23c','#2a8f9a'][i%3]);}
  const bx=shore+90+(i%4)*45;m.box(bx,0,z+60,3,1.1,9,'#f1ede0');m.box(bx,1.1,z+60,.2,7,.2,'#8d8a80');m.box(bx,3,z+61.5,.1,4.5,3,'#e8e4d8');
 }
 // Palms by the beach, pines on the slopes.
 for(let d=40,i=0;d<TOTAL;d+=46,i++)for(const side of [-1,1]){
  const coast=d<960||d>4350;
  if(coast&&side<0&&d<760)continue; // pit and garages
  const p=trackPoint(d,side*(OvalTracks.boundary(d)+(coast?4:8+(i*13%34))));
  if(!clear(p[0],p[2],5))continue;
  foliage(p,coast?9+i%3:10+(i*5%6),i*2+(side>0),coast?0:Math.max(0,serraHeight(p[0],p[2],road)));
 }
 // Village after the descent: stucco houses with tile roofs.
 for(let d=4580,i=0;d<5000;d+=22,i++)for(const side of [-1,1]){
  const l=side*(OvalTracks.boundary(d)+8+(i%3)),p=trackPoint(d,l);if(!clear(p[0],p[2],7))continue;
  const h=5+(i+(side>0))%3*1.8;
  alignedBox(d,l,0,9,h,13,['#f0e2c4','#e9b9a0','#bcd6d0','#f3d27a'][(i*3+(side>0))%4]);
  alignedBox(d,l,h,10,.9,14,'#b9573a');alignedBox(d,l,h+.9,6,.8,10,'#a94c33');
  for(const z of [-3.5,3.5])alignedBox(d+z,l-side*4.55,1.4,.1,1.5,1.6,'#2d4c59');
 }
 // Lookout on the summit, on the outside of the curve.
 const top=2900,l=OvalTracks.boundary(top)+6,y=trackPoint(top)[1];
 alignedBox(top,l,y-8,11,8,24,'#a79c86');for(let z=-11;z<=11;z+=5.5)alignedBox(top+z,l+5,y,.2,1.1,.2,'#e8e4d8');
 alignedBox(top,l+5,y+1.1,.25,.15,23,'#e8e4d8');sign('MIRANTE',top-14,l,1.4,9,'#146c7a');
 buildSerraDetails({m,trackPoint,alignedBox,band,sign,TOTAL,def,road,clear,tagged,shore});
}
// Trackside detail and the landmarks that mark each driving challenge.
function buildSerraDetails({m,trackPoint,alignedBox,band,sign,TOTAL,def,road,clear,tagged,shore}){
 const edge=d=>OvalTracks.boundary(d),high=d=>trackPoint(d)[1],bend=d=>OvalTracks.curvature(d-OvalTracks.startLine());
 const box=(d,l,y,w,h,len,col)=>alignedBox(d,l,high(d)+y,w,h,len,col);
 const lamp=fn=>tagged(12,fn);
 // Arcade chevrons on the outside of every tight corner, pointing into it.
 for(let d=840;d<TOTAL-60;d+=13){
  const k=bend(d);if(Math.abs(k)<.009)continue;
  const turn=Math.sign(k),l=-turn*(edge(d)+.5),p=trackPoint(d,l),v=(x,y)=>[p[0]+p[4]*x*turn,p[1]+y,p[2]-p[3]*x*turn];
  const face=(a,b,c,e,col)=>{m.quad(a,b,c,e,col);m.quad(e,c,b,a,col);};
  lamp(()=>{face(v(-1.5,1.2),v(1.5,1.2),v(1.5,3),v(-1.5,3),'#f2c11d');});
  const q=(x,y)=>{const a=v(x,y);return [a[0]-p[3]*.05,a[1],a[2]-p[4]*.05];};
  for(const x of [-.9,.35]){face(q(x,1.35),q(x+.55,1.35),q(x+1.15,2.1),q(x+.6,2.1),'#1b1d22');face(q(x+.6,2.1),q(x+1.15,2.1),q(x+.55,2.85),q(x,2.85),'#1b1d22');}
 }
 // Tyre stacks at the exit side of the hairpins and the chicane.
 for(let d=840;d<TOTAL-60;d+=3){const k=bend(d);if(Math.abs(k)<.018)continue;const l=-Math.sign(k)*(edge(d)+1.5);
  for(let y=0;y<3;y++)box(d,l,y*.36,1.1,.34,2.4,y%2?'#c8372d':'#25282b');}
 // Name boards announce each section.
 for(const [label,d,col] of [['SERRA',900,'#2f6140'],['TUNEL',def.tunnel[0]-60,'#3d4a57'],['PONTE',def.bridge[0]-50,'#9e3b2c'],['CHICANE',def.narrows[2][0]-60,'#b4741c'],['VILA',def.village[0]-30,'#8a4b36']]){
  const w=label.length*1.7;sign(label,d,0,7.2,w,col);for(const side of [-1,1])box(d,side*(edge(d)+.8),0,.4,9,.4,'#707c82');
  box(d,0,6.4,edge(d)*2+1.6,.3,.3,'#707c82');
 }
 // Tunnel: rock shell, lining, ceiling lamps and stone portals.
 const [t0,t1]=def.tunnel;
 for(let d=t0;d<t1;d+=6){const dd=Math.min(t1,d+6),e=edge(d)+.6,ee=edge(dd)+.6;
  for(const side of [-1,1]){const a=trackPoint(d,side*e),b=trackPoint(dd,side*ee);
   const q=[a,b].map((p,i)=>[[p[0],p[1],p[2]],[p[0],p[1]+6.4,p[2]]]);
   m.quad(q[0][0],q[1][0],q[1][1],q[0][1],'#77736a');m.quad(q[0][1],q[1][1],q[1][0],q[0][0],'#77736a');
   lamp(()=>box(d+3,side*(e-.15),4.6,.12,.25,2.4,'#ffe2a6'));
   box(d+3,side*(e+5),-4,9,13,6.4,'#6f6a55');
  }
  band(d,dd,-e,e,6.4,'#55524c');band(dd,d,-e,e,6.45,'#55524c');
  box(d+3,0,7,e*2+4,2.6+((d/6)%3)*.7,6.4,'#5f7a45');
  lamp(()=>box(d+3,0,6.15,1.2,.12,1.6,'#fff0c8'));
 }
 for(const d of [t0,t1]){const e=edge(d)+.6;for(const side of [-1,1])box(d,side*(e+2.2),0,3.2,9.4,1.4,'#b9ab8d');box(d,0,6.4,e*2+7.6,3,1.4,'#c8bb9c');box(d,0,9.4,e*2+9,.7,2,'#8f8268');}
 // Viaduct over the river: deck edge, piers, red towers and cables.
 const [b0,b1]=def.bridge,mid=(b0+b1)/2;
 for(let d=b0;d<b1;d+=8){for(const side of [-1,1]){box(d+4,side*(edge(d)+.5),-1.4,1,1.4,8.2,'#a9a397');box(d+4,side*(edge(d)+.9),1.25,.18,.18,8.2,'#c4452f');}box(d+4,0,-1.5,edge(d)*2,.4,8.2,'#8d887e');}
 for(let d=b0+14;d<b1;d+=28)for(const side of [-1,1]){const p=trackPoint(d,side*(edge(d)-1.5));m.box(p[0],0,p[2],2.2,p[1]-1.4,2.2,'#9b968b');}
 for(const d of [b0+35,b1-35])for(const side of [-1,1]){box(d,side*(edge(d)+1),-1.4,1.2,17,1.6,'#c4452f');}
 for(let d=b0+4;d<b1;d+=7)for(const side of [-1,1]){const h=Math.max(2,15-Math.min(Math.abs(d-b0-35),Math.abs(d-b1+35))*.33);box(d,side*(edge(d)+1),0,.1,h,.1,'#d9d4c8');}
 {const p=trackPoint(mid);tagged(14,()=>m.quad([p[0]-110,.06,p[2]-26],[p[0]+110,.06,p[2]-26],[p[0]+110,.06,p[2]+26],[p[0]-110,.06,p[2]+26],'#2a7f92'));}
 // Rock outcrops along the climb, on whichever side the mountain stands above the road.
 for(let d=1000,i=0;d<4200;d+=37,i++){if(within(d,def.tunnel)||within(d,def.bridge))continue;
  for(const side of [-1,1]){const p=trackPoint(d,side*(edge(d)+6+i%4*2));if(!clear(p[0],p[2],4)||serraHeight(p[0],p[2],road)<p[1]-1.5)continue;
   const h=2+(i*5+side)%4;m.box(p[0],p[1]-2,p[2],3+i%3,h+1,2.5+(i+1)%3,['#8b8478','#9a9384','#797264'][i%3]);m.box(p[0]+1.2,p[1]-2,p[2]-.8,2,h*.7+2,2,'#857e70');}
 }
 function within(d,[a,b]){return d>=a&&d<b;}
 // Village: stone paving, lamp posts, awnings, spectators and a church tower.
 const [v0,v1]=def.village;
 for(let d=v0,i=0;d<v1;d+=4,i++){const w=edge(d)-.7;band(d,d+3.8,-w,w,.014,i%2?'#80766b':'#8b8174',1.1);}
 const shirts=['#e2d64c','#d33c2a','#eeeee2','#2155b8','#226649','#ee912c'];
 const person=(d,l,i)=>{box(d,l,0,.35,.8,.3,'#2b3440');box(d,l,.8,.55,.7,.35,shirts[i%6]);box(d,l,1.5,.3,.3,.3,'#d1a17b');};
 for(let d=v0+6,i=0;d<v1;d+=18,i++)for(const side of [-1,1]){const l=side*(edge(d)+1.4);
  box(d,l,0,.18,4.2,.18,'#3d4a4f');lamp(()=>box(d,l,4.2,.5,.35,.5,'#ffe9b0'));
  box(d+7,side*(edge(d)+3.6),2.4,2.6,.18,5,shirts[(i+(side>0)*3)%6]);
  for(let j=0;j<4;j++)person(d+4+j*1.5,side*(edge(d)+2.2+(j%2)*.7),i+j);
  box(d+12,side*(edge(d)+1.3),0,.9,.6,2.2,'#a36a4a');box(d+12,side*(edge(d)+1.3),.6,.8,.35,2,['#d9506b','#f0c23c','#4f8148'][i%3]);
 }
 {const d=v0+190,l=-(edge(d)+24);if(clear(trackPoint(d,l)[0],trackPoint(d,l)[2],8)){box(d,l,0,7,19,7,'#f0e7d2');box(d,l,19,8,1,8,'#b9573a');box(d,l,20,4,3,4,'#b9573a');box(d,l,23,.3,3,.3,'#d9c36a');box(d,l,24.5,1.6,.3,.3,'#d9c36a');box(d,l,14,7.1,2.4,2,'#2d4c59');}}
 // Crowds at the hairpins and the lookout.
 for(const [from,to] of [[1380,1440],[1700,1860],[2900,2924],[4270,4440]])for(let d=from,i=0;d<to;d+=2.4,i++){const l=Math.sign(bend(d)||1)*(edge(d)+3+(i%3)*.8),p=trackPoint(d,l);if(clear(p[0],p[2],2.5))person(d,l,i*7);}
 // Marshal posts every 600 m.
 for(let d=1100,i=0;d<TOTAL-200;d+=600,i++){if(within(d,def.tunnel)||within(d,def.bridge))continue;const l=edge(d)+3;box(d,l,0,3,1,3,'#d4d1c4');for(const z of [-1.3,1.3])box(d+z,l,1,.12,2.2,.12,'#7d8d89');box(d,l,3.2,3.6,.2,3.6,'#336757');person(d,l-1,i);box(d,l-1.6,1.4,.08,.6,.9,'#f2c11d');}
 // Lighthouse and wooden pier on the beach.
 {const p=trackPoint(900),x=shore+14,z=p[2]+40;if(clear(x,z,6)){for(let i=0;i<5;i++)m.box(x,i*4,z,5-i*.5,4,5-i*.5,i%2?'#c4452f':'#f1ede0');lamp(()=>m.box(x,20,z,2.4,2,2.4,'#fff0b0'));m.box(x,22,z,3.2,.6,3.2,'#c4452f');}
  const q=trackPoint(500)[2];for(let i=0;i<16;i++){m.box(shore+22+i*4,.6,q,4.2,.25,3,'#a07c52');m.box(shore+22+i*4,0,q,.35,.7,.35,'#6b533a');}}
}
