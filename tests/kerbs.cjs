// Toda pista tem zebra: neon/indianapolis/9 ovais pela tabela; portazur e valeverde (road) por codigo proprio.
const fs=require('fs'),vm=require('vm'),assert=require('assert');
const engine=fs.readFileSync('dist/engine3d.js','utf8');
const block=engine.match(/const TRACK_KERBS=\{[\s\S]*?function kerbSide\(raw,pit\)\{[\s\S]*?\n \}/)[0];
const ctx={window:{}};vm.createContext(ctx);
vm.runInContext(fs.readFileSync('dist/tracks.js','utf8')+';this.T=OvalTracks;',ctx);
const T=ctx.T;
const report=[];
for(const id of Object.keys(T.definitions)){
 if(T.definitions[id].kind==='road')continue;
 T.setTrack(id);
 const f=new Function('trackId','curvature','startLine',block+';return {k:TRACK_KERBS[trackId],kerbSide};')(id,T.curvature,T.startLine);
 assert(f.k,'sem zebra: '+id);
 let n=0,all=0;
 for(let d=0;d<T.definitions[id].length;d+=8){all++;if(f.kerbSide(d,T.pit(id)))n++;}
 const share=n/all;report.push(id+' '+Math.round(share*100)+'%');
 assert(share>.05&&share<.85,id+': zebra em '+share);
}
console.log('PASS kerbs: '+report.join(', '));
