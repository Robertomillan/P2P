(()=>{
 const dialog=$('pilot-dialog'),summary=$('pilot-summary'),status=$('pilot-status');let opener=null;
 function storageStatus(){status.textContent=Pilot.available?'Salvo somente neste aparelho. Desinstalar ou limpar os dados pode apagar seu piloto.':'Não foi possível salvar neste aparelho. Você pode jogar, mas o progresso poderá ser perdido.';}
 function render(){const p=Pilot.data.profile,s=Pilot.data.stats;$('pilot-current').textContent=Pilot.data.mode==='pilot'&&p?`${p.avatar} ${p.name} · #${p.number}`:'Convidado';$('pilot-name').value=p?.name||'';$('pilot-avatar').value=p?.avatar||'🏎️';$('pilot-number').value=p?.number||1;
 $('pilot-stats').textContent=`${s.completed} corridas concluídas · ${s.wins} vitórias · ${s.podiums} pódios · ${s.dnf} abandonos`;
 const list=$('pilot-records');list.replaceChildren();for(const [k,t] of Object.entries(Pilot.data.records)){const [track,level,type]=k.split(':'),li=document.createElement('li');li.textContent=`${OvalTracks.definitions[track]?.label||track} · ${{easy:'Easy',medium:'Medium',hard:'Hard',superhard:'Super Hard'}[level]} · ${type==='race'?'Corrida':type==='timetrial'?'Contra o relógio':'Classificação'}: ${format(t)}`;list.appendChild(li);}if(!list.children.length){const li=document.createElement('li');li.textContent='Corra com seu piloto para registrar suas melhores voltas.';list.appendChild(li);}storageStatus();}
 function show(){if(state==='running'||state==='countdown')pause();clearControls();opener=document.activeElement;render();dialog.hidden=false;dialog.showModal();$('pilot-name').focus();}
 function close(){dialog.close();dialog.hidden=true;render();opener?.focus?.();}
 $('pilot-edit').onclick=show;
 $('pilot-form').addEventListener('submit',e=>{e.preventDefault();if(Pilot.profile($('pilot-name').value,$('pilot-avatar').value,$('pilot-number').value))close();else $('pilot-name').focus();});
 $('pilot-guest').onclick=()=>{Pilot.guest();close();};
 dialog.addEventListener('cancel',e=>{if(!Pilot.data.mode)e.preventDefault();else{dialog.hidden=true;render();}});
 window.addEventListener('keydown',e=>{if(dialog.open)e.stopImmediatePropagation();},true);
 const ids=['track-choice','difficulty','laps','start-mode','car-color','car-layout','event-mode','setup-wing','setup-gear','time-of-day','weather','gearbox','gfx-quality'],saved=Pilot.data.settings;
 for(const id of ids){const n=$(id),v=saved[id];if(v==null)continue;if(id==='laps')n.value=Math.max(1,Math.min(50,Math.round(Number(v)||5)));else if(n.options){if([...n.options].some(o=>o.value===v))n.value=v;}else if(n.type==='range')n.value=Math.max(+n.min,Math.min(+n.max,Math.round(Number(v)||5)));n.onchange?.();}
 if(typeof saved.auto==='boolean')setAuto(saved.auto);
 if(['chase','close','cockpit','sky'].includes(saved.camera)){camera=saved.camera;$('camera').textContent='CÂMERA: '+({chase:'ATRÁS',close:'ATRÁS · PERTO',cockpit:'COCKPIT',sky:'AÉREA'}[camera]);}
 if(typeof saved.muted==='boolean'){muted=saved.muted;$('sound').textContent=muted?'SOM OFF':'SOM ON';}
 function saveSettings(){const values={};for(const id of ids)values[id]=$(id).value;Pilot.settings({...values,auto:autoAccelerate,light:false,camera,muted});storageStatus();}
 for(const id of [...ids,'auto-accelerate'])$(id).addEventListener('change',saveSettings);
 for(const id of ['auto-toggle','camera','sound','start'])$(id).addEventListener('click',saveSettings);
 window.addEventListener('keyup',e=>{if(['c','m'].includes(e.key.toLowerCase())&&!dialog.open)saveSettings();});
 new MutationObserver(()=>{summary.hidden=state==='paused'||state==='qualified';if(state==='ready'||state==='finished')render();}).observe($('overlay'),{attributes:true,attributeFilter:['style']});
 render();if(!Pilot.data.mode){if(typeof Intro!=='undefined')Intro.onDone(show);else show();}
})();
