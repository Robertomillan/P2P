/* Local-only identity and progress, independent of race simulation. */
const Pilot=(()=>{
 const key='indy-retro-racing.pilot.v1',fresh=()=>({version:1,mode:null,profile:null,settings:{},stats:{completed:0,wins:0,podiums:0,dnf:0},records:{}});
 let data=fresh(),available=true,session=null;
 const time=n=>typeof n==='number'&&Number.isFinite(n)&&n>0;
 try{const v=JSON.parse(localStorage.getItem(key)||'null');if(v?.version===1){
  if(typeof v.profile?.name==='string'&&v.profile.name.trim())data.profile={id:String(v.profile.id||'local'),name:v.profile.name.trim().slice(0,20),avatar:['🏎️','🏁','⚡','🦅'].includes(v.profile.avatar)?v.profile.avatar:'🏎️',number:Math.max(1,Math.min(99,Math.round(Number(v.profile.number)||1)))};
  data.mode=v.mode==='pilot'&&data.profile?'pilot':v.mode==='guest'?'guest':null;
  if(v.settings&&typeof v.settings==='object')data.settings=v.settings;
  for(const k of Object.keys(data.stats))if(Number.isSafeInteger(v.stats?.[k])&&v.stats[k]>=0)data.stats[k]=v.stats[k];
  for(const t of Object.keys(OvalTracks.definitions))for(const l of ['easy','medium','hard','superhard'])for(const s of ['race','qualifying','timetrial']){const k=[t,l,s].join(':');if(time(v.records?.[k]))data.records[k]=v.records[k];}
 }}catch{available=false;}
 function save(){try{localStorage.setItem(key,JSON.stringify(data));available=true;}catch{available=false;}return available;}
 return {get data(){return data},get available(){return available},
 profile(name,avatar,number){name=String(name).trim().slice(0,20);if(!name)return false;data.profile={id:data.profile?.id||(globalThis.crypto?.randomUUID?.()||'local-'+Date.now()),name,avatar:['🏎️','🏁','⚡','🦅'].includes(avatar)?avatar:'🏎️',number:Math.max(1,Math.min(99,Math.round(Number(number)||1)))};data.mode='pilot';save();return true;},
 guest(){data.mode='guest';save()},settings(value){data.settings={...data.settings,...value};save()},
 start(track,level,type){session={track,level,type,owner:data.mode==='pilot'?data.profile?.id:null,done:false}},
 finish({crashed=false,best=Infinity,position=33}){if(!session||session.done)return;session.done=true;if(!session.owner||session.owner!==data.profile?.id)return;
 if(session.type==='race'){if(crashed)data.stats.dnf++;else{data.stats.completed++;if(position===1)data.stats.wins++;if(position<=3)data.stats.podiums++;}}
 if(time(best)){const k=[session.track,session.level,session.type].join(':');if(!data.records[k]||best<data.records[k])data.records[k]=best;}save();}
 };
})();
