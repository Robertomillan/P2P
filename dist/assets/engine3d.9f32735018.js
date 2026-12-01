'use strict';
// Small WebGL racing renderer. Coordinates are metres; the oval is a closed 3.2 km stadium.
const Oval3D=(()=>{
 let trackId='indianapolis',TOTAL=3200;
 function setTrack(id){trackId=OvalTracks.definitions[id]?id:'indianapolis';TOTAL=OvalTracks.definitions[trackId].length;OvalTracks.setTrack(trackId);}
 const {point,trackPoint,bank,curvature,startLine}=OvalTracks;
 // Time of day and weather: one lighting rig shared by track, cars, sky and fog.
 const ATMOS={
  day:{light:[-.5,.85,.35],lightColor:[1,1,1],ambient:.38,envLow:[.12,.16,.19],envHigh:[.47,.65,.84],fog:[.48,.69,.91],fogRange:[420,1150],skyLow:[.48,.71,.95],skyHigh:[.015,.15,.79],cloud:[.94,.96,1],stars:0,overcast:0,grade:[1.06,1.1,1.02],exposure:1,bloom:.3},
  dusk:{light:[-.85,.34,.25],lightColor:[1.2,.86,.6],ambient:.31,envLow:[.2,.13,.12],envHigh:[.86,.6,.46],fog:[.84,.6,.46],fogRange:[380,1100],skyLow:[1,.6,.36],skyHigh:[.16,.2,.46],cloud:[1,.74,.58],stars:0,overcast:0,grade:[1.08,1.12,1.02],exposure:1.12,bloom:.45},
  night:{light:[.12,1,.22],lightColor:[.92,.96,1.08],ambient:.27,envLow:[.03,.04,.07],envHigh:[.13,.17,.27],fog:[.03,.045,.08],fogRange:[240,900],skyLow:[.05,.08,.16],skyHigh:[.005,.01,.035],cloud:[.09,.1,.15],stars:.9,overcast:0,grade:[1.1,1.06,1.06],exposure:.98,bloom:.7}
 };
 let atmoName='day',rain=false;
 function atmosphere(){let a=ATMOS[atmoName]||ATMOS.day;if(trackId==='portazur'&&atmoName==='day')a={...a,lightColor:[1.05,1.01,.93],skyHigh:[.12,.32,.55],skyLow:[.69,.78,.84],fog:[.64,.73,.79],grade:[1.04,.95,1.02]};if(!rain)return a;const night=atmoName==='night',grey=(c,k,g=.52)=>c.map(v=>v*(1-k)+g*k);
  return {...a,lightColor:a.lightColor.map(v=>v*.7),ambient:a.ambient+.05,envHigh:grey(a.envHigh,.5,night?.12:.55),fogRange:[a.fogRange[0]*.4,a.fogRange[1]*.55],fog:night?a.fog:grey(a.fog,.6),skyLow:night?a.skyLow:grey(a.skyLow,.65),skyHigh:night?a.skyHigh:grey(a.skyHigh,.6,.4),cloud:night?[.12,.13,.16]:[.6,.63,.68],overcast:.55,stars:0,exposure:(a.exposure||1)*1.08,grade:[a.grade[0]*.97,a.grade[1]*.8,a.grade[2]]};}
 function projectedCarShadow(d,lane,yaw){
  const p=point(d,lane*14),sun=atmosphere().light,h=.7,sy=Math.max(.25,sun[1]);
  const along=-(sun[0]*p[3]+sun[2]*p[4])*h/sy,across=(-sun[0]*p[4]+sun[2]*p[3])*h/sy;
  const cs=Math.cos(yaw),sn=Math.sin(yaw);
  return {x:across*cs-along*sn,z:across*sn+along*cs,opacity:rain?.07:atmoName==='night'?.10:.24};
 }
 function setAtmosphere(time,wet){atmoName=ATMOS[time]?time:'day';rain=!!wet;}
 const norm=a=>{const n=Math.hypot(...a)||1;return a.map(v=>v/n)};
 const sub=(a,b)=>a.map((v,i)=>v-b[i]);
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
 function look(eye,target,up=[0,1,0]){const z=norm(sub(eye,target)),xx=norm(cross(z,up)),y=cross(xx,z);return new Float32Array([xx[0],y[0],z[0],0,xx[1],y[1],z[1],0,xx[2],y[2],z[2],0,-dot(xx,eye),-dot(y,eye),-dot(z,eye),1]);}
 function perspective(fov,aspect,near,far){const f=1/Math.tan(fov/2),n=1/(near-far);return new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(far+near)*n,-1,0,0,2*far*near*n,0]);}
 const identity=()=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
 function color(c){if(Array.isArray(c))return c;return [parseInt(c.slice(1,3),16)/255,parseInt(c.slice(3,5),16)/255,parseInt(c.slice(5,7),16)/255];}
 class Mesh {
  constructor(){this.data=[];}
  tri(a,b,c,col){const n=norm(cross(sub(c,a),sub(b,a))),rgb=color(col);for(const p of [a,b,c])this.data.push(...p,...n,...rgb);}
  quad(a,b,c,d,col){this.tri(a,b,c,col);this.tri(a,c,d,col);}
  box(x,y,z,w,h,l,col){const a=[x-w/2,y,z-l/2],b=[x+w/2,y,z-l/2],c=[x+w/2,y+h,z-l/2],d=[x-w/2,y+h,z-l/2],e=[x-w/2,y,z+l/2],f=[x+w/2,y,z+l/2],g=[x+w/2,y+h,z+l/2],hh=[x-w/2,y+h,z+l/2];this.quad(d,c,g,hh,col);this.quad(a,d,hh,e,col);this.quad(b,f,g,c,col);this.quad(e,hh,g,f,col);this.quad(a,b,c,d,col);this.quad(a,e,f,b,col);}
  wedge(z1,z2,w1,w2,y1,y2,col){const a=[-w1,y1,z1],b=[w1,y1,z1],c=[w2,y2,z2],d=[-w2,y2,z2];this.quad(a,b,c,d,col);this.quad([-w1,.25,z1],a,d,[-w2,.25,z2],col);this.quad(b,[w1,.25,z1],[w2,.25,z2],c,col);}
  wheel(x,z){const radius=.47,cy=.5,width=.39,black='#15151c';for(let n=0;n<12;n++){const a=n/12*Math.PI*2,b=(n+1)/12*Math.PI*2;const p=[x-width/2,cy+Math.cos(a)*radius,z+Math.sin(a)*radius],q=[x+width/2,p[1],p[2]],r=[x+width/2,cy+Math.cos(b)*radius,z+Math.sin(b)*radius],s=[x-width/2,r[1],r[2]];this.quad(p,q,r,s,n%3?'#171923':'#262934');for(const side of [-1,1]){const sx=x+side*width/2;this.tri([sx,cy,z],[sx,p[1],p[2]],[sx,r[1],r[2]],black);const rr=.19;this.tri([sx+side*.002,cy,z],[sx+side*.002,cy+Math.cos(a)*rr,z+Math.sin(a)*rr],[sx+side*.002,cy+Math.cos(b)*rr,z+Math.sin(b)*rr],'#9da7b3');}}}
 }
 function makeCar(body,detail=1,layout=null){const mesh=!window.referenceStudio&&typeof buildReferenceCar==='function'?buildReferenceCar(Mesh,body,detail,layout):buildIndyCar(Mesh,body,detail,layout);mesh.carPaint=body;return mesh;}
 // Bounded road-node exposure. Distance sampling makes deposition independent of FPS.
 function drivingCamera(mode){return mode==='sky'?{back:27,height:19}:mode==='cockpit'?{back:.2,height:1.1}:mode==='close'?{back:6.5,height:2.4}:{back:8.6,height:3.9};}
 function createRoadRubber(length,widthAt=()=>18){
  const rows=Math.ceil(length/8),step=length/rows,values=new Float32Array(rows*19),dirty=new Set(),last=new Map();
  const wrap=d=>((d%length)+length)%length;
  function reset(){values.fill(0);last.clear();for(let r=0;r<rows;r++)dirty.add(r);}
  function visit(key,d,lateral,speed,eligible=true){
   const old=last.get(key);last.set(key,{d,lateral});
   if(!eligible||speed<35||!old){last.delete(key);if(eligible&&speed>=35)last.set(key,{d,lateral});return;}
   const travel=d-old.d;if(travel<=0||travel>80)return;
   const count=Math.ceil(travel/2),amount=travel/count*.00025;
   for(let n=0;n<count;n++){
    const t=(n+.5)/count,sd=wrap(old.d+travel*t),sl=old.lateral+(lateral-old.lateral)*t,w=widthAt(sd);
    if(Math.abs(sl)>w-1.2)continue;
    const row=sd/step,r=Math.floor(row),f=row-r;
    for(const [rr,weight] of [[r,1-f],[(r+1)%rows,f]]){
     let changed=false;
     for(let j=0;j<19;j++){const side=-w+j*w/9,delta=(side-sl)/2.2;if(Math.abs(delta)>2.5)continue;
      const idx=rr*19+j,add=amount*weight*Math.exp(-delta*delta);
      const next=Math.min(.22,values[idx]+add);if(next>values[idx]){values[idx]=next;changed=true;}}
     if(changed){dirty.add(rr);dirty.add((rr+rows-1)%rows);}
    }
   }
  }
  function sample(d,j){const row=wrap(d)/step,r=Math.floor(row),f=row-r;return values[r*19+j]*(1-f)+values[((r+1)%rows)*19+j]*f;}
  return {values,dirty,visit,sample,reset,rows,step};
 }
 function shadeRubberPatch(patch,roadRubber){
    const corners=[0,1,2,0,2,3];
    for(let j=0;j<18;j++)for(let v=0;v<6;v++){
     const corner=corners[v],sd=corner<2?patch.d:patch.dd,side=j+(corner===1||corner===2?1:0),shade=1-roadRubber.sample(sd,side),offset=(j*6+v)*9+6;
     for(let k=0;k<3;k++)patch.data[offset+k]=patch.base[offset+k]*shade;
    }
 }
 let rubberEpoch=0;
 function resetRoadRubber(){rubberEpoch++;}
 function buildTrack(){
  const urban=!!OvalTracks.definitions[trackId].urban,road=OvalTracks.definitions[trackId].kind==='road',pit=OvalTracks.pit(trackId),arch=OvalTracks.architecture(trackId);
  const groundMaterial=urban?0:(trackId==='phoenix'?1.7:1.6);
  const refined=true,coastal=trackId==='daytona',sun=atmosphere().light;let m=new Mesh();const base=m,fine=new Mesh(),structureShadows=new Mesh(),crowd=['#e2d64c','#d33c2a','#eeeee2','#2155b8','#226649','#ee912c'];
  // Track footprint: centre and radius drive the ground, the mowed stripes and the horizon ring.
  const bounds=(()=>{let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(let d=0;d<TOTAL;d+=16){const p=trackPoint(d,0);x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);z0=Math.min(z0,p[2]);z1=Math.max(z1,p[2]);}const cx=(x0+x1)/2,cz=(z0+z1)/2;let r=0;for(let d=0;d<TOTAL;d+=16){const p=trackPoint(d,0);r=Math.max(r,Math.hypot(p[0]-cx,p[2]-cz));}return {cx,cz,r:r+80};})();
  {const G=bounds.r+3200,{cx,cz}=bounds;m.quad([cx-G,-.12,cz-G],[cx-G,-.12,cz+G],[cx+G,-.12,cz+G],[cx+G,-.12,cz-G],arch.ground);if(groundMaterial)(m.materials??=[]).push({begin:0,end:m.data.length/9,type:groundMaterial});}
  const wallPeriod=arch.wallColors.reduce((s,[n])=>s+n,0),wallColor=d=>{let t=((d%wallPeriod)+wallPeriod)%wallPeriod;for(const [n,c] of arch.wallColors){if(t<n)return c;t-=n;}return arch.wallColors[0][1];};
  const band=(d,dd,l1,l2,h,c,material=0)=>{const begin=m.data.length/9;const a=trackPoint(d,l1),b=trackPoint(d,l2),cc=trackPoint(dd,l2),e=trackPoint(dd,l1);m.quad([a[0],a[1]+h,a[2]],[b[0],b[1]+h,b[2]],[cc[0],cc[1]+h,cc[2]],[e[0],e[1]+h,e[2]],c);if(material)(m.materials??=[]).push({begin,end:m.data.length/9,type:material});};
  // A shallow bevel catches light without adding a physics step or changing road width.
  const kerb=(d,dd,inner,outer,c)=>{
   const mid=inner+(outer-inner)*.32,profile=[[inner,.018],[mid,.058],[outer,.028]];
   for(let j=0;j<2;j++){
    const [l,h]=profile[j],[r,k]=profile[j+1],a=trackPoint(d,l),b=trackPoint(d,r),cc=trackPoint(dd,r),e=trackPoint(dd,l);
    const q=[[a[0],a[1]+h,a[2]],[b[0],b[1]+k,b[2]],[cc[0],cc[1]+k,cc[2]],[e[0],e[1]+h,e[2]]];
    if(outer<inner)q.reverse();m.quad(...q,c);
   }
  };
  // Static signs and scenery share the track buffer: no extra per-frame draws.
  const glyphs={M:['10001','11011','10101','10101','10001','10001','10001'],W:['10001','10001','10001','10101','10101','11011','10001'],U:['10001','10001','10001','10001','10001','10001','01110'],K:['10001','10010','10100','11000','10100','10010','10001'],E:['11111','10000','10000','11110','10000','10000','11111'],A:['01110','10001','10001','11111','10001','10001','10001'],D:['11110','10001','10001','10001','10001','10001','11110'],I:['111','010','010','010','010','010','111'],N:['10001','11001','11001','10101','10011','10011','10001'],P:['11110','10001','10001','11110','10000','10000','10000'],C:['01111','10000','10000','10000','10000','10000','01111'],O:['01110','10001','10001','10001','10001','10001','01110'],L:['10000','10000','10000','10000','10000','10000','11111'],S:['01111','10000','10000','01110','00001','00001','11110'],Y:['10001','10001','01010','00100','00100','00100','00100'],T:['11111','00100','00100','00100','00100','00100','00100'],B:['11110','10001','10001','11110','10001','10001','11110'],X:['10001','10001','01010','00100','01010','10001','10001']};
  Object.assign(glyphs,{R:['11110','10001','10001','11110','10100','10010','10001'],G:['01111','10000','10000','10111','10001','10001','01111'],H:['10001','10001','10001','11111','10001','10001','10001'],F:['11111','10000','10000','11110','10000','10000','10000'],V:['10001','10001','10001','10001','10001','01010','00100'],
   0:['01110','10001','10011','10101','11001','10001','01110'],1:['00100','01100','00100','00100','00100','00100','01110'],2:['01110','10001','00001','00010','00100','01000','11111'],3:['11110','00001','00001','01110','00001','00001','11110'],9:['01110','10001','10001','01111','00001','00010','01100'],J:['00111','00010','00010','00010','10010','10010','01100'],Q:['01110','10001','10001','10001','10101','10010','01101'],Z:['11111','00001','00010','00100','01000','10000','11111'],4:['00010','00110','01010','10010','11111','00010','00010'],5:['11111','10000','11110','00001','00001','10001','01110'],6:['00110','01000','10000','11110','10001','10001','01110'],7:['11111','00001','00010','00100','01000','01000','01000'],8:['01110','10001','10001','01110','10001','10001','01110']});
  // Fixed-sun projection onto the same ground used by cars, generated once per track.
  function structureShadow(d,lateral,y,width,height){if(refined&&(rain||atmoName==='night'))return;const origin=trackPoint(d,lateral),count=Math.max(2,Math.ceil(width));
   function project(l,h){const top=origin[1]+y+h,along=refined?-(sun[0]*origin[3]+sun[2]*origin[4])/sun[1]:(.5*origin[3]-.35*origin[4])/.85,across=refined?(-sun[0]*origin[4]+sun[2]*origin[3])/sun[1]:(.5*origin[4]+.35*origin[3])/.85;let drop=Math.max(0,top-trackPoint(d,l)[1]),p;for(let k=0;k<4;k++){p=trackPoint(d+along*drop,l+across*drop);drop=Math.max(0,top-p[1]);}const pd=((d+along*drop)%TOTAL+TOTAL)%TOTAL,pl=l+across*drop;if(pl>18||pl<(pd>=pit.paveStart&&pd<=pit.paveEnd?-35:-18))return null;p=trackPoint(pd,pl);return [p[0],p[1]+.065,p[2]];}
   function vertex(p,alpha){structureShadows.data.push(...p,0,1,0,alpha,0,0);}
   for(let i=0;i<count;i++)for(let row=0;row<2;row++){
    const l=lateral-width/2+i*width/count,r=l+width/count,h=row*height/2,hh=(row+1)*height/2;
    const a=project(l,h),b=project(r,h),c=project(r,hh),e=project(l,hh);
    if(!a||!b||!c||!e)continue;const al=i===0?0:1,ar=i===count-1?0:1,low=row===0?0:.25,high=row===0?.25:0;
    vertex(a,al*low);vertex(b,ar*low);vertex(c,ar*high);vertex(a,al*low);vertex(c,ar*high);vertex(e,al*high);
   }
  }
  function sign(label,d,lateral,y,width,col){const p=trackPoint(d,lateral),unit=width/(label.length*6),height=unit*7;structureShadow(d,lateral,y-.5,width+1,height+1);
   const vertex=(x,h,offset=0)=>[p[0]+p[4]*x-p[3]*offset,p[1]+y+h,p[2]-p[3]*x-p[4]*offset];
   m.quad(vertex(-width/2-.5,-.5),vertex(width/2+.5,-.5),vertex(width/2+.5,height+.5),vertex(-width/2-.5,height+.5),col);
   for(let n=0;n<label.length;n++){const glyph=glyphs[label[n]];if(!glyph)continue;for(let row=0;row<7;row++)for(let k=0;k<glyph[row].length;k++)if(glyph[row][k]==='1'){const x=-width/2+(n*6+k)*unit,h=(6-row)*unit;m.quad(vertex(x,h,.025),vertex(x+unit*.88,h,.025),vertex(x+unit*.88,h+unit*.88,.025),vertex(x,h+unit*.88,.025),'#f6f1dd');}}
  }
  function alignedBox(d,lateral,y,w,h,len,col){const p=trackPoint(d,lateral),begin=m.data.length;m.box(0,y,0,w,h,len,col);for(let i=begin;i<m.data.length;i+=9){const xx=m.data[i],zz=m.data[i+2],nx=m.data[i+3],nz=m.data[i+5];m.data[i]=p[0]+p[4]*xx+p[3]*zz;m.data[i+2]=p[2]-p[3]*xx+p[4]*zz;m.data[i+3]=p[4]*nx+p[3]*nz;m.data[i+5]=-p[3]*nx+p[4]*nz;}}
  // Pavement shading is baked into one opaque mesh at track load, not generated each frame.
  // Smooth vertex colours replace the repeated hard rubber strips on the two pilot circuits.
  const tint=(hex,k)=>'#'+[1,3,5].map(i=>Math.max(0,Math.min(255,Math.round(parseInt(hex.slice(i,i+2),16)*k))).toString(16).padStart(2,'0')).join('');
  const surfaceRGB=color(arch.surface||(coastal?'#737777':'#666c70'));
  function pavementTone(d,l){
   const bend=Math.min(1,Math.abs(curvature(d-startLine()))*310);
   const signed=curvature(d-startLine()),groove=road?Math.sign(signed)*Math.min(6.4,Math.abs(signed)*1800):-3.2+Math.sin(d/TOTAL*Math.PI*4)*1.5;
   const rubber=Math.exp(-Math.pow((l-groove)/3.6,2))*(.075+.16*bend);
   const wear=.014*Math.sin(d*.019+l*.3)+.009*Math.sin(d*.057-l*.7);
   // Resurfaced stretches follow lap coordinates and fade across the paving joint.
   const phase=2*Math.PI*d/TOTAL,sector=.5+.5*Math.sin(phase*(urban?7:5)+.85*Math.sin(phase*3));
   const resurfaced=Math.max(0,Math.min(1,(sector-.72)*11));
   const joint=(urban?-1:3)+.8*Math.sin(phase*2);
   const strip=Math.max(0,Math.min(1,(l-joint)*.8+.5));
   const shoulders= Math.min(1,Math.abs(l)/Math.max(8,urban?OvalTracks.boundary(d):18));
   const edge=.07*Math.pow(shoulders,8)+resurfaced*strip*(urban?.125:coastal?.075:.095);
   return surfaceRGB.map(c=>c*(1-rubber-edge+wear));
  }
  function pavement(d,dd){
   const begin=m.data.length/9;
   for(let l=-18;l<18;l+=2){
    const width=sd=>urban?OvalTracks.boundary(sd)/18:1,corners=[[d,l*width(d)],[d,(l+2)*width(d)],[dd,(l+2)*width(dd)],[dd,l*width(dd)]],positions=corners.map(([sd,sl])=>{const p=trackPoint(sd,sl);return [p[0],p[1]+.005,p[2]];});
    for(const tri of [[0,1,2],[0,2,3]]){const n=norm(cross(sub(positions[tri[2]],positions[tri[0]]),sub(positions[tri[1]],positions[tri[0]])));for(const i of tri)m.data.push(...positions[i],...n,...pavementTone(...corners[i]));}
   }
   (m.materials??=[]).push({begin,end:m.data.length/9,type:coastal?1.2:1.1});
   (m.pavement??=[]).push({begin,d,dd,base:new Float32Array(m.data.slice(begin*9)),data:new Float32Array(m.data.slice(begin*9))});
  }
  for(let d=0;d<TOTAL;d+=8){const dd=Math.min(TOTAL,d+8);if(refined)pavement(d,dd);else band(d,dd,-18,18,.005,arch.surface||'#697075',1);if(!urban){band(d,dd,-14.2,-14,.03,road?'#e8e8db':'#ecda46');band(d,dd,14,14.2,.03,'#e8e8db');}
   if(!road&&d%32<16){band(d,dd,-4.7,-4.58,.02,'#b5b6af');band(d,dd,4.58,4.7,.02,'#b5b6af');}
   // Repairs and accumulated rubber follow the track, rather than the screen.
   m=fine;if(d%OvalTracks.surfaceProfile().spacing===0){const edge=OvalTracks.surfaceWidth(d)-.2;band(d,Math.min(TOTAL,d+.12),-edge,edge,.019,'#43494b');}for(const l of (urban?[-5,1,5]:[-9,1,10]))band(d,dd,l,l+.055,.018,'#53595d');m=base;
   const turn=Math.abs(curvature(d-startLine()))>.001;
   if(road&&!urban){
    const edge=OvalTracks.boundary(d),nextEdge=OvalTracks.boundary(dd);
    for(const side of [-1,1]){
     if(side===-1&&d>=pit.paveStart&&d<pit.paveEnd)continue;
     // Asphalt runoff and a gravel margin, beneath visible red/white kerbs.
     if(edge>18.1){const a=trackPoint(d,side*18),b=trackPoint(dd,side*18),c=trackPoint(dd,side*(nextEdge-.4)),e=trackPoint(d,side*(edge-.4));const gravelBegin=m.data.length/9;m.quad([a[0],.008,a[2]],[b[0],.008,b[2]],[c[0],.008,c[2]],[e[0],.008,e[2]],'#afa78c');(m.materials??=[]).push({begin:gravelBegin,end:m.data.length/9,type:1.4});band(d,dd,side*15.5,side*18,.012,'#5a6862',1);}
     
     if(turn)for(let sd=d;sd<dd;sd+=2)kerb(sd,Math.min(sd+2,dd),side*14.3,side*15.5,Math.floor(sd/2)%2?'#dddcd2':'#b64339');
    }
   }
   if(turn&&!refined){const arc=Math.sin(d*.009)*.45;for(const l of [-6,-3,0]){band(d,dd,l+arc,l+arc+.7,.02,'#50575a',1);band(d,dd,l+arc+.7,l+arc+1,.019,'#5d6468',1);}}
   if(d%176===0)band(d,d+(refined?.055:.10),-18,18,.022,refined?'#60666a':'#53595c');
   // Faint paired braking traces near corner entry, laid onto the banked road.
   if(refined&&!turn&&Math.abs(curvature(d+64-startLine()))>.001&&d%24<16){for(const l of [-4.1,-2.3])band(d,dd,l,l+.14,.024,coastal?'#64696a':'#575e62',1);}
   for(const side of [-1,1]){if(side===-1&&d>=pit.paveStart&&d<pit.paveEnd)continue;const a=trackPoint(d,side*OvalTracks.boundary(d)),b=trackPoint(dd,side*OvalTracks.boundary(dd));const wallBegin=m.data.length/9,rub=Math.min(9,Math.round(9*Math.min(1,Math.abs(curvature(d-startLine()-side*35))*260)*(.55+.45*Math.abs(Math.sin(d*.013+side)))));m.quad([a[0],a[1],a[2]],[b[0],b[1],b[2]],[b[0],b[1]+.62,b[2]],[a[0],a[1]+.62,a[2]],wallColor(d));// Dust and ambient shade at the foot meet the wall face gradually.
   for(let v=wallBegin*9;v<m.data.length;v+=9){const bottom=Math.min(Math.abs(m.data[v+1]-a[1]),Math.abs(m.data[v+1]-b[1]))<.001;if(bottom){m.data[v+6]*=.73;m.data[v+7]*=.72;m.data[v+8]*=.70;}}
   const wallMid=m.data.length/9;m.quad([a[0],a[1]+.62,a[2]],[b[0],b[1]+.62,b[2]],[b[0],b[1]+1.25,b[2]],[a[0],a[1]+1.25,a[2]],wallColor(d));(m.materials??=[]).push({begin:wallBegin,end:wallMid,type:.3+.01*rub},{begin:wallMid,end:m.data.length/9,type:.2});}
   if(d%16===0&&(!road||d<720)){m=fine;const a=trackPoint(d,18.25),b=trackPoint(d+16,18.25);m.box(a[0],a[1],a[2],.18,5,.18,'#555a62');for(const h of [1.8,2.6,3.4,4.2,5]){m.quad([a[0],a[1]+h,a[2]],[b[0],b[1]+h,b[2]],[b[0],b[1]+h+.045,b[2]],[a[0],a[1]+h+.045,a[2]],'#6f777e');}for(let j=0;j<4;j++){const p=trackPoint(d+j*4,18.25);m.box(p[0],p[1]+1.3,p[2],.035,3.7,.035,'#737f87');}m=base;}
   const stands=OvalTracks.hasStand(d,trackId);
   if(stands){
    for(let row=0;row<arch.rows;row++){
     const tier=row>=(arch.tier?.row??99)?arch.tier.add:0,l=22+row*arch.depth+tier,h=arch.base+row*arch.rise+tier;
     band(d,dd,l,l+arch.depth,h,tint(arch.seats[Math.floor(row/3)%arch.seats.length],arch.roofed&&d%128<112?1-.19*(row+1)/arch.rows:1));
     // Risers close the terraces; stairs break up the seating into bays.
     const a=trackPoint(d,l),b=trackPoint(dd,l);m.quad([a[0],a[1]+h-arch.rise,a[2]],[b[0],b[1]+h-arch.rise,b[2]],[b[0],b[1]+h,b[2]],[a[0],a[1]+h,a[2]],arch.wall);
     if(d%64<8)band(d,dd,l+1,l+2,h+.04,'#d5d9d8');
    }
    const top=arch.base+(arch.rows-1)*arch.rise+(arch.tier?.add||0),back=22+arch.rows*arch.depth+(arch.tier?.add||0);
    if(d%32===0){alignedBox(d,back,0,.4,trackPoint(d,back)[1]+top+2,.4,'#6f7b86');if(arch.roofed)alignedBox(d,21,0,.24,top+3,.24,'#526575');}
    if(arch.roofed&&d%128<112){const a=trackPoint(d,20),b=trackPoint(dd,20),c=trackPoint(dd,back+3),e=trackPoint(d,back+3);m.quad([a[0],a[1]+top+3,a[2]],[b[0],b[1]+top+3,b[2]],[c[0],c[1]+top+4,c[2]],[e[0],e[1]+top+4,e[2]],arch.roof);}
    if(arch.suites&&d%64===0){alignedBox(d,back+5,top-1,10,5,58,arch.wall);alignedBox(d,back-.1,top, .12,2.3,54,arch.glass);alignedBox(d,back+5,top+4,12,.35,61,arch.roof);}
   }
   if(d%96===0&&!(d>pit.paveStart-30&&d<pit.paveEnd+30)){const a=trackPoint(d,-48);m.box(a[0],0,a[2],.12,9,.12,'#dfe2da');const b=trackPoint(d+6,-48);m.quad([a[0],9,a[2]],[b[0],8.8,b[2]],[b[0],7.5,b[2]],[a[0],7.6,a[2]],crowd[Math.floor(d/96)%6]);}
  }
  // Detail kit shared by every circuit: seated crowd, aisles and handrails, canopy structure, wall coping and a working pit apron.
  // Heights follow the banked surface, so the same pieces sit correctly on flat and steep ovals.
  const steel='#87939a',dark='#334049',concrete='#aeb4b5',tier=arch.tier||{row:99,add:0},lift=(d,l)=>trackPoint(d,l)[1];
  // Open seat surfaces use quads instead of closed cubes, keeping the crowd affordable.
  function panel(d,l,y,w,h,col){const a=trackPoint(d-w/2,l),b=trackPoint(d+w/2,l);m.quad([a[0],a[1]+y,a[2]],[b[0],b[1]+y,b[2]],[b[0],b[1]+y+h,b[2]],[a[0],a[1]+y+h,a[2]],col);}
  function kbox(d,l,y,w,h,len,col){alignedBox(d,l,y+lift(d,l),w,h,len,col);}
  const seatsPerBay=arch.seatsPerBay||6,seatGap=8/seatsPerBay,emptySeats=Math.round(11*(1-(arch.crowd??.82)));
  for(let d=0;d<TOTAL;d+=8){
   if(!OvalTracks.hasStand(d,trackId))continue;
   const aisle=d%64<8,last=arch.rows-1,top=arch.base+last*arch.rise+(last>=tier.row?tier.add:0),back=22+arch.rows*arch.depth+(last>=tier.row?tier.add:0);
   for(let row=0;row<arch.rows;row++){
    const t=row>=tier.row?tier.add:0,l=22+row*arch.depth+t,h=arch.base+row*arch.rise+t,tone0=arch.seats[Math.floor(row/3)%arch.seats.length],[seat,seatBack]=arch.seatTone||[tint(tone0,1.3),tint(tone0,1.5)];
    if(aisle){
     // Steps climb across the terrace, with a central handrail and upright supports.
     for(let k=0;k<4;k++)kbox(d+4,l+k*arch.depth/4,h-arch.rise+k*arch.rise/4,arch.depth/4,.14,2.1,concrete);
     kbox(d+4,l+1,h,.07,1,.07,steel);panel(d+4,l+1,h+.9,2,.055,steel);
    }else{
     for(let j=0;j<seatsPerBay;j++){
      const sd=d+seatGap*(j+.55),occupied=(Math.floor(d/8)*13+row*17+j*7)%11>=emptySeats;
      m=fine;const seatBegin=m.data.length/9;band(sd-.43,sd+.43,l+.75,l+1.4,h+.22,seat);panel(sd,l+1.43,h+.22,.86,.46,seatBack);(fine.materials??=[]).push({begin:seatBegin,end:m.data.length/9,type:7.1});
      if(occupied){
       const tone=crowd[(Math.floor(d/8)*11+row*5+j)%crowd.length],lean=((row+j)%3-1)*.09;
       const personBegin=m.data.length/9;panel(sd+lean,l+1.12,h+.4,.48,.55,tone);
       panel(sd+lean,l+1.10,h+.95,.23,.23,['#d8a47c','#ac7556','#e8bf99','#785445'][(j+row)%4]);
       panel(sd+lean,l+1.09,h+1.16,.26,.07,(j+row)%3?'#453a32':tone);
       (fine.materials??=[]).push({begin:personBegin,end:m.data.length/9,type:7.3+.009*((Math.floor(d/8)*7+row*3+j)%10)});
      }
      m=base;
     }
    }
   }
   // Fascia, transverse rafters and roof underside make the canopy read as a volume.
   if(arch.roofed&&d%128<112){
    kbox(d+4,20,top+2.78,.24,.32,8,'#b3bec5');
    kbox(d+4,back+2,top+3.78,.24,.32,8,steel);
    if(d%16===0)kbox(d+4,(20+back)/2,top+2.55,back-18,.22,.18,dark);
    band(d,d+8,21,back,top+2.5,arch.canopy||tint(arch.roof,.78));
   }
   if(d%32===0){
    if(arch.roofed)kbox(d,21,0,.42,top+2.7,.42,'#6f7a80');
    kbox(d+16,22,arch.base+.8,.07,.06,31,steel);
    m=fine;for(let j=0;j<8;j++)kbox(d+j*4,22,arch.base,.06,.9,.06,steel);m=base;
   }
  }
  // Large architectural shapes stay in the opaque batch and remain readable on small displays.
  if(refined){
   for(let d=0;d<TOTAL;d+=32){
    if(!OvalTracks.hasStand(d+16,trackId))continue;
    const last=arch.rows-1,top=arch.base+last*arch.rise+(last>=tier.row?tier.add:0);
    const back=22+arch.rows*arch.depth+(last>=tier.row?tier.add:0);
    // Recessed concourse entrances, lintels and wide supports under the front seating deck.
    panel(d+16,21.88,.12,6.4,arch.base-.22,'#1d2a33');
    kbox(d+12.6,21.65,0,.7,arch.base,.6,'#bbc3c6');
    kbox(d+19.4,21.65,0,.7,arch.base,.6,'#bbc3c6');
    kbox(d+16,21.65,arch.base-.15,.85,.32,7.3,'#d3d8d7');
    panel(d+16,21.60,arch.base-.60,2.8,.32,arch.gantry);
    if(arch.suites){
     // Tall circuits: open, tall terraces with a strong upper hospitality silhouette and glazing bays.
     kbox(d+16,back+4,top+4.3,12,.55,30,'#e4e8e8');
     for(let n=0;n<4;n++){
      kbox(d+4+n*8,back-.3,top+.1,.20,3.7,.24,'#c1ccd1');
      panel(d+4+n*8,back-.42,top+.45,7.5,1.6,n%2?'#375f77':'#27495f');
     }
     kbox(d+16,back-.55,top+2.15,.4,.2,31,'#d1dadd');
    }else if(arch.roofed&&d%128<96){
     // Indianapolis: a lower continuous covered grandstand, with deep roof fascia and beams.
     kbox(d+16,20.15,top+2.6,.7,.75,31,'#455d6b');
     kbox(d+16,20.02,top+3.3,.82,.12,31,'#d2dbdf');
     for(const sd of [d+4,d+20]){
      kbox(sd,(21+back)/2,top+2.05,back-20,.40,.28,'#424e57');
      kbox(sd,21,0,.55,top+2.65,.55,'#a0acb3');
     }
    }
   }
  }
  // Concrete expansion joints, coping and impact scuffs along the outside wall.
  for(let d=0;d<TOTAL;d+=8){
   if(road&&d>=720)continue;
   m=fine;panel(d,17.985,.04,.035,1.17,'#7e8789');
   if(d%24===0){panel(d+2,17.976,.4,2.4,.055,'#929894');panel(d+2.4,17.975,.54,1.5,.03,'#8a9290');}
   m=base;band(d,d+8,17.96,18.25,1.27,'#bfc6c5');
   if(d%96===0){band(d+1,d+5,-11,-7,.026,tint(arch.surface||'#697075',.9),1);}
  }
  // Pit service apron: cabinets, stacked slicks, fuel booms, garage frames and shutter slats.
  for(let i=0;i<33;i++){
   const d=i===0?pit.player:pit.first+(i-1)*pit.spacing,col=crowd[i%crowd.length];
   alignedBox(d-3,-35.8,0,1.1,1.25,1.5,col);
   alignedBox(d-3,-35.8,1.25,1.2,.09,1.6,'#b7c2c6');
   alignedBox(d+3,-36,0,.12,3.6,.12,steel);alignedBox(d+3,-34.8,3.48,2.5,.12,.12,steel);
   m=fine;
   for(let k=0;k<3;k++){alignedBox(d-3,-35.19,.25+k*.27,.035,.025,1.3,'#c3c9ca');}
   // Low-sided cylinders show round stacked tires rather than rectangular blocks.
   const p=trackPoint(d+2,-35.5);
   for(let k=0;k<2;k++)for(let n=0;n<10;n++){
    const a=n*Math.PI/5,b=(n+1)*Math.PI/5,r=.48,y=.05+k*.35;
    const v=(t,h,rr=r)=>[p[0]+Math.cos(t)*rr,h,p[2]+Math.sin(t)*rr];
    m.quad(v(a,y),v(b,y),v(b,y+.31),v(a,y+.31),'#22282c');
    m.quad(v(a,y+.31),v(b,y+.31),v(b,y+.31,.23),v(a,y+.31,.23),'#343b3e');
   }
   m=base;
   band(d-1,d+2,-32,-31.7,.071,'#454e53',1);band(d-1,d+2,-29.2,-28.9,.071,'#454e53',1);
  }
  for(let d=pit.player-30;d<pit.merge-10;d+=arch.garageStep){
   for(let door=-arch.garageLength/2+4;door<arch.garageLength/2;door+=8){
    alignedBox(d+door-3,-36.75,.1,.3,arch.garageHeight*.72,.2,'#e2e5e1');alignedBox(d+door+3,-36.75,.1,.3,arch.garageHeight*.72,.2,'#e2e5e1');
    m=fine;for(let h=refined?3.2:.45;h<3.2;h+=.36)alignedBox(d+door,-36.86,h,.04,.035,5.6,'#67737b');m=base;
   }
   alignedBox(d,-36.6,arch.garageHeight*.78,.22,.3,arch.garageLength,'#364852');
  }
  // Start line: Indianapolis keeps its yard of bricks, the others a painted chequer.
  if(arch.startLine==='bricks'){for(let row=0;row<3;row++)for(let j=0;j<40;j++)band(startLine()+row*.3,startLine()+row*.3+.27,-14+j*.7,-14+j*.7+.66,.04,(j+row)%3?'#99543c':'#bd7d59');}else{for(let row=0;row<2;row++)for(let j=0;j<24;j++)band(startLine()+row,startLine()+row+1,-14+j*28/24,-14+(j+1)*28/24,.04,(j+row)%2?'#f4eee2':'#232731');}
  // Pit lane, tower, and bridge are actual world geometry.
  for(let d=pit.paveStart;d<pit.paveEnd;d+=8){band(d,d+8,-35,-25,.015,'#7b8085',1);band(d,d+8,-25,-20,.015,'#646b70',1);band(d,d+8,-20,-18,.015,'#697075',1);band(d,d+8,-34.9,-34.7,.04,'#ede54a');if(d%16===0)band(d,d+8,-25.1,-24.9,.05,'#f1f0dd');}
  if(arch.startLine==='bricks')band(startLine(),startLine()+.35,-35,-18,.065,'#f4eee2');
  for(let i=0;i<33;i++){const slot=i===0?pit.player:pit.first+(i-1)*pit.spacing;band(slot-4,slot+4,-33.7,-26,.03,i===0?'#bd9331':'#626f80');band(slot-4,slot-3.8,-34,-25.5,.06,'#f7e5a4');band(slot+3.8,slot+4,-34,-25.5,.06,'#f7e5a4');}
  // Physical pit divider: one shared layout defines its visible ends and collision limits.
  for(let d=pit.wallStart;d<pit.wallEnd;d+=8){
   const dd=Math.min(d+8,pit.wallEnd),l=pit.wallLateral,w=pit.wallWidth/2;
   const a=trackPoint(d,l+w),b=trackPoint(dd,l+w),c=trackPoint(d,l-w),e=trackPoint(dd,l-w);
   m.quad([a[0],a[1],a[2]],[b[0],b[1],b[2]],[b[0],b[1]+1.30,b[2]],[a[0],a[1]+1.30,a[2]],'#e7e9df');
   m.quad([e[0],e[1],e[2]],[c[0],c[1],c[2]],[c[0],c[1]+1.30,c[2]],[e[0],e[1]+1.30,e[2]],'#9ba5a7');
   band(d,dd,l-w,l+w,1.31,'#faf5db');
   // Contrasting foot stripe makes the continuous separator legible at racing speed.
   const aa=trackPoint(d,l+w+.012),bb=trackPoint(dd,l+w+.012);
   m.quad([aa[0],aa[1]+.12,aa[2]],[bb[0],bb[1]+.12,bb[2]],[bb[0],bb[1]+.32,bb[2]],[aa[0],aa[1]+.32,aa[2]],d%32<16?'#cfab39':'#424b50');
  }
  // Mark both protected ends; leave the entry and exit corridors unobstructed.
  for(const d of [pit.wallStart,pit.wallEnd]){const p=trackPoint(d,pit.wallLateral);alignedBox(d,pit.wallLateral,p[1],pit.wallWidth,1.30,1.4,'#dcb84c');}
  // Each circuit uses a different garage silhouette, outside the service apron.
  for(let d=pit.player-30;d<pit.merge-10;d+=arch.garageStep){
   const h=arch.garageHeight,len=arch.garageLength;
   if(refined){
    // Actual open bays: rear wall, side walls and roof, rather than a solid cuboid with painted doors.
    alignedBox(d,-48.8,0,.4,h,len,arch.wall);
    for(const side of [-1,1])alignedBox(d+side*len/2,-43,0,12,h,.4,arch.wall);
    alignedBox(d,-43,0,12,.10,len,'#7c8588');
    alignedBox(d,-43,h-.22,12,.22,len,'#46535b');
    for(let door=-len/2+4;door<len/2;door+=8){
     alignedBox(d+door,-48.54,.2,.12,h*.65,6.2,'#25333f');
     alignedBox(d+door-3.35,-42.6,0,11,h,.35,'#8d999e');
     alignedBox(d+door,-36.8,h*.72,.35,h*.28,6.2,arch.wall);
     alignedBox(d+door,-35.9,h*.72-.10,2.3,.18,7.1,coastal?'#e4e7e4':'#7e939f');
     alignedBox(d+door,-35.9,h*.72-.28,2.3,.08,7.1,'#303e48');
     // Team cabinets and a workbench sit inside the recess, clear of the service and traffic lanes.
     alignedBox(d+door-1.5,-46.6,.1,1.2,1.45,2.2,crowd[Math.abs(Math.floor((d+door)/8))%crowd.length]);
     alignedBox(d+door+1.2,-46,.8,1.4,.18,2.3,'#bbc4c7');
     alignedBox(d+door+1.2,-46,.1,.8,.7,1.8,'#384750');
    }
    alignedBox(d,-36.65,h-.45,.6,.50,len+.5,arch.gantry);
   }else alignedBox(d,-43,0,12,h,len,arch.wall);
   for(let door=-len/2+4;!refined&&door<len/2;door+=8){alignedBox(d+door,-36.95,.15,.12,h*.72,5.8,'#37414b');alignedBox(d+door,-36.8,h*.72, .16,.35,6.1,arch.roof);}
   if(arch.garageRoof==='pitched'){
    for(let side of [-1,1]){const a=trackPoint(d-len/2,-43+side*6.8),b=trackPoint(d+len/2,-43+side*6.8),c=trackPoint(d+len/2,-43),e=trackPoint(d-len/2,-43);m.quad([a[0],h,a[2]],[b[0],h,b[2]],[c[0],h+2,c[2]],[e[0],h+2,e[2]],arch.roof);}
   }else{alignedBox(d,-43,h,13,.4,len+1,arch.roof);if(arch.garageRoof==='deck'){alignedBox(d,-43,h+.4,10,2.6,len-4,arch.wall);alignedBox(d,-37.9,h+1,.12,1.4,len-7,arch.glass);}}
  }
  // Signature pieces: what makes each circuit recognisable from the cockpit.
  function landmarks(){
   if(trackId==='indianapolis'){
    alignedBox(pit.merge+10,-48,0,4,33,5,'#bcc7ca');alignedBox(pit.merge+10,-45.9,3,.12,27,4.5,'#243242');
    for(let h=5;h<30;h+=2)alignedBox(pit.merge+10,-45.8,h,.14,.22,3.5,'#e4ca60');
    // The pagoda: stacked decks, glass bands and balcony rails.
    for(let level=0;level<5;level++){alignedBox(380,-63,level*3.5,17-level*1.8,3,21-level*1.7,'#84979f');alignedBox(380,-63,level*3.5+1,17.15-level*1.8,1.2,21.1-level*1.7,'#294350');}
    for(let level=0;level<5;level++){const w=18.5-level*1.8,len=23-level*1.7,y=level*3.5+3;alignedBox(380,-63,y,w,.25,len,'#ccd5d6');m=fine;for(let z=-len/2+2;z<len/2;z+=2.5)alignedBox(380+z,-63+w/2-.7,y-2,.10,1.2,.10,steel);m=base;}
   }else if(trackId==='milwaukee'){
    // A compact, wide press box and low covered terraces give a short-oval scale.
    alignedBox(240,41,0,11,9,66,'#c9b89b');alignedBox(240,35.4,6.5,.15,2,61,arch.glass);alignedBox(240,41,9,14,.6,72,arch.roof);
    alignedBox(390,-57,0,11,10,15,arch.wall);alignedBox(390,-51.4,7,.12,2,13,arch.glass);alignedBox(390,-57,10,13,.4,17,arch.roof);
   }else if(trackId==='pocono'){
    // A horizontal control building, spaced garage halls and open grandstands.
    alignedBox(440,-65,0,16,6,82,arch.wall);alignedBox(440,-65,6,13,5,58,'#e4e4d8');alignedBox(440,-58.4,7,.15,2.8,54,arch.glass);alignedBox(440,-65,11,17,.5,65,arch.roof);
    for(let d=160;d<870;d+=180){alignedBox(d,53,0,8,5,10,'#c9ccca');alignedBox(d,53,5,10,.4,12,arch.roof);}
   }else if(trackId==='daytona'){
    alignedBox(620,-65,0,18,19,27,'#d1dadd');alignedBox(620,-65,19,27,5,40,arch.wall);alignedBox(620,-51.4,19.8,.14,2.9,37,arch.glass);alignedBox(620,-65,24,29,.5,43,arch.roof);
    for(let d=160;d<960;d+=160){const p=trackPoint(d,52);m.box(p[0],p[1],p[2],.6,29,.6,'#9aabb5');m.box(p[0],p[1]+27,p[2],6,1.5,1.2,'#eee6c9');}sign('SEABREEZE',600,58,24,40,'#225e92');
    m.quad([-200,.01,200],[-200,.01,730],[90,.01,790],[140,.01,250],'#237baf');
   }else if(trackId==='talladega'){
    // Infield camping, the superspeedway signature: motorhomes with coloured awnings.
    const rv=['#e8e4d8','#d9d2bf','#c9ced3','#f1efe6'],aw=['#c43a2f','#2f5f9e','#e0b53a','#2f8a4a'];
    for(let i=0;i<200;i++){const d=(i*97.31)%TOTAL,lat=-(75+(i*53)%250);if(d>pit.paveStart-60&&d<pit.paveEnd+80&&lat>-90)continue;alignedBox(d,lat,0,2.5,3,8.6,rv[i%4]);alignedBox(d,lat+2.1,2.3,2,.08,5,aw[(i>>2)%4]);}
    // Tall press tower rising behind the main grandstand.
    const s=startLine()+20,y=lift(s,84);alignedBox(s,84,0,16,y+40,36,arch.wall);for(let k=0;k<5;k++)alignedBox(s,75.9,y+14+k*5.2,.15,2.4,34,arch.glass);alignedBox(s,84,y+40,18,.6,38,arch.roof);
    sign('RED CLAY',startLine()+420,-80,2,40,'#1f4f8f');
   }else if(trackId==='bristol'){
    // Centre-hung video board over the infield: the coliseum's focal point.
    const {cx,cz}=bounds;m.box(cx,0,cz,1.4,36,1.4,'#5d6670');m.box(cx,36,cz,15,9,15,'#1d232b');
    const begin=m.data.length/9;for(const [dx,dz,w,l] of [[7.55,0,.1,13],[-7.55,0,.1,13],[0,7.55,13,.1],[0,-7.55,13,.1]])m.box(cx+dx,36.8,cz+dz,w,7.4,l,'#7fc3ff');(m.materials??=[]).push({begin,end:m.data.length/9,type:12});
    m.box(cx,45,cz,16,.8,16,arch.gantry);
    sign('STEEL BOWL',620,-40,2,30,'#8c1f24');
   }else if(trackId==='phoenix'){
    // Saguaro cacti across the desert, palms at the paddock and a low adobe press building.
    const green='#40693b';
    for(let i=0;i<120;i++){const out=i%3!==0,d=(i*61.7)%TOTAL,lat=out?70+(i*37)%240:-(60+(i*29)%90);if(!out&&d>pit.paveStart-40&&d<pit.paveEnd+60)continue;if(out&&lat<95&&OvalTracks.hasStand(d,trackId))continue;
     const h=3.4+(i%5)*.9;alignedBox(d,lat,0,.6,h,.6,green);
     if(i%2){alignedBox(d+.7,lat,h*.45,.45,.4,1.1,green);alignedBox(d+1.1,lat,h*.45,.45,h*.32,.45,green);}
     if(i%3===1){alignedBox(d-.7,lat,h*.55,.45,.4,1.1,green);alignedBox(d-1.1,lat,h*.55,.45,h*.25,.45,green);}}
    for(let k=0;k<10;k++){const d=pit.merge+30+k*14,lat=-58-(k%2)*6,h=9+k%3;alignedBox(d,lat,0,.45,h,.45,'#6b5236');alignedBox(d,lat,h,3.8,.35,1.2,'#2f6b35');alignedBox(d,lat,h,1.2,.35,3.8,'#2f6b35');}
    const s=startLine()+40,y=lift(s,60);alignedBox(s,60,0,10,y+7,44,'#c98f62');alignedBox(s,54.9,y+3.5,.15,2.4,40,arch.glass);alignedBox(s,60,y+7,12,.5,46,arch.roof);
   }else if(trackId==='darlington'){
    // The Darlington stripe: rubber and paint scuffs on the outside wall, heaviest where the turns tighten.
    for(let d=0;d<TOTAL;d+=3){const k=Math.abs(curvature(d-startLine()));if(k<.0035)continue;const heavy=k>.0058,n=Math.sin(d*.37)*.6+Math.sin(d*1.13)*.4;if(n<(heavy?-.5:.3))continue;panel(d,17.955,.12+.2*Math.abs(Math.sin(d*2.1)),2.8,heavy?.62:.38,'#2a2c2f');}
    sign('HOLD YOUR LINE',1450,-46,2,40,'#9e2b2f');
    const s=startLine()+30,y=lift(s,56);alignedBox(s,56,0,9,y+9,40,'#d9d4c8');alignedBox(s,51.4,y+5,.15,2.4,36,arch.glass);alignedBox(s,56,y+9,11,.5,42,arch.roof);
   }else if(trackId==='gateway'){
    // A lit stainless arch on the skyline beyond turns 3-4, facing the track.
    const cx=bounds.cx,cz=bounds.cz-bounds.r-360,H=190,L=95,begin=m.data.length/9,P=s=>[cx+s,H*(1-(s/L)**2),cz];
    for(let i=0;i<40;i++){const s0=-L+2*L*i/40,s1=-L+2*L*(i+1)/40,a=P(s0),b=P(s1),tx=b[0]-a[0],ty=b[1]-a[1],n=Math.hypot(tx,ty),nx=-ty/n,ny=tx/n,w0=(4+7*Math.abs(s0)/L)/2,w1=(4+7*Math.abs(s1)/L)/2;
     m.quad([a[0]-nx*w0,a[1]-ny*w0,cz],[b[0]-nx*w1,b[1]-ny*w1,cz],[b[0]+nx*w1,b[1]+ny*w1,cz],[a[0]+nx*w0,a[1]+ny*w0,cz],'#dfe6ee');}
    (m.materials??=[]).push({begin,end:m.data.length/9,type:12});
    sign('RIVER BEND',680,-44,2,34,'#2c4f86');
   }else if(trackId==='michigan'){
    // Infield lake, a tall scoreboard pylon near the start line and a dock.
    const {cx,cz}=bounds,lr=Math.min(150,bounds.r*.28);for(let i=0;i<32;i++){const a=i/32*Math.PI*2,b=(i+1)/32*Math.PI*2;m.tri([cx,.02,cz],[cx+Math.cos(a)*lr*1.6,.02,cz+Math.sin(a)*lr],[cx+Math.cos(b)*lr*1.6,.02,cz+Math.sin(b)*lr],'#2d6f9e');}
    m.box(cx+lr*1.6-12,0,cz,24,.5,3,'#8a6a48');
    const p=trackPoint(startLine()+60,-75);m.box(p[0],0,p[2],3,40,3,'#5d6670');const begin=m.data.length/9;m.box(p[0],40,p[2],18,11,1.2,'#9ad0ff');(m.materials??=[]).push({begin,end:m.data.length/9,type:12});m.box(p[0],51,p[2],19,.8,2,arch.gantry);
    sign('GREAT LAKES',startLine()+700,-70,2,40,'#2f6b3f');
   }
  }
  landmarks();
  const gantry=startLine()+12;sign(OvalTracks.definitions[trackId].name.replace(' OVAL',''),gantry,0,13,30,arch.gantry);
  for(const side of [-1,1]){const p=trackPoint(gantry,side*19);m.box(p[0],p[1],p[2],.5,18,.5,'#839096');}
  sign('PIT',pit.entry-5,-28,5,6,'#225e4d');sign('BOX',pit.merge-10,-37,5,6,'#294b71');
  // Mowed stripes across the infield and surroundings.
  {const begin=m.data.length/9,{cx,cz}=bounds,E=bounds.r+240;for(let z=cz-E;z<cz+E;z+=48)m.quad([cx-E,-.11,z],[cx-E,-.11,z+24],[cx+E,-.11,z+24],[cx+E,-.11,z],arch.groundStripe);if(groundMaterial)(m.materials??=[]).push({begin,end:m.data.length/9,type:groundMaterial});}
  // Fictional sponsor panels painted on the outside wall; text runs against travel so it reads from the track.
  function wallBoard(label,d,col){const unit=.13,len=label.length*6*unit,lat=OvalTracks.boundary(d)-.07,v=(s,h,l=lat)=>{const p=trackPoint(d-s,l);return [p[0],p[1]+h,p[2]];};
   m.quad(v(-.3,.1),v(len+.1,.1),v(len+.1,1.15),v(-.3,1.15),col);
   for(let n=0;n<label.length;n++){const glyph=glyphs[label[n]];if(!glyph)continue;for(let row=0;row<7;row++){const bits=glyph[row];for(let k=0;k<bits.length;){if(bits[k]!=='1'){k++;continue;}let e=k;while(e<bits.length&&bits[e]==='1')e++;const s0=(n*6+k)*unit,s1=(n*6+e)*unit-unit*.12,h0=.18+(6-row)*unit,h1=h0+unit*.88;m.quad(v(s0,h0,lat-.02),v(s1,h0,lat-.02),v(s1,h1,lat-.02),v(s0,h1,lat-.02),'#f7f3e6');k=e;}}}
  }
  const sponsors=[['TURBO','#c9302c'],['NITRO','#1f5fae'],['VELOX','#1d7a4a'],['OVAL90','#9a6a08'],['RETRO','#6a3fb0'],['MOTOR','#222a33'],['PISTA','#0e8a8a'],['FAST','#d05a14']];
  for(let d=60,i=0;d<TOTAL-40;d+=150,i++)wallBoard(sponsors[i%sponsors.length][0],d,sponsors[i%sponsors.length][1]);
  // 3-2-1 braking boards before every turn entry.
  {let wasTurn=true,lastEntry=-1e9;for(let d=0;d<TOTAL;d+=4){const turn=Math.abs(curvature(d-startLine()))>.002;if(turn&&!wasTurn&&d-lastEntry>300){lastEntry=d;for(const [n,off] of (road?[['150',150],['100',100],['50',50]]:[['3',150],['2',100],['1',50]]))sign(n,d-off,urban?OvalTracks.boundary(d-off)+2:road?17:20.6,(urban?0:trackPoint(d-off,20.6)[1])+1.5,road?2.3:1.2,'#1b2530');}wasTurn=turn;}}
  if(road&&!urban){
   // Local vegetation and marshal shelters add scale without per-frame objects.
   const clearScenery=(d,l)=>{const a=trackPoint(d,l);for(let sd=0;sd<TOTAL;sd+=24){const b=trackPoint(sd);if(Math.hypot(a[0]-b[0],a[2]-b[2])<43)return false;}return true;};
   function tree(d,l,h){if(!clearScenery(d,l))return;const p=trackPoint(d,l);m.box(p[0],0,p[2],.65,h*.65,.65,'#695b46');for(let tier=0;tier<3;tier++){const y=h*(.3+tier*.2),r=h*(.32-tier*.055);for(let i=0;i<7;i++){const a=i/7*Math.PI*2,b=(i+1)/7*Math.PI*2;m.tri([p[0]+Math.cos(a)*r,y,p[2]+Math.sin(a)*r],[p[0],y+h*.42,p[2]],[p[0]+Math.cos(b)*r,y,p[2]+Math.sin(b)*r],['#365f3c','#426b43','#4b7448'][(i+tier)%3]);}}}
   for(let d=850;d<TOTAL-180;d+=65){for(const side of [-1,1]){tree(d,side*(55+9*Math.sin(d*.03)),10+3*Math.sin(d*.02));tree(d+17,side*74,13);}}
   for(let d=960;d<TOTAL-200;d+=560){const l=39;if(!clearScenery(d,l+8))continue;alignedBox(d,l,0,4,1.1,5,'#d4d1c4');for(const side of [-1,1])alignedBox(d+side*2,l,1.1,.12,2.3,.12,'#7d8d89');alignedBox(d,l,3.4,5,.2,6,'#336757');sign('POST',d,l,2.1,3,'#254c40');alignedBox(d-1,l-2.2,.3,.48,1.05,.35,'#e88730');alignedBox(d-1,l-2.2,1.35,.3,.3,.3,'#f0c6a0');}
   // Low stacked tire packs sit behind the runoff barrier, never in the driving corridor.
   for(let d=840;d<TOTAL-120;d+=12){if(Math.abs(curvature(d-startLine()))<.0025)continue;const side=-Math.sign(curvature(d-startLine())),l=side*(OvalTracks.boundary(d)+.6);for(let n=0;n<3;n++)alignedBox(d+n*2.2,l,0,.9,.95,1.8,n%2?'#394340':'#303934');}
  }
  if(urban){
   // Narrow terraces and retaining walls follow the hill without covering adjacent streets.
   for(let d=760;d<1920;d+=8){const dd=d+8,e=OvalTracks.boundary(d);for(const side of [-1,1]){
    band(d,dd,side*e,side*(e+6),-.015,'#a49b8c');
    const a=trackPoint(d,side*(e+6)),b=trackPoint(dd,side*(e+6));
    m.quad([a[0],-.1,a[2]],[b[0],-.1,b[2]],[b[0],b[1],b[2]],[a[0],a[1],a[2]],'#8e8b80');
   }}
   const urbanBox=(d,l,y,w,h,len,col)=>alignedBox(d,l,y+OvalTracks.elevation(d),w,h,len,col);
   // Quayside: static water and moored boats beyond the outside barrier.
   for(let d=2250;d<2800;d+=8)band(d,d+8,12,145,-.04,'#246d80',14);
   // Hulls have shaped bows, sloped glazing, rails, teak decks and two roof levels.
   function yacht(d,l,size){const q=trackPoint(d,l),v=(x,y,z)=>[q[0]+q[4]*x+q[3]*z,y,q[2]-q[3]*x+q[4]*z],outline=[[-2.8,-9],[-3.2,-6],[-3.2,4],[-2.4,8],[0,11],[2.4,8],[3.2,4],[3.2,-6],[2.8,-9]];const P=(a,y,k=1)=>v(a[0]*size*k,y,a[1]*size*k);for(let i=0;i<outline.length;i++){const a=outline[i],b=outline[(i+1)%outline.length];m.quad(P(a,.12,.8),P(b,.12,.8),P(b,1.5),P(a,1.5),'#e7e8df');m.tri(v(0,1.52,0),P(a,1.52),P(b,1.52),'#b59974');m.quad(P(a,1.53),P(b,1.53),P(b,1.64,.96),P(a,1.64,.96),'#faf6e9');m.quad(P(a,2.05),P(b,2.05),P(b,2.09),P(a,2.09),'#b8c6c9');if(i%2===0)m.quad(P(a,1.6),P([a[0]+.04,a[1]+.04],1.6),P([a[0]+.04,a[1]+.04],2.09),P(a,2.09),'#b8c6c9');}
    urbanBox(d,l,1.55,4.7*size,1.5,9*size,'#e1e9e7');const start=m.data.length/9;for(const side of [-1,1])m.quad(v(side*2.38*size,1.85,-4*size),v(side*2.38*size,1.85,4.5*size),v(side*1.85*size,3.2,3*size),v(side*1.85*size,3.2,-3.7*size),'#365967');(m.materials??=[]).push({begin:start,end:m.data.length/9,type:15});urbanBox(d,l,3.2,4.6*size,.24,9*size,'#faf6eb');urbanBox(d-1,l,3.44,3*size,1,4.8*size,'#d7e0de');urbanBox(d-1,l,4.45,3.8*size,.18,6*size,'#eeeade');urbanBox(d-1,l,4.6,.13,2.3,.13,'#d9ddcf');}
   for(let d=2270,i=0;d<2780;d+=48,i++){urbanBox(d,15,0,6,.35,38,'#b5b4a8');for(let n=-14;n<=14;n+=7){urbanBox(d+n,16.4,.35,.4,.65,.4,'#454e52');}yacht(d,29,.9+(i%3)*.12);if(i%2===0)yacht(d+12,58,1.35);}
   // Tunneled waterfront section, with individual ribs and ceiling lights.
   for(let d=1940;d<2140;d+=8){band(d,d+8,-10.5,10.5,8,'#676e72');for(const side of [-1,1]){const a=trackPoint(d,side*10.5),b=trackPoint(d+8,side*10.5);m.quad([a[0],1.2,a[2]],[b[0],1.2,b[2]],[b[0],8,b[2]],[a[0],8,a[2]],'#8b9291');}if(d%16<8){urbanBox(d,0,7.8,18,.15,.2,'#485255');const start=m.data.length/9;urbanBox(d,0,7.6,1.6,.12,2.4,'#ffefd0');(m.materials??=[]).push({begin:start,end:m.data.length/9,type:12});}}
   sign('TUNNEL',1930,0,8.3,13,'#2e6576');
   // Buildings have recessed windows, balconies and terracotta roof slabs.
   const safe=(d,l)=>{const a=trackPoint(d,l);for(let sd=0;sd<TOTAL;sd+=20){const b=trackPoint(sd);if(Math.hypot(a[0]-b[0],a[2]-b[2])<30)return false;}return true;};
   base.riviera=[];
   for(let d=760;d<TOTAL-90;d+=64)for(const side of [-1,1]){
    if(side===1&&d>1770&&d<2850)continue;
    const l=side*34;if(!safe(d,l))continue;
    const style=(Math.floor(d/64)+(side>0?1:0))%3,h=18+(Math.floor(d/64)%4)*3.35;
    const p=trackPoint(d,l),front=-side*8.5,stone='#f2e9d5',metal='#72664e',cream=['#e9dfc8','#e5e8e3','#e4c7b4'][style],begin=m.data.length/9;
    // One rigid local frame keeps floors level on the hillside; foundation reaches the ground.
    const P=(x,y,z)=>[p[0]+p[4]*x+p[3]*z,p[1]+y,p[2]-p[3]*x+p[4]*z];
    function box(x,y,z,w,hh,len,col){const start=m.data.length;m.box(x,y,z,w,hh,len,col);for(let i=start;i<m.data.length;i+=9){const [xx,yy,zz,nx,ny,nz]=m.data.slice(i,i+6);const q=P(xx,yy,zz);m.data[i]=q[0];m.data[i+1]=q[1];m.data[i+2]=q[2];m.data[i+3]=p[4]*nx+p[3]*nz;m.data[i+5]=-p[3]*nx+p[4]*nz;}}
    function face(z,y,w,hh,col,offset=.03,glass=false){const x=front-side*offset,q=[P(x,y,z-w/2),P(x,y,z+w/2),P(x,y+hh,z+w/2),P(x,y+hh,z-w/2)],start=m.data.length/9;if(side<0)q.reverse();m.quad(...q,col);if(glass)(m.materials??=[]).push({begin:start,end:m.data.length/9,type:15});}
    box(0,-p[1],0,17,h+p[1],32,cream);box(0,0,0,17.2,1,32.2,'#b5aa98');
    for(const y of [3.6,h-.6,h])box(0,y,0,17.6,.22,32.6,stone);
    for(const z of [-12,-6,0,6,12]){face(z,.6,4,2.6,'#28424b',.04,true);face(z,.6,.10,2.6,metal,.08);}
    for(const z of [-2.5,2.5])box(front-side*.25,.2,z,.45,3,.45,stone);
    box(front-side*1.1,3,0,2.8,.25,6.4,style===1?'#789093':'#294e49');
    for(const z of [-4,4]){box(front-side*.8,.1,z,1,.7,1.4,'#c5bca9');box(front-side*.8,.8,z,.9,1,1.3,'#3c5945');}
    for(let y=4.2;y<h-2.5;y+=3.35){
     if(style===1){face(0,y,29,2.25,'#456f80',.03,true);for(let z=-14;z<=14;z+=3.5)face(z,y,.12,2.25,stone,.07);box(front-side*.85,y-.18,0,2.1,.22,30,stone);face(0,y,29,.85,'#709397',1.92,true);face(0,y+.85,30,.07,stone,1.95);}
     else for(const z of [-12,-6,0,6,12]){face(z,y-.12,3.9,2.5,stone);face(z,y,3.2,2.1,'#375767',.06,true);face(z,y,.10,2.1,stone,.1);face(z,y+1.45,3.2,.09,stone,.1);box(front-side*.18,y+2.4,z,.45,.17,4.2,stone);box(front-side*.75,y-.25,z,1.7,.2,4.25,stone);face(z,y+.65,4,.07,metal,1.62);face(z,y,4,.06,metal,1.62);for(let dz=-1.8;dz<1.81;dz+=.6)face(z+dz,y,.055,.7,metal,1.62);if(style===2&&y<5)box(front-side*.8,y+2.4,z,1.85,.18,4.2,'#294e49');}
    }
    if(style!==1)for(const z of [-15.5,15.5])box(front-side*.15,3.75,z,.35,h-4,.48,stone);
    if(style===0){box(0,h+.25,0,15,1.6,29,'#50686a');box(0,h+1.85,0,12,.25,25,'#71817a');for(const z of [-12,12]){box(0,h+.2,z,8,1.9,5,stone);box(0,h+2.1,z,8.4,.2,5.4,'#70867c');box(0,h+2.3,z,5.4,.7,3,'#70867c');}}
    else{box(1,h+.25,0,12,1.5,25,style===1?stone:'#b68165');for(const z of [-9,9])for(const x of [-4,4])box(x,h+1.75,z,.16,1.8,.16,metal);for(let z=-10;z<=10;z+=2)box(0,h+3.55,z,9,.13,.17,stone);for(const z of [-12,12]){box(0,h+1.75,z,8,.5,1,stone);box(0,h+2.25,z,7.5,.55,.8,'#42604b');}}
    base.riviera.push({d,side,style,height:h,elevation:p[1],begin,end:m.data.length/9});
   }
   // Armco rail profiles and lamp posts outside the collision surface.
   for(let d=800;d<TOTAL-80;d+=8){const e=OvalTracks.boundary(d);for(const side of [-1,1]){for(const y of [.38,.67,.96]){const a=trackPoint(d,side*(e-.03)),b=trackPoint(d+8,side*(OvalTracks.boundary(d+8)-.03));m.quad([a[0],a[1]+y,a[2]],[b[0],b[1]+y,b[2]],[b[0],b[1]+y+.11,b[2]],[a[0],a[1]+y+.11,a[2]],'#a4adb0');}if(d%64===0&&!(d>1900&&d<2150)){urbanBox(d,side*(e+1.7),0,.15,7,.15,'#475d65');urbanBox(d,side*(e+.8),7,2,.15,.15,'#5d7279');urbanBox(d,side*(e-.05),6.8,.65,.14,1,'#e2d9b6');}}}
   for(let d=1940;d<2140;d+=8){for(const side of [-1,1]){urbanBox(d,side*10.2,1.4,.15,.08,7.6,'#cfc4a1');urbanBox(d,side*10.2,5,.12,.22,7.6,'#455357');}band(d,d+8,-10,10,.026,'#424b50',1.1);}
   for(let d=760;d<TOTAL-50;d+=8){const e=OvalTracks.boundary(d);for(const side of [-1,1]){band(d,d+8,side*(e-.4),side*(e-.1),.025,'#e5e2d5');if(Math.abs(curvature(d-startLine()))>.004)kerb(d,d+8,side*(e-1.3),side*(e-.4),d%16?'#d1d2c9':'#a23e34');}}
  }
  // Night: floodlight towers with emissive lamp heads.
  if(atmoName==='night'){for(let d=24;d<TOTAL;d+=80){const lat=20.9,y=trackPoint(d,lat)[1];alignedBox(d,lat,y,.35,26,.35,'#56606a');alignedBox(d,lat-.2,y+25,.7,.5,4,'#3a424b');const begin=m.data.length/9;alignedBox(d,lat-.62,y+25.1,.14,1.2,3.6,'#fff4d6');(m.materials??=[]).push({begin,end:m.data.length/9,type:12});}}
  // Horizon: layered silhouettes (tree lines, ridges, peaks, skyline) drawn behind everything in their own pass.
  {const bd=new Mesh(),N=240;let seed=[...trackId].reduce((v,c)=>(Math.imul(v,31)+c.charCodeAt(0))>>>0,7);const rnd=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
   for(const L of [...(arch.backdrop||[])].sort((a,b)=>b.r-a.r)){const R=bounds.r+L.r,ph=[rnd()*6.28,rnd()*6.28,rnd()*6.28],hs=[];
    for(let i=0;i<N;i++){const a=i/N*Math.PI*2,n=(Math.sin(a*3+ph[0])*.5+Math.sin(a*7+ph[1])*.3+Math.sin(a*17+ph[2])*.2)*.5+.5;let h;
     if(L.type==='ridge')h=L.h[0]+(L.h[1]-L.h[0])*n;
     else if(L.type==='peaks')h=L.h[0]+(L.h[1]-L.h[0])*n*(.55*Math.abs(Math.sin(a*9+ph[0]))**.7+.45*Math.abs(Math.sin(a*23+ph[1]))**2);
     else if(L.type==='trees')h=L.h[0]+(L.h[1]-L.h[0])*(.5*n+.5*rnd());
     else{const t=((i/N-L.sector[0])%1+1)%1;h=t<L.sector[1]-L.sector[0]?(i%2&&hs[i-1]>0?hs[i-1]:L.h[0]+(L.h[1]-L.h[0])*rnd()**1.5):-1;}
     hs.push(h);}
    const P=(ang,y)=>[bounds.cx+Math.cos(ang)*R,y,bounds.cz+Math.sin(ang)*R];
    const layerBegin=bd.data.length/9;
    for(let i=0;i<N;i++){const h0=hs[i],h1=L.type==='city'?h0:hs[(i+1)%N];if(h0<0)continue;const a=i/N*Math.PI*2,b=(i+1)/N*Math.PI*2,hb=h1<0?h0:h1,o=bd.data.length;bd.quad(P(a,-40),P(b,-40),P(b,hb),P(a,h0),L.color);
     // The horizon shader reads arc position, height fraction and column top from the normal slot.
     [[a,0,h0],[b,0,hb],[b,1,hb],[a,0,h0],[b,1,hb],[a,1,h0]].forEach(([ang,t,top],k)=>{bd.data[o+k*9+3]=ang*R;bd.data[o+k*9+4]=t;bd.data[o+k*9+5]=top;});}
    (bd.materials??=[]).push({begin:layerBegin,end:bd.data.length/9,type:13+({trees:.1,ridge:.2,peaks:.3,city:.4}[L.type]||.2)});
   }
   base.backdrop=bd;}
  // v76: human-scale trackside layers, baked once into the existing two batches.
  // Keep scenery clear of every section of a winding circuit, not just its local edge.
  const routeSamples=[];for(let sd=0;sd<TOTAL;sd+=12)routeSamples.push(trackPoint(sd,0));
  function sceneryClear(d,l,r=6){const p=trackPoint(d,l);return routeSamples.every(q=>Math.hypot(p[0]-q[0],p[2]-q[2])>Math.max(urban?18:road?42:25,r+19));}
  // Resurfaced panels have broken edges rather than an identical repeated stripe.
  for(let d=96,i=0;d<TOTAL;d+=184,i++){
   const edge=urban?Math.min(OvalTracks.boundary(d),OvalTracks.boundary(d+18))-1:13;
   const l=Math.max(-edge+2,Math.min(edge-3,[-8,3,-2,8][i%4]));
   const tone=tint(arch.surface||'#697075',i%3===0?.93:1.035);
   for(let j=0;j<3;j++)band(d+j*5,d+(j+1)*5,l+(j%2)*.18,l+2.2+(j%2)*.12,.028,tone,1.1);
   m=fine;band(d,d+.09,l,l+2.2,.033,tint(tone,.82));band(d+15,d+15.09,l,l+2.2,.033,tint(tone,.82));m=base;
  }
  // Access bays add depth, section colours and a visible pedestrian scale to terraces.
  for(let d=80,i=0;d<TOTAL;d+=128,i++){
   if(!OvalTracks.hasStand(d,trackId))continue;
   const h=arch.base,accent=arch.seats[i%arch.seats.length];
   panel(d,21.48,.15,5.8,Math.max(.6,h-.3),'#14242d');
   kbox(d,21.1,h-.2,1.6,.22,6.8,accent);
   for(const side of [-1,1])kbox(d+side*3.15,21.2,0,.38,h,.38,'#ced2cc');
   panel(d,21.05,h+.1,5.8,.55,accent);
   // A pair of spectators at the entrance and metal crowd barriers stay in near detail.
   m=fine;for(const sd of [d-1,d+1.6]){
    panel(sd,21.35,.16,.32,.65,'#263641');panel(sd,21.33,.81,.48,.65,crowd[(i+2)%crowd.length]);panel(sd,21.31,1.46,.25,.28,'#c99776');
   }
   for(const sd of [d-4.4,d+4.4]){panel(sd,20.9,.55,1.8,.06,steel);panel(sd,20.9,1.05,1.8,.06,steel);for(const shift of [-.8,0,.8])kbox(sd+shift,20.9,.1,.045,1,.045,steel);}
   m=base;
  }
  // Open spectator areas: seaside canopies, desert pavilions or forest-edge picnic areas.
  for(let d=780,i=0;d<TOTAL-100;d+=256,i++){
   if(urban||OvalTracks.hasStand(d,trackId))continue;
   const l=Math.max(road?58:35,OvalTracks.boundary(d)+10);
   if(!sceneryClear(d,l,9))continue;
   const desert=trackId==='phoenix',coast=trackId==='daytona',roof=desert?'#c39065':coast?'#e8e6d4':arch.roof;
   band(d-8,d+8,l-6,l+6,.015,desert?'#ad946f':'#8c9486');
   for(const ds of [-4.5,4.5])for(const ls of [-3,3])kbox(d+ds,l+ls,0,.13,3.1,.13,steel);
   for(const side of [-1,1]){const a=trackPoint(d-5,l+side*3.7),b=trackPoint(d+5,l+side*3.7),c=trackPoint(d+5,l),e=trackPoint(d-5,l);m.quad([a[0],a[1]+3.1,a[2]],[b[0],b[1]+3.1,b[2]],[c[0],c[1]+4.1,c[2]],[e[0],e[1]+4.1,e[2]],roof);}
   kbox(d,l,.7,1.3,.13,3,'#a58b68');for(const side of [-1,1])kbox(d,l+side*1,.4,.35,.12,3.5,'#93836b');
   m=fine;for(let j=0;j<4;j++){const sd=d-3+j*1.8;panel(sd,l-4,.1,.30,.7,'#293846');panel(sd,l-4,.8,.5,.65,crowd[(i+j)%6]);panel(sd,l-4,1.45,.24,.28,'#d1a17b');}m=base;
  }
  // Team transporters behind the garage line, with distinct cabins and recessed windows.
  for(let d=pit.player+35,i=0;d<pit.merge-25;d+=96,i++){
   const l=-61;if(!sceneryClear(d,l,12))continue;
   kbox(d,l,.65,3.0,3.2,11.5,crowd[i%6]);kbox(d+7,l,.5,2.8,2.7,3.3,'#d5dce0');
   kbox(d+7.5,l,2.35,2.84,.6,1.8,'#263e4c');kbox(d,l,3.85,3.1,.12,11.7,'#e5e8e5');
   m=fine;for(const sd of [d-3.8,d+3.5,d+7.8])for(const side of [-1,1])kbox(sd,l+side*1.5,.18,.22,.85,.85,'#20262a');panel(d,l+1.51,1.7,7,.3,'#e8e8e0');m=base;
  }
  if(urban){
   // Waterfront promenade sits between the barriers and the existing marina.
   for(let d=2260;d<2780;d+=8)band(d,d+8,13,18,.08,'#bcb7a5');
   for(let d=2272;d<2770;d+=32){
    kbox(d,17.6,.1,.13,4.5,.13,'#394c52');kbox(d,17.6,4.6,.7,.16,.7,'#ddd9c4');
    m=fine;panel(d+10,16.9,.55,2.7,.36,'#887862');kbox(d+10,16.4,.5,.6,.1,2.7,'#a49276');
    for(const ds of [-1,1])kbox(d+10+ds,16.5,.1,.08,.45,.08,steel);m=base;
   }
  }
  fine.materials=[{begin:0,end:fine.data.length/9,type:7},...(fine.materials||[])];base.details=fine;structureShadows.materials=[{begin:0,end:structureShadows.data.length/9,type:6}];base.shadows=structureShadows;return base;
 }
 // Visual suspension only; never changes grip, steering or collision physics.
 function carTransform(p,steer=0){
  const angle=Math.atan2(p[3],p[4])+steer,g=p[6]||0,up=norm([-p[3]*g,1,-p[4]*g]);
  const right=norm(cross(up,[Math.sin(angle),0,Math.cos(angle)])),forward=cross(right,up),c=Math.cos(p[5]||0),s=Math.sin(p[5]||0);
  const r=right.map((v,i)=>v*c+up[i]*s),u=up.map((v,i)=>v*c-right[i]*s);
  return new Float32Array([...r,0,...u,0,...forward,0,p[0],p[1],p[2],1]);
 }
 // Sample only strips drawn by buildTrack, in the same raw track coordinates.
 function kerbRise(d,x){
  const track=OvalTracks.definitions[trackId];
  if(track.kind!=='road')return 0;
  const raw=((d+startLine())%TOTAL+TOTAL)%TOTAL,seg=Math.floor(raw/8)*8;
  let t;
  if(track.urban){
   if(seg<760||seg>=TOTAL-50||Math.abs(curvature(seg-startLine()))<=.004)return 0;
   t=(Math.abs(x)-(OvalTracks.boundary(seg)-1.3))/.9;
  }else{
   t=(Math.abs(x)-14.3)/1.2;
   if(t<0||t>1||Math.abs(curvature(seg-startLine()))<=.001)return 0;
   const pit=OvalTracks.pit(trackId);
   if(x<0&&seg>=pit.paveStart&&seg<pit.paveEnd)return 0;
  }
  if(t<0||t>1)return 0;
  return t<.32?.018+.04*t/.32:.058-.03*(t-.32)/.68;
 }
 function wheelContacts(d,lateral,yaw=0){
  const center=point(d,lateral),b=center[5]||0,co=Math.cos(yaw),si=Math.sin(yaw);
  return [[-1.08,1.42],[1.08,1.42],[-1.08,-1.34],[1.08,-1.34]].map(([x,z])=>{
   const along=z*co-x*Math.cos(b)*si,side=x*Math.cos(b)*co+z*si,p=point(d+along,lateral+side);
   return Math.max(-.10,Math.min(.10,(kerbRise(d+along,lateral+side)+p[1]-center[1]-(OvalTracks.elevation(d+along+startLine())-OvalTracks.elevation(d+startLine()))-x*Math.sin(b))/Math.cos(b)));
  });
 }
 function createBodyMotion(){
  const state={pitch:0,roll:0,heave:0},rates={pitch:0,roll:0,heave:0};let previous=null,previousSpeed=0,previousTrack=null;
  Object.defineProperties(state,{wheels:{value:new Float32Array(4)},travel:{value:new Float32Array(4)}});
  const clamp=(v,limit)=>Math.max(-limit,Math.min(limit,v));
  function reset(){for(const k of ['pitch','roll','heave']){state[k]=0;rates[k]=0;}state.wheels.fill(0);state.travel.fill(0);}
  function spring(key,target,dt,omega){const offset=state[key]-target,c=rates[key]+omega*offset,e=Math.exp(-omega*dt);state[key]=target+(offset+c*dt)*e;rates[key]=(rates[key]-omega*c*dt)*e;}
  function update(d,speed,steering,clock,service=false,lateralPosition=0,yaw=0){
   const elapsed=previous===null?0:clock-previous,changed=previousTrack!==trackId;
   const acceleration=elapsed>0?clamp((speed-previousSpeed)/3.6/elapsed,22):0;
   previous=clock;previousSpeed=speed;previousTrack=trackId;
   if(changed||elapsed<0||elapsed>.25||service){reset();return state;}
   if(!elapsed)return state;
   const moving=Math.min(1,Math.max(0,speed)/100),v=speed/3.6,lateral=clamp(v*v*curvature(d)-9.81*Math.sin(bank(d)),30);
   const w=wheelContacts(d,lateralPosition,yaw);state.wheels.set(w);
   const front=(w[0]+w[1])/2,rear=(w[2]+w[3])/2,left=(w[0]+w[2])/2,right=(w[1]+w[3])/2;
   spring('pitch',clamp(-acceleration*(acceleration<0?.00195:.0015)-(front-rear)/2.76,.035),elapsed,14);
   spring('roll',clamp(-lateral*moving*.00055-steering*moving*.008+(right-left)/2.16,.025),elapsed,12);
   // Banking loads the springs; a crest unloads them, a dip compresses them.
   const raw=d+startLine(),bend=bank(d),vertical=v*v*(OvalTracks.grade(raw+4)-OvalTracks.grade(raw-4))/8;
   const load=clamp(Math.abs(v*v*curvature(d)*Math.sin(bend))+vertical,22);
   spring('heave',(front+rear)/2-load*.00024,elapsed,22);
   for(let i=0;i<4;i++)state.travel[i]=clamp(w[i]-state.heave+(i<2?1.42:-1.34)*state.pitch-(i%2?1.08:-1.08)*state.roll,.12);
   return state;
  }
  return {update,state};
 }
 // Presentation only: bounded, time-based camera response; never feeds the car physics.
 function createCameraMotion(){
  const state={pitch:0,roll:0,heave:0};let previous=null,key=null;
  function update(body,clock,mode,strength=0,enabled=true){
   strength=Math.max(0,Math.min(1,strength));const dt=previous===null?0:clock-previous,changed=key!==mode;previous=clock;key=mode;
   if(!enabled||!strength||changed||dt<0||dt>.25){state.pitch=state.roll=state.heave=0;return state;}
   if(!dt)return state;
   const clamp=(v,limit)=>Math.max(-limit,Math.min(limit,v)),gain=1-Math.exp(-dt*10),factor=mode==='cockpit'?1:.65;
   const target={pitch:clamp(-body.pitch*.45,.016),roll:clamp(body.roll*.35,.009),heave:clamp(body.heave*.45,.025)};
   for(const k of Object.keys(state))state[k]+=(target[k]*strength*factor-state[k])*gain;
   return state;
  }
  return {update};
 }
 function create(canvas){const gl=canvas.getContext('webgl',{antialias:true,alpha:false,powerPreference:'high-performance'});if(!gl)return null;
  const vertex='attribute vec3 aPosition;attribute vec3 aNormal;attribute vec3 aColor;attribute vec3 aWheel;attribute float aMaterial;attribute float aPart;attribute vec2 aDecal;uniform vec4 uDamage;uniform mat4 uModel;uniform mat4 uView;uniform mat4 uProjection;uniform vec4 uMotion;uniform float uPit;uniform float uHeave;uniform vec4 uWheelHeights;uniform float uWingOpen;uniform mat4 uLightMatrix;uniform vec3 uCrowd;uniform float uCrowdTime;varying vec3 vColor;varying vec3 vNormal;varying vec3 vWorld;varying vec3 vLocal;varying vec2 vInfo;varying vec4 vUV;varying vec4 vShadow;vec3 rx(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z);}vec3 ry(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);}vec3 rz(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(c*p.x-s*p.y,s*p.x+c*p.y,p.z);}void main(){vec3 p=aPosition,n=aNormal;if(aPart>2.1&&aPart<2.3){vec3 hinge=vec3(0.,1.32,-1.81);p=rx(p-hinge,uWingOpen*.95)+hinge;n=rx(n,uWingOpen*.95);}float damage=0.;if(aPart>.5&&aPart<1.5)damage=uDamage.x;else if(aPart<2.5&&aPart>1.5)damage=uDamage.y;else if(aPart<3.5&&aPart>2.5)damage=uDamage.z;else if(aPart>3.5)damage=uDamage.w;if(aPart>.5&&aPart<2.5){if(damage>=.99){p=vec3(0.,.2,aPart<1.5?2.1:-2.);}else{p.y-=abs(p.x)*damage*.28;p.z+=p.x*damage*.18;}}else if(aPart>2.5){p.x*=1.-damage*.32;p.y-=damage*.09*(.5+.5*sin(p.z*19.));}if(aWheel.z>.5){vec3 center=vec3(aWheel.x,.49,aWheel.y);p=rx(p-center,uMotion.x);n=rx(n,uMotion.x);float steer=aWheel.y>0.?uMotion.y:0.;p=ry(p,steer)+center;n=ry(n,steer);p.y+=aWheel.y>0.?(aWheel.x<0.?uWheelHeights.x:uWheelHeights.y):(aWheel.x<0.?uWheelHeights.z:uWheelHeights.w);if(uPit>=0.){float pull=smoothstep(1.6,3.,uPit)*(1.-smoothstep(4.2,5.8,uPit));p.x+=sign(aWheel.x)*pull*.72;}}else{p=rz(rx(p-vec3(0.,.49,0.),uMotion.z),uMotion.w)+vec3(0.,.49,0.);n=rz(rx(n,uMotion.z),uMotion.w);p.y+=uHeave;}vec4 world=uModel*vec4(p,1.0);if(aMaterial>7.28&&aMaterial<7.4){float ph=(aMaterial-7.3)*700.;float near=1.-smoothstep(30.,170.,distance(world.xz,uCrowd.xy));float hop=max(0.,sin(uCrowdTime*(4.+mod(ph,2.7))+ph));world.y+=hop*hop*(.04+.18*near*uCrowd.z);}vec4 eye=uView*world;vColor=mix(aColor,vec3(.08,.10,.12),damage*.62);vNormal=mat3(uModel)*n;vWorld=world.xyz;vLocal=aPosition;vUV=vec4(world.xz*.65,aDecal);vInfo=vec2(-eye.z,aMaterial);vShadow=uLightMatrix*world;gl_Position=uProjection*eye;}';
  const fragment="#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\nvarying vec3 vColor;varying vec3 vNormal;varying vec3 vWorld;varying vec3 vLocal;varying vec2 vInfo;varying vec4 vUV;varying vec4 vShadow;\nuniform vec3 uEye;uniform float uGloss;uniform float uCarSurface;uniform float uAlpha;uniform sampler2D uGrain;uniform sampler2D uDecals;uniform sampler2D uShadowMap;\nuniform vec3 uLight;uniform vec3 uLightColor;uniform float uAmbient;uniform vec3 uEnvLow;uniform vec3 uEnvHigh;uniform vec3 uFogColor;uniform vec2 uFogRange;uniform vec3 uGrade;uniform float uWet;\nuniform float uShadowOn;uniform float uNight;uniform float uBrake;uniform vec4 uTireDirt;uniform float uRainLight;uniform float uClock;uniform vec4 uTunnel;uniform float uUrban;uniform float uExposure;uniform float uRaw;uniform samplerCube uEnvMap;uniform float uEnvOn;uniform vec2 uWear;\nvec3 filmic(vec3 c){vec3 x=max(c,0.);x=x*x*uExposure;x=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14);return mix(clamp(c,0.,1.),sqrt(clamp(x,0.,1.)),.65);}\nvec3 grade(vec3 c){if(uRaw>.5)return c;c=filmic(c);c*=uGrade.z;float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,uGrade.y);return (c-.5)*uGrade.x+.5;}\nfloat hash3(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}\n// What a glossy surface reflects: sky above, the stadium ring at the horizon (floodlights at night), ground below.\nvec3 envSky(vec3 r){\n vec3 sky=mix(uEnvLow,uEnvHigh,smoothstep(-.02,.6,r.y));\n float band=1.-smoothstep(0.,.14,abs(r.y-.04));\n float lamps=step(.92,fract(atan(r.z,r.x)*9.549))*step(.06,r.y)*(1.-step(.14,r.y))*uNight;\n vec3 stands=mix(uEnvLow*1.6+vec3(.04),vec3(1.,.97,.88)*1.4,lamps);\n return mix(r.y>0.?sky:uEnvLow*.55,stands,band*.8);\n}\nvec3 envColor(vec3 r){if(uEnvOn>.5)return textureCube(uEnvMap,r,1.).rgb;return envSky(r);}\nfloat unpackDepth(vec4 c){return dot(c,vec4(1.,1./255.,1./65025.,1./16581375.));}\n// Car shadows from the light-space depth map, 4-tap PCF.\nfloat shadowAt(float bias){\n if(uShadowOn<.5)return 0.;\n vec3 s=vShadow.xyz/vShadow.w*.5+.5;\n if(s.x<.002||s.x>.998||s.y<.002||s.y>.998||s.z>=1.)return 0.;\n // Bilinear depth comparisons: four reads, continuous edges instead of four hard levels.\n vec2 grid=s.xy*1024.-.5,weight=fract(grid),uv=(floor(grid)+.5)/1024.;\n float o=1./1024.;\n float a=step(unpackDepth(texture2D(uShadowMap,uv))+bias,s.z);\n float b=step(unpackDepth(texture2D(uShadowMap,uv+vec2(o,0.)))+bias,s.z);\n float c=step(unpackDepth(texture2D(uShadowMap,uv+vec2(0.,o)))+bias,s.z);\n float d=step(unpackDepth(texture2D(uShadowMap,uv+vec2(o,o)))+bias,s.z);\n float edge=min(min(s.x,1.-s.x),min(s.y,1.-s.y));\n return mix(mix(a,b,weight.x),mix(c,d,weight.x),weight.y)*smoothstep(.002,.055,edge);\n}\nvoid main(){\n float depth=vInfo.x,mat=vInfo.y,fog=smoothstep(uFogRange.x,uFogRange.y,depth);fog=max(fog,(1.-exp(-depth/2600.))*.35);vec3 viewDir=normalize(vWorld-uEye);vec3 fogC=uFogColor+uLightColor*pow(max(dot(viewDir,normalize(uLight)),0.),5.)*.2*(1.-uNight);\n if(mat>13.5&&mat<14.5){vec3 view=normalize(uEye-vWorld);vec2 w=vWorld.xz;vec3 wn=normalize(vec3(.12*sin(w.x*.45+uClock*.8)+.05*cos(w.y*.8-uClock),1.,.1*cos(w.y*.36+uClock*.7)));float f=pow(1.-max(dot(wn,view),0.),3.);vec3 reflection=envColor(reflect(-view,wn));float sun=pow(max(dot(wn,normalize(normalize(uLight)+view)),0.),100.);vec3 water=mix(vColor*(uAmbient+.25),reflection,.3+.5*f)+uLightColor*sun*.7;gl_FragColor=vec4(grade(mix(water,fogC,fog)),1.);return;}\n if(mat>14.5&&mat<15.5){vec3 view=normalize(uEye-vWorld),n=normalize(vNormal);float f=pow(1.-abs(dot(n,view)),3.);vec3 glass=mix(vColor*.55,envColor(reflect(-view,n)),.35+.45*f);gl_FragColor=vec4(grade(mix(glass,fogC,fog)),1.);return;}\n if(mat>7.5){\n  if(mat>12.5){vec3 bq=vNormal;float t=clamp(bq.y,0.,1.),u=bq.x,top=bq.z,kind=floor((mat-13.)*10.+.5);vec3 toEye=normalize(vec3(uEye.x-vWorld.x,0.,uEye.z-vWorld.z)),Lh=normalize(vec3(uLight.x,0.,uLight.z)+vec3(1e-4));float facing=max(dot(toEye,Lh),0.)*(1.-uNight),detail=1.-smoothstep(500.,1700.,depth),glow=0.;vec3 base=vColor;if(kind<1.5){float n=texture2D(uGrain,vec2(u*.0021,vWorld.y*.0032)).r*.6+texture2D(uGrain,vec2(u*.0067,vWorld.y*.01)).r*.4-.5;base*=(1.+n*1.5*(.4+.6*detail))*mix(.6,1.12,smoothstep(.5,1.,t));}else if(kind<3.5){float n=texture2D(uGrain,vec2(u*.0002,vWorld.y*.0004)).r*.55+texture2D(uGrain,vec2(u*.00065,vWorld.y*.0013)).r*.45-.5;float strata=texture2D(uGrain,vec2(u*.00007,vWorld.y*.00045)).r-.5,gully=texture2D(uGrain,vec2(u*.0016,vWorld.y*.00018)).r-.5;float scrub=texture2D(uGrain,vec2(u*.011,vWorld.y*.017)).r-.5;base*=(1.+n*1.5+strata*.9+gully*.6*detail+scrub*.9*detail)*mix(.66,1.12,t);base=mix(base,base*vec3(1.1,.97,.8),clamp(strata*3.+.35,0.,1.)*.55);}else{float hsh=fract(sin(top*12.9898)*43758.5453);base*=mix(.72,1.24,hsh);vec2 cell=vec2(u/2.8,vWorld.y/3.3),f=fract(cell);float win=step(.22,f.x)*step(f.x,.78)*step(.3,f.y)*step(f.y,.8)*step(vWorld.y,top-2.)*step(2.,vWorld.y);float on=step(.58,fract(sin(dot(floor(cell),vec2(12.99,78.23))+top)*43758.5453));float cover=mix(.26,win,detail);base=mix(base,mix(base*.4,uEnvHigh*.75,.5),cover*(1.-uNight)*.8);glow=mix(.11,win*on,detail)*uNight;base*=1.-.5*cover*uNight;}vec3 lit=base*(uAmbient+.24+.36*uLightColor*(.72+.56*facing));float f=.2+.42*smoothstep(1500.,4800.,depth);gl_FragColor=vec4(grade(mix(lit,fogC,f)+vec3(1.,.8,.52)*glow*1.3*(1.-f*.6)),1.);return;}\n  if(mat>11.5){gl_FragColor=vec4(grade(mix(vColor,fogC,fog*.25)),1.);return;}\n  if(mat>9.5){gl_FragColor=vec4(vColor,clamp(mat-10.,0.,1.));return;}\n  vec3 lit=vColor*(uAmbient+.22+.42*uLightColor);gl_FragColor=vec4(grade(mix(lit,fogC,fog)),clamp(mat-8.,0.,1.));return;\n }\n if(mat>5.5&&mat<6.5){float fade=1.-smoothstep(100.,200.,depth);gl_FragColor=vec4(.035,.045,.065,clamp(vColor.r,0.,1.)*fade*(uShadowOn>.5?.55:1.));return;}\n vec3 n=normalize(vNormal),light=normalize(uLight),view=normalize(uEye-vWorld);\n float ndl=max(dot(n,light),0.),sh=shadowAt(.0006+.0014*(1.-ndl)),lit=1.-mix(.75,.42,uWet)*sh;\n float diffuse=ndl*lit,fresnel=pow(1.-max(dot(n,view),0.),4.);\n vec3 environment=envColor(reflect(-view,n));\n float nh=max(dot(n,normalize(light+view)),0.);\n float broad=pow(nh,24.)*lit;\n float sharp=pow(nh,mix(88.,24.,smoothstep(20.,180.,depth)))*(1.-smoothstep(30.,220.,depth)*.8)*lit;\n // Local cavity shading only for car surfaces, including lower graphics settings.\n float cavity=1.;\n if(uCarSurface>.5){\n  float cockpit=(1.-smoothstep(.23,.40,abs(vLocal.x)))*(1.-smoothstep(.28,.58,abs(vLocal.z+.10)))*(1.-smoothstep(.88,1.02,vLocal.y));\n  float undercut=(1.-smoothstep(.30,.53,vLocal.y))*smoothstep(.30,.62,abs(vLocal.x))*(1.-smoothstep(.9,1.15,abs(vLocal.x)))*(1.-smoothstep(1.2,1.7,abs(vLocal.z+.3)));\n  cavity=1.-.26*cockpit-.20*undercut;\n }\n // Hemisphere illumination keeps upward faces open and undersides grounded.\n float skyFacing=clamp(n.y*.5+.5,0.,1.);\n float hemisphere=mix(.64,1.08,skyFacing);\n float ambient=uAmbient*hemisphere*(1.-.20*sh)*cavity;\n vec3 rgb=vColor*(ambient+.19*max(n.y,0.)+.49*diffuse*uLightColor);\n if(mat>.5&&mat<1.5){float refined=step(1.05,mat);float grain=texture2D(uGrain,vUV.xy*mix(1.,1.8,refined)).r-.5;float fade=1.-smoothstep(25.,150.,depth);float aggregate=texture2D(uGrain,vUV.xy*mix(.17,.025,refined)).r-.5;rgb*=1.+grain*mix(.30,.34,refined)*fade+aggregate*mix(.12,.22,refined)*(1.-smoothstep(70.,230.,depth));// Coarse aggregate and fine binder use the existing mipmapped texture.\nfloat chips=texture2D(uGrain,vUV.xy*.42).r;\nfloat chipMask=smoothstep(.60,.70,chips);\nrgb*=1.+(chipMask-.10)*.18*fade;\nrgb*=1.-.4*uWet;rgb+=uWet*(environment*(.16+.6*fresnel)+uLightColor*sharp*.9);if(mat>1.35){float grit=texture2D(uGrain,vUV.xy*4.).r-.5;rgb=vColor*(ambient+.19*max(n.y,0.)+.49*diffuse*uLightColor)*(1.+grit*.95*fade+aggregate*.24)*(1.-.16*uWet);}float m1=texture2D(uGrain,vWorld.xz*.00035).r-.5,m2=texture2D(uGrain,vWorld.xz*.0011+.37).r-.5;rgb*=.92*(1.+m1*.42+m2*.3);rgb+=(1.-uWet)*(environment*fresnel*.12+uLightColor*pow(nh,5.)*.035*lit);}\n else if(mat>.15&&mat<.45){vec2 tg=normalize(vec2(-n.z,n.x)+vec2(1e-4));float u=dot(vWorld.xz,tg),close=1.-smoothstep(18.,130.,depth);float pores=texture2D(uGrain,vec2(u*1.4,vWorld.y*1.4)).r-.5,stain=texture2D(uGrain,vec2(u*.035,vWorld.y*.3)).r-.5,streak=texture2D(uGrain,vec2(u*.45,vWorld.y*.025)).r-.5;float joint=(.5-abs(fract(u/6.)-.5))*6.,seam=1.-smoothstep(.015,.06,joint);rgb*=(1.+pores*.3*close+stain*.45+streak*.35)*(1.-.4*seam*close);if(mat>.28){float k=(mat-.3)/.09,rubs=texture2D(uGrain,vec2(u*.011,vWorld.y*2.4)).r+texture2D(uGrain,vec2(u*.05,vWorld.y*5.)).r*.35;float rub=smoothstep(.56,.68,rubs*.72+k*.06)*k;rgb=mix(rgb,vec3(.05,.05,.055)*(ambient+.25),rub*.75);}rgb*=1.-uWet*.22;}\n // Terrain uses the existing mipmapped grain at three scales; no extra geometry.\n else if(mat>1.5&&mat<1.8){\n  float dry=step(1.65,mat);\n  float patches=texture2D(uGrain,vWorld.xz*.0007).r-.5;\n  float tufts=texture2D(uGrain,vWorld.xz*.045).r-.5;\n  float close=1.-smoothstep(12.,85.,depth);\n  float blades=texture2D(uGrain,vWorld.xz*vec2(.8,.28)).r-.5;\n  rgb*=1.+patches*.85+tufts*.48*(1.-smoothstep(80.,260.,depth))+blades*.45*close;\n  rgb=mix(rgb,rgb*vec3(1.12,.99,.82),max(0.,patches)*mix(.9,.3,dry));\n  rgb*=1.-uWet*mix(.18,.24,dry);\n }\n else if(uAlpha<.9){rgb=mix(vColor*.35,environment,.48+fresnel*.35)+vec3(sharp*.8);}\n else if(mat>6.5){\n rgb=vColor*(ambient+.16*max(n.y,0.)+.49*diffuse*uLightColor);\n if(mat>7.05&&mat<7.25){\n  // Seat plastic: gentle moulding bands and weathering, anchored in world space.\n  float close=1.-smoothstep(15.,65.,depth);\n  float wear=texture2D(uGrain,vec2(vWorld.x+vWorld.z,vWorld.y)*.12).r-.5;\n  float ribs=.5+.5*cos(vWorld.y*32.);\n  rgb*=1.+wear*.22*close-(1.-ribs)*.045*close;\n }\n if(mat>7.28&&uNight>.5){float fl=step(.9975,hash3(vec3(floor(vWorld.xz*.9),floor(uClock*7.))));rgb+=vec3(fl*3.);}\n}\n // Rain light: the rear LED flashes in the wet.\n else if(abs(mat-4.8)<.1){rgb=vColor*(.3+.4*diffuse)+vec3(1.,.08,.05)*uRainLight*1.8;}\n // Satin metal: tinted reflections dominate; broaden the highlight with distance.\n else if(abs(mat-5.)<.15){\n  float metalF=.58+.42*fresnel;\n  float spec=pow(nh,mix(70.,22.,smoothstep(8.,65.,depth)));\n  rgb=vColor*(ambient*.38+.18*diffuse*uLightColor);\n  rgb+=environment*vColor*metalF*.72*cavity;\n  rgb+=uLightColor*vColor*(spec*.62+broad*.16)*lit;\n }\n // Brake disc: glows orange after hard braking.\n else if(abs(mat-4.4)<.15){rgb=vColor*(.28+.45*diffuse)+environment*.12+vec3(1.,.3,.04)*uBrake*1.8;}\n else if(abs(mat-4.)<.2){rgb+=vec3(broad*.035)+environment*fresnel*.06;}\n // Tyre rubber: matte, with sidewall lettering sampled in polar coordinates around the hub.\n else if(abs(mat-3.4)<.15){\n  // Tread stays matte; the sidewall has only a broad, restrained rubber sheen.\n  float sidewall=smoothstep(.13,.22,abs(abs(vLocal.x)-1.08));\n  rgb=vColor*(ambient+.62*diffuse*uLightColor);\n  rgb+=environment*fresnel*mix(.012,.028,sidewall);\n  rgb+=uLightColor*pow(nh,8.)*mix(.008,.026,sidewall)*lit;\n  // Slick tyres retain a continuous tread, with fine rubber abrasion rather than road-car grooves.\n  float tyreClose=1.-smoothstep(3.,16.,depth);\n  float abrasion=texture2D(uGrain,vec2(vLocal.x*1.8,(vLocal.y+vLocal.z)*.65)).r-.5;\n  float scuff=texture2D(uGrain,vec2(vLocal.x*.25,(vLocal.y+vLocal.z)*.12)).r-.5;\n  rgb*=1.+(abrasion*.32+scuff*.18)*tyreClose;float graining=smoothstep(.55,.66,texture2D(uGrain,vec2(vLocal.x*3.2,(vLocal.y+vLocal.z)*1.7)).r);rgb=mix(rgb,vec3(.22,.22,.23)*(ambient+.5*diffuse*uLightColor),uWear.x*(1.-sidewall*.6)*(.45+.45*graining));\n  float dirt=vLocal.z>0.?uTireDirt.x:uTireDirt.y,grass=vLocal.z>0.?uTireDirt.z:uTireDirt.w;\n  float patch=.5+.25*sin(vLocal.z*41.+vLocal.y*29.)+.25*sin(vLocal.y*57.-vLocal.x*33.);\n  float coating=dirt*(.3+.7*smoothstep(.2,.7,patch))*(1.-smoothstep(35.,100.,depth));\n  vec3 soil=mix(vec3(.43,.34,.22),vec3(.30,.34,.15),grass);\n  rgb=mix(rgb,soil*(ambient+.55*diffuse*uLightColor),coating*.8);\n  float cz=vLocal.z>0.?1.42:-1.34;vec2 q=vec2(vLocal.y-.49,vLocal.z-cz);float v=(length(q)-.325)/.065;\n  if(v>0.&&v<1.&&abs(abs(vLocal.x)-1.08)>.18&&depth<25.){float u=fract(sign(vLocal.x)*atan(q.x,q.y)/6.2832*2.);vec4 t=texture2D(uDecals,vec2(u,.6875+(1.-v)*.0625));rgb=mix(rgb,vec3(.86)*(ambient+.3+.5*diffuse),t.a*(1.-smoothstep(12.,25.,depth)));}\n }\n // Resin-coated carbon: low reflectivity and a broad directional highlight.\n else if(abs(mat-3.)<.2){\n  float close=1.-smoothstep(2.,9.,depth);\n  float weave=.5+.5*sin(vLocal.x*150.+sin(vLocal.z*150.))*sin(vLocal.z*150.);\n  float grain=(weave-.5)*.16*close;\n  float resin=.025+.12*fresnel;\n  rgb=vColor*(ambient+.13*max(n.y,0.)+.52*diffuse*uLightColor)*(1.+grain);\n  rgb+=environment*resin*cavity;\n  rgb+=uLightColor*(pow(nh,32.)*.11+sharp*.035)*lit*(1.+grain);\n }\n // Paint: pigmented base coat beneath a separate, neutral clear coat.\n else if(abs(mat-2.)<.2){\n  float coatF=.04+.96*fresnel,coat=coatF*.38;\n  vec3 base=vColor*(ambient+.17*max(n.y,0.)+.56*diffuse*uLightColor);\n  // The varnish takes a little light from the base rather than simply adding white.\n  rgb=base*(1.-coat*.45);\n  rgb+=environment*coat*cavity;\n  float glint=pow(nh,mix(128.,38.,smoothstep(8.,85.,depth)));\n  float paintClose=1.-smoothstep(2.,10.,depth);\n  float finish=texture2D(uGrain,vec2(vLocal.x+vLocal.y,vLocal.z)*.8).r-.5;\n  rgb*=1.+finish*.035*paintClose;\n  rgb+=uLightColor*(glint*.32*(1.+finish*.16*paintClose)+broad*.055)*lit;\n }\n else{rgb+=uGloss*(environment*fresnel*.12+vec3(broad*.12));}\n // Soft sky/ground bounce is independent of the direct sun and costs no texture reads.\n vec3 bounce=mix(vec3(.085,.070,.055),mix(vec3(.12,.16,.21),vec3(.08,.10,.15),uNight),skyFacing);\n rgb+=vColor*bounce*(.45+.35*(1.-ndl))*cavity*(1.-uWet*.25);\n if(vUV.z>=0.){vec4 d=texture2D(uDecals,vUV.zw);rgb=mix(rgb,d.rgb*(ambient+.25+.55*diffuse*uLightColor)+environment*fresnel*.25,d.a);}\n if(uCarSurface>.5&&uWear.y>.001&&((mat>1.8&&mat<3.2)||abs(mat-4.)<.15)){float gn=texture2D(uGrain,vLocal.xz*vec2(2.2,.9)+vLocal.y).r-.5;float grime=uWear.y*(1.-smoothstep(.25,1.05,vLocal.y))*clamp(.62+gn*2.2+(1.-smoothstep(-2.,-.3,vLocal.z))*.4,0.,1.);rgb=mix(rgb,vec3(.2,.17,.13)*(ambient+.45*diffuse*uLightColor),grime*.78);float marble=step(.655,texture2D(uGrain,vLocal.xz*7.+vLocal.y*3.).r)*uWear.y*(1.-smoothstep(.22,.7,vLocal.y))*(1.-smoothstep(4.,16.,depth));rgb=mix(rgb,vec3(.035),marble*.85);}if(uUrban>.5){vec2 axis=uTunnel.zw-uTunnel.xy,q=vWorld.xz-uTunnel.xy;float t=dot(q,axis)/dot(axis,axis),side=length(q-axis*t);if(t>0.&&t<1.&&side<10.7&&vWorld.y<8.2){float entry=smoothstep(0.,.06,t)*smoothstep(0.,.06,1.-t);float lamp=.5+.5*cos(t*length(axis)*.3927);rgb=mix(rgb,rgb*.35+vColor*vec3(.17,.15,.11)*lamp,entry);}}\n float alpha=uAlpha<.9?min(.78,uAlpha+fresnel*.35):uAlpha;\n if(mat>6.5){alpha=1.-smoothstep(55.,180.,depth);if(alpha<.01)discard;}\n gl_FragColor=vec4(grade(mix(rgb,fogC,fog)),alpha);\n}";
  function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
  const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
  const partAttr=gl.getAttribLocation(program,'aPart'),materialAttr=gl.getAttribLocation(program,'aMaterial'),wheelAttr=gl.getAttribLocation(program,'aWheel'),decalAttr=gl.getAttribLocation(program,'aDecal');const attrs=['aPosition','aNormal','aColor'].map(n=>gl.getAttribLocation(program,n)),locs={};for(const n of ['uModel','uView','uProjection','uEye','uGloss','uCarSurface','uAlpha','uMotion','uPit','uGrain','uWheelHeights','uHeave','uWingOpen','uDamage','uLight','uLightColor','uAmbient','uEnvLow','uEnvHigh','uFogColor','uFogRange','uGrade','uWet','uDecals','uShadowMap','uLightMatrix','uShadowOn','uNight','uBrake','uTireDirt','uRainLight','uClock','uTunnel','uUrban','uExposure','uRaw','uEnvMap','uEnvOn','uWear','uCrowd','uCrowdTime'])locs[n]=gl.getUniformLocation(program,n);
  // One small deterministic texture, generated once and mipmapped for distant asphalt.
  const grain=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,grain);const pixels=new Uint8Array(128*128*4);let seed=9137;
  for(let i=0;i<pixels.length;i+=4){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const v=80+(seed>>>24)*.38;pixels[i]=pixels[i+1]=pixels[i+2]=v;pixels[i+3]=255;}
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,128,128,0,gl.RGBA,gl.UNSIGNED_BYTE,pixels);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);gl.generateMipmap(gl.TEXTURE_2D);
  // Optional filtering for grazing angles, capped for mobile GPUs.
  const anisotropy=gl.getExtension('EXT_texture_filter_anisotropic');
  if(anisotropy)gl.texParameterf(gl.TEXTURE_2D,anisotropy.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(4,gl.getParameter(anisotropy.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
  gl.uniform1i(locs.uGrain,0);
  // ---- Decal atlas, drawn once: race numbers, fictional sponsor logos and the tyre sidewall strip ----
  const DECAL={digit:i=>[i*100/1024,0,(i+1)*100/1024,160/1024],sponsor:k=>{const c=k%2,r=Math.floor(k/2);return [c*.5,(192+r*128)/1024,(c+1)*.5,(320+r*128)/1024];}};
  const SPONSORS=[['TURBO','#e8443a'],['NITRO','#3f8cff'],['VELOX','#2fbf71'],['OVAL90','#ffae40'],['RETRO','#b27cff'],['MOTOR','#f4f1e8'],['PISTA','#2cc9c9'],['FAST','#ff7a2e']];
  {const cv=document.createElement('canvas');cv.width=cv.height=1024;const g=cv.getContext('2d');g.textAlign='center';g.textBaseline='middle';
   g.font='italic 900 150px Arial, Helvetica, sans-serif';g.fillStyle='#111';for(let i=0;i<10;i++)g.fillText(String(i),i*100+50,86,94);
   SPONSORS.forEach(([name,col],k)=>{const [u0,v0]=DECAL.sponsor(k),x=u0*1024,y=v0*1024;g.font='italic 900 96px Arial, Helvetica, sans-serif';g.lineJoin='round';g.lineWidth=12;g.strokeStyle='rgba(8,12,20,.9)';g.strokeText(name,x+256,y+58,460);g.fillStyle=col;g.fillText(name,x+256,y+58,460);g.fillRect(x+70,y+106,372,8);});
   g.font='bold 42px Arial, Helvetica, sans-serif';g.textAlign='left';g.fillStyle='#f2f2ea';g.fillText('OVAL90 · RETRO RACING SLICK · OVAL90 · RETRO RACING SLICK · ',6,736);
   if(typeof paintReferenceAtlas==='function')paintReferenceAtlas(g);const tex=gl.createTexture();gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,cv);gl.generateMipmap(gl.TEXTURE_2D);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);}
  // ---- Real-time car shadows (high quality): cars drawn from the light into a packed-depth map ----
  const SHADOW_SIZE=1024,shadowDummy=gl.createTexture();gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,shadowDummy);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));gl.activeTexture(gl.TEXTURE0);
  gl.uniform1i(locs.uDecals,2);gl.uniform1i(locs.uShadowMap,3);gl.uniformMatrix4fv(locs.uLightMatrix,false,identity());
  const shp=gl.createProgram();gl.attachShader(shp,shader(gl.VERTEX_SHADER,'attribute vec3 aPosition;attribute float aPart;uniform float uWingOpen;uniform mat4 uModel;uniform mat4 uLight;void main(){vec3 p=aPosition;if(aPart>2.1&&aPart<2.3){vec2 q=p.yz-vec2(1.32,-1.81);float a=uWingOpen*.95;p.yz=vec2(cos(a)*q.x-sin(a)*q.y,sin(a)*q.x+cos(a)*q.y)+vec2(1.32,-1.81);}gl_Position=uLight*uModel*vec4(p,1.);}'));gl.attachShader(shp,shader(gl.FRAGMENT_SHADER,'#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\nvoid main(){vec4 e=fract(gl_FragCoord.z*vec4(1.,255.,65025.,16581375.));e-=e.yzww*vec4(1./255.,1./255.,1./255.,0.);gl_FragColor=e;}'));gl.linkProgram(shp);
  const shadowOk=gl.getProgramParameter(shp,gl.LINK_STATUS),shPos=gl.getAttribLocation(shp,'aPosition'),shModel=gl.getUniformLocation(shp,'uModel'),shLight=gl.getUniformLocation(shp,'uLight');let shadowTarget=null,shadowBroken=!shadowOk;
  function shadowFbo(){if(shadowTarget||shadowBroken)return shadowTarget;const tex=gl.createTexture();gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,SHADOW_SIZE,SHADOW_SIZE,0,gl.RGBA,gl.UNSIGNED_BYTE,null);for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);gl.bindTexture(gl.TEXTURE_2D,shadowDummy);gl.activeTexture(gl.TEXTURE0);
   const depth=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,depth);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,SHADOW_SIZE,SHADOW_SIZE);const fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
   const ok=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;gl.bindFramebuffer(gl.FRAMEBUFFER,null);if(!ok){shadowBroken=true;return null;}shadowTarget={fb,tex};return shadowTarget;}
  function mul4(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s;}return o;}
  function ortho(size,near,far){return new Float32Array([1/size,0,0,0,0,1/size,0,0,0,0,-2/(far-near),0,0,0,-(far+near)/(far-near),1]);}
  function renderShadows(center,list){const t=shadowFbo();if(!t)return null;const L=norm(atmosphere().light),m=mul4(ortho(42,20,260),look([center[0]+L[0]*120,center[1]+L[1]*120,center[2]+L[2]*120],[center[0],center[1],center[2]]));
   // Lock world-to-light translation to texels, avoiding subpixel crawling as the camera moves.
   m[12]=Math.round(m[12]*SHADOW_SIZE/2)*2/SHADOW_SIZE;
   m[13]=Math.round(m[13]*SHADOW_SIZE/2)*2/SHADOW_SIZE;
   gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,shadowDummy);gl.activeTexture(gl.TEXTURE0);
   gl.bindFramebuffer(gl.FRAMEBUFFER,t.fb);gl.viewport(0,0,SHADOW_SIZE,SHADOW_SIZE);gl.clearColor(1,1,1,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.useProgram(shp);gl.uniformMatrix4fv(shLight,false,m);gl.enableVertexAttribArray(shPos);
   for(const [mesh,model,wing=0] of list){const pa=gl.getAttribLocation(shp,'aPart');gl.uniform1f(gl.getUniformLocation(shp,'uWingOpen'),wing);if(mesh.partBuffer){gl.bindBuffer(gl.ARRAY_BUFFER,mesh.partBuffer);gl.enableVertexAttribArray(pa);gl.vertexAttribPointer(pa,1,gl.FLOAT,false,4,0);}else{gl.disableVertexAttribArray(pa);gl.vertexAttrib1f(pa,0);}gl.uniformMatrix4fv(shModel,false,model);gl.bindBuffer(gl.ARRAY_BUFFER,mesh.buffer);gl.vertexAttribPointer(shPos,3,gl.FLOAT,false,36,0);gl.drawArrays(gl.TRIANGLES,0,mesh.count);}
   gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.clearColor(.2,.5,.9,1);return m;}
  function bindSurfaceUniforms(shadowMatrix,clock){gl.uniform1f(locs.uClock,clock);const urban=trackId==='portazur';gl.uniform1f(locs.uUrban,urban?1:0);if(urban){const a=trackPoint(1940),b=trackPoint(2140);gl.uniform4fv(locs.uTunnel,[a[0],a[2],b[0],b[2]]);}gl.uniform1f(locs.uShadowOn,shadowMatrix?1:0);gl.uniformMatrix4fv(locs.uLightMatrix,false,shadowMatrix||identity());gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,shadowMatrix?shadowTarget.tex:shadowDummy);gl.activeTexture(gl.TEXTURE0);gl.uniform1f(locs.uNight,atmoName==='night'?1:0);gl.uniform1f(locs.uRainLight,rain&&Math.sin(clock*25)>0?1:0);gl.uniform1f(locs.uBrake,0);}

  // Car material classes by colour: tyre rubber, rain light and brake disc get their own shading.
  const specialMaterials=[['#191e25',3.4],['#16191e',3.4],['#ff3028',4.8],['#5a5f66',4.4],['#737c83',4.4]].map(([c,t])=>[color(c),t]);
  function upload(mesh){const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(mesh.data),gl.STATIC_DRAW);let wheelBuffer=null;if(mesh.wheels){const tags=new Float32Array(mesh.data.length/3);for(const w of mesh.wheels)for(let i=w.begin;i<w.end;i++){tags[i*3]=w.x;tags[i*3+1]=w.z;tags[i*3+2]=1;}wheelBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,wheelBuffer);gl.bufferData(gl.ARRAY_BUFFER,tags,gl.STATIC_DRAW);}let partBuffer=null;if(mesh.parts){const tags=new Float32Array(mesh.data.length/9);for(const p of mesh.parts)tags.fill(p.id,p.begin,p.end);partBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,partBuffer);gl.bufferData(gl.ARRAY_BUFFER,tags,gl.STATIC_DRAW);}const types=new Float32Array(mesh.data.length/9);if(mesh.carPaint){const paint=color(mesh.carPaint),metals=['#667581','#b9c3c9','#dadce0','#b8c2c9'].map(color);for(let i=0;i<types.length;i++){const rgb=mesh.data.slice(i*9+6,i*9+9),same=c=>rgb.every((v,j)=>Math.abs(v-c[j])<.001);const special=specialMaterials.find(([c])=>same(c));types[i]=same(paint)?2:special?special[1]:metals.some(same)?5:Math.max(...rgb)<.16?3:4;}}for(const range of mesh.materials||[])types.fill(range.type,range.begin,range.end);const materialBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,materialBuffer);gl.bufferData(gl.ARRAY_BUFFER,types,gl.STATIC_DRAW);let decalBuffer=null;if(mesh.decals?.length){const uv=new Float32Array(mesh.data.length/9*2).fill(-1);for(const q of mesh.decals){const [u0,v0,u1,v1]=q.uv,corner=[[u0,v1],[u1,v1],[u1,v0],[u0,v0]];[0,1,2,0,2,3].forEach((k,j)=>{uv[(q.start+j)*2]=corner[k][0];uv[(q.start+j)*2+1]=corner[k][1];});}decalBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,decalBuffer);gl.bufferData(gl.ARRAY_BUFFER,uv,gl.STATIC_DRAW);}return {pavement:mesh.pavement,carSurface:!!mesh.carPaint,buffer,wheelBuffer,partBuffer,materialBuffer,decalBuffer,count:mesh.data.length/9,glass:mesh.glass?upload(mesh.glass):null,details:mesh.details?upload(mesh.details):null,shadows:mesh.shadows?upload(mesh.shadows):null,backdrop:mesh.backdrop?upload(mesh.backdrop):null};}
  const brokenWing=new Mesh();brokenWing.box(0,0,0,2.2,.07,.45,'#26333c');const debrisMesh=upload(brokenWing);
  let track=upload(buildTrack()),builtTrack=trackId+'|'+atmoName+'|'+rain;const lodStates=new Map(),carMeshes={},carColors=[...new Set(['#ed5f40','#49a1ed','#f4dd59','#e8e7d8','#9d80da','#47cda5','#ff8b08',...(typeof RIVALS!=='undefined'?RIVALS.map(r=>r.base):[])])];for(const c of carColors)carMeshes[c]=[.3,.16,.1].map(detail=>upload(makeCar(c,detail)));
  let playerMesh=null,paintKey='';
  const rivalLayouts=new Map();
  function rivalModel(c,level){const layout=typeof CAR_LAYOUTS!=='undefined'?CAR_LAYOUTS[c.layout]:null;if(!layout)return (carMeshes[c.color]||carMeshes['#ed5f40'])[level];const key=c.layout+'|'+level;if(!rivalLayouts.has(key))rivalLayouts.set(key,upload(makeCar(layout.base,[.3,.16,.1][level],layout)));return rivalLayouts.get(key);}
  function playerModel(paint){const layout=typeof selectedCarLayout==='function'?selectedCarLayout():null,key=paint+'|'+JSON.stringify(layout)+'|'+!!window.referencePrototype;if(key!==paintKey){if(playerMesh){gl.deleteBuffer(playerMesh.buffer);gl.deleteBuffer(playerMesh.materialBuffer);if(playerMesh.wheelBuffer)gl.deleteBuffer(playerMesh.wheelBuffer);if(playerMesh.partBuffer)gl.deleteBuffer(playerMesh.partBuffer);if(playerMesh.decalBuffer)gl.deleteBuffer(playerMesh.decalBuffer);if(playerMesh.glass){gl.deleteBuffer(playerMesh.glass.buffer);gl.deleteBuffer(playerMesh.glass.materialBuffer);}}playerMesh=upload(window.referencePrototype&&typeof buildReferenceCar==='function'?buildReferenceCar(Mesh):makeCar(paint,1,layout));paintKey=key;}return playerMesh;}
  // One reusable contact-shadow batch. Transparent edges preserve the road texture.
  const shadowCapacity=33*6*12*3,shadowData=new Float32Array(shadowCapacity*9);
  const shade={buffer:gl.createBuffer(),materialBuffer:gl.createBuffer(),count:0};
  gl.bindBuffer(gl.ARRAY_BUFFER,shade.buffer);gl.bufferData(gl.ARRAY_BUFFER,shadowData,gl.DYNAMIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER,shade.materialBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(shadowCapacity).fill(6),gl.STATIC_DRAW);
  const shadowAngles=Array.from({length:13},(_,i)=>[Math.cos(i/12*Math.PI*2),Math.sin(i/12*Math.PI*2)]);
  function contactShadow(d,lane,yaw,eye,service=-1,directional=true){
   const origin=point(d,lane*14),range=Math.hypot(origin[0]-eye[0],origin[2]-eye[2]);
   if(range>200||shade.count+216>shadowCapacity)return;
   const cs=Math.cos(yaw),sn=Math.sin(yaw),fade=1-Math.max(0,Math.min(1,(range-140)/60));
   const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
   const pull=service<0?0:smooth((service-1.6)/1.4)*(1-smooth((service-4.2)/1.6))*.72;
   function vertex(xx,zz,opacity){const p=point(d+zz*cs-xx*sn,lane*14+xx*cs+zz*sn),i=shade.count++*9;shadowData[i]=p[0];shadowData[i+1]=p[1]+.075;shadowData[i+2]=p[2];shadowData[i+3]=0;shadowData[i+4]=1;shadowData[i+5]=0;shadowData[i+6]=opacity*fade;shadowData[i+7]=0;shadowData[i+8]=0;}
   function ellipse(x,z,rx,rz,opacity){for(let i=0;i<12;i++){const a=shadowAngles[i],b=shadowAngles[i+1];vertex(x,z,opacity);vertex(x+a[0]*rx,z+a[1]*rz,0);vertex(x+b[0]*rx,z+b[1]*rz,0);}}
   if(directional){const cast=projectedCarShadow(d,lane,yaw);ellipse(cast.x,cast.z,1.30,2.75,cast.opacity);}
   ellipse(0,0,1.16,2.5,service>=0?.30:.42);
   for(const side of [-1,1])for(const z of [-1.34,1.42])ellipse(side*(1.08+pull),z,.43,.62,service>=0?.46:.72);
  }
  function drawContactShadows(d,lane,yaw,eye,cars,pit,shadowMatrix){
   shade.count=0;contactShadow(d,lane,yaw,eye,pit,!shadowMatrix);
   for(const c of cars)if(!c.removed)contactShadow(c.d,c.x,c.motion?.yaw||0,eye,-1,!shadowMatrix);
   gl.bindBuffer(gl.ARRAY_BUFFER,shade.buffer);gl.bufferSubData(gl.ARRAY_BUFFER,0,shadowData.subarray(0,shade.count*9));
   gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
   draw(shade,identity());gl.depthMask(true);gl.disable(gl.BLEND);
  }
  // Sky gradient and cloud clusters are a separate unlit fullscreen pass.
  const skyVertex='attribute vec2 p;varying vec2 uv;void main(){uv=p*.5+.5;gl_Position=vec4(p,1.,1.);}';
  const skyFrag='#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\nvarying vec2 uv;uniform vec3 uSkyLow;uniform vec3 uSkyHigh;uniform vec3 uCloud;uniform float uStars;uniform float uOvercast;uniform vec3 uR;uniform vec3 uU;uniform vec3 uF;uniform vec2 uTan;uniform vec3 uSun;uniform vec3 uSunColor;uniform float uExposure;uniform float uRaw;uniform float uTime;uniform sampler2D uGrain;float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float nz(vec2 p){return (texture2D(uGrain,p).r-.31)/.38;}vec3 filmic(vec3 c){if(uRaw>.5)return c;vec3 x=max(c,0.);x=x*x*uExposure;x=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14);return mix(clamp(c,0.,1.),sqrt(clamp(x,0.,1.)),.65);}void main(){vec3 d=normalize(uF+(uv.x*2.-1.)*uTan.x*uR+(uv.y*2.-1.)*uTan.y*uU);float h=d.y;vec3 sky=mix(uSkyLow,uSkyHigh,pow(clamp(h,0.,1.),.55));sky=mix(sky,uSkyLow*.9,(1.-smoothstep(-.1,0.,h)));float day=1.-step(.01,uStars),s=max(dot(d,uSun),0.);sky+=uSunColor*(pow(s,8.)*.16+pow(s,60.)*.22)*day;float c=0.;if(h>-.03){vec2 q=d.xz/(max(h,0.)+.16)*.011+vec2(uTime*.0012,uTime*.0004);float n=nz(q)*.6+nz(q*2.03+.37)*.24+nz(q*4.1+.71)*.11+nz(q*8.3+.13)*.05;float cover=.56-uOvercast*.5;c=smoothstep(cover,cover+.2,n)*smoothstep(-.03,.12,h);float dense=smoothstep(cover+.04,cover+.38,n);vec3 cc=mix(uCloud,uCloud*vec3(.6,.64,.72),dense*.85);cc+=uSunColor*pow(s,5.)*.4*(1.-dense)*day;sky=mix(sky,cc,c*.96);}sky+=uSunColor*smoothstep(.99955,.9998,s)*2.5*day*(1.-c);if(uStars>0.){vec2 g=floor(vec2(atan(d.z,d.x)*190.,h*260.));sky+=vec3(step(.994,hash(g))*smoothstep(.05,.4,h)*uStars*(1.-c));}gl_FragColor=vec4(filmic(sky),1.);}';
  const sp=gl.createProgram();gl.attachShader(sp,shader(gl.VERTEX_SHADER,skyVertex));gl.attachShader(sp,shader(gl.FRAGMENT_SHADER,skyFrag));gl.linkProgram(sp);if(!gl.getProgramParameter(sp,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(sp));const sa=gl.getAttribLocation(sp,'p'),skyLocs=Object.fromEntries(['uSkyLow','uSkyHigh','uCloud','uStars','uOvercast','uR','uU','uF','uTan','uSun','uSunColor','uExposure','uRaw','uTime','uGrain'].map(n=>[n,gl.getUniformLocation(sp,n)])),sb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,sb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);
  function draw(mesh,model,gloss=0,alpha=1,motion=[0,0,0,0],pit=-1,heave=0,damage=null,wingOpen=0,wheels=null,tireDirt=null){gl.uniform4fv(locs.uTireDirt,tireDirt||[0,0,0,0]);gl.uniform4fv(locs.uWheelHeights,wheels||[0,0,0,0]);gl.uniform1f(locs.uWingOpen,wingOpen);gl.uniform4fv(locs.uDamage,damage?[damage.front||0,damage.rear||0,damage.left||0,damage.right||0]:[0,0,0,0]);if(mesh.partBuffer){gl.bindBuffer(gl.ARRAY_BUFFER,mesh.partBuffer);gl.enableVertexAttribArray(partAttr);gl.vertexAttribPointer(partAttr,1,gl.FLOAT,false,4,0);}else{gl.disableVertexAttribArray(partAttr);gl.vertexAttrib1f(partAttr,0);}gl.uniform1f(locs.uHeave,heave);gl.bindBuffer(gl.ARRAY_BUFFER,mesh.materialBuffer);gl.enableVertexAttribArray(materialAttr);gl.vertexAttribPointer(materialAttr,1,gl.FLOAT,false,4,0);gl.uniform1f(locs.uPit,pit);gl.uniform4fv(locs.uMotion,motion);if(mesh.wheelBuffer){gl.bindBuffer(gl.ARRAY_BUFFER,mesh.wheelBuffer);gl.enableVertexAttribArray(wheelAttr);gl.vertexAttribPointer(wheelAttr,3,gl.FLOAT,false,12,0);}else{gl.disableVertexAttribArray(wheelAttr);gl.vertexAttrib3f(wheelAttr,0,0,0);}if(decalAttr>=0){if(mesh.decalBuffer){gl.bindBuffer(gl.ARRAY_BUFFER,mesh.decalBuffer);gl.enableVertexAttribArray(decalAttr);gl.vertexAttribPointer(decalAttr,2,gl.FLOAT,false,8,0);}else{gl.disableVertexAttribArray(decalAttr);gl.vertexAttrib2f(decalAttr,-1,-1);}}gl.uniform1f(locs.uCarSurface,mesh.carSurface?1:0);gl.uniform1f(locs.uGloss,gloss);gl.uniform1f(locs.uAlpha,alpha);gl.uniformMatrix4fv(locs.uModel,false,model);gl.bindBuffer(gl.ARRAY_BUFFER,mesh.buffer);attrs.forEach((a,i)=>{gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,3,gl.FLOAT,false,36,i*12)});gl.drawArrays(gl.TRIANGLES,0,mesh.count);}
  const transform=carTransform;

  // Rounded reusable crew meshes; articulation changes transforms, never geometry.
  function crewOval(m,c,r,col){const P=(u,v)=>{const a=u*Math.PI*2,b=(.001+v*.998)*Math.PI;return [c[0]+r[0]*Math.cos(a)*Math.sin(b),c[1]+r[1]*Math.cos(b),c[2]+r[2]*Math.sin(a)*Math.sin(b)];};for(let i=0;i<12;i++)for(let j=0;j<7;j++)m.quad(P(i/12,j/7),P((i+1)/12,j/7),P((i+1)/12,(j+1)/7),P(i/12,(j+1)/7),col);}
  const worker=new Mesh();crewOval(worker,[0,.71,0],[.23,.34,.28],'#244d79');
  crewOval(worker,[.06,1.13,0],[.23,.23,.23],'#e5e8ec');crewOval(worker,[.235,1.14,0],[.07,.105,.195],'#142838');
  worker.box(.204,.7,0,.02,.055,.4,'#f29c32');worker.box(-.03,.9,0,.25,.04,.44,'#e7e8de');
  for(const side of [-1,1]){crewOval(worker,[-.14,.3,side*.17],[.27,.15,.135],'#244d79');crewOval(worker,[.04,.13,side*.19],[.17,.15,.13],'#1c293b');worker.box(.12,.01,side*.19,.36,.105,.21,'#171d25');}
  const crewMesh=upload(worker),arm=new Mesh();
  for(const side of [-1,1]){crewOval(arm,[.26,.65,side*.24],[.27,.10,.10],'#315f8a');crewOval(arm,[.49,.59,side*.22],[.14,.10,.085],'#d4d9d8');}
  const armMesh=upload(arm),tool=new Mesh();tool.box(0,0,0,.32,.13,.14,'#ced5db');tool.box(-.08,-.16,0,.1,.17,.1,'#222b37');crewOval(tool,[.18,.065,0],[.06,.065,.065],'#e5aa3c');const gun=upload(tool);
  const fuelRig=new Mesh();fuelRig.box(-3.45,0,-.65,.48,1.25,.48,'#ccd3db');fuelRig.box(-3.46,.95,-.38,.3,.19,.035,'#172835');
  for(let i=0;i<20;i++){const t=i/19;crewOval(fuelRig,[-3.2+t*2.32,.85+Math.sin(t*Math.PI)*.45,-.65],[.09,.09,.10],'#232b36');}
  fuelRig.box(-.95,.79,-.65,.22,.17,.2,'#abb6c0');const fuelMesh=upload(fuelRig);
  const replacement=new Mesh();replacement.box(0,.2,0,2.3,.08,.45,'#e2e8ec');replacement.box(0,.29,-.1,2.15,.06,.19,'#ed9931');for(const side of [-1,1])replacement.box(side*1.12,.16,0,.045,.28,.52,'#25374b');const repairMesh=upload(replacement);
  const spare=new Mesh();spare.wheel(0,0);const spareMesh=upload(spare);
  const jack=new Mesh();jack.box(0,0,0,.72,.14,1.1,'#e6bd25');jack.box(0,.1,0,.16,.25,.2,'#b8c6cf');const jackMesh=upload(jack);
  // Driver's left sleeve, cuff and clenched glove. Pivot at the shoulder.
  let celebrationArm=null;
  function waveDriver(base,t){
   if(!celebrationArm){const m=new Mesh();
    function rings(a,b,r,s,col){for(let j=0;j<10;j++){const q=j*Math.PI/5,w=(j+1)*Math.PI/5;
     const pt=(c,k,h)=>[c[0]+k*Math.cos(h),c[1],c[2]+k*Math.sin(h)];
     m.quad(pt(a,r,q),pt(a,r,w),pt(b,s,w),pt(b,s,q),col);}}
    rings([0,0,0],[-.11,.19,.035],.075,.063,'#e7e8e7');rings([-.11,.19,.035],[-.13,.37,.06],.065,.046,'#c5cbd1');
    rings([-.13,.37,.06],[-.14,.415,.06],.054,.058,'#252e3c');rings([-.14,.415,.06],[-.14,.49,.065],.064,.058,'#ecefed');
    rings([-.14,.49,.065],[-.14,.51,.065],.058,.003,'#b1bcc8');celebrationArm=upload(m);}
   const mat=localModel(base,-.145,.885,-.20),a=.75*Math.max(0,1-t/.48)-.18*Math.sin(t*5),c=Math.cos(a),s=Math.sin(a);
   for(let i=0;i<3;i++){const x=mat[i],y=mat[4+i];mat[i]=x*c+y*s;mat[4+i]=y*c-x*s;}draw(celebrationArm,mat,1);
  }
  function localModel(base,xx,yy,zz,flip=false){const m=new Float32Array(base);m[12]+=base[0]*xx+base[4]*yy+base[8]*zz;m[13]+=base[1]*xx+base[5]*yy+base[9]*zz;m[14]+=base[2]*xx+base[6]*yy+base[10]*zz;if(flip){for(const i of [0,1,2,8,9,10])m[i]*=-1;}return m;}
  function pitCrew(base,t,repair=false,serviceClock=t,changeTires=true,refueling=true){const approach=Math.min(1,t/.9),retreat=Math.max(0,(t-7)/1),away=(1-approach+retreat)*1.05;
   const pull=Math.max(0,Math.min(1,(t-1.6)/1.4))*(1-Math.max(0,Math.min(1,(t-4.2)/1.6)));
   if(changeTires)for(const side of [-1,1])for(const z of [-1.34,1.42]){
    const xx=side*(2.1+away+pull*.32),bob=t<1||t>7?Math.sin(t*20)*.04:0;
    draw(crewMesh,localModel(base,xx,bob,z,side>0));
    draw(armMesh,localModel(base,xx,bob+Math.sin(t*8)*.022,z,side>0));
    const vibration=(t>1&&t<1.8||t>5.8&&t<7)?Math.sin(t*90)*.025:0;
    draw(gun,localModel(base,side*(1.45+away+pull*.7),.6+vibration,z),.5);
    // Replacement is carried in, then the used wheel is placed beside the crew.
    const installed=Math.max(0,Math.min(1,(t-3.2)/1));
    draw(spareMesh,localModel(base,side*(2.8+away-installed*.35),0,z+.65));
   }
   if(changeTires)draw(jackMesh,localModel(base,0,0,2.35));
   if(refueling&&t<7){draw(fuelMesh,base,.35);draw(crewMesh,localModel(base,-2.25,0,-.3));draw(armMesh,localModel(base,-2.25,.2,-.3));}
   // Repair station and mechanic are visible while the extra repair time is served.
   if(repair){draw(crewMesh,localModel(base,-1.4,.05,2.55));draw(armMesh,localModel(base,-1.4,.05+Math.sin(serviceClock*12)*.04,2.55));draw(repairMesh,localModel(base,-2.6,.2,2.65),.6);}

  }
  // Pace car: low-poly sedan with an alternating amber light bar.
  const paceBody=new Mesh();paceBody.box(0,.22,0,1.92,.6,4.9,'#eef0f2');paceBody.box(0,.82,-.3,1.66,.5,2.5,'#1c2a36');paceBody.box(0,.24,2.47,1.84,.2,.06,'#20262d');paceBody.box(0,.5,2.47,1.5,.08,.05,'#f4f1d0');paceBody.box(0,.42,-2.47,1.7,.1,.05,'#d0302a');for(const s of [-1,1])paceBody.box(s*.97,.55,0,.02,.12,4.6,'#d0302a');for(const xw of [-.84,.84])for(const zw of [-1.55,1.5])paceBody.wheel(xw,zw);
  const paceMesh=upload(paceBody),lampL=new Mesh(),lampR=new Mesh();lampL.box(-.38,1.32,-.3,.66,.13,.28,'#ffb21c');lampR.box(.38,1.32,-.3,.66,.13,.28,'#ffb21c');const lampBar=new Mesh();lampBar.box(0,1.32,-.3,1.5,.1,.3,'#2a2f36');
  const lampMeshes=[upload(lampL),upload(lampR)],barMesh=upload(lampBar);
  // ---- Race effects: tire smoke, rain spray, sparks and persistent skid marks ----
  const FX_LIMIT={high:{smoke:520,sparks:220,skid:1},medium:{smoke:260,sparks:120,skid:1},low:{smoke:70,sparks:50,skid:0}};
  const particles=[],sparks=[],skidLast=new Map(),HEX=Array.from({length:7},(_,i)=>[Math.cos(i/6*Math.PI*2),Math.sin(i/6*Math.PI*2)]);let fxClock=null,skidHead=0,skidFilled=0;
  function dynMesh(verts){const m={buffer:gl.createBuffer(),materialBuffer:gl.createBuffer(),count:0,data:new Float32Array(verts*9),mat:new Float32Array(verts)};gl.bindBuffer(gl.ARRAY_BUFFER,m.buffer);gl.bufferData(gl.ARRAY_BUFFER,m.data,gl.DYNAMIC_DRAW);gl.bindBuffer(gl.ARRAY_BUFFER,m.materialBuffer);gl.bufferData(gl.ARRAY_BUFFER,m.mat,gl.DYNAMIC_DRAW);return m;}
  const SKID_CAP=1400,smokeMesh=dynMesh(520*18),sparkMesh=dynMesh(220*18),skidMesh=dynMesh(SKID_CAP*6);
  function flushDyn(m,count){m.count=count;if(!count)return;gl.bindBuffer(gl.ARRAY_BUFFER,m.buffer);gl.bufferSubData(gl.ARRAY_BUFFER,0,m.data.subarray(0,count*9));gl.bindBuffer(gl.ARRAY_BUFFER,m.materialBuffer);gl.bufferSubData(gl.ARRAY_BUFFER,0,m.mat.subarray(0,count));}
  function clearFx(){particles.length=0;sparks.length=0;skidHead=0;skidFilled=0;skidLast.clear();skidMesh.count=0;}
  function put(m,i,x,y,z,col,mat){const o=i*9;m.data[o]=x;m.data[o+1]=y;m.data[o+2]=z;m.data[o+3]=0;m.data[o+4]=1;m.data[o+5]=0;m.data[o+6]=col[0];m.data[o+7]=col[1];m.data[o+8]=col[2];m.mat[i]=mat;}
  // Camera-facing hexagon: opaque centre, transparent rim, so puffs and sparks read as soft blobs.
  function hexagon(m,n,x,y,z,size,alpha,col,base,R,U){if(n+18>m.mat.length)return n;for(let i=0;i<6;i++){const A=HEX[i],B=HEX[i+1];put(m,n++,x,y,z,col,base+alpha);put(m,n++,x+(R[0]*A[0]+U[0]*A[1])*size,y+(R[1]*A[0]+U[1]*A[1])*size,z+(R[2]*A[0]+U[2]*A[1])*size,col,base);put(m,n++,x+(R[0]*B[0]+U[0]*B[1])*size,y+(R[1]*B[0]+U[1]*B[1])*size,z+(R[2]*B[0]+U[2]*B[1])*size,col,base);}return n;}
  function wheelPoint(d,lane,yaw,xx,zz){const cs=Math.cos(yaw),sn=Math.sin(yaw);return point(d+zz*cs-xx*sn,lane*14+xx*cs+zz*sn);}
  function addSkid(key,p,alpha){const last=skidLast.get(key);if(!last){skidLast.set(key,p);return;}const dx=p[0]-last[0],dz=p[2]-last[2],len=Math.hypot(dx,dz);if(len<.35)return;skidLast.set(key,p);if(len>4)return;
   const nx=-dz/len*.14,nz=dx/len*.14,y1=last[1]+.035,y2=p[1]+.035,i=skidHead*6,col=[.05,.05,.055],v=[[last[0]-nx,y1,last[2]-nz],[last[0]+nx,y1,last[2]+nz],[p[0]+nx,y2,p[2]+nz],[last[0]-nx,y1,last[2]-nz],[p[0]+nx,y2,p[2]+nz],[p[0]-nx,y2,p[2]-nz]];
   v.forEach((q,k)=>put(skidMesh,i+k,q[0],q[1],q[2],col,8+alpha));
   gl.bindBuffer(gl.ARRAY_BUFFER,skidMesh.buffer);gl.bufferSubData(gl.ARRAY_BUFFER,i*36,skidMesh.data.subarray(i*9,i*9+54));gl.bindBuffer(gl.ARRAY_BUFFER,skidMesh.materialBuffer);gl.bufferSubData(gl.ARRAY_BUFFER,i*4,skidMesh.mat.subarray(i,i+6));
   skidHead=(skidHead+1)%SKID_CAP;skidFilled=Math.min(SKID_CAP,skidFilled+1);skidMesh.count=skidFilled*6;}
  function spawnPuff(p,vx,vz,alpha,wet,limit){if(particles.length>=limit)particles.shift();const r=()=>Math.random()-.5;particles.push({x:p[0]+r()*.4,y:p[1]+.25,z:p[2]+r()*.4,vx:vx*(.2+Math.random()*.2)+r()*1.5,vy:wet?.3+Math.random()*.4:.6+Math.random()*.8,vz:vz*(.2+Math.random()*.2)+r()*1.5,age:0,life:wet?.6+Math.random()*.3:1.3+Math.random()*.8,size:wet?.5:.45,grow:wet?3.4:2.4,alpha,color:wet?[.78,.8,.84]:[.86,.86,.88]});}
  function runFx(extras,dt,eye,R,U){
   const q=FX_LIMIT[extras.quality]||FX_LIMIT.high,share=q.smoke/520;
   if(dt>0){
    for(const e of extras.emit||[]){const pts=[wheelPoint(e.d,e.x,e.yaw||0,-1.08,-1.34),wheelPoint(e.d,e.x,e.yaw||0,1.08,-1.34)],range=Math.hypot(pts[0][0]-eye[0],pts[0][2]-eye[2]);if(range>230)continue;const v=e.speed/3.6,vx=pts[0][3]*v,vz=pts[0][4]*v;
     if(e.skid>.2){pts.forEach((p,k)=>{if(Math.random()<e.skid*dt*40*(share+.15))spawnPuff(p,vx,vz,Math.min(.5,e.skid*.45),false,q.smoke);if(q.skid)addSkid(e.key+':'+k,p,Math.min(.55,.22+e.skid*.35));});}
     else{skidLast.delete(e.key+':0');skidLast.delete(e.key+':1');}
     if(e.wet&&e.speed>90&&range<150){const rate=Math.min(1,(e.speed-90)/150)*dt*34*(share+.15);pts.forEach(p=>{if(Math.random()<rate)spawnPuff(p,vx,vz,.2,true,q.smoke);});}
    }
    for(const b of extras.bursts||[]){const p=point(b.d,b.x*14),count=Math.min(30,6+b.strength*1.2)*(q.sparks/220+.2),s=(b.speed||0)/3.6,lx=p[4],lz=-p[3],away=-(b.side||0);for(let i=0;i<count;i++){if(sparks.length>=q.sparks)sparks.shift();const spread=away*2.5+(Math.random()-.5)*4;sparks.push({x:p[0],y:p[1]+.3,z:p[2],vx:p[3]*s*.6+lx*spread,vy:1+Math.random()*3.5,vz:p[4]*s*.6+lz*spread,age:0,life:.35+Math.random()*.45});}}
    for(const p of particles){p.age+=dt;const drag=Math.exp(-1.6*dt);p.vx*=drag;p.vz*=drag;p.vy*=Math.exp(-.8*dt);p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;}
    for(const k of sparks){k.age+=dt;k.vy-=9.8*dt;k.x+=k.vx*dt;k.y+=k.vy*dt;k.z+=k.vz*dt;}
    for(const list of [particles,sparks]){let w=0;for(const it of list)if(it.age<it.life)list[w++]=it;list.length=w;}
   }
   let n=0;for(const p of particles){const t=p.age/p.life;n=hexagon(smokeMesh,n,p.x,p.y,p.z,p.size+p.grow*t,p.alpha*(1-t)*Math.min(1,p.age*8),p.color,8,R,U);}flushDyn(smokeMesh,n);
   n=0;for(const k of sparks){const t=k.age/k.life;n=hexagon(sparkMesh,n,k.x,k.y,k.z,.13*(1-t*.5),1-t*t,[1,.82-.4*t,.4-.3*t],10,R,U);}flushDyn(sparkMesh,n);
  }
  // ---- Liveries: accent stripes, helmet and number panels layered over the shared car meshes ----
  const DIGITS={0:['111','101','101','101','111'],1:['010','110','010','010','111'],2:['111','001','111','100','111'],3:['111','001','111','001','111'],4:['101','101','111','001','001'],5:['111','100','111','001','111'],6:['111','100','111','101','111'],7:['111','001','010','010','010'],8:['111','101','111','101','111'],9:['111','101','111','001','111']};
  const liveryCache=new Map();
  function r01Numbers(lv){const key='r01:'+String(lv.number??1);if(liveryCache.has(key))return liveryCache.get(key);const m=new Mesh();m.decals=[];m.materials=[];m.parts=[];const num=String(lv.number??1).slice(0,2);
   function digits(center,right,up,w,h,part=0){const begin=m.data.length/9;for(let k=0;k<num.length;k++){const cx=(k+.5-num.length/2)*w;const P=(x,y)=>center.map((v,i)=>v+right[i]*(x+cx)+up[i]*y);const start=m.data.length/9;m.quad(P(-w/2,-h/2),P(w/2,-h/2),P(w/2,h/2),P(-w/2,h/2),'#f0f2ed');m.decals.push({start,uv:DECAL.digit(+num[k])});}m.materials.push({begin,end:m.data.length/9,type:4});if(part)m.parts.push({begin,end:m.data.length/9,id:part});}
   for(const side of [-1,1])digits([side*1.109,.445,-.025],[0,0,side],[0,1,0],.085,.16,side<0?3:4);
   digits([0,.49,1.41],[1,0,0],[0,-.23,.97],.072,.23);
   const mesh=upload(m);liveryCache.set(key,mesh);return mesh;
  }
  function liveryModel(lv){if(!window.referenceStudio||window.referencePrototype)return r01Numbers(lv);const key=[lv.number??'',lv.accent,lv.helmet,lv.plate||'',lv.digit||'',lv.base||'',lv.sponsor??''].join('|');let mesh=liveryCache.get(key);if(mesh)return mesh;const m=new Mesh();m.decals=[];m.materials=[];
   const at=(secs,z)=>{for(let i=0;i<secs.length-1;i++){const a=secs[i],b=secs[i+1];if(z>=a[0]&&z<=b[0]){const t=(z-a[0])/(b[0]-a[0]);return a.map((v,j)=>v+(b[j]-v)*t);}}return z<secs[0][0]?secs[0]:secs[secs.length-1];};
   const tag=(id,fn)=>{const begin=m.data.length/9;fn();if(id)(m.parts??=[]).push({begin,end:m.data.length/9,id});};
   const typed=(type,fn)=>{const begin=m.data.length/9;fn();m.materials.push({begin,end:m.data.length/9,type});};
   // Plane at a point: u runs along `right`, v along `up`, lifted `off` along the normal.
   const frame=(center,right,up,normal,off=0)=>(u,v)=>center.map((c,i)=>c+right[i]*u+up[i]*v+normal[i]*off);
   function decal(P,w,h,uv,col,type){typed(type,()=>{const start=m.data.length/9;m.quad(P(-w/2,-h/2),P(w/2,-h/2),P(w/2,h/2),P(-w/2,h/2),col);m.decals.push({start,uv});});}
   // Same loft sections as indy-model.js: [z, centre-x, centre-y, half-width, half-height].
   const pod=[[-1.12,.65,.43,.32,.23],[-.35,.66,.48,.35,.27],[.38,.58,.5,.32,.26]],nose=[[.8,0,.62,.26,.23],[1.48,0,.48,.17,.14],[2.43,0,.32,.085,.065]],cover=[[-1.75,0,.63,.13,.11],[-1.18,0,.87,.22,.25],[-.7,0,1.03,.2,.3],[-.48,0,1.04,.12,.27]];
   function stripe(secs,z0,z1,cx,half,col){for(let z=z0;z<z1-1e-6;z+=.12){const zb=Math.min(z1,z+.12),a=at(secs,z),b=at(secs,zb),xa=cx(a),xb=cx(b),ya=a[2]+a[4]+.008,yb=b[2]+b[4]+.008;m.quad([xa-half,ya,z],[xa+half,ya,z],[xb+half,yb,zb],[xb-half,yb,zb],col);}}
   typed(2,()=>{for(const side of [-1,1])tag(side<0?3:4,()=>stripe(pod,-1.1,.36,s=>side*s[1],.075,lv.accent));stripe(nose,1.66,2.36,()=>0,.045,lv.accent);stripe(cover,-1.72,-.52,()=>0,.05,lv.accent);
    // T-cam on the roll hoop in the team colour, as on the real cars.
    m.box(0,1.635,-.66,.11,.07,.17,lv.accent);});
   const num=lv.number==null?'':String(lv.number).slice(0,2),plateCol=lv.plate||'#f2f1ea';
   function plate(center,right,up,normal,w,h){const P=frame(center,right,up,normal);typed(4,()=>m.quad(P(-w/2,-h/2),P(w/2,-h/2),P(w/2,h/2),P(-w/2,h/2),plateCol));if(!num)return;
    const dh=h*.84,dw=dh*.62,total=dw*num.length;for(let k=0;k<num.length;k++){const cx=-total/2+dw*(k+.5);decal(frame(center.map((c,i)=>c+right[i]*cx),right,up,normal,.005),dw,dh,DECAL.digit(+num[k]),plateCol,4);}}
   for(const side of [-1,1])tag(side<0?3:4,()=>plate([side*1.035,.49,-.42],[0,0,side],[0,1,0],[side,0,0],.6,.25));
   plate([0,.662,1.42],[1,0,0],[0,-.292,.956],[0,.956,.292],.19,.34);
   // Sponsor logos: sidepod flanks, rear wing top and endplates.
   const logo=DECAL.sponsor(lv.sponsor??3),body=lv.base||'#ff8b08';
   for(const side of [-1,1]){tag(side<0?3:4,()=>decal(frame([side*1.02,.45,-.95],[0,0,side],[0,1,0],[side,0,0]),.42,.105,logo,body,2));decal(frame([side*1.142,1.3,-2.04],[0,0,side],[0,1,0],[side,0,0]),.52,.13,logo,'#101923',3);}
   decal(frame([0,1.326,-2.1],[1,0,0],[0,0,1],[0,1,0]),1.3,.325,logo,body,2);
   // Helmet crown in the driver's colours, clear of the visor.
   typed(2,()=>{const P=(u,v)=>{const a=u*Math.PI*2,b=v*.35*Math.PI;return [.147*Math.cos(a)*Math.sin(b),1.12+.177*Math.cos(b),-.04+.167*Math.sin(a)*Math.sin(b)];};for(let u=0;u<14;u++)for(let v=0;v<3;v++)m.quad(P(u/14,v/3+.001),P((u+1)/14,v/3+.001),P((u+1)/14,(v+1)/3),P(u/14,(v+1)/3),lv.helmet||lv.accent);});
   mesh=upload(m);liveryCache.set(key,mesh);return mesh;}
  // ---- Post-processing (high quality): FXAA, radial speed blur and vignette ----
  const exposureOf=a=>.62*(a.exposure||1);
  // Grime builds over ~12 minutes of racing, a little different per car.
  const raceGrime=(clock,id)=>{const h=[...String(id)].reduce((v,ch)=>(v*31+ch.charCodeAt(0))%997,7)/997;return Math.min(.85,Math.max(0,clock)/720*(.75+.5*h));};
  // Crowd excitement: start, finish and caution restarts lift everyone; otherwise it follows the cars.
  const state0Excite=extras=>typeof state==='string'&&(state==='countdown'||state==='finished')?1:.75;
  gl.useProgram(sp);gl.uniform1i(skyLocs.uGrain,0);gl.useProgram(program);
  function drawSky(R,U,F,tx,ty,atmo,clock,raw){gl.disable(gl.DEPTH_TEST);gl.useProgram(sp);attrs.forEach(a=>gl.disableVertexAttribArray(a));gl.disableVertexAttribArray(wheelAttr);gl.disableVertexAttribArray(materialAttr);gl.bindBuffer(gl.ARRAY_BUFFER,sb);gl.enableVertexAttribArray(sa);gl.vertexAttribPointer(sa,2,gl.FLOAT,false,8,0);
   gl.uniform3fv(skyLocs.uR,R);gl.uniform3fv(skyLocs.uU,U);gl.uniform3fv(skyLocs.uF,F);gl.uniform2f(skyLocs.uTan,tx,ty);gl.uniform3fv(skyLocs.uSun,norm(atmo.light));gl.uniform3fv(skyLocs.uSunColor,atmo.lightColor);gl.uniform1f(skyLocs.uExposure,exposureOf(atmo));gl.uniform1f(skyLocs.uRaw,raw?1:0);gl.uniform1f(skyLocs.uTime,clock||0);
   gl.uniform3fv(skyLocs.uSkyLow,atmo.skyLow);gl.uniform3fv(skyLocs.uSkyHigh,atmo.skyHigh);gl.uniform3fv(skyLocs.uCloud,atmo.cloud);gl.uniform1f(skyLocs.uStars,atmo.stars);gl.uniform1f(skyLocs.uOvercast,atmo.overcast||0);gl.drawArrays(gl.TRIANGLES,0,6);gl.disableVertexAttribArray(sa);}
  function atmoUniforms(atmo){gl.uniform2f(locs.uWear,0,0);gl.uniform3fv(locs.uLight,atmo.light);gl.uniform3fv(locs.uLightColor,atmo.lightColor);gl.uniform1f(locs.uAmbient,atmo.ambient);gl.uniform3fv(locs.uEnvLow,atmo.envLow);gl.uniform3fv(locs.uEnvHigh,atmo.envHigh);gl.uniform3fv(locs.uFogColor,atmo.fog);gl.uniform2fv(locs.uFogRange,atmo.fogRange);gl.uniform3fv(locs.uGrade,atmo.grade);gl.uniform1f(locs.uWet,rain?1:0);gl.uniform1f(locs.uExposure,exposureOf(atmo));}
  // ---- Environment cube map: the real surroundings (stands, buildings, sky) rendered around the player, one face at a time ----
  const ENV_SIZE=128,ENV_FACES=[[[1,0,0],[0,-1,0]],[[-1,0,0],[0,-1,0]],[[0,1,0],[0,0,1]],[[0,-1,0],[0,0,-1]],[[0,0,1],[0,-1,0]],[[0,0,-1],[0,-1,0]]];
  const envDummy=gl.createTexture();gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_CUBE_MAP,envDummy);for(let f=0;f<6;f++)gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X+f,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([90,110,130,255]));gl.texParameteri(gl.TEXTURE_CUBE_MAP,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_CUBE_MAP,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_CUBE_MAP,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_CUBE_MAP,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.activeTexture(gl.TEXTURE0);gl.uniform1i(locs.uEnvMap,4);
  let envTex=null,envFb=null,envBroken=false,envFace=0,envReady=0,envTick=0,envTrack='';
  function envSetup(){if(envTex||envBroken)return envTex;try{const tex=gl.createTexture();gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_CUBE_MAP,tex);for(let f=0;f<6;f++)gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X+f,0,gl.RGBA,ENV_SIZE,ENV_SIZE,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_CUBE_MAP,k,v);gl.generateMipmap(gl.TEXTURE_CUBE_MAP);gl.bindTexture(gl.TEXTURE_CUBE_MAP,envDummy);gl.activeTexture(gl.TEXTURE0);
    const depth=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,depth);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,ENV_SIZE,ENV_SIZE);const fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_CUBE_MAP_POSITIVE_X,tex,0);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
    const ok=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;gl.bindFramebuffer(gl.FRAMEBUFFER,null);if(!ok){envBroken=true;return null;}envTex=tex;envFb=fb;return tex;}catch(e){envBroken=true;return null;}}
  function updateEnv(center,atmo,clock,count){if(!envSetup())return false;gl.bindFramebuffer(gl.FRAMEBUFFER,envFb);gl.viewport(0,0,ENV_SIZE,ENV_SIZE);gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_CUBE_MAP,envDummy);gl.activeTexture(gl.TEXTURE0);
   const eye=[center[0],center[1]+1.4,center[2]],proj=perspective(Math.PI/2,1,.5,1450);proj[0]=-proj[0];const far=new Float32Array(proj);far[10]=-9001/8999;far[14]=-18000/8999;
   for(let k=0;k<count;k++){const face=envFace;envFace=(envFace+1)%6;const [dir,up]=ENV_FACES[face],target=[eye[0]+dir[0],eye[1]+dir[1],eye[2]+dir[2]];
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_CUBE_MAP_POSITIVE_X+face,envTex,0);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    const z=norm(sub(eye,target)),xx=norm(cross(z,up)),y=cross(xx,z);drawSky([-xx[0],-xx[1],-xx[2]],y,dir,1,1,atmo,clock,true);
    gl.enable(gl.DEPTH_TEST);gl.useProgram(program);bindSurfaceUniforms(null,clock);atmoUniforms(atmo);gl.uniform1f(locs.uRaw,1);gl.uniform1f(locs.uEnvOn,0);gl.uniformMatrix4fv(locs.uView,false,look(eye,target,up));gl.uniform3fv(locs.uEye,new Float32Array(eye));
    if(track.backdrop){gl.uniformMatrix4fv(locs.uProjection,false,far);gl.disable(gl.DEPTH_TEST);gl.depthMask(false);draw(track.backdrop,identity());gl.depthMask(true);gl.enable(gl.DEPTH_TEST);}
    gl.uniformMatrix4fv(locs.uProjection,false,proj);draw(track,identity());}
   gl.uniform1f(locs.uRaw,0);gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_CUBE_MAP,envTex);gl.generateMipmap(gl.TEXTURE_CUBE_MAP);gl.bindTexture(gl.TEXTURE_CUBE_MAP,envDummy);gl.activeTexture(gl.TEXTURE0);gl.bindFramebuffer(gl.FRAMEBUFFER,null);return true;}
  // ---- Bloom (high quality): bright areas blurred at quarter resolution and screened over the image ----
  const bloomFrag='precision mediump float;varying vec2 uv;uniform sampler2D uScene;uniform vec2 uTexel;void main(){vec3 c=vec3(0.);for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){vec3 s=texture2D(uScene,uv+vec2(float(i),float(j))*uTexel).rgb;c+=s*smoothstep(.72,.98,dot(s,vec3(.299,.587,.114)));}gl_FragColor=vec4(c/9.,1.);}';
  const bp=gl.createProgram();gl.attachShader(bp,shader(gl.VERTEX_SHADER,skyVertex));gl.attachShader(bp,shader(gl.FRAGMENT_SHADER,bloomFrag));gl.linkProgram(bp);const bloomOk=gl.getProgramParameter(bp,gl.LINK_STATUS),bpa=gl.getAttribLocation(bp,'p'),bloomLocs={uScene:gl.getUniformLocation(bp,'uScene'),uTexel:gl.getUniformLocation(bp,'uTexel')};let bloomT=null;
  function bloomTarget(w,h){w=Math.max(1,w>>2);h=Math.max(1,h>>2);if(bloomT&&bloomT.w===w&&bloomT.h===h)return bloomT;if(bloomT){gl.deleteFramebuffer(bloomT.fb);gl.deleteTexture(bloomT.tex);bloomT=null;}
   const tex=gl.createTexture();gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);gl.activeTexture(gl.TEXTURE0);
   const fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);const ok=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;gl.bindFramebuffer(gl.FRAMEBUFFER,null);if(!ok)return null;bloomT={fb,tex,w,h};return bloomT;}
  const postFrag='precision mediump float;varying vec2 uv;uniform sampler2D uScene;uniform vec2 uTexel;uniform float uBlur;uniform float uVignette;uniform sampler2D uBloomTex;uniform vec2 uBloomTexel;uniform float uBloom;vec3 tap(vec2 p){return texture2D(uScene,p).rgb;}void main(){vec2 q=uv;vec3 L=vec3(.299,.587,.114);vec3 nw=tap(q+vec2(-1.,-1.)*uTexel),ne=tap(q+vec2(1.,-1.)*uTexel),sw=tap(q+vec2(-1.,1.)*uTexel),se=tap(q+vec2(1.,1.)*uTexel),m=tap(q);float lNW=dot(nw,L),lNE=dot(ne,L),lSW=dot(sw,L),lSE=dot(se,L),lM=dot(m,L);float lMin=min(lM,min(min(lNW,lNE),min(lSW,lSE))),lMax=max(lM,max(max(lNW,lNE),max(lSW,lSE)));vec2 dir=vec2(-((lNW+lNE)-(lSW+lSE)),((lNW+lSW)-(lNE+lSE)));float red=max((lNW+lNE+lSW+lSE)*.03125,1./128.);dir=clamp(dir/(min(abs(dir.x),abs(dir.y))+red),-8.,8.)*uTexel;vec3 A=.5*(tap(q+dir*(1./3.-.5))+tap(q+dir*(2./3.-.5)));vec3 B=A*.5+.25*(tap(q-dir*.5)+tap(q+dir*.5));float lB=dot(B,L);vec3 c=(lB<lMin||lB>lMax)?A:B;if(uBlur>.001){vec2 d=q-vec2(.5,.54);float w=uBlur*smoothstep(.2,.62,length(d))*mix(.2,1.,smoothstep(.12,.4,q.y));if(w>.001){vec3 acc=c;for(int i=1;i<6;i++)acc+=tap(q-d*w*float(i)*.018);c=acc/6.;}}if(uBloom>0.){vec2 t=uBloomTexel;vec3 b=texture2D(uBloomTex,q).rgb*.2;b+=(texture2D(uBloomTex,q+vec2(t.x*2.5,0.)).rgb+texture2D(uBloomTex,q-vec2(t.x*2.5,0.)).rgb+texture2D(uBloomTex,q+vec2(0.,t.y*2.5)).rgb+texture2D(uBloomTex,q-vec2(0.,t.y*2.5)).rgb)*.12;b+=(texture2D(uBloomTex,q+t*4.).rgb+texture2D(uBloomTex,q-t*4.).rgb+texture2D(uBloomTex,q+vec2(t.x,-t.y)*4.).rgb+texture2D(uBloomTex,q+vec2(-t.x,t.y)*4.).rgb)*.08;c=1.-(1.-c)*(1.-clamp(b*uBloom*2.2,0.,1.));}c*=mix(1.-uVignette,1.,(1.-smoothstep(.3,.85,length((q-.5)*vec2(1.15,1.)))));gl_FragColor=vec4(c,1.);}';
  const pp=gl.createProgram();gl.attachShader(pp,shader(gl.VERTEX_SHADER,skyVertex));gl.attachShader(pp,shader(gl.FRAGMENT_SHADER,postFrag));gl.linkProgram(pp);const postOk=gl.getProgramParameter(pp,gl.LINK_STATUS);const pa=gl.getAttribLocation(pp,'p'),postLocs=Object.fromEntries(['uScene','uTexel','uBlur','uVignette','uBloomTex','uBloomTexel','uBloom'].map(n=>[n,gl.getUniformLocation(pp,n)]));
  let fbo=null,postBroken=!postOk;
  function postTarget(w,h){if(fbo&&fbo.w===w&&fbo.h===h)return fbo;if(fbo){gl.deleteFramebuffer(fbo.fb);gl.deleteTexture(fbo.tex);gl.deleteRenderbuffer(fbo.depth);fbo=null;}
   const tex=gl.createTexture();gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);gl.activeTexture(gl.TEXTURE0);
   const depth=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,depth);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,w,h);const fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
   const ok=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;gl.bindFramebuffer(gl.FRAMEBUFFER,null);if(!ok){postBroken=true;return null;}fbo={fb,tex,depth,w,h};return fbo;}
  function finishPost(target,extras,clock=0){const atmoNow=atmosphere(),bloomAmt=bloomOk?(atmoNow.bloom??.3)*(rain?.8:1):0,bt=bloomAmt>0?bloomTarget(target.w,target.h):null;if(bt){gl.bindFramebuffer(gl.FRAMEBUFFER,bt.fb);gl.viewport(0,0,bt.w,bt.h);gl.disable(gl.DEPTH_TEST);gl.useProgram(bp);attrs.forEach(a=>gl.disableVertexAttribArray(a));gl.disableVertexAttribArray(wheelAttr);gl.disableVertexAttribArray(materialAttr);gl.disableVertexAttribArray(partAttr);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,target.tex);gl.uniform1i(bloomLocs.uScene,1);gl.uniform2f(bloomLocs.uTexel,2/target.w,2/target.h);gl.bindBuffer(gl.ARRAY_BUFFER,sb);gl.enableVertexAttribArray(bpa);gl.vertexAttribPointer(bpa,2,gl.FLOAT,false,8,0);gl.drawArrays(gl.TRIANGLES,0,6);gl.disableVertexAttribArray(bpa);gl.activeTexture(gl.TEXTURE0);}gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,canvas.width,canvas.height);gl.disable(gl.DEPTH_TEST);gl.useProgram(pp);attrs.forEach(a=>gl.disableVertexAttribArray(a));gl.disableVertexAttribArray(wheelAttr);gl.disableVertexAttribArray(materialAttr);gl.disableVertexAttribArray(partAttr);
   gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,target.tex);gl.uniform1i(postLocs.uScene,1);gl.uniform2f(postLocs.uTexel,1/target.w,1/target.h);gl.uniform1f(postLocs.uBlur,extras.blur||0);gl.uniform1f(postLocs.uVignette,extras.vignette??.22);gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,bt?bt.tex:null);gl.uniform1i(postLocs.uBloomTex,5);gl.uniform2f(postLocs.uBloomTexel,bt?1/bt.w:0,bt?1/bt.h:0);gl.uniform1f(postLocs.uBloom,bt?bloomAmt:0);gl.activeTexture(gl.TEXTURE1);
   gl.bindBuffer(gl.ARRAY_BUFFER,sb);gl.enableVertexAttribArray(pa);gl.vertexAttribPointer(pa,2,gl.FLOAT,false,8,0);gl.drawArrays(gl.TRIANGLES,0,6);gl.disableVertexAttribArray(pa);gl.activeTexture(gl.TEXTURE0);gl.enable(gl.DEPTH_TEST);gl.useProgram(program);}
  const cameraMotion=createCameraMotion(),suspension=createBodyMotion(),rivalSuspensions=new Map();
  const wingStates=new Map();
  function wingPose(id,active,clock){const old=wingStates.get(id);const dt=old&&clock>=old.clock?Math.min(.1,clock-old.clock):0;const value=old&&clock>=old.clock?old.value+(Number(active)-old.value)*(1-Math.exp(-dt*9)):0;wingStates.set(id,{value,clock});return value;}
  let roadRubber=null,rubberTrack='',seenRubberEpoch=-1,rubberUploadClock=-Infinity;
  function updateRoadRubber(d,lane,velocity,cars,clock,pit,extras){
   if(!roadRubber||rubberTrack!==trackId){roadRubber=createRoadRubber(TOTAL,sd=>OvalTracks.definitions[trackId].urban?OvalTracks.boundary(sd):18);rubberTrack=trackId;seenRubberEpoch=rubberEpoch;rubberUploadClock=-Infinity;}
   if(seenRubberEpoch!==rubberEpoch){roadRubber.reset();seenRubberEpoch=rubberEpoch;rubberUploadClock=-Infinity;}
   if(extras.rubberActive&&!extras.view){
    roadRubber.visit('player',d+startLine(),lane*14,velocity,pit<0&&!extras.playerInPit);
    for(const c of cars)roadRubber.visit(c.id,c.d+startLine(),c.x*14,c.speed,!c.pitPhase&&!c.removed&&!c.retired);
   }
   if(clock-rubberUploadClock<.5&&clock>=rubberUploadClock)return;
   rubberUploadClock=clock;
   // Only existing asphalt vertex colours change: no added polygons, textures or draw calls.
   gl.bindBuffer(gl.ARRAY_BUFFER,track.buffer);
   for(const patch of track.pavement||[]){
    const r=Math.floor(patch.d/roadRubber.step),end=Math.floor((patch.dd-.001)/roadRubber.step);
    if(!roadRubber.dirty.has(r)&&!roadRubber.dirty.has(end))continue;
    shadeRubberPatch(patch,roadRubber);
    gl.bufferSubData(gl.ARRAY_BUFFER,patch.begin*36,patch.data);
   }
   roadRubber.dirty.clear();
  }
  function render(d,lane,velocity,steering,camera,cars,paint='#ff8b08',yaw=0,clock=0,pit=-1,damage=null,debris=[],extras={}){const body=suspension.update(d,velocity,steering,clock,pit>=0,lane*14,yaw);const trackKey=trackId+'|'+atmoName+'|'+rain;if(builtTrack!==trackKey){gl.deleteBuffer(track.buffer);gl.deleteBuffer(track.materialBuffer);if(track.details){gl.deleteBuffer(track.details.buffer);gl.deleteBuffer(track.details.materialBuffer);}if(track.shadows){gl.deleteBuffer(track.shadows.buffer);gl.deleteBuffer(track.shadows.materialBuffer);}if(track.backdrop){gl.deleteBuffer(track.backdrop.buffer);gl.deleteBuffer(track.backdrop.materialBuffer);}track=upload(buildTrack());builtTrack=trackKey;lodStates.clear();clearFx();if(roadRubber){for(let r=0;r<roadRubber.rows;r++)roadRubber.dirty.add(r);rubberUploadClock=-Infinity;}}const aspect=canvas.width/canvas.height;const player=point(d,lane*14),{back,height}=drivingCamera(camera);const eye=[player[0]-player[3]*back,player[1]+height-back*(player[6]||0),player[2]-player[4]*back];const target=point(d+(camera==='sky'?23:34),lane*14*.6);const aim=[target[0],target[1]+(camera==='sky'?0:1.15),target[2]];const motionStrength=extras.motionStrength??0;const shake=pit<0&&camera!=='sky'&&!extras.view?(extras.shake||0)*motionStrength*.35:0;if(shake){eye[0]+=Math.sin(clock*47.3)*shake*.045;eye[1]+=Math.sin(clock*61.7+1.3)*shake*.05;aim[1]+=Math.sin(clock*39.1+.7)*shake*.035;}if(pit>=0){eye[0]=player[0]-player[3]*7+player[4]*6;eye[1]=player[1]+5.5;eye[2]=player[2]-player[4]*7-player[3]*6;aim[0]=player[0];aim[1]=player[1]+.6;aim[2]=player[2];}if(pit<0&&camera==='cockpit'&&yaw){const direction=Math.atan2(player[3],player[4])+yaw;aim[0]=eye[0]+Math.sin(direction)*34;aim[2]=eye[2]+Math.cos(direction)*34;}
   const cam=cameraMotion.update(body,clock,camera,motionStrength,pit<0&&!extras.view&&camera!=='sky'&&!!extras.motionEnabled);
   eye[1]+=cam.heave;aim[1]+=cam.heave+Math.hypot(aim[0]-eye[0],aim[2]-eye[2])*Math.tan(cam.pitch);
   const heading=Math.atan2(aim[0]-eye[0],aim[2]-eye[2]),cameraUp=[Math.cos(heading)*Math.sin(cam.roll),Math.cos(cam.roll),-Math.sin(heading)*Math.sin(cam.roll)];
   if(extras.view){for(let i=0;i<3;i++){eye[i]=extras.view.eye[i];aim[i]=extras.view.aim[i];}}
   let mainProj;const atmo=atmosphere(),post=extras.quality==='high'&&!postBroken?postTarget(canvas.width,canvas.height):null;
   let shadowMatrix=null;if(extras.quality==='high'&&!shadowBroken){const list=[];list.push([playerModel(paint),transform(player,pit>=0?0:steering*.06+yaw),wingPose('player',!!extras.wingBoost,clock)]);for(const c of cars){if(c.removed)continue;const p=point(c.d,c.x*14);if(Math.hypot(p[0]-player[0],p[2]-player[2])<70)list.push([rivalModel(c,1),transform(p,c.motion?.yaw||0),wingPose(c.id,!c.pitPhase&&c.boostUntil>clock,clock)]);}if(extras.pace)list.push([paceMesh,transform(point(extras.pace.d,extras.pace.x*14))]);shadowMatrix=renderShadows(player,list);}
   const envEvery=extras.quality==='high'?4:extras.quality==='medium'?12:0;let envOn=false;
   if(envEvery&&!envBroken){if(envTrack!==trackKey){envTrack=trackKey;envReady=0;}envTick++;const faces=envTick%envEvery===0?1:0;if(faces&&updateEnv(pit>=0?player:point(d+8,lane*14),atmo,clock,faces))envReady=Math.min(6,envReady+faces);envOn=envReady>=6;}
   if(post)gl.bindFramebuffer(gl.FRAMEBUFFER,post.fb);
   const fxDt=fxClock===null?0:Math.max(0,Math.min(.1,clock-fxClock));if(fxClock!==null&&clock<fxClock-.5)clearFx();fxClock=clock;
   updateRoadRubber(d,lane,velocity,cars,clock,pit,extras);
   gl.viewport(0,0,canvas.width,canvas.height);gl.disable(gl.DEPTH_TEST);gl.clearColor(.2,.5,.9,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);mainProj=perspective(extras.view?2*Math.atan(Math.tan(extras.view.fov*Math.PI/360)*Math.max(1,1.35/aspect)):pit>=0?2*Math.atan(Math.tan(25*Math.PI/180)/Math.min(1,aspect)):2*Math.atan(Math.tan((camera==='cockpit'?78+(extras.fov||0)*.6:65+velocity/100+(extras.fov||0))*Math.PI/360)*Math.max(1,1.35/aspect)),aspect,.15,1450);{const z=norm(sub(eye,aim)),xx=norm(cross(z,cameraUp)),y=cross(xx,z);drawSky(xx,y,[-z[0],-z[1],-z[2]],1/mainProj[0],1/mainProj[5],atmo,clock,false);}
   gl.enable(gl.DEPTH_TEST);gl.useProgram(program);bindSurfaceUniforms(shadowMatrix,clock);atmoUniforms(atmo);gl.uniform1f(locs.uRaw,0);gl.uniform3f(locs.uCrowd,player[0],player[2],state0Excite(extras));gl.uniform1f(locs.uCrowdTime,clock);gl.uniform1f(locs.uEnvOn,envOn?1:0);gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_CUBE_MAP,envOn?envTex:envDummy);gl.activeTexture(gl.TEXTURE0);gl.uniformMatrix4fv(locs.uView,false,look(eye,aim,cameraUp));gl.uniformMatrix4fv(locs.uProjection,false,mainProj);gl.uniform3fv(locs.uEye,new Float32Array(eye));if(track.backdrop){const far=new Float32Array(mainProj);far[10]=-9001/8999;far[14]=-18000/8999;gl.uniformMatrix4fv(locs.uProjection,false,far);gl.disable(gl.DEPTH_TEST);gl.depthMask(false);draw(track.backdrop,identity());gl.depthMask(true);gl.enable(gl.DEPTH_TEST);gl.uniformMatrix4fv(locs.uProjection,false,mainProj);}draw(track,identity());if(track.details){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);draw(track.details,identity());if(track.shadows)draw(track.shadows,identity());if(skidMesh.count)draw(skidMesh,identity());gl.depthMask(true);gl.disable(gl.BLEND);}drawContactShadows(d,lane,pit>=0?0:steering*.06+yaw,eye,cars,pit,shadowMatrix);const windows=[],liveryLOD=extras.quality==='low'?-1:extras.quality==='medium'?0:1;
   for(const c of cars){if(c.removed)continue;const p=point(c.d,c.x*14);if(Math.hypot(p[0]-eye[0],p[2]-eye[2])>1100)continue;const model=transform(p,c.motion?.yaw||0);const range=Math.hypot(p[0]-eye[0],p[2]-eye[2]),key=c.phase??c,previous=lodStates.get(key);let level=previous??(range<65?0:range<180?1:2);if(range<55)level=0;else if(range>200)level=2;else if(level===0&&range>75||level===2&&range<160)level=1;lodStates.set(key,level);const car=rivalModel(c,level);gl.uniform2f(locs.uWear,Math.min(1,Math.max(0,1-(c.tires??100)/100)),raceGrime(clock,c.id));let spring=rivalSuspensions.get(c.id);if(!spring){spring=createBodyMotion();rivalSuspensions.set(c.id,spring);}const rb=spring.update(c.d,c.speed||0,0,clock,!!c.pitPhase,c.x*14,c.motion?.yaw||0);const motion=[(c.d/.47)%(Math.PI*2),Math.max(-.14,Math.min(.14,((c.trafficTarget??c.x)-c.x)*.25)),rb.pitch,rb.roll];draw(car,model,1,1,motion,-1,rb.heave,c.bodyDamage,wingPose(c.id,!c.pitPhase&&c.boostUntil>clock,clock),rb.wheels,c.tireDirt||[c.axles?.front?.dirt||0,c.axles?.rear?.dirt||0,c.axles?.front?.grass||0,c.axles?.rear?.grass||0]);if(c.livery&&level<=liveryLOD)draw(liveryModel(c.livery),model,1,1,motion,-1,rb.heave,c.bodyDamage);if(level<2)windows.push({mesh:car.glass,model,motion,heave:rb.heave,dist:Math.hypot(p[0]-eye[0],p[2]-eye[2])});}
   gl.uniform2f(locs.uWear,0,0);if(extras.pace){const p=point(extras.pace.d,extras.pace.x*14),model=transform(p);draw(paceMesh,model,1);draw(barMesh,model);if(extras.pace.lights)draw(lampMeshes[Math.floor(clock*5)%2],model,1);}
   if(camera!=='cockpit'||pit>=0){const base=transform(player,pit>=0?0:steering*.06+yaw),model=new Float32Array(base),car=playerModel(paint);if(pit>=0){if(extras.changeTires!==false)model[13]+=.13*Math.min(1,pit/.8,(8-pit)/.8);pitCrew(base,pit,extras.repair,clock,extras.changeTires!==false,extras.refueling!==false);}const motion=pit>=0?[0,0,0,0]:[(d/.47)%(Math.PI*2),steering*.16,body.pitch,body.roll];gl.uniform1f(locs.uBrake,extras.brakeGlow||0);gl.uniform2f(locs.uWear,Math.min(1,Math.max(0,1-(typeof tireCondition==='number'?tireCondition:100)/100)),raceGrime(clock,'player'));draw(car,model,1,1,motion,extras.changeTires===false?-1:pit,body.heave,damage,wingPose('player',!!extras.wingBoost,clock),body.wheels,extras.tireDirt);gl.uniform1f(locs.uBrake,0);gl.uniform2f(locs.uWear,0,0);if(extras.cheer>=0)waveDriver(base,extras.cheer);if(extras.playerLivery)draw(liveryModel(extras.playerLivery),model,1,1,motion,-1,body.heave,damage);windows.push({mesh:car.glass,model,motion,heave:body.heave,dist:0});}
   for(const bit of debris){const age=Math.max(0,clock-bit.born);if(age>=6)continue;const p=point(bit.d+bit.speed/3.6*.5*(1-Math.exp(-age*2)),bit.x*14+Math.sin(age*2)*.35);p[1]+=.1+Math.max(0,1.6*age-2*age*age);draw(debrisMesh,transform(p,Math.min(age,1)*3));}
   {const f=norm(sub(aim,eye)),R=norm(cross(f,[0,1,0])),U=cross(R,f);runFx(extras,fxDt,eye,R,U);}
   gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
   if(extras.ghost){const g=extras.ghost,p=point(g.d,g.x*14);draw(playerModel(paint),transform(p,g.yaw||0),1,.28,[(g.d/.47)%(Math.PI*2),0,0,0]);}
   if(smokeMesh.count)draw(smokeMesh,identity());
   for(const win of windows.sort((a,b)=>b.dist-a.dist))draw(win.mesh,win.model,1,.38,win.motion,-1,win.heave||0);
   if(sparkMesh.count){gl.blendFunc(gl.SRC_ALPHA,gl.ONE);draw(sparkMesh,identity());gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);}
   gl.depthMask(true);gl.disable(gl.BLEND);
   if(post)finishPost(post,extras,clock);
  }
  return {render,getSuspension:()=>suspension.state,triangles:track.count/3};
 }
 return {carTransform,projectedCarShadow,drivingCamera,createRoadRubber,shadeRubberPatch,resetRoadRubber,create,point,look,perspective,buildTrack,makeCar,setTrack,setAtmosphere,curvature,bank,createBodyMotion,wheelContacts,createCameraMotion};
})();
