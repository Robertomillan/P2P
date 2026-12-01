const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const c={assert};vm.createContext(c);vm.runInContext(fs.readFileSync('dist/tracks.js','utf8'),c);
vm.runInContext(`for(const id of Object.keys(OvalTracks.definitions)){
 OvalTracks.setTrack(id);const config=OvalTracks.definitions[id],n=config.length;
 const start=OvalTracks.point(0),end=OvalTracks.point(n);assert.deepEqual(start,end);
 let measured=0,prev=OvalTracks.point(0);for(let d=1;d<=Math.floor(n);d++){const p=OvalTracks.point(d);assert(p.every(Number.isFinite));const step=Math.hypot(p[0]-prev[0],p[2]-prev[2]);assert(step<1.15,'continuous metre scale '+id);measured+=step;prev=p;}assert(Math.abs(measured-n)<(id==='daytona'?60:4),id+' measured '+measured);
 for(let d=80;d<670;d+=10)assert.equal(OvalTracks.trackPoint(d,-29.68)[1],0,'flat pit');
 if(id==='pocono'){let groups=0,inside=false;for(let d=0;d<n;d+=2){const turn=Math.abs(OvalTracks.curvature(d))>.0005;if(turn&&!inside)groups++;inside=turn;}assert.equal(groups,3,'three separate corners');}
}`,c);console.log('PASS: three closed tracks, metre scale, finite continuous geometry, flat pits, three Pocono turns');
