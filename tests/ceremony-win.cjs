// Premiacao: so a vitoria ganha a modelo que entrega a taca; 2o e 3o lugar ficam como antes.
const fs=require('fs'),assert=require('assert');
const stage=new Function(fs.readFileSync('dist/ceremony.js','utf8')+';return victoryStage;')();
const rows=pos=>[0,1,2].map(i=>({name:'Piloto '+i,color:'#d43b30',player:i===pos}));
const win=stage(rows(0),'Crossroads');
assert(win.includes('class="hostess"')&&win.includes('victory-card win')&&win.includes('das mãos de uma modelo'),'vitoria sem modelo');
assert.strictEqual(win.split('class="hostess"').length,2,'so uma modelo');
for(const p of [1,2]){const html=stage(rows(p),'Crossroads');assert(!html.includes('hostess')&&!html.includes('victory-card win'),'modelo no lugar '+(p+1));assert(html.includes('class="presenter"'),'o bracinho antigo some');}
const css=fs.readFileSync('dist/style.css','utf8');
for(const k of ['hostWalk','hostLeg','hostArm','hostCup'])assert(css.includes('@keyframes '+k),'falta '+k);
assert(css.includes('.victory-card.win .presenter{display:none}'));
console.log('PASS ceremony-win');
