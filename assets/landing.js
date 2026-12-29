// A capa de liderscale.com: liga cada filme ao tocador da Ajuda.
//
// ★★★ O TEXTO DOS PASSOS MORA NA PAGINA, no bloco #filmes, porque muda com a
//   lingua. As fotos e as marcas sao as mesmas da Ajuda: tela nova fotografada
//   la aparece aqui sozinha.
// ★★ SEM O TOCADOR A PAGINA CONTINUA INTEIRA: fica a primeira foto parada.
'use strict';
(function () {
  const raiz = document.documentElement;
  const palco = document.querySelector('.hero-palco');
  /* a poeira da abertura pousa no palco; quando ela chega, a tela entra por
     cima e o desenho sai, para nao ficar rodando escondido */
  if (palco) {
    const assentar = function () {
      palco.classList.add('pronto');
      setTimeout(function () { palco.classList.add('assentado'); }, 900);
    };
    if (!raiz.classList.contains('abertura-ativa')) assentar();
    else {
      const olho = new MutationObserver(function () {
        if (raiz.classList.contains('abertura-ativa')) return;
        olho.disconnect(); setTimeout(assentar, 900);
      });
      olho.observe(raiz, { attributes: true, attributeFilter: ['class'] });
    }
  }

  const dados = document.getElementById('filmes');
  if (!dados || !window.Tocador) return;
  const filmes = JSON.parse(dados.textContent);
  const lingua = raiz.lang.slice(0, 2);
  const ligar = function (caixa) {
    const passos = filmes[caixa.dataset.filme].map((p) => ({ cena: p[0], alvo: p[1], titulo: p[2], texto: p[3] }));
    window.Tocador.montar(caixa, { lingua: lingua, passos: passos, repetir: true, trocar: false, legenda: 'sempre' });
  };
  document.querySelectorAll('.filme').forEach(ligar);
})();
