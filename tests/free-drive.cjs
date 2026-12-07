// Contramao (rodada > 90 graus fica virada, so o jogador) e entrada no pit sem chamar.
const fs=require('fs'),assert=require('assert');
const src=fs.readFileSync('dist/game.js','utf8');
const fn=n=>src.split('\n').find(line=>line.startsWith('function '+n+'('))+'\n'; // funcoes de uma linha
const spin=src.match(/function advanceSpin\([\s\S]*?\r?\n\}/)[0];
const player={},rival={};
const api=new Function('playerMotion','handlingProfile','HANDLING',fn('headingError')+spin+';return advanceSpin;')(player,()=>({damping:1}),{raw:{damping:1}});
const settle=(m,yaw)=>{Object.assign(m,{time:1,yaw,omega:0,slip:0,spinFree:0});for(let i=0;i<2000&&m.time;i++)api(m,1/60);return [m.yaw,!!m.reversed];};
assert.deepStrictEqual(settle(player,2.5),[Math.PI,true]);
assert.deepStrictEqual(settle(player,-2.5),[Math.PI,true]);
assert.deepStrictEqual(settle(player,.8),[0,false]);
assert.deepStrictEqual(settle(rival,2.5),[0,false]);
const wants=(reversed,pitRequested,sessionType,x)=>new Function('playerMotion','pitRequested','sessionType','x',fn('wantsPit')+';return wantsPit();')({reversed},pitRequested,sessionType,x);
assert(wants(false,false,'race',-1.1));          // virou para o pit
assert(!wants(false,false,'race',-.9));          // rente a linha, sem entrar
assert(!wants(false,false,'timetrial',-1.1));
assert(wants(false,true,'race',0));              // botao continua valendo
assert(!wants(true,true,'race',-1.1));           // contramao nao entra
console.log('PASS free-drive');
