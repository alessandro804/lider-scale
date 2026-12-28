// O INDICE DA PAGINA LEGAL ACOMPANHA A LEITURA
// ★★★ So acende o item da secao que esta na tela. Sem script, ou com o
//   IntersectionObserver ausente, a pagina fica inteira como sempre foi.
(function () {
  'use strict';
  const indice = document.querySelector('.legal-indice');
  if (!indice || !('IntersectionObserver' in window)) return;
  const links = {};
  indice.querySelectorAll('a[href^="#"]').forEach(function (a) { links[a.getAttribute('href').slice(1)] = a; });
  const secoes = Array.prototype.slice.call(document.querySelectorAll('.legal-secao[id]'));
  let atual = null;
  function acender() {
    // a secao lida e a ultima cujo comeco ja passou do primeiro terco da tela
    const linha = window.innerHeight * 0.33;
    let nova = secoes[0];
    secoes.forEach(function (s) { if (s.getBoundingClientRect().top <= linha) nova = s; });
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) nova = secoes[secoes.length - 1];
    const a = nova && links[nova.id];
    if (!a || a === atual) return;
    if (atual) atual.removeAttribute('aria-current');
    a.setAttribute('aria-current', 'true');
    atual = a;
    // ★★ rola so o indice, nunca a pagina: `scrollIntoView` moveria as duas.
    const alto = a.offsetTop - indice.offsetTop;
    if (indice.scrollHeight > indice.clientHeight) indice.scrollTop = alto - indice.clientHeight / 2;
  }
  let pedido = 0;
  window.addEventListener('scroll', function () {
    if (pedido) return;
    pedido = requestAnimationFrame(function () { pedido = 0; acender(); });
  }, { passive: true });
  acender();
}());
