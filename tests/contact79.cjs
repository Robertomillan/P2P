const fs=require('fs'),vm=require('vm'),assert=require('assert');const c={console,window:{}};vm.createContext(c);vm.runInContext(fs.readFileSync('dist/tracks.js','utf8')+fs.readFileSync('dist/engine3d.js','utf8'),c);
vm.runInContext(`
for(const id of Object.keys(OvalTracks.definitions)){
 Oval3D.setTrack(id);const length=OvalTracks.definitions[id].length;
 const check=(b,message)=>{if(!b)throw Error(id+': '+message);};
 for(let d=-20;d<length+20;d+=3.7){
  const h=OvalTracks.surfaceHeight(d);check(Number.isFinite(h)&&h>=0&&h<.06,'height bounds');
  check(Math.abs(h-OvalTracks.surfaceHeight(d+length))<1e-9,'lap periodicity');
  check(OvalTracks.surfaceHeight(d,-25)===0,'pit exclusion');
  const s=OvalTracks.surfaceSample(d,0);check(s.enabled&&Number.isFinite(s.joint),'sound sample');
 }
 check(Math.abs(OvalTracks.surfaceHeight(length-1e-6)-OvalTracks.surfaceHeight(1e-6))<1e-7,'lap join');
 for(let d=0;d<length;d+=8){const end=Math.min(d+8,length),mid=(d+end)/2;check(Math.abs(OvalTracks.surfaceHeight(mid)-(OvalTracks.surfaceHeight(d)+OvalTracks.surfaceHeight(end))*.5)<1e-9,'mesh interpolation');}
 const motion=Oval3D.createBodyMotion();for(let i=0;i<600;i++){const b=motion.update(i*3,324,0,i/30,false,0);check(Object.values(b).every(Number.isFinite)&&Math.abs(b.pitch)<.036&&Math.abs(b.heave)<.06,'suspension bounds');}
 const p=OvalTracks.surfaceProfile();for(let d=0;d<length;d+=p.spacing){const a=OvalTracks.surfaceSample(d-OvalTracks.startLine()-.01),b=OvalTracks.surfaceSample(d-OvalTracks.startLine()+.01);check(b.joint===a.joint+1,'joint crossing');}
}
`,c);console.log('PASS contact79: all 12 profiles, heights, periodicity, pit exclusion, sound joints, mesh interpolation and suspension bounds');
