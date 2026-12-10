// Abertura: o roteiro da ultrapassagem e da bandeirada (posicoes puras, sem WebGL).
const fs=require('fs'),assert=require('assert');
const {introScene,INTRO_CROSS,INTRO_LEN,INTRO_AT}=new Function(fs.readFileSync('dist/ceremony.js','utf8')+';return {introScene,INTRO_CROSS,INTRO_LEN,INTRO_AT};')();
for(const L of [858,3200,5200]){
 const at=t=>introScene(t,L);
 // o jogador cruza a linha (d=L) em INTRO_CROSS e antes do lider
 assert(Math.abs(at(INTRO_CROSS).player.d-L)<1e-9,'cruza a linha');
 assert(at(INTRO_CROSS).rivals[0].d<L,'lider ainda nao cruzou');
 // alcanca o lider em t=4.5: antes atras, depois a frente
 assert(at(4).player.d<at(4).rivals[0].d&&at(5).player.d>at(5).rivals[0].d,'ultrapassagem');
 assert(Math.abs(at(4.5).player.d-at(4.5).rivals[0].d)<1e-9);
 // o pelotao de tras nunca passa o jogador; ninguem passa de 6 m para o lado do eixo (pista estreita)
 for(let t=0;t<=INTRO_LEN;t+=.05){const s=at(t);for(const r of s.rivals.slice(1))assert(r.d<s.player.d,'pelotao a frente em '+t);assert(Math.abs(s.player.x)<.6&&Math.abs(s.player.steer)<3,'lateral '+t);}
}
assert(INTRO_AT+INTRO_CROSS<INTRO_AT+INTRO_LEN&&INTRO_LEN-INTRO_CROSS>1.5,'sobra tempo depois da bandeirada');
// o titulo (style.css) so entra depois da bandeirada: sombra em 7 s, ou seja, depois de INTRO_AT+INTRO_CROSS
const css=fs.readFileSync('dist/style.css','utf8');assert(/#intro\.film\.play \.intro-shade\{animation-delay:7s\}/.test(css)&&INTRO_AT+INTRO_CROSS<7);
console.log('PASS intro-film');
