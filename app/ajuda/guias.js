// ═══════════════════════════════════════════════════════════════════════════
// OS GUIAS DA AJUDA · a lista, uma so
// ═══════════════════════════════════════════════════════════════════════════
// Guia novo e uma linha aqui, o texto dele em textos-pt, textos-en e
// textos-es, e as cenas em qa/fotos/cenas.js. A capa, a busca, o menu e o
// botao "Guia da tela" leem daqui.
//
//   g       o assunto (a ordem dos assuntos e a de AJUDA_ASSUNTOS)
//   en, es  o nome no endereco da pagina publica nas duas linguas (em
//           portugues e o proprio id). Pagina publicada nao troca de endereco
//   telas   as telas do menu que este guia explica; a primeira tela da lista
//           de um guia e quem responde ao botao "Guia da tela"
//   quem    os papeis que fazem isto; '*' e todo mundo
//   passos  [cena, alvo] de cada passo, na ordem do texto
//   mais    os guias que costumam vir depois
//
// ★★★ Tela interna, de quem administra o sistema, NAO entra aqui: este
//   arquivo e publico.
'use strict';
// o dia em que os guias e as fotos foram conferidos com a tela
window.AJUDA_ATUALIZADA = '2026-12-30';
// a pagina publica de cada guia, feita por gerar/ajuda-publica.js
window.AJUDA_ENDERECO = function (lingua, id) {
  const casa = { pt: '/ajuda/', en: '/en/help/', es: '/es/ayuda/' }[lingua] || '/ajuda/';
  const g = window.AJUDA_GUIAS[id];
  return g ? casa + (g[lingua] || id) + '/' : casa;
};
window.AJUDA_ASSUNTOS = ['comecar', 'prospectar', 'vender', 'atender', 'administrar'];
window.AJUDA_MAIS_VISTOS = ['primeiros-passos', 'lista-de-leads', 'montar-proposta', 'conectar-whatsapp'];

window.AJUDA_GUIAS = {
  'primeiros-passos': { en: 'get-started', es: 'primeros-pasos', g: 'comecar', quem: ['dono'], telas: [], mais: ['catalogo', 'receber-dos-clientes', 'conectar-whatsapp'],
    passos: [['completar', 'documento'], ['catalogo', 'novo'], ['conexoes-novas', 'avisos'], ['equipe', 'nova'], ['contratos-modelos', 'abrir'], ['oportunidades', 'nova']] },
  'tela-inicial': { en: 'read-the-home-screen', es: 'leer-la-pantalla-inicial', g: 'comecar', quem: '*', telas: ['inicio'], mais: ['metas', 'acompanhar-proposta'],
    passos: [['inicio', 'numeros'], ['inicio', 'mes'], ['inicio', 'paradas'], ['inicio', 'menu']] },
  'metas': { en: 'set-sales-goals', es: 'definir-metas', g: 'comecar', quem: ['dono', 'gestor'], telas: [], mais: ['tela-inicial', 'comissoes'],
    passos: [['inicio', 'metas'], ['inicio-meta', 'quem'], ['inicio-meta', 'tipo'], ['inicio-meta', 'alvo'], ['inicio-meta', 'salvar']] },
  'no-celular': { en: 'use-on-your-phone', es: 'usar-en-el-celular', g: 'comecar', quem: '*', telas: [], so: 'cel', mais: ['dados-e-idioma', 'tela-inicial'],
    passos: [['barra-cel', 'barra'], ['barra-cel', 'mais'], ['menu-cel', 'lista'], ['barra-cel', 'pessoa']] },
  'dados-e-idioma': { en: 'name-language-company-details', es: 'nombre-idioma-y-datos', g: 'comecar', quem: '*', telas: ['completar'], mais: ['seguranca', 'plano'],
    passos: [['inicio-pessoa', 'nome'], ['meu-nome', 'campo'], ['inicio-idioma', 'globo'], ['inicio-idioma', 'lingua'], ['inicio-pessoa', 'empresa'], ['completar', 'salvar']] },

  'lista-de-leads': { en: 'build-a-lead-list', es: 'crear-lista-de-leads', g: 'prospectar', quem: ['dono', 'gestor'], telas: ['leads'], mais: ['trabalhar-a-lista', 'moedas'],
    passos: [['leads', 'nova'], ['leads-nova', 'nome'], ['leads-nova', 'lugar'], ['leads-nova', 'ramo'], ['leads-nova', 'telefone'], ['leads-nova', 'conta'], ['leads-nova', 'criar']] },
  'trabalhar-a-lista': { en: 'work-your-lead-list', es: 'trabajar-la-lista-de-leads', g: 'prospectar', quem: '*', telas: [], mais: ['whatsapp-em-lote', 'oportunidades'],
    passos: [['leads', 'recortes'], ['leads', 'filtros'], ['leads-filtros', 'ordem'], ['leads', 'ligou'], ['leads', 'virou'], ['leads-virou', 'confirmar'], ['leads', 'bloquear']] },
  'whatsapp-em-lote': { en: 'whatsapp-many-leads', es: 'whatsapp-a-varios-leads', g: 'prospectar', quem: ['dono', 'gestor', 'sdr', 'comercial'], telas: [], mais: ['conectar-whatsapp', 'trabalhar-a-lista'],
    passos: [['leads-marcadas', 'marcar'], ['leads-marcadas', 'zap'], ['leads-zap', 'texto'], ['leads-zap', 'amostra'], ['leads-zap', 'enviar'], ['leads-mensagens', 'aba'], ['leads-mensagens', 'mover']] },
  'moedas': { en: 'download-leads-and-credits', es: 'descargar-leads-y-monedas', g: 'prospectar', quem: ['dono', 'gestor'], telas: [], mais: ['lista-de-leads', 'respondiva'],
    passos: [['leads', 'baixar'], ['leads-baixar', 'custo'], ['leads-baixar', 'baixar']] },
  'respondiva': { en: 'connect-respondiva', es: 'conectar-respondiva', g: 'prospectar', quem: ['dono', 'gestor'], telas: ['respondiva'], mais: ['whatsapp-em-lote', 'conectar-whatsapp'],
    passos: [['leads-convite', 'convite'], ['leads-convite', 'botao'], ['conexoes', 'prospeccao']] },

  'oportunidades': { en: 'manage-your-pipeline', es: 'gestionar-el-embudo', g: 'vender', quem: '*', telas: ['oportunidades'], mais: ['montar-proposta', 'perder-e-arquivar'],
    passos: [['oportunidades', 'nova'], ['op-nova', 'empresa'], ['op-nova', 'salvar'], ['oportunidades', 'mover'], ['op-mover', 'etapa'], ['op-troca', 'salvar']] },
  'perder-e-arquivar': { en: 'mark-lost-or-archive', es: 'marcar-perdido-o-archivar', g: 'vender', quem: '*', telas: [], mais: ['oportunidades', 'acompanhar-proposta'],
    passos: [['op-mover', 'perdido'], ['op-perder', 'motivo'], ['oportunidades', 'arquivar'], ['op-arquivar', 'sim'], ['oportunidades', 'arquivo']] },
  'montar-proposta': { en: 'create-and-send-a-proposal', es: 'crear-y-enviar-propuesta', g: 'vender', quem: ['dono', 'gestor', 'closer', 'comercial'], telas: [], mais: ['acompanhar-proposta', 'o-que-o-cliente-ve'],
    passos: [['oportunidades', 'carta'], ['op-proposta', 'produto'], ['op-proposta', 'preco'], ['op-proposta', 'resumo'], ['op-proposta', 'validade'], ['op-proposta', 'enviar']] },
  'acompanhar-proposta': { en: 'track-proposal-and-deposit', es: 'seguir-propuesta-y-cobrar-anticipo', g: 'vender', quem: '*', telas: ['propostas'], mais: ['receber-dos-clientes', 'contratos'],
    passos: [['propostas', 'abas'], ['propostas', 'item'], ['proposta-enviada', 'link'], ['proposta-enviada', 'fechar'], ['proposta-aceita', 'acao'], ['proposta-saldo', 'saldo']] },
  'o-que-o-cliente-ve': { en: 'what-the-client-sees', es: 'lo-que-ve-el-cliente', g: 'vender', quem: '*', telas: [], mais: ['acompanhar-proposta', 'contratos'],
    passos: [['cliente-proposta', 'total'], ['cliente-aceite', 'nome'], ['cliente-aceite', 'aceitar'], ['cliente-contrato', 'texto'], ['cliente-contrato', 'assinar']] },
  'contratos': { en: 'edit-and-send-a-contract', es: 'ajustar-y-enviar-contrato', g: 'vender', quem: ['dono', 'gestor', 'closer', 'comercial'], telas: ['contratos'], mais: ['modelo-de-contrato', 'o-que-o-cliente-ve'],
    passos: [['contratos', 'item'], ['contrato-aberto', 'texto'], ['contrato-aberto', 'condicoes'], ['contrato-aberto', 'data'], ['contrato-aberto', 'enviar'], ['contrato-aberto', 'copiar']] },
  'modelo-de-contrato': { en: 'contract-template', es: 'modelo-de-contrato', g: 'vender', quem: ['dono', 'gestor'], telas: [], mais: ['contratos', 'catalogo'],
    passos: [['contratos', 'modelos'], ['contratos-modelos', 'abrir'], ['contrato-modelo', 'texto'], ['contrato-modelo', 'campos'], ['contrato-modelo', 'salvar'], ['contratos-modelos', 'exige']] },

  'agenda': { en: 'schedule-meetings', es: 'marcar-reuniones', g: 'atender', quem: '*', telas: ['agenda'], mais: ['reunioes-com-ia', 'levantamento'],
    passos: [['agenda', 'novo'], ['agenda-novo', 'negocio'], ['agenda-novo', 'quando'], ['agenda-novo', 'salvar'], ['agenda', 'realizada'], ['agenda', 'visao']] },
  'reunioes-com-ia': { en: 'meeting-notes-with-ai', es: 'reuniones-con-ia', g: 'atender', quem: '*', telas: ['reunioes'], mais: ['levantamento', 'montar-proposta'],
    passos: [['agenda', 'reunioes'], ['reuniao-nova', 'negocio'], ['reuniao-nova', 'nota'], ['reunioes', 'resumo'], ['reunioes', 'sugere'], ['reuniao-ia', 'aplicar']] },
  'levantamento': { en: 'project-discovery-and-estimate', es: 'relevamiento-y-estimacion', g: 'atender', quem: ['dono', 'gestor', 'closer', 'comercial'], telas: ['levantamento'], mais: ['reunioes-com-ia', 'montar-proposta'],
    passos: [['reunioes', 'levantar'], ['levantamento', 'problema'], ['levantamento', 'lista'], ['levantamento', 'estimar']] },
  'central-de-acao': { en: 'deliver-what-you-sold', es: 'entregar-lo-vendido', g: 'atender', quem: '*', telas: ['central'], mais: ['catalogo', 'acompanhar-proposta'],
    passos: [['central', 'fazer'], ['central', 'feita'], ['central', 'esperando'], ['central', 'feitas']] },

  'catalogo': { en: 'add-what-you-sell', es: 'registrar-lo-que-vendes', g: 'administrar', quem: ['dono'], telas: ['catalogo'], mais: ['montar-proposta', 'modelo-de-contrato'],
    passos: [['catalogo', 'novo'], ['catalogo-novo', 'nome'], ['catalogo-novo', 'preco'], ['catalogo-novo', 'depois'], ['catalogo-novo', 'sinal'], ['catalogo-novo', 'marcos'], ['catalogo-novo', 'salvar']] },
  'conectar-whatsapp': { en: 'connect-whatsapp', es: 'conectar-whatsapp', g: 'administrar', quem: ['dono'], telas: ['conexoes'], mais: ['whatsapp-em-lote', 'agenda'],
    passos: [['conexoes-novas', 'avisos'], ['conexoes-novas', 'prospeccao'], ['conexoes-qr', 'passos'], ['conexoes-qr', 'qr'], ['conexoes', 'primeiro']] },
  'receber-dos-clientes': { en: 'receive-client-payments', es: 'recibir-pagos-de-clientes', g: 'administrar', quem: ['dono'], telas: ['recebimento'], mais: ['acompanhar-proposta', 'catalogo'],
    passos: [['recebimento', 'passos'], ['recebimento', 'chave'], ['recebimento', 'senha'], ['recebimento', 'ligar'], ['recebimento-ligada', 'conferir']] },
  'equipe': { en: 'add-your-team', es: 'registrar-el-equipo', g: 'administrar', quem: ['dono'], telas: ['equipe'], mais: ['comissoes', 'metas'],
    passos: [['equipe', 'nova'], ['equipe-nova', 'email'], ['equipe-nova', 'papel'], ['equipe-nova', 'senha'], ['equipe-nova', 'salvar'], ['equipe', 'pessoa']] },
  'comissoes': { en: 'pay-commissions', es: 'pagar-comisiones', g: 'administrar', quem: '*', telas: ['comissoes'], mais: ['equipe', 'metas'],
    passos: [['comissoes-regras', 'quando'], ['comissoes-regras', 'salvar'], ['comissoes', 'abas'], ['comissoes', 'pagar'], ['comissoes', 'ajustar'], ['comissoes', 'pagas']] },
  'plano': { en: 'your-plan', es: 'tu-plan', g: 'administrar', quem: ['dono'], telas: ['assinatura'], mais: ['equipe', 'pedir-ajuda'],
    passos: [['inicio-pessoa', 'plano'], ['assinatura', 'valor'], ['assinatura', 'pagar']] },
  'seguranca': { en: 'two-step-sign-in', es: 'entrada-en-dos-pasos', g: 'administrar', quem: '*', telas: ['seguranca'], mais: ['dados-e-idioma', 'equipe'],
    passos: [['inicio-pessoa', 'seguranca'], ['seguranca', 'senha'], ['seguranca', 'ligar']] },
  'pedir-ajuda': { en: 'ask-for-help', es: 'pedir-ayuda', g: 'administrar', quem: '*', telas: ['ajuda'], mais: ['primeiros-passos', 'conectar-whatsapp'],
    passos: [['pedidos', 'pedir'], ['pedido-novo', 'texto'], ['pedido-novo', 'enviar'], ['pedidos', 'item']] },
};
