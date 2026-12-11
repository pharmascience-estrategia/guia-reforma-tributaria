/* Comprovante "NÃO somos Simples Nacional": no computador baixa o PDF;
   no celular (iPhone e Android) envia o PDF pelo compartilhamento do aparelho, num toque. */
(function () {
  var PDF = 'comprovante-simples-nacional-pharmascience.pdf';
  var NAME = 'Comprovante-PharmaScience-NAO-optante-Simples-Nacional.pdf';
  var ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="M7 10l5 5 5-5"/><path d="M5 21h14"/></svg>';

  /* Página inicial: botão logo abaixo do card "NÃO é Simples Nacional" */
  var card = document.querySelector('main > .cards a.card[href="nao-e-simples.html"]');
  if (card) {
    if (!document.querySelector('style[data-btn-dl]')) {
      var st = document.createElement('style');
      st.setAttribute('data-btn-dl', '');
      st.textContent = '.btn-dl{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:8px 18px;border-radius:999px;background:#161f78;color:#fff;font-weight:800;font-size:15px;text-decoration:none;align-self:flex-start}' +
        '.btn-dl:hover,.btn-dl:focus-visible{background:#0bbcf0;color:#161f78;outline:none}.btn-dl svg{width:18px;height:18px;flex:none}' +
        '.cardbox .card-actions{display:flex;flex-wrap:wrap;gap:8px}';
      document.head.appendChild(st);
    }
    var a = document.createElement('a');
    a.className = 'btn-dl'; a.href = PDF; a.setAttribute('download', NAME);
    a.innerHTML = ICON + 'Baixar comprovante: NÃO somos Simples';
    var box = card.parentNode, share = box.querySelector('.card-share');
    if (box.classList.contains('cardbox')) {
      var row = document.createElement('div'); row.className = 'card-actions';
      if (share) row.appendChild(share);
      row.appendChild(a); box.appendChild(row);
    } else card.parentNode.insertBefore(a, card.nextSibling);
  }

  var links = document.querySelectorAll('a.btn-dl');
  if (!links.length || !window.matchMedia('(pointer:coarse)').matches || !navigator.share || !navigator.canShare) return;
  var file = null;
  fetch(links[0].getAttribute('href')).then(function (r) { return r.ok ? r.blob() : null; }).then(function (b) {
    if (!b) return;
    var f = new File([b], NAME, { type: 'application/pdf' });
    try { if (!navigator.canShare({ files: [f] })) return; } catch (e) { return; }
    file = f;
    links.forEach(function (l) {
      var t = l.lastChild; if (t && t.nodeType === 3) t.nodeValue = 'Enviar comprovante pelo WhatsApp';
      l.setAttribute('aria-label', 'Enviar o comprovante de que a PharmaScience não é Simples Nacional');
    });
  }).catch(function () {});
  links.forEach(function (l) {
    l.addEventListener('click', function (e) {
      if (!file) return; /* sem suporte: segue o download normal */
      e.preventDefault();
      var page = new URL('nao-e-simples.html', location.href).href;
      navigator.share({ files: [file], title: 'Comprovante: PharmaScience NÃO é Simples Nacional',
        text: 'Comprovante da Receita Federal: a PharmaScience NÃO é optante pelo Simples Nacional.\n' + page })
        .catch(function (err) {
          if (err && err.name === 'AbortError') return;
          navigator.share({ files: [file] }).catch(function () { location.href = l.href; });
        });
    });
  });
})();
