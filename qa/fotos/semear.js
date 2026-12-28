// ═══════════════════════════════════════════════════════════════════════════
// AS FOTOS DA AJUDA · a conta de exemplo
// ═══════════════════════════════════════════════════════════════════════════
// Cria, numa instalacao LOCAL e vazia do backend, uma conta inventada com
// negocios, propostas, contrato, agenda e Leads. Nome, empresa, telefone e
// valor sao todos inventados: foto publica nunca leva dado de cliente.
// Recusa rodar fora da propria maquina.
'use strict';
const path = require('path');
const BACK = process.env.BACKEND || path.join(__dirname, '../../../lider-scale-backend');
const { Client } = require(path.join(BACK, 'node_modules/pg'));
const API = 'http://127.0.0.1:' + (process.env.PORT || 3032);
if (process.env.PGHOST !== '127.0.0.1') { console.log('PARE: so roda no banco local, com PGHOST=127.0.0.1'); process.exit(1); }

async function chamar(token, metodo, rota, corpo) {
  const r = await fetch(API + rota, { method: metodo, headers: Object.assign({ 'content-type': 'application/json' }, token ? { authorization: 'Bearer ' + token } : {}), body: corpo ? JSON.stringify(corpo) : undefined });
  const d = await r.json().catch(() => ({}));
  if (!d.ok) throw new Error(metodo + ' ' + rota + ' ' + r.status + ' ' + JSON.stringify(d).slice(0, 300));
  return d;
}
const dia = (n, h, m) => { const d = new Date(Date.now() - 3 * 3600e3 + n * 86400e3).toISOString().slice(0, 10); return new Date(d + 'T' + String(h).padStart(2, '0') + ':' + String(m || 0).padStart(2, '0') + ':00-03:00').toISOString(); };
// CPF e CNPJ de exemplo, com digito valido e raiz que ninguem usa
function digitos(base, pesos) { const s = base.split('').reduce((t, x, i) => t + Number(x) * pesos[i], 0) % 11; return base + (s < 2 ? 0 : 11 - s); }
const cnpj = (raiz) => digitos(digitos(raiz + '0001', [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]), [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);

(async function () {
  const bd = new Client({ host: '127.0.0.1', port: process.env.PGPORT, user: process.env.PGUSER, password: process.env.PGPASSWORD, database: process.env.PGDATABASE });
  await bd.connect();
  const radar = new Client({ host: '127.0.0.1', port: process.env.PGPORT, user: process.env.PGUSER, password: process.env.PGPASSWORD, database: 'radar' });
  await radar.connect();

  // os nomes da base de Leads, inventados e com cara de empresa
  await radar.query(`update estabelecimentos e set nome_fantasia = n.f, razao_social = upper(n.f) || ' LTDA' from (
    select cnpj, (array['Calçados','Calçados','Moda','Padaria','Cantina','Sistemas','Autopeças','Clínica'])[1 + (array_position(array['1531901','1532700','4781400','4721102','5611201','6201501','4530703','8630501'], cnae) - 1)]
      || ' ' || (array['Pérola','Horizonte','Aurora','Bela Vista','Girassol','Montanha','Primavera','Estrela','Jatobá','Safira','Vale Verde','Ipê','Lua Nova','Colibri','Alvorada','Cerrado','Diamante'])[1 + (('x' || substr(md5(cnpj),1,6))::bit(24)::int % 17)]
      || ' ' || (array['do Centro','Mineira','Nova','da Serra','Real','do Bairro','Prime','Brasil','da Praça','Sul','Norte'])[1 + (('x' || substr(md5(cnpj),7,6))::bit(24)::int % 11)] as f
    from estabelecimentos) n where n.cnpj = e.cnpj`);
  await radar.query("update empresas m set razao_social = e.razao_social from estabelecimentos e where e.cnpj_base = m.cnpj_base and e.cnpj like '%000100'");

  const conta = await chamar(null, 'POST', '/cadastro', { nome: 'Marina Prado', email: 'marina@exemplo.com.br', senha: 'Exemplo#2026', empresa: 'Estúdio Aurora', telefone: '31900000001', aceite_termos: true });
  const T = conta.token, id = conta.conta.id, dona = conta.usuario.id;
  await chamar(T, 'POST', '/cadastro/completar', { empresa: 'Estúdio Aurora', documento: cnpj('00000001'), telefone: '31900000001' });
  await bd.query("update contas set assinatura_ate = now() + interval '200 days' where id = $1", [id]);

  const pessoas = {};
  for (const [nome, papel] of [['Bruno Alves', 'closer'], ['Carla Nunes', 'sdr'], ['Diego Rocha', 'gestor']]) {
    const mail = nome.split(' ')[0].toLowerCase() + '@exemplo.com.br';
    await chamar(T, 'POST', '/equipe', { nome, email: mail, papel, senha: 'Exemplo#2026', ve_a_conta_toda: false });
    const e = await chamar(null, 'POST', '/auth/entrar', { email: mail, senha: 'Exemplo#2026' });
    pessoas[papel] = { id: e.usuario.id, token: e.token };
  }

  const produto = {};
  for (const p of [
    { nome: 'Loja virtual completa', descricao: 'Loja pronta para vender, com pagamento, frete e treinamento da equipe.', preco: '12.900,00', exige_sinal: true, sinal_percentual: 30, exige_contrato: true, acao_pos_venda: 'abrir_projeto', preco_editavel: true, marcos: [{ nome: 'Desenho aprovado', peso: 2 }, { nome: 'Loja no ar', peso: 3 }] },
    { nome: 'Gestão de redes sociais', descricao: 'Planejamento, artes e publicação todo mês.', preco: '1.800,00', recorrente: true, ciclo: 'mensal', exige_sinal: false, acao_pos_venda: 'abrir_projeto' },
    { nome: 'Mentoria de vendas', descricao: 'Seis encontros com o time comercial.', preco: '6.500,00', exige_sinal: true, sinal_percentual: 50, acao_pos_venda: 'agendar_mentoria' },
    { nome: 'Sistema sob medida', descricao: 'Projeto feito a partir do levantamento com o cliente.', preco: '38.000,00', exige_sinal: true, sinal_percentual: 30, exige_contrato: true, acao_pos_venda: 'abrir_projeto', personalizavel: true, preco_editavel: true, marcos: [{ nome: 'Protótipo aprovado', peso: 1 }, { nome: 'Sistema em uso', peso: 2 }] },
  ]) produto[p.nome.split(' ')[0]] = (await chamar(T, 'POST', '/catalogo', p)).produto.id;
  for (const [papel, pc] of [['closer', 8], ['sdr', 3]]) await bd.query("insert into regras_comissao (conta_id, papel_na_venda, evento, tipo, percentual) values ($1,$2,'parcela_recebida','percentual',$3)", [id, papel, pc]);
  await bd.query("insert into regras_comissao (conta_id, papel_na_venda, evento, tipo, valor_centavos) values ($1,'sdr','reuniao_qualificada','fixo',5000)", [id]);

  const N = {};
  let i = 0;
  for (const [empresa, pessoa, titulo, etapa, prods, situ] of [
    ['Bela Casa Móveis', 'Renata Lima', 'Loja virtual com catálogo de móveis', 'reuniao', ['Loja'], null],
    ['Padaria do Vale', 'Sérgio Matos', 'Redes sociais da padaria', 'novo', [], null],
    ['Clínica Sorriso Leve', 'Dra. Paula Reis', 'Site e agenda online', 'novo', [], null],
    ['Ótica Visão Clara', 'Fábio Costa', 'Loja virtual de óculos', 'contato', [], null],
    ['Academia Movimento', 'Lucas Dias', 'Sistema de alunos', 'contato', [], null],
    ['Moda Girassol', 'Helena Souza', 'Loja virtual e redes sociais', 'proposta', ['Loja', 'Gestão'], 'enviada'],
    ['Pet Amigo Fiel', 'Otávio Melo', 'Mentoria do time de vendas', 'negociacao', ['Mentoria'], 'enviada'],
    ['Construtora Alicerce', 'Marcos Vidal', 'Sistema de obras', 'negociacao', ['Sistema'], 'aceita'],
    ['Café da Serra', 'Júlia Ramos', 'Loja virtual de cafés especiais', 'ganho', ['Loja'], 'paga'],
    ['Escola Pequeno Saber', 'Tânia Freitas', 'Mentoria comercial', 'ganho', ['Mentoria'], 'paga'],
    ['Transportes Rota Sul', 'Igor Pacheco', 'Sistema de fretes', 'perdido', [], null],
  ]) {
    i++;
    const o = (await chamar(T, 'POST', '/oportunidades', { titulo, cliente_nome: pessoa, cliente_empresa: empresa, cliente_documento: cnpj('0000001' + (i % 10)), cliente_email: 'contato' + i + '@exemplo.com.br', cliente_whatsapp: '319000001' + String(i).padStart(2, '0'), closer_id: pessoas.closer.id, sdr_id: pessoas.sdr.id, etapa: 'novo', origem: i % 2 ? 'Indicação' : 'Leads' })).oportunidade;
    N[empresa] = { id: o.id };
    if (prods.length) {
      const pr = (await chamar(T, 'POST', '/propostas', { oportunidade_id: o.id, validade_dias: 10, prazo_semanas: 8, itens: prods.map((x) => ({ produto_id: produto[x], quantidade: 1 })) })).proposta;
      N[empresa].proposta = pr.id;
      if (situ) {
        const env = await chamar(T, 'POST', '/propostas/' + pr.id + '/enviar', {});
        N[empresa].link = env.link;
        const tk = String(env.link).split('t=')[1];
        if (situ !== 'enviada') await chamar(null, 'POST', '/p/' + tk + '/aceitar', { nome: pessoa.replace('Dra. ', ''), documento: cnpj('0000001' + (i % 10)), concordo: true });
        if (situ === 'paga') {
          const par = (await bd.query('update proposta_parcelas set recebido_em = now(), faturado_em = now() where proposta_id = $1 and eh_sinal returning id', [pr.id])).rows;
          const cli = bd; const comissao = require(path.join(BACK, 'src/util/comissao'));
          await bd.query('update tarefas set liberada_em = now() where proposta_id = $1', [pr.id]);
          for (const x of par) await comissao.porParcelaRecebida(cli, { parcela_id: x.id });
        }
      }
    }
    const vai = { reuniao: 5, contato: 9, novo: 1, proposta: 6, negociacao: 12, ganho: 20, perdido: 25 }[etapa];
    await bd.query('update oportunidades set etapa = $2, criada_em = now() - ($3 || \' days\')::interval, atualizada_em = now() - ($4 || \' days\')::interval, primeiro_contato_em = now() - ($3 || \' days\')::interval where id = $1', [o.id, etapa, String(vai), String(Math.min(vai, 1 + (i * 3) % 5))]);
    if (etapa === 'ganho') await bd.query('update oportunidades set ganha_em = now(), primeiro_pagamento_em = now(), assinatura_em = now(), reuniao_realizada_em = now() - interval \'9 days\' where id = $1', [o.id]);
    if (etapa === 'perdido') await bd.query("update oportunidades set perdida_em = now(), motivo_perda = 'preco' where id = $1", [o.id]);
  }

  // contrato: o texto e conferido pela dona, que e o que libera o envio
  const mod = (await chamar(T, 'GET', '/contratos/modelos'));
  const m = (mod.modelos || [])[0];
  if (m) await chamar(T, 'POST', '/contratos/modelos', { id: m.id, titulo: m.titulo, corpo: m.corpo, produto_id: m.produto_id, revisado: true }).catch((e) => console.log(e.message));

  // um contrato fica com o cliente, para assinar, e o outro volta assinado
  const lista = (await chamar(T, 'GET', '/contratos')).contratos || [];
  for (const k of lista) {
    const env = await chamar(T, 'POST', '/contratos/' + k.id + '/enviar', {});
    N['contrato' + k.id] = env.link;
    if (Number(k.oportunidade_id) === Number(N['Café da Serra'].id)) {
      const tk = String(env.link).split('t=')[1];
      const visto = await chamar(null, 'GET', '/c/' + tk);
      await chamar(null, 'POST', '/c/' + tk + '/assinar', { nome: 'Júlia Ramos', documento: cnpj('00000019'), concordo: true, impressao: visto.impressao || (visto.contrato || {}).impressao }).catch((e) => console.log('assinar: ' + e.message));
    }
  }

  for (const [t, emp, tipo, n, h, mi, onde] of [
    ['Apresentação da loja', 'Bela Casa Móveis', 'reuniao', 0, 17, 30, 'Google Meet'], ['Ligação de retorno', 'Ótica Visão Clara', 'call', 1, 9, 0, 'Telefone'],
    ['Visita à obra', 'Construtora Alicerce', 'visita', 1, 14, 30, 'Rua das Flores, 100'], ['Primeira conversa', 'Academia Movimento', 'reuniao', 2, 10, 0, 'Google Meet'],
    ['Encontro 1 da mentoria', 'Escola Pequeno Saber', 'mentoria', 3, 15, 0, 'Google Meet'], ['Fechar condições', 'Pet Amigo Fiel', 'reuniao', -3, 16, 0, 'Google Meet'],
  ]) N[t] = (await chamar(T, 'POST', '/agenda', { titulo: t, tipo, comeca_em: dia(n, h, mi), minutos: 45, onde, oportunidade_id: N[emp].id, dono_id: pessoas.closer.id })).compromisso.id;

  await chamar(T, 'PUT', '/ia', { ligada: true });
  const reu = (await chamar(T, 'POST', '/reunioes', { titulo: 'Conversa com a Bela Casa', oportunidade_id: N['Bela Casa Móveis'].id, participantes: 'Renata, Bruno', origem: 'nota', aconteceu_em: dia(-1, 10),
    nota: 'Renata contou que hoje controla tudo em planilha e perde venda porque não consegue mostrar o catálogo. Quer a loja no ar até março. Gostou da apresentação, pediu o prazo de cada etapa e disse que decide junto com o sócio, que acha o prazo curto. Combinamos de enviar a proposta e conversar de novo com ele.' })).reuniao;
  await chamar(T, 'POST', '/reunioes/' + reu.id + '/ler', {});
  await chamar(T, 'PUT', '/levantamentos/' + N['Academia Movimento'].id, { empresa: 'Academia Movimento', responsavel: 'Lucas Dias', segmento: 'Academia', problema: 'Mensalidades atrasadas sem aviso', processos: 'Matrícula, cobrança e presença' });

  const mes = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 7) + '-01';
  for (const [u, tipo, alvo] of [[null, 'vendido', 6000000], [pessoas.closer.id, 'vendido', 4000000], [null, 'reunioes', 12], [pessoas.sdr.id, 'reunioes', 10]])
    await chamar(T, 'PUT', '/metas', { usuario_id: u, mes, tipo, alvo }).catch((e) => console.log(e.message));

  await bd.query("insert into radar_moedas (conta_id, bolso, moedas, competencia, motivo, referencia) values ($1,'comprado',2500,$2,'compra','exemplo')", [id, mes]).catch((e) => console.log(e.message));
  const busca = await chamar(T, 'POST', '/radar/buscas', { nome: 'Calçados em Nova Serrana', responsavel_id: pessoas.sdr.id, criterios: { cnaes: ['1531901', '1532700'], municipios: ['4123'], com_telefone: true, teto: 60, pagar: true } }).catch((e) => console.log(e.message));
  console.log('lista: ' + JSON.stringify(busca).slice(0, 200));
  for (const f of ['avisos', 'prospeccao']) await chamar(T, 'POST', '/canais/' + f + '/conectar', {}).catch((e) => console.log(e.message));
  await bd.query("update conta_whatsapp set estado = 'open', numero = '5531900000001', conectado_em = now() where conta_id = $1", [id]);
  await bd.query("update conta_whatsapp set numero = '5531900000002' where conta_id = $1 and finalidade = 'prospeccao'", [id]);
  await chamar(T, 'PUT', '/canais/primeiro-toque', { liberado: true }).catch((e) => console.log(e.message));
  await chamar(T, 'PUT', '/radar/teto-dia', { por_dia: 10 }).catch((e) => console.log(e.message));
  // vinte e quatro mensagens de Leads marcadas para os proximos dias uteis
  const quem = (await bd.query('select id from radar_leads where conta_id = $1 and telefone is not null order by id desc limit 24', [id])).rows.map((r) => Number(r.id));
  const texto = 'Olá! Aqui é a Carla, do Estúdio Aurora. Ajudamos fábricas de calçados a vender pela internet. Posso te mostrar um exemplo?';
  await chamar(T, 'POST', '/radar/leads/lote', { acao: 'whatsapp', ids: quem, textos: { primeira_conversa: texto, retomada: texto }, agenda: { dias: ['seg', 'ter', 'qua', 'qui', 'sex'] } }).then((d) => console.log('lote: ' + JSON.stringify(d).slice(0, 300))).catch((e) => console.log(e.message));
  // as de hoje sairiam na hora: ficam so as dos proximos dias, e o limite abre lugar para hoje
  await bd.query("delete from plataforma_envios where conta_id = $1 and disparo = 'radar-primeira-conversa' and proxima_em < now() + interval '1 hour'", [id]).catch((e) => console.log(e.message));
  await chamar(T, 'PUT', '/radar/teto-dia', { por_dia: 20 });

  const tk = (await chamar(T, 'POST', '/tickets', { assunto: 'Dúvida sobre o prazo da proposta', texto: 'Como mudo a validade de uma proposta que ainda está em rascunho?' })).ticket;
  await bd.query("insert into ticket_mensagens (ticket_id, do_suporte, texto) values ($1,true,'Abra o negócio, clique em Editar proposta e mude o campo Validade.')", [tk.id]).catch((e) => console.log(e.message));
  await bd.query("update tickets set estado = 'respondido' where id = $1", [tk.id]);

  require('fs').writeFileSync(process.env.SAIDA || '/tmp/prova/conta.json', JSON.stringify({ token: T, usuario: conta.usuario, conta: conta.conta, pessoas, produto, negocios: N, reuniao: reu.id }, null, 1));
  await bd.end(); await radar.end();
  console.log('conta de exemplo pronta');
  process.exit(0);
}()).catch((e) => { console.log('FALHOU: ' + e.stack); process.exit(1); });
