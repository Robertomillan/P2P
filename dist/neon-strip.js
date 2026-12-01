'use strict';
// Original low-poly interpretations of Las Vegas landmarks. Not a surveyed street map.
function buildNeonStrip({m,trackPoint,alignedBox,band,sign,TOTAL}){
 const emit=fn=>{const begin=m.data.length/9;fn();(m.materials??=[]).push({begin,end:m.data.length/9,type:12});};
 const box=(d,l,y,w,h,len,c)=>alignedBox(d,l,y,w,h,len,c);
 const frame=(d,l)=>{const p=trackPoint(d,l);return (x,y,z)=>[p[0]+p[4]*x+p[3]*z,p[1]+y,p[2]-p[3]*x+p[4]*z];};
 const beam=(P,a,b,w,col)=>{const v=b.map((q,i)=>q-a[i]),len=Math.hypot(...v),n=v.map(q=>q/len),u=Math.abs(n[1])<.9?[0,1,0]:[1,0,0],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],t=cross(n,u),tl=Math.hypot(...t),T=t.map(q=>q/tl*w),B=cross(n,T);const q=(p,i)=>P(...p.map((v,k)=>v+(i<2?1:-1)*T[k]+(i%3?1:-1)*B[k]));for(let i=0;i<4;i++)m.quad(q(a,i),q(b,i),q(b,(i+1)%4),q(a,(i+1)%4),col);};
 function hotel(d,l,w,len,h,col,light){box(d,l,0,w,h,len,col);box(d,l,h,w+2,2,len+2,'#d1b995');const side=Math.sign(l),front=l-side*(w/2+.04);
  for(let y=8;y<h-2;y+=5){box(d,front,y,.18,.35,len,'#e2c69c');for(let z=-len/2+4;z<len/2;z+=6){const lit=(Math.floor(z/6)+Math.floor(y/5))%5!==0;const draw=()=>box(d+z,front-side*.10,y+.7,.18,2.3,2.7,lit?light:'#253147');if(lit)emit(draw);else draw();}}
  for(let z=-len/2;z<=len/2;z+=18)box(d+z,front,0,.7,h,1,'#ccb18e');
 }
 m.neonLandmarks=[];
 function landmark(name,d,fn){const begin=m.data.length/9;fn();m.neonLandmarks.push({name,d,begin,end:m.data.length/9});}
 // Resort facades sit on the long first straight, beyond the pit exit.
 // v116: landmark-specific geometry, authored in a rigid roadside frame.
 const material=(type,fn)=>{const begin=m.data.length/9;fn();(m.materials??=[]).push({begin,end:m.data.length/9,type});};
 const rounded=(P,c,r,col,segments=24,rings=12)=>{for(let j=0;j<rings;j++)for(let i=0;i<segments;i++){const V=(u,v)=>{const a=u/segments*Math.PI*2,b=v/rings*Math.PI;return P(c[0]+Math.sin(b)*Math.cos(a)*r[0],c[1]+Math.cos(b)*r[1],c[2]+Math.sin(b)*Math.sin(a)*r[2]);};m.quad(V(i,j),V(i+1,j),V(i+1,j+1),V(i,j+1),typeof col==='function'?col(i,j):col);}};
 function localBox(P,x,y,z,w,h,l,c){if(w<=.5&&l>1){m.quad(P(x,y,z-l/2),P(x,y+h,z-l/2),P(x,y+h,z+l/2),P(x,y,z+l/2),c);return;}const begin=m.data.length;m.box(x,y,z,w,h,l,c);const O=P(0,0,0),X=P(1,0,0),Z=P(0,0,1);for(let i=begin;i<m.data.length;i+=9){const [a,b,d,nx,ny,nz]=m.data.slice(i,i+6),q=P(a,b,d);m.data[i]=q[0];m.data[i+1]=q[1];m.data[i+2]=q[2];m.data[i+3]=(X[0]-O[0])*nx+(Z[0]-O[0])*nz;m.data[i+5]=(X[2]-O[2])*nx+(Z[2]-O[2])*nz;}}
 landmark('Bellagio',910,()=>{
  const P=frame(910,0);
  // Broad crescent lake, stone promenade and continuous balustrade.
  for(let z=-156;z<156;z+=6){const x=-87-8*(1-(z/156)**2);material(14,()=>m.quad(P(-27,.08,z),P(x,.08,z),P(x,.08,z+6),P(-27,.08,z+6),'#174858'));}
  localBox(P,-25,0,0,3,.3,330,'#c6b89b');
  for(let z=-164;z<=164;z+=5){localBox(P,-24.2,.3,z,.35,1.1,.35,'#d9c6a7');}
  localBox(P,-24.2,1.4,0,.4,.18,330,'#e8d7bc');
  // Choreographed water jets: GPU changes jet height, without rebuilding meshes.
  for(let z=-145;z<=145;z+=8){const height=12+15*Math.cos(z/145*Math.PI/2)**2,x=-47-8*Math.cos(z/145*Math.PI/2);material(16,()=>{
   for(let j=0;j<8;j++){const a=j*Math.PI/4,b=(j+1)*Math.PI/4;const V=(angle,y,r)=>P(x+Math.cos(angle)*r,y,z+Math.sin(angle)*r);m.quad(V(a,.12,.22),V(b,.12,.22),V(b,height,.06),V(a,height,.06),'#c9e9f0');}
  });emit(()=>localBox(P,x,.1,z,1,.1,1,'#84d9ef'));}
  // Curving wings have recessed windows, pale pilasters, cornices and roof balustrades.
  for(let z=-154;z<154;z+=7){const x=-108+15*(Math.abs(z)/154)**1.6,h=57+(Math.abs(z)<35?6:0);localBox(P,x,0,z,26,h,7.15,'#c5ac89');
   for(let y=7;y<h-2;y+=3.8){localBox(P,x+13.12,y,z,.22,.24,7.2,'#e5cda6');for(const dz of [-2,1.5]){localBox(P,x+13.2,y+.55,z+dz,.22,2.45,2.2,'#263341');emit(()=>localBox(P,x+13.35,y+.65,z+dz,.06,2.15,1.6,'#e1b67d'));}}
   localBox(P,x+13.5,6,z+3,.8,h-6,.65,'#ead5b0');localBox(P,x,h,z,29,1.3,7.5,'#eddbb5');localBox(P,x,h+1.3,z,27,1.6,7.2,'#786d5b');
   emit(()=>localBox(P,x+14,h+.2,z,.2,.22,7.3,'#ffcf8c'));
  }
  // Central Italianate tower and rounded crown stand above the wings.
  for(const [y,w,h,c] of [[0,35,69,'#dbc09b'],[69,40,2,'#f0dcba'],[71,32,9,'#cfb28c'],[80,35,2,'#efdab5']])localBox(P,-105,y,0,30,h,w,c);
  rounded(P,[-105,82,0],[15,8,17],'#94816a',24,6);
  for(const z of [-12,-6,0,6,12]){localBox(P,-89.8,72,z,.4,6,3,'#534e47');emit(()=>localBox(P,-89.5,73,z,.1,4.7,1.8,'#f8cc88'));}
  // Entrance pavilion and hedges fill the foreground without blocking the lake.
  for(const z of [-174,174]){localBox(P,-54,0,z,36,9,22,'#c4ab8c');localBox(P,-54,9,z,39,1.2,25,'#ecd4ae');for(let dz=-8;dz<=8;dz+=4)localBox(P,-35,0,z+dz,.8,9,.8,'#f1d9b2');rounded(P,[-54,10,z],[11,5,9],'#9c8e71',16,6);}
  emit(()=>sign('BELLAGIO',820,-81,61,39,'#73583d'));
 });
 landmark('Paris Las Vegas',1070,()=>{
  const P=frame(1050,66);
  hotel(1120,112,42,162,62,'#d0b7a2','#e5bd87');
  // Mansard roofs, dormers and corner pavilions replace the flat roof slab.
  for(const d of [1050,1090,1130,1170,1190]){box(d,112,62,46,7,24,'#344969');box(d,112,69,32,1,19,'#8897a3');for(const z of [-7,0,7]){box(d+z,89,63,.6,3,2,'#e0cfb7');}}
  for(const d of [1032,1208]){box(d,110,0,45,69,26,'#d8c2a7');rounded(frame(d,110),[0,70,0],[23,11,15],'#354b70',20,8);}
  // Four splayed legs, dense diagonal lattice and two observation decks.
  const levels=[[0,25],[12,20],[27,14],[42,9],[59,6],[78,3.8],[96,2],[112,.8]];
  for(let j=0;j<levels.length-1;j++){const [y,a]=levels[j],[yy,b]=levels[j+1];for(const sx of [-1,1])for(const sz of [-1,1]){
   beam(P,[sx*a,y,sz*a],[sx*b,yy,sz*b],j<3?.55:.28,'#cb9f69');
   for(let k=0;k<3;k++){const t=k/3,u=(k+1)/3,h=y+(yy-y)*t,hh=y+(yy-y)*u,r=a+(b-a)*t,rr=a+(b-a)*u;
    beam(P,[sx*r,h,sz*r],[-sx*rr,hh,sz*rr],.11,'#cba46f');beam(P,[sx*r,h,sz*r],[sx*rr,hh,-sz*rr],.11,'#bd8b55');
   }
  }emit(()=>{for(const sx of [-1,1])beam(P,[sx*a,y,-a],[sx*b,yy,-b],.07,'#ffd294');});}
  for(const [y,a] of [[27,16],[59,8]]){localBox(P,0,y,0,a*2,1.6,a*2,'#aa8158');emit(()=>localBox(P,0,y+1.6,0,a*2+.3,.25,a*2+.3,'#ffcf87'));}
  localBox(P,0,112,0,.7,13,.7,'#e0bb85');
  // Blue-and-gold balloon, roadside pedestal, golden ribs and red illuminated belt.
  const B=frame(955,48);box(955,48,0,5,14,5,'#c5a269');box(955,48,14,10,2,10,'#dbc6a0');
  rounded(B,[0,30,0],[12,17,12],i=>i%6===0?'#d6b46f':'#193d82',36,18);
  for(let k=0;k<12;k++){const a=k*Math.PI/6;for(let j=1;j<17;j++){const b=j*Math.PI/18,bb=(j+1)*Math.PI/18;emit(()=>beam(B,[12.1*Math.sin(b)*Math.cos(a),30+17.1*Math.cos(b),12.1*Math.sin(b)*Math.sin(a)],[12.1*Math.sin(bb)*Math.cos(a),30+17.1*Math.cos(bb),12.1*Math.sin(bb)*Math.sin(a)],.06,'#e6bd75'));}}
  for(let k=0;k<36;k++){const a=k*Math.PI/18,b=(k+1)*Math.PI/18;emit(()=>m.quad(B(12.3*Math.cos(a),27,12.3*Math.sin(a)),B(12.3*Math.cos(b),27,12.3*Math.sin(b)),B(12.3*Math.cos(b),31,12.3*Math.sin(b)),B(12.3*Math.cos(a),31,12.3*Math.sin(a)),'#a83c54'));}
  emit(()=>sign('PARIS',939,43,27,17,'#9b2949'));
  // Low boulevard facade, cafe awnings and warm entrance lighting.
  for(let d=1000;d<1230;d+=12){box(d,49,0,13,8,11.8,'#bca28a');box(d,41.9,2,.2,4,7,'#293448');box(d,40.5,6,3,.4,9,'#823e4c');emit(()=>box(d,41.8,7.3,.2,.15,10,'#e9bc7e'));}
 });
 landmark('The Venetian',1420,()=>{
  hotel(1420,115,48,170,74,'#c9ae86','#f8d59f');box(1420,115,74,52,5,174,'#e0cba4');
  hotel(1420,59,22,140,15,'#dbc9ad','#ffd8a1');
  const d=1320,l=52;box(d,l,0,15,49,15,'#af7058');box(d,l,49,19,3,19,'#e1d4b8');box(d,l,52,16,10,16,'#ddcbb0');for(const x of [-5,0,5])box(d+x,l-8.1,54,.2,6,2,'#29303b');
  const P=frame(d,l);for(let i=0;i<4;i++){const a=i*Math.PI/2,b=(i+1)*Math.PI/2;m.tri(P(Math.cos(a)*13,62,Math.sin(a)*13),P(0,79,0),P(Math.cos(b)*13,62,Math.sin(b)*13),'#54877d');}
  for(let d=1360;d<1500;d+=7){box(d,46,0,.7,8,.7,'#ead9b8');box(d,46,8,2,1,7,'#e4c99d');}emit(()=>sign('VENETIAN',1365,40,20,30,'#463041'));
 });
 // Palms, sidewalks and illuminated perimeter make the Strip a boulevard rather than an oval.
 for(let d=720;d<1680;d+=30)for(const side of [-1,1]){const l=side*24,P=frame(d,l);box(d,l,0,.5,8,.5,'#847260');for(let i=0;i<7;i++){const a=i*6.283/7;m.tri(P(0,8,0),P(Math.cos(a)*4,7,Math.sin(a)*4),P(Math.cos(a+.55)*2,8.5,Math.sin(a+.55)*2),'#376955');}}
 for(let d=0;d<TOTAL;d+=8)for(const side of [-1,1]){if(side<0&&d<700)continue;band(d,d+8,side*18,side*23,.08,'#877d80');band(d,d+8,side*17.5,side*17.8,.03,'#e0d9cd');const P=frame(d,side*18);m.quad(P(0,0,0),P(0,0,8),P(0,1.1,8),P(0,1.1,0),'#bbb5bd');if(d%40===0)emit(()=>box(d,side*18,1.12,.2,.12,8,'#dbac7e'));}
 for(const d of [750,1630]){box(d,0,6.5,40,1.2,5,'#595063');for(const side of [-1,1])box(d,side*21,0,2,8,3,'#b4a08c');emit(()=>sign('LAS VEGAS',d-3,0,8.5,20,'#473459'));}
 for(let d=1950;d<TOTAL-150;d+=170){hotel(d,70,25,48,22+(d%4)*9,'#706773','#dfbd96');}
}
