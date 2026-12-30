// ═══════════════════════════════════════════════════════════════════════════
// AS FOTOS DA AJUDA · o que fotografar em cada tela
// ═══════════════════════════════════════════════════════════════════════════
// Cada cena e um endereco, o que fazer ali, e os alvos que o passo a passo
// aponta. O alvo que nao existir derruba o script: foto velha com numero no
// lugar errado e pior que foto faltando.
//
//   url      endereco, ou funcao que recebe a conta de exemplo
//   faz      lista de [acao, seletor, valor]: clica, escreve, escolhe, espera
//   alvos    nome: seletor, ou nome: [no computador, no celular]
//   so       'cel' quando a cena so existe no celular
//   prende   enderecos que ficam sem resposta, para a tela parar naquele ponto
//   muda     [endereco, funcao]: acerta um pedaco da resposta que so existe
//            com o banco de verdade ligado, como as formas de pagamento
//   responde [endereco, funcao]: a resposta inteira, sem chegar no servidor
'use strict';
const { QR } = require('./falsos');
const negocio = (c, nome) => c.negocios[nome].id;
const caminho = (link) => '/' + String(link).split('/').slice(3).join('/');
const carta = (nome) => (c) => '.carta[data-id="' + negocio(c, nome) + '"]';

module.exports = {
  'inicio': { url: '/app/', alvos: {
    menu: ['.sb-menu', '.barra-pe'], mes: '#selMes', numeros: '.metrica', metas: '#btnMeta',
    paradas: '.area .cartao .btn-secundario' } },
  'inicio-pessoa': { url: '/app/', faz: [['clica', '#btnPessoa']], alvos: {
    pessoa: '#btnPessoa', nome: '#gotaPessoa [data-meu-nome]', empresa: '#gotaPessoa a[href$="completar/"]', plano: '#gotaPessoa a[href$="assinatura/"]',
    seguranca: '#gotaPessoa a[href$="seguranca/"]', ajuda: '#gotaPessoa a[href$="ajuda/"]' } },
  'meu-nome': { url: '/app/', faz: [['clica', '#btnPessoa'], ['clica', '#gotaPessoa [data-meu-nome]']], alvos: { campo: '#mnNome', salvar: '#mnSalvar' } },
  'inicio-idioma': { url: '/app/', faz: [['clica', '#btnGlobo']], alvos: { globo: '#btnGlobo', lingua: '#gotaIdioma [data-lang="en"]' } },
  'inicio-meta': { url: '/app/', faz: [['clica', '#btnMeta'], ['escreve', '#mAlvo', '60.000,00']], alvos: {
    quem: '#mQuem', tipo: '#mTipo', alvo: '#mAlvo', salvar: '#btnSalvar' } },
  'menu-cel': { url: '/app/', so: 'cel', faz: [['clica', '#btnMais']], alvos: { mais: '#btnMais', lista: '.sb-menu' } },
  'barra-cel': { url: '/app/', so: 'cel', alvos: { barra: '.barra-pe', mais: '#btnMais', pessoa: '#btnPessoa' } },

  'completar': { url: '/app/completar/', alvos: { empresa: '#empresa', documento: '#documento', salvar: '#btnSalvar' } },

  'leads': { url: '/app/leads/', alvos: {
    nova: '#btnNovaLista', listas: '[data-lista]:nth-of-type(2)', recortes: '[data-recorte="fila"]', termo: '#campoTermo', filtros: '#btnFiltros',
    baixar: '#btnBaixar', marcar: '[data-marcar]', ligou: '[data-canal="ligacao"]', zap: '[data-zap]', virou: '[data-virou]',
    descartar: '[data-descartar]', bloquear: '[data-bloquear]' } },
  'leads-convite': { url: '/app/leads/', alvos: { convite: '#conviteRespondiva', botao: '#btnConviteRespondiva' } },
  'leads-nova': { url: '/app/leads/', faz: [['clica', '#btnNovaLista'], ['escreve', '#campoNome', 'Fábricas de calçados em Nova Serrana'],
    ['digita', '#campoLugar', 'Nova Serr'], ['clica', '#sugereLugar [data-escolher]'],
    ['digita', '#campoRamo', 'calcados'], ['clica', '#sugereRamo [data-escolher]'],
    ['clica', '#btnPrevia'], ['espera', 1800]], alvos: {
    nome: '#campoNome', lugar: '#campoLugar', ramo: '#campoRamo', telefone: '#nova_telefone', conta: '#resumoBusca', criar: '#btnCriar' } },
  'leads-filtros': { url: '/app/leads/', faz: [['clica', '#btnFiltros']], alvos: { ordem: '#campoOrdem', disparo: '#campoDisparo', fechar: '#btnFecharFiltros' } },
  'leads-marcadas': { url: '/app/leads/', faz: [['marca', 'nth=0'], ['marca', 'nth=1'], ['marca', 'nth=2']], alvos: {
    marcar: '[data-marcar]', zap: '#btnLoteZap', data: '#btnLoteAgendar', pessoa: '#campoLoteResponsavel' } },
  'leads-zap': { url: '/app/leads/', faz: [['marca', 'nth=0'], ['marca', 'nth=1'], ['marca', 'nth=2'], ['clica', '#btnLoteZap'], ['espera', 1500]], alvos: {
    texto: '#zapCorpo textarea', amostra: '#zapCorpo .balao', enviar: '#btnConfirmarZap' } },
  'leads-virou': { url: '/app/leads/', faz: [['clica', '[data-virou]'], ['escreve', '#campoContatoVirou', 'Ana Martins']], alvos: { contato: '#campoContatoVirou', confirmar: '#btnConfirmar' } },
  'leads-mensagens': { url: '/app/leads/', faz: [['clica', '[data-vista="mensagens"]'], ['espera', 900]], alvos: {
    aba: '[data-vista="mensagens"]', mover: '[data-mover-dia]', texto: '[data-texto-dia]', cancelar: '[data-cancelar-dia]', horario: '#btnJanela' } },
  'leads-baixar': { url: '/app/leads/', faz: [['clica', '#btnBaixar'], ['espera', 900]], alvos: { custo: '#arqResumo', baixar: '#btnConfirmarArq' } },

  'oportunidades': { url: '/app/oportunidades/', alvos: {
    nova: '#btnNova', coluna: ['.coluna', '.trocador'], carta: '.carta .emp', mover: '[data-mover]', arquivar: '[data-arquivar]', gente: '.gente', arquivo: '#btnArquivo' } },
  'op-nova': { url: '/app/oportunidades/nova/', faz: [['escreve', '#empresa', 'Doceria Flor de Mel'], ['escreve', '#contato', 'Beatriz Campos'], ['escreve', '#whatsapp', '(31) 90000-0120'], ['escreve', '#email', 'bia@exemplo.com.br']], alvos: {
    empresa: '#empresa', whatsapp: '#whatsapp', documento: '#documento', origem: '#origem', salvar: '#btnSalvar' } },
  'op-mover': { url: '/app/oportunidades/', faz: [['etapa', 'proposta'], ['clica', (c) => '[data-mover="' + negocio(c, 'Moda Girassol') + '"]']], alvos: { etapa: '[data-para="negociacao"]', perdido: '[data-para="perdido"]' } },
  'op-perder': { url: '/app/oportunidades/', faz: [['etapa', 'proposta'], ['clica', (c) => '[data-mover="' + negocio(c, 'Moda Girassol') + '"]'], ['clica', '[data-para="perdido"]']], alvos: { motivo: '[data-motivo="preco"]' } },
  'op-troca': { url: '/app/oportunidades/', faz: [['clica', (c) => '[data-trocar="' + negocio(c, 'Padaria do Vale') + '"]']], alvos: { closer: '[id^="closer"]', sdr: '[id^="sdr"]', salvar: '[data-salvar-troca]' } },
  'op-arquivar': { url: '/app/oportunidades/', faz: [['clica', (c) => '[data-arquivar="' + negocio(c, 'Padaria do Vale') + '"]']], alvos: { sim: '[data-arquivar-sim]' } },
  'op-proposta': { url: '/app/oportunidades/', faz: [['etapa', 'contato'], ['clica', (c) => carta('Academia Movimento')(c) + ' .emp'], ['clica', '#produtos .prod'], ['espera', 300]], alvos: {
    produto: '#produtos .prod', preco: '.preco-item', resumo: '#resumo', validade: '#validade', observacao: '#observacao', enviar: '#btnMontar' } },

  'propostas': { url: '/app/propostas/', alvos: { busca: '#campoBusca', abas: '[data-aba="enviada"]', aceitas: '[data-aba="aceita"]', item: '[data-proposta]' } },
  'proposta-enviada': { url: '/app/propostas/', faz: [['clica', '[data-proposta]'], ['espera', 700]], alvos: { valores: '#propostaCorpo .cartao-titulo', link: '#btnCopiar', fechar: '#fechamento', pdf: '#btnPdf' } },
  'proposta-aceita': { url: '/app/propostas/', faz: [['clica', '[data-aba="aceita"]'], ['clicaTexto', '[data-proposta]', 'Construtora Alicerce'], ['espera', 700]],
    muda: [/\/fechamento/, (d) => { const f = d.fechamento || d; f.formas = { pix: true, cartao: true }; return d; }], alvos: { fechar: '#fechamento', acao: '#fePix' } },
  'proposta-saldo': { url: '/app/propostas/', faz: [['clica', '[data-aba="aceita"]'], ['clicaTexto', '[data-proposta]', 'Café da Serra'], ['espera', 700]],
    muda: [/\/fechamento/, (d) => { const f = d.fechamento || d; f.formas = { pix: true, cartao: true, ligado: true }; return d; }], alvos: { saldo: '.fe-proxima' } },
  'cliente-proposta': { url: (c) => caminho(c.negocios['Moda Girassol'].link), publica: true, alvos: { itens: '#tela', total: '.total', pdf: '#btnPdf' } },
  'cliente-aceite': { url: (c) => caminho(c.negocios['Moda Girassol'].link), publica: true, faz: [['escreve', '#aNome', 'Helena Souza']], alvos: { nome: '#aNome', documento: '#aDoc', aceito: '#aOk', aceitar: '#btnAceitar' } },

  // o primeiro da lista aparece como rascunho, que e o que o guia manda abrir
  'contratos': { url: '/app/contratos/', muda: [/^\/contratos$/, (d) => { d.contratos.reverse(); d.contratos[0].estado = 'rascunho'; d.contratos[0].enviado_em = null; return d; }], alvos: { abas: '[data-aba="contratos"]', modelos: '[data-aba="modelos"]', item: '[data-contrato]' } },
  'contrato-aberto': { url: '/app/contratos/', faz: [['clicaTexto', '[data-contrato]', 'Construtora Alicerce'], ['espera', 700]], alvos: { texto: '#contratoCorpo textarea', condicoes: '#campoObs', data: '#campoPagamento', enviar: '#btnEnviarContrato', copiar: '#btnCopiar', pdf: '#btnBaixar' } },
  'contratos-modelos': { url: '/app/contratos/', faz: [['clica', '[data-aba="modelos"]']], alvos: { abrir: '[data-modelo]', exige: '[data-exige]' } },
  'contrato-modelo': { url: '/app/contratos/', faz: [['clica', '[data-aba="modelos"]'], ['clica', '[data-modelo]'], ['espera', 400]], alvos: { texto: '#campoModeloTexto', campos: '.variavel', subir: '#btnSubirArquivo', salvar: '#btnSalvarModelo' } },
  'cliente-contrato': { url: (c) => caminho(c.negocios.contrato1), publica: true, alvos: { texto: '#tela h1', nome: '#campoNome', concordo: '#campoConcordo', assinar: '#btnAssinar', pdf: '#btnBaixar' } },

  'agenda': { url: '/app/agenda/', alvos: { novo: '#btnNovo', visao: '[data-visao="mes"]', dias: '#calHoje', realizada: '[data-feito]', furo: '[data-furo]', reunioes: '#linkReunioes' } },
  'agenda-novo': { url: '/app/agenda/', faz: [['clica', '#btnNovo'], ['escolhe', '#oport', 'Bela Casa Móveis'], ['escreve', '#titulo', 'Fechar os detalhes da loja'], ['escreve', '#onde', 'Google Meet']], alvos: {
    negocio: '#oport', titulo: '#titulo', quando: '#quando', onde: '#onde', salvar: '#btnSalvar' } },
  'reunioes': { url: (c) => '/app/reunioes/?id=' + c.reuniao, alvos: { nova: '#btnNova', resumo: '.reu .resumo', ia: '#btnDesligarIa', sugere: '[data-abrir]', levantar: '[data-levantar]', propor: '[data-propor]' } },
  'reuniao-nova': { url: '/app/reunioes/', faz: [['clica', '#btnNova'], ['escolhe', '#oport', 'Ótica Visão Clara'], ['escreve', '#titulo', 'Primeira conversa'], ['escreve', '#nota', 'Fábio quer vender óculos pela internet e entregar na região. Pediu uma loja simples, com pagamento por Pix, e quer ver um exemplo na próxima semana.']], alvos: {
    negocio: '#oport', nota: '#nota', salvar: '#btnSalvar' } },
  'reuniao-ia': { url: (c) => '/app/reunioes/?id=' + c.reuniao, faz: [['clica', '[data-abrir]'], ['espera', 400]], alvos: { aplicar: '[data-aplicar]', descartar: '[data-descartar]' } },
  'levantamento': { url: (c) => '/app/levantamento/?oportunidade=' + negocio(c, 'Academia Movimento'), alvos: { salva: ['#seloSalvo', '#c_empresa'], problema: '#c_problema', lista: '#c_funcionalidades', estimar: '#btnEstimar' } },

  'central': { url: '/app/central/', alvos: { fazer: '[data-aba="fazer"]', esperando: '[data-aba="esperando"]', feita: '[data-feita]', feitas: '[data-aba="feitas"]' } },

  'catalogo': { url: '/app/catalogo/', alvos: { novo: '#btnNovo', item: '[data-produto]', fora: '[data-aba="fora"]' } },
  'catalogo-novo': { url: '/app/catalogo/', faz: [['clica', '#btnNovo'], ['escreve', '#campoNome', 'Ensaio de produtos'], ['escreve', '#campoDescricao', 'Fotos de até 40 produtos para a loja.'], ['escreve', '#campoPreco', '2.400,00'], ['escolhe', '#campoAcao', 1], ['liga', '#campoExigeSinal'], ['escreve', '#campoSinal', '40']], alvos: {
    nome: '#campoNome', preco: '#campoPreco', depois: '#campoAcao', sinal: '#campoExigeSinal', marcos: '#btnMaisMarco', contrato: '#campoExigeContrato', salvar: '#btnSalvar' } },

  'conexoes': { url: '/app/conexoes/', alvos: { avisos: '[data-conectar="avisos"]', prospeccao: '[data-conectar="prospeccao"]', primeiro: '[data-pt]' } },
  // quem segue o guia ainda nao conectou: os dois numeros aparecem por ligar
  'conexoes-novas': { url: '/app/conexoes/', muda: [/^\/canais$/, (d) => { ['avisos', 'prospeccao'].forEach((q) => { d.canais[q] = { estado: 'close', numero: null, conectado_em: null, erro: null }; }); d.primeiro_toque_liberado = false; return d; }],
    alvos: { avisos: '[data-conectar="avisos"]', prospeccao: '[data-conectar="prospeccao"]' } },
  'conexoes-qr': { url: '/app/conexoes/', prende: [/\/canais\/[a-z]+\/estado/], responde: [/\/canais\/[a-z]+\/conectar/, () => ({ ok: true, ja_conectado: false, estado: 'connecting', qr: { base64: QR } })], faz: [['clica', '[data-conectar="prospeccao"]'], ['espera', 900]], alvos: { passos: '#gavetaCorpo ol, #gavetaCorpo', qr: '#gavetaCorpo img' } },

  'equipe': { url: '/app/equipe/', alvos: { nova: '#btnNovo', pessoa: '[data-membro]' } },
  'equipe-nova': { url: '/app/equipe/', faz: [['clica', '#btnNovo'], ['escreve', '#campoNome', 'Lívia Torres'], ['escreve', '#campoEmail', 'livia@exemplo.com.br'], ['escreve', '#campoSenha', 'trocar-depois']], alvos: {
    nome: '#campoNome', email: '#campoEmail', papel: '#campoPapel', senha: '#campoSenha', salvar: '#btnSalvar' } },
  'recebimento': { url: '/app/recebimento/', alvos: { passos: '.rl-passos', chave: '#chaveAsaas', senha: '#senhaMinha', ligar: '#btLigar' } },
  // a conta de exemplo nao tem Asaas: a ligacao aparece aqui, e so aqui
  'recebimento-ligada': { url: '/app/recebimento/', muda: [/^\/recebimento\/conta$/, (d) => { const q = new Date(Date.now() - 3600e3).toISOString(); d.recebimento.ligacao = { provedor: 'asaas', titular: 'Estúdio Aurora', chave_final: 'k7Qd', pix_com_chave: true, ligado_em: q, conferido_em: q, falha: null }; return d; }],
    alvos: { conferir: '#btConferirConta', trocar: '#btTrocar' } },
  'comissoes-regras': { url: '/app/comissoes/', faz: [['clica', '[data-aba="regras"]'], ['escreve', '#rgValor', '8']], alvos: { quando: '#rgQuando', valor: '#rgValor', salvar: '#btRegra', lista: '.rg' } },
  'comissoes': { url: '/app/comissoes/', alvos: { abas: '[data-aba="a_pagar"]', pagar: '[data-pagar]', ajustar: '[data-ajustar]', pagas: '[data-aba="paga"]' } },
  'assinatura': { url: '/app/assinatura/', alvos: { valor: '.area .cartao', pagar: '#btnPagar' } },
  'seguranca': { url: '/app/seguranca/', alvos: { senha: '#sgSenha', ligar: '#btnComecar' } },
  'pedidos': { url: '/app/ajuda/?pedidos=1', alvos: { pedir: '#btnPedir', item: '[data-abrir]' } },
  'pedido-novo': { url: '/app/ajuda/?pedidos=1', faz: [['clica', '#btnPedir'], ['escreve', '#cpAssunto', 'Dúvida sobre o prazo da proposta'], ['escreve', '#cpTexto', 'Na tela de Oportunidades, quero mudar por quantos dias a proposta vale.']], alvos: { assunto: '#cpAssunto', texto: '#cpTexto', enviar: '#btnEnviar' } },
};
