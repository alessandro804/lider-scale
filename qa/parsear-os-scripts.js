// ═══════════════════════════════════════════════════════════════════════════
// CONFERIR · todo bloco de script do front parseia
// ═══════════════════════════════════════════════════════════════════════════
// ★★★★★ ESTA E A REGRA DE OURO DO PROJETO, E ATE AGORA ELA DEPENDIA DE
//   ALGUEM LEMBRAR. SyntaxError num bloco inline nao quebra uma tela: mata o
//   ARQUIVO INTEIRO. O navegador descarta o bloco todo antes de executar a
//   primeira linha, entao a pagina abre, desenha o HTML, e nada funciona:
//   nenhum botao, nenhuma carga, nenhum erro visivel para quem olha de fora.
//
// ★★★★★ E ELA RODA AQUI, NO REPOSITORIO DO FRONT, POR UMA RAZAO MEDIDA. O
//   portao do backend roda `docker exec` dentro do container, e la nao existe
//   front. Pior: push no front NAO DISPARA o workflow do backend. O defeito
//   do Radar que ficou no ar da leva 84 a 86 entrou por um push no front, e
//   nenhum portao do backend poderia te-lo pego, por mais suite que tivesse.
//   Conferencia tem de nascer onde o risco nasce.
//
// ★★★★ ZERO DEPENDENCIA, DE PROPOSITO. So `node` e o que vem com ele. Nada de
//   instalar pacote, nada de rede, nada de segredo: assim esta conferencia
//   roda em qualquer lugar, hoje e daqui a dois anos, e nunca fica vermelha
//   por motivo que nao seja o codigo.
//
// ★★★ O QUE ELA NAO PEGA, e e importante nao se enganar: ela le a SINTAXE, nao
//   o comportamento. Defeito de logica, como o do saldo que derrubou o Radar,
//   passa por aqui tranquilo. Para esses existem as suites com jsdom e API de
//   mentira, que hoje moram no repositorio do backend.
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const RAIZ = path.join(__dirname, '..');
const IGNORAR = new Set(['.git', 'node_modules', '.github']);

function todosOsHtml(dir, achados) {
  for (const nome of fs.readdirSync(dir)) {
    if (IGNORAR.has(nome)) continue;
    const cheio = path.join(dir, nome);
    const st = fs.statSync(cheio);
    if (st.isDirectory()) todosOsHtml(cheio, achados);
    else if (nome.endsWith('.html')) achados.push(cheio);
  }
  return achados;
}

/* ★★★ `src=` e script de fora: nao tem corpo para parsear. E `type` que nao
   seja javascript e dado (JSON-LD de SEO, por exemplo), que nao e codigo e
   nao deve reprovar nada. */
const TEM_SRC = /\bsrc\s*=/i;
const TIPO_ESTRANHO = /type\s*=\s*["'](?!text\/javascript|module|application\/javascript)/i;

let arquivos = 0, blocos = 0, ruins = 0;

for (const arq of todosOsHtml(RAIZ, []).sort()) {
  const relativo = path.relative(RAIZ, arq);
  const html = fs.readFileSync(arq, 'utf8');
  const re = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  let m, nesteArquivo = 0;
  arquivos++;

  while ((m = re.exec(html)) !== null) {
    const attrs = m[1] || '';
    if (TEM_SRC.test(attrs) || TIPO_ESTRANHO.test(attrs)) continue;
    nesteArquivo++; blocos++;
    const linha = html.slice(0, m.index).split('\n').length;
    try {
      new vm.Script(m[2], { filename: relativo + ':' + linha });
    } catch (e) {
      ruins++;
      console.log('  FALHA  ' + relativo + ', bloco que comeca na linha ' + linha +
                  ': ' + (e && e.message ? e.message : e));
    }
  }
}

console.log('');
console.log('  ' + arquivos + ' arquivo(s) html, ' + blocos + ' bloco(s) de script inline');
if (ruins) {
  console.log('\n  ' + ruins + ' BLOCO(S) COM ERRO DE SINTAXE\n');
  console.log('  Um bloco assim nao roda NENHUMA linha no navegador: a tela abre');
  console.log('  e nao funciona nada, sem erro visivel para quem olha de fora.\n');
  process.exit(1);
}
console.log('  todos parseiam\n');
process.exit(0);
