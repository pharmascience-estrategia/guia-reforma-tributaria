/* Comprovante "NÃO somos Simples Nacional": no computador baixa o PDF;
   no celular (iPhone e Android) envia o PDF pelo compartilhamento do aparelho, num toque. */
(function () {
  var PDF = 'comprovante-simples-nacional-pharmascience.pdf';
  var NAME = 'Comprovante-PharmaScience-NAO-optante-Simples-Nacional.pdf';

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
