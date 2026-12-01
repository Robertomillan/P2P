'use strict';
// CAR_LAYOUTS lives in car-layouts.js (loaded first by reference.html).


// Original open-wheel model built from smooth surfaces, independent of race logic.
function buildIndyCar(Mesh,paint,detail=1,layout=null){
 const m=new Mesh(),glass=new Mesh(),carbon='#101923',metal='#667581',rim='#b9c3c9';
 const rgb=c=>[parseInt(c.slice(1,3),16)/255,parseInt(c.slice(3,5),16)/255,parseInt(c.slice(5,7),16)/255];
 const normalize=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)};
 function triangle(target,a,b,c,na,nb,nc,col){const color=rgb(col);for(const [p,n]of[[a,na],[b,nb],[c,nc]])target.data.push(...p,...n,...color);}
 function surface(target,nu,nv,fn,col){const begin=target.data.length/9;nu=Math.max(3,Math.round(nu*detail));nv=Math.max(1,Math.round(nv*detail));for(let u=0;u<nu;u++)for(let v=0;v<nv;v++){const sample=(i,j)=>fn(i/nu,j/nv),a=sample(u,v),b=sample(u+1,v),c=sample(u+1,v+1),d=sample(u,v+1);triangle(target,a.p,b.p,c.p,a.n,b.n,c.n,col);triangle(target,a.p,c.p,d.p,a.n,c.n,d.n,col);}if(target===m&&(col===paint||layout&&[layout.pod,layout.nose,layout.wing].includes(col)))(m.materials??=[]).push({begin,end:m.data.length/9,type:2});}
 function ellipsoid(cx,cy,cz,rx,ry,rz,col){surface(m,24,12,(u,v)=>{const a=u*Math.PI*2,b=(.001+v*.998)*Math.PI;const n=[Math.cos(a)*Math.sin(b),Math.cos(b),Math.sin(a)*Math.sin(b)];return{p:[cx+rx*n[0],cy+ry*n[1],cz+rz*n[2]],n:normalize([n[0]/rx,n[1]/ry,n[2]/rz])}},col);}
 function tube(a,b,r,col){const axis=normalize(b.map((v,i)=>v-a[i])),base=Math.abs(axis[1])<.9?[0,1,0]:[1,0,0];const cross=(x,y)=>[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]],xx=normalize(cross(axis,base)),yy=cross(axis,xx);surface(m,8,1,(u,v)=>{const t=u*Math.PI*2,n=xx.map((q,i)=>q*Math.cos(t)+yy[i]*Math.sin(t));return{p:a.map((q,i)=>q+(b[i]-q)*v+r*n[i]),n}},col);}
 function part(id,fn){const begin=m.data.length/9;fn();(m.parts??=[]).push({begin,end:m.data.length/9,id});}
 // Sections: z, centre-x, centre-y, half-width, half-height.
 // Section slopes participate in normals, so highlights follow the actual body taper.
 function loft(sections,col){for(let i=0;i<sections.length-1;i++){const a=sections[i],b=sections[i+1],dz=b[0]-a[0],dx=(b[1]-a[1])/dz,dy=(b[2]-a[2])/dz,dw=(b[3]-a[3])/dz,dh=(b[4]-a[4])/dz;surface(m,32,3,(u,v)=>{const t=u*Math.PI*2,c=Math.cos(t),sn=Math.sin(t),q=a.map((n,j)=>n+(b[j]-n)*v),n=normalize([c/q[3],sn/q[4],-c*dx/q[3]-sn*dy/q[4]-c*c*dw/q[3]-sn*sn*dh/q[4]]);return{p:[q[1]+q[3]*c,q[2]+q[4]*sn,q[0]],n}},col);}}
 // Closed airfoil cross-section: rounded leading edge, thin trailing edge and end caps.
 function wing(z,y,span,chord,col){const P=(u,v,bottom=false)=>{const xx=(u*2-1)*span,edge=Math.abs(xx/span),camber=.075*Math.sin(v*Math.PI),thick=.024*Math.sin(v*Math.PI)**.7;return [xx,y+camber+(bottom?-thick:thick)+.06*edge*edge,z+(v-.5)*chord+.13*edge*edge];};
  for(const bottom of [false,true])surface(m,16,12,(u,v)=>{const e=.001,a=P(Math.min(1,u+e),v,bottom),b=P(Math.max(0,u-e),v,bottom),c=P(u,Math.min(1,v+e),bottom),d=P(u,Math.max(0,v-e),bottom),du=a.map((q,i)=>q-b[i]),dv=c.map((q,i)=>q-d[i]),sign=bottom?1:-1;return{p:P(u,v,bottom),n:normalize([sign*(du[1]*dv[2]-du[2]*dv[1]),sign*(du[2]*dv[0]-du[0]*dv[2]),sign*(du[0]*dv[1]-du[1]*dv[0])])}},bottom?carbon:col);
  for(const u of [0,1])for(let j=0;j<8;j++)m.quad(P(u,j/8),P(u,(j+1)/8),P(u,(j+1)/8,true),P(u,j/8,true),carbon);
 }
 function intake(side){const cx=side*.56,cy=.535;surface(m,28,3,(u,v)=>{const a=u*Math.PI*2,rx=.19-v*.023,ry=.137-v*.023;return {p:[cx+rx*Math.cos(a),cy+ry*Math.sin(a),.615-v*.18],n:normalize([-Math.cos(a),-Math.sin(a),.2])}},'#252e36');
  surface(m,28,1,(u,v)=>{const a=u*Math.PI*2;return {p:[cx+.166*v*Math.cos(a),cy+.113*v*Math.sin(a),.434],n:[0,0,1]}},'#080c10');
  for(let i=0;i<6;i++){const a=i/6*Math.PI*2,b=(i+1)/6*Math.PI*2;tube([cx+.193*Math.cos(a),cy+.14*Math.sin(a),.616],[cx+.193*Math.cos(b),cy+.14*Math.sin(b),.616],.009,carbon);}
 }
 function tire(cx,cz,rear){const begin=m.data.length/9;const w=rear?.49:.38,r=.47,cy=.49,profile=[[-.5,.83],[-.42,.98],[-.27,1],[.27,1],[.42,.98],[.5,.83]];for(let k=0;k<profile.length-1;k++){const a=profile[k],b=profile[k+1];surface(m,48,1,(u,v)=>{const angle=u*Math.PI*2,rad=r*(a[1]+(b[1]-a[1])*v),dx=(a[0]+(b[0]-a[0])*v)*w,n=normalize([-(b[1]-a[1])*r/(w*(b[0]-a[0])),Math.cos(angle),Math.sin(angle)]);return{p:[cx+dx,cy+rad*Math.cos(angle),cz+rad*Math.sin(angle)],n}},'#191e25');}
  for(const side of [-1,1]){const face=cx+side*w*.505;surface(m,48,1,(u,v)=>{const t=u*Math.PI*2,rad=.2+v*.1;return{p:[face,cy+Math.cos(t)*rad,cz+Math.sin(t)*rad],n:[side,0,0]}},'#262b31');surface(m,48,1,(u,v)=>{const t=u*Math.PI*2,rad=.3+v*.094;return{p:[face,cy+Math.cos(t)*rad,cz+Math.sin(t)*rad],n:[side,0,0]}},'#16191e');surface(m,48,1,(u,v)=>{const t=u*Math.PI*2,rad=.185+v*.017;return{p:[face+side*.003,cy+Math.cos(t)*rad,cz+Math.sin(t)*rad],n:[side,0,0]}},rim);
   // Rim recess, hub and exposed spokes.
   surface(m,40,1,(u,v)=>{const t=u*Math.PI*2,rad=.182*v;return{p:[face-side*.038,cy+Math.cos(t)*rad,cz+Math.sin(t)*rad],n:[side,0,0]}},'#171c22');
   // Recessed disc, split spokes and centre-lock nut.
   surface(m,40,1,(u,v)=>{const t=u*Math.PI*2,rad=.075+v*.078;return{p:[face-side*.025,cy+Math.cos(t)*rad,cz+Math.sin(t)*rad],n:[side,0,0]}},'#737c83');
   for(let j=0;j<5;j++)for(const split of [-1,1]){const a=j/5*Math.PI*2;tube([face,cy+Math.cos(a)*.047,cz+Math.sin(a)*.047],[face+side*.009,cy+Math.cos(a+split*.12)*.185,cz+Math.sin(a+split*.12)*.185],.010,rim);}
   tube([face-side*.01,cy,cz],[face+side*.035,cy,cz],.040,'#dadce0');
   if(detail>.5){for(let j=0;j<12;j++){const a=j/12*Math.PI*2;surface(m,8,1,(u,v)=>{const q=u*Math.PI*2;return {p:[face-side*.022,cy+Math.cos(a)*.12+Math.cos(q)*.008*v,cz+Math.sin(a)*.12+Math.sin(q)*.008*v],n:[side,0,0]}},'#171c22');}}

   surface(m,48,1,(u,v)=>{const t=u*Math.PI*2,rad=.313+v*.009;return{p:[face+side*.003,cy+Math.cos(t)*rad,cz+Math.sin(t)*rad],n:[side,0,0]}},paint);
  }
  (m.wheels??=[]).push({begin,end:m.data.length/9,x:cx,z:cz});
 }
 m.box(0,.13,-.13,1.9,.055,3.65,carbon);
 loft([[-1.87,0,.43,.16,.14],[-1.4,0,.6,.35,.3],[-.7,0,.65,.4,.38],[.22,0,.68,.37,.31],[.8,0,.62,.26,.23],[1.48,0,.48,.17,.14],[2.43,0,.32,.085,.065],[2.52,0,.31,.025,.03]],paint);
 // Sidepods widen at the air intake and taper towards the gearbox.
 for(const side of [-1,1]){
  part(side<0?3:4,()=>{loft([[-1.75,side*.54,.35,.1,.13],[-1.12,side*.65,.43,.32,.23],[-.35,side*.66,.48,.35,.27],[.38,side*.58,.5,.32,.26],[.59,side*.55,.51,.23,.19]],layout?.pod||paint);
  intake(side);});
  m.box(side*.9,.21,-.5,.09,.05,1.8,carbon);
  for(const z of [1.42,-1.34]){for(const h of [.36,.59]){tube([side*.28,h,z-.35],[side*1.06,.46,z],.024,carbon);tube([side*.3,h,z+.29],[side*1.06,.46,z],.024,carbon);}tube([side*.3,.78,z-.1],[side*.96,.45,z],.019,metal);tire(side*1.08,z,z<0);}
  tube([side*.32,.87,.26],[side*.59,1.04,.42],.025,carbon);ellipsoid(side*.62,1.055,.43,.13,.055,.068,paint);
  // Rear wheel guards and diffuser fences.
  loft([[-1.97,side*.82,.32,.19,.09],[-1.68,side*.88,.4,.19,.12],[-1.54,side*.84,.47,.08,.07]],carbon);
  m.box(side*.82,.11,-1.7,.025,.19,.57,carbon);
 }
 // Open cockpit, helmet, engine cover and roll hoop.
 ellipsoid(0,.965,-.07,.305,.095,.53,carbon);
 loft([[-1.75,0,.63,.13,.11],[-1.18,0,.87,.22,.25],[-.7,0,1.03,.2,.3],[-.48,0,1.04,.12,.27]],paint);
 ellipsoid(0,1.12,-.04,.14,.17,.16,'#eeeeea');ellipsoid(0,1.145,.103,.13,.057,.05,'#152f48');
 tube([-.16,1.02,-.53],[-.13,1.47,-.61],.041,carbon);tube([-.13,1.47,-.61],[0,1.59,-.63],.041,paint);tube([0,1.59,-.63],[.13,1.47,-.61],.041,paint);tube([.13,1.47,-.61],[.16,1.02,-.53],.041,carbon);
 m.box(0,1.59,-.63,.18,.045,.13,carbon);
 // Curved aeroscreen with frame and centre support. Glass is rendered separately.
 surface(glass,24,6,(u,v)=>{const a=(u-.5)*Math.PI*1.16,rx=.38,rz=.53;return{p:[Math.sin(a)*rx*(1-v*.1),.85+v*.5,.04+Math.cos(a)*rz-v*.1],n:normalize([Math.sin(a),.2,Math.cos(a)])}},'#7cabc3');
 for(const v of [0,1]){for(let i=0;i<18;i++){const fn=u=>{const a=(u-.5)*Math.PI*1.16;return[Math.sin(a)*.38*(1-v*.1),.85+v*.5,.04+Math.cos(a)*.53-v*.1]};tube(fn(i/18),fn((i+1)/18),.022,v?carbon:paint);}}
 tube([0,.88,.58],[0,1.35,.47],.028,carbon);
 // Three front wing elements and two rear elements.
 part(1,()=>{wing(2.25,.16,1.23,.54,carbon);wing(2.13,.25,1.15,.3,layout?.wing||paint);wing(2.01,.32,1.08,.19,layout?.wing||paint);
 for(const side of [-1,1]){m.box(side*1.225,.13,2.25,.032,.24,.65,carbon);m.box(side*1.2,.36,2.25,.07,.025,.63,paint);tube([side*.1,.38,2.1],[side*.18,.18,2.3],.024,carbon);}});
 part(2,()=>{for(const side of [-1,1]){tube([side*.37,.39,-1.74],[side*.38,1.23,-2.05],.031,carbon);m.box(side*1.12,1.12,-2.04,.035,.37,.62,carbon);}wing(-2.1,1.24,1.12,.46,layout?.wing||paint);wing(-1.91,1.4,1.1,.22,carbon);});
 // Rear mechanical detail reads clearly from the chase camera.
 loft([[-1.98,0,.25,.34,.15],[-1.70,0,.31,.30,.18],[-1.45,0,.34,.22,.18]],'#293540');
 for(const side of [-1,1]){tube([side*.22,.44,-1.55],[side*.29,.47,-1.97],.055,metal);tube([side*.29,.47,-1.97],[side*.29,.47,-2.02],.042,'#080c10');}
 for(const xx of [-.64,-.32,0,.32,.64])m.box(xx,.08,-1.78,.018,.17,.7,carbon);
 if(detail>=.3){for(const side of [-1,1])part(side<0?3:4,()=>{
  // Separate heat-exit slats on the rear bodywork.
  for(let j=0;j<4;j++)tube([side*.45,.71,-.77-j*.105],[side*.78,.665,-.77-j*.105],.012,carbon);
  tube([side*.89,.39,-1.03],[side*.96,.45,-.48],.009,carbon);
 });}
 m.box(0,.25,-1.99,.78,.1,.28,carbon);m.box(0,.45,-2.11,.14,.08,.02,'#ff3028');
 // Paint follows the curved nose surface, not floating rectangular decals.
 if(layout){surface(m,24,10,(u,v)=>{const z=.84+v*1.58,sec=z<1.48?[.8,.62,.26,.23,1.48,.48,.17,.14]:[1.48,.48,.17,.14,2.43,.32,.085,.065],t=(z-sec[0])/(sec[4]-sec[0]),a=u*Math.PI,ww=sec[2]+(sec[6]-sec[2])*t,hh=sec[3]+(sec[7]-sec[3])*t,cy=sec[1]+(sec[5]-sec[1])*t;return {p:[Math.cos(a)*(ww+.003),cy+Math.sin(a)*(hh+.003),z],n:normalize([Math.cos(a),Math.sin(a),.2])}},layout.nose);}
 // Contrasting nose stripe follows the upper surface.
 for(const [z,y,w,l]of[[1.99,.395,.06,.3],[1.65,.48,.08,.28],[1.26,.575,.09,.3],[.92,.715,.1,.22]])m.box(0,y,z,w,.012,l,carbon);
 m.glass=glass;return m;
}
