// Toda pista do seletor precisa ter sugestao de acerto, ou racecraft.js precisa ter um fallback.
// Falha encontrada na v121: 'neon' nao esta em CarSetup.advice e updateSetupHelp lancava TypeError.
const fs = require('fs');
const read = f => fs.readFileSync('dist/' + f, 'utf8');
const html = read('index.html');
const select = html.match(/<select id="track-choice">([\s\S]*?)<\/select>/)[1];
const ids = [...select.matchAll(/<option value="(\w+)"/g)].map(m => m[1]);
const adviceBlock = read('career.js').match(/advice:\{([^}]*)\}/)[1];
const advised = new Set([...adviceBlock.matchAll(/(\w+):\[/g)].map(m => m[1]));
const missing = ids.filter(id => !advised.has(id));

const referenced = html.match(/assets\/(racecraft\.[0-9a-f]{10}\.js)/)[1];
const loaded = fs.readFileSync('dist/assets/' + referenced, 'utf8');
const root = read('racecraft.js');
if (loaded !== root) throw new Error('index.html carrega ' + referenced + ' diferente de dist/racecraft.js');

const hasFallback = /CarSetup\.advice\[track\]\s*\|\|\s*CarSetup\.advice\.indianapolis/.test(root);
if (missing.length && !hasFallback)
  throw new Error('Sem sugestao de acerto para: ' + missing.join(', ') + ' (e sem fallback em racecraft.js)');
console.log('PASS setup-advice: ' + ids.length + ' pistas; sem entrada propria: ' + (missing.join(', ') || 'nenhuma') + '; fallback ' + (hasFallback ? 'presente' : 'ausente'));
