// ═══════════════════════════════════════════════════════════════════════════
// QA · rodar todas as suites do front
// ═══════════════════════════════════════════════════════════════════════════
// ★★★★ UMA DE CADA VEZ, E TODAS ATE O FIM. Em serie porque cada suite sobe o
//   proprio servidor e o proprio jsdom, e duas ao mesmo tempo nesta maquina
//   so disputam CPU. E todas ate o fim, sem parar na primeira vermelha,
//   porque quem esta consertando quer a lista inteira de uma vez, e nao
//   descobrir o segundo defeito depois de consertar o primeiro.
'use strict';
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const aqui = __dirname;
const suites = fs.readdirSync(aqui)
  .filter((n) => n.startsWith('qa_') && n.endsWith('.js'))
  .sort();

if (!suites.length) {
  console.log('\nNenhuma suite em qa/. Isto e suspeito, nao e sucesso.\n');
  process.exit(1);
}

const ruins = [];
for (const s of suites) {
  const r = spawnSync(process.execPath, [path.join(aqui, s)], { stdio: 'inherit' });
  if (r.status !== 0) ruins.push(s);
}

console.log('\n═══════════════════════════════════════════════════════');
console.log('  ' + suites.length + ' suite(s), ' + ruins.length + ' com falha');
if (ruins.length) {
  for (const s of ruins) console.log('    reprovou: ' + s);
  console.log('');
  process.exit(1);
}
console.log('  tudo certo\n');
process.exit(0);
