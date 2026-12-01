'use strict';
// Optional, bounded in-memory diagnostics. No network or automatic device/profile collection.
function createFrameDiagnostics(){
 let enabled=false,last=null,previous=null,frames=0,total=0,max=0,slow=0,stalls=0,work=0,workMax=0,dropped=0;
 let bins=new Uint32Array(2002),events=[],first=null,latest=null;
 const clean=m=>({track:String(m.track||''),camera:String(m.camera||''),quality:String(m.quality||''),scale:Number(m.scale)||0,lap:Number(m.lap)||0,speed:Math.round(Number(m.speed)||0)});
 function reset(){last=null;previous=null;frames=total=max=slow=stalls=work=workMax=dropped=0;bins.fill(0);events=[];first=latest=null;}
 function gap(){last=null;previous=null;}
 function sample(ts,active,meta={},cpu=0,lost=0){
  if(!enabled||!active||!Number.isFinite(ts)){gap();return;}
  const context=clean(meta);
  if(last===null){last=ts;previous=context;return;}
  const dt=ts-last;last=ts;if(dt<=0){previous=context;return;}
  if(previous.track!==context.track){gap();last=ts;previous=context;return;}
  first??=previous;latest=context;frames++;total+=dt;max=Math.max(max,dt);bins[Math.min(2001,Math.ceil(dt))]++;
  if(dt>33.4)slow++;if(dt>100){stalls++;events.push({frame:frames,intervalMs:Math.round(dt*10)/10,...previous});if(events.length>20)events.shift();}
  cpu=Math.max(0,Number(cpu)||0);work+=cpu;workMax=Math.max(workMax,cpu);dropped+=Math.max(0,Number(lost)||0);previous=context;
 }
 function percentile(q){if(!frames)return null;const rank=Math.ceil(frames*q);let n=0;for(let i=0;i<bins.length;i++){n+=bins[i];if(n>=rank)return i===2001?null:i;}return null;}
 function report(){return {version:102,enabled,frames,activeSeconds:total/1000,fps:total?frames*1000/total:null,meanMs:frames?total/frames:null,p95Ms:percentile(.95),p99Ms:percentile(.99),maxMs:max,over33ms:slow,over100ms:stalls,jsMeanMs:frames?work/frames:null,jsMaxMs:workMax,discardedSimulationMs:dropped,first,last:latest,events:events.map(e=>({...e})),notes:'Intervalos entre quadros; percentis aproximados em faixas de 1 ms, null acima de 2000 ms. Tempo JS inclui submissão gráfica, não mede GPU. Pausas e segundo plano excluídos. Últimos 20 intervalos acima de 100 ms.'};}
 return {sample,report,gap,reset,start(){reset();enabled=true;},stop(){enabled=false;gap();},get enabled(){return enabled;}};
}
const Diagnostics=createFrameDiagnostics();
if(typeof document!=='undefined'){
 const field=document.createElement('fieldset');field.dataset.field='diagnostics';field.hidden=true;field.innerHTML='<legend>Diagnóstico de fluidez</legend><p>Opcional. Mede somente enquanto você corre. Os dados ficam na memória deste aparelho até fechar ou recarregar o jogo.</p><button type="button" id="diag-start">Iniciar medição</button> <button type="button" id="diag-stop" disabled>Parar medição</button> <button type="button" id="diag-export" disabled>Baixar relatório</button><p id="diag-status" role="status">Medição desligada.</p><dl id="diag-values"></dl><p>Para testar: inicie a medição, faça uma corrida e volte aqui pelo menu de pausa. Uma nova corrida reinicia os dados. O relatório não é enviado automaticamente.</p>';
 document.getElementById('setup').appendChild(field);
 const get=id=>document.getElementById(id),fmt=v=>v==null?'—':v.toFixed(1);
 Diagnostics.refresh=()=>{const r=Diagnostics.report();get('diag-start').textContent=r.enabled?'Reiniciar medição':'Iniciar medição';get('diag-stop').disabled=!r.enabled;get('diag-export').disabled=!r.frames;get('diag-status').textContent=(r.enabled?'Medição ligada. ':'Medição desligada. ')+(r.frames?`${r.frames} quadros · ${fmt(r.activeSeconds)} s medidos.`:'Aguardando corrida.');const values=get('diag-values');values.replaceChildren();for(const [name,value] of [['FPS médio',fmt(r.fps)],['Tempo médio por quadro',fmt(r.meanMs)+' ms'],['95% dos quadros até',fmt(r.p95Ms)+' ms'],['Maior intervalo',fmt(r.maxMs)+' ms'],['Intervalos acima de 100 ms',String(r.over100ms)],['Trabalho JS médio',fmt(r.jsMeanMs)+' ms'],['Tempo de simulação descartado',fmt(r.discardedSimulationMs)+' ms']]){const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=name;dd.textContent=value;values.append(dt,dd);}};
 get('diag-start').onclick=()=>{Diagnostics.start();Diagnostics.refresh();};get('diag-stop').onclick=()=>{Diagnostics.stop();Diagnostics.refresh();};
 get('diag-export').onclick=()=>{const blob=new Blob([JSON.stringify(Diagnostics.report(),null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='indy-diagnostico-v94.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);};
 document.addEventListener('visibilitychange',()=>Diagnostics.gap());
}
