/* Baixar PDF e imagens por etapa: monta telas horizontais (1600x900), uma por
   etapa da página. O PDF reúne todas as etapas, uma por página; as imagens saem
   em conjunto (zip no computador, compartilhamento de arquivos no celular). */
(function () {
  var btn = document.getElementById('shImg');
  if (!btn) return;
  var ok = document.getElementById('shOk');
  var pop = document.getElementById('sharePop');
  btn.textContent = 'Baixar imagens por etapa';
  var pdfBtn = document.getElementById('shPdf');
  if (!pdfBtn) {
    pdfBtn = document.createElement('button');
    pdfBtn.type = 'button'; pdfBtn.id = 'shPdf'; pdfBtn.className = 'wide';
    btn.parentNode.insertBefore(pdfBtn, btn);
  }
  pdfBtn.textContent = 'Baixar PDF da página';

  var H2C = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';
  var ZIP = 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js';
  var PDF = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
  var W = 1600, H = 900, PADX = 80, BODY_TOP = 118, BODY_BOT = 74;
  var CW = W - 2 * PADX, CH = H - BODY_TOP - BODY_BOT;
  var BASE = 1080, MAXS = 1.3, MINS = 1.1;

  function load(src, test) {
    if (test()) return Promise.resolve();
    return new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = src; s.onload = res; s.onerror = rej;
      document.head.appendChild(s);
    });
  }
  function slug(t) {
    return (t || 'pagina').normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase();
  }
  function say(t) { if (ok) ok.textContent = t; }

  function addCss() {
    if (document.getElementById('slCss')) return;
    var st = document.createElement('style');
    st.id = 'slCss';
    st.textContent =
      '.sl-host{position:absolute;left:-30000px;top:0;width:' + W + 'px}' +
      '.sl{width:' + W + 'px;height:' + H + 'px;background:#fff;position:relative;overflow:hidden;font-family:Figtree,system-ui,sans-serif;color:#141a3d}' +
      '.sl-stripe{position:absolute;left:0;right:0;top:0;height:10px;background:linear-gradient(90deg,#0bbcf0 0%,#2b72aa 25%,#3a4470 50%,#2b72aa 75%,#0bbcf0 100%)}' +
      '.sl-head{position:absolute;left:' + PADX + 'px;right:' + PADX + 'px;top:28px;height:62px;display:flex;align-items:center;justify-content:space-between;gap:20px;border-bottom:1px solid #e2e6f0}' +
      '.sl-head img{height:42px;width:auto;display:block}' +
      '.sl-head .t{flex:1;font-size:18px;font-weight:700;color:#5a6178;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
      '.sl-step{background:#161f78;color:#fff;border-radius:999px;padding:7px 18px;font-size:17px;font-weight:800;white-space:nowrap}' +
      '.sl-body{position:absolute;left:' + PADX + 'px;right:' + PADX + 'px;top:' + BODY_TOP + 'px;bottom:' + BODY_BOT + 'px;display:flex;align-items:center;justify-content:center}' +
      '.sl-in{width:' + BASE + 'px;flex:none;transform-origin:center center}' +
      '.sl-in .dot,.sl-in .nav,.sl-in .pick,.sl-in [data-share]{display:none!important}' +
      '.sl-in>*:first-child{margin-top:0}.sl-in>*:last-child{margin-bottom:0}' +
      '.sl-in h1{font-size:44px}.sl-in .cards{padding:0}' +
      '.sl-foot{position:absolute;left:' + PADX + 'px;right:' + PADX + 'px;bottom:22px;display:flex;justify-content:space-between;gap:20px;font-size:14px;color:#5a6178}' +
      '.sl-foot b{color:#161f78}' +
      '.sl-bar{position:absolute;left:0;right:0;bottom:0;height:6px;background:linear-gradient(90deg,#0bbcf0 0%,#2b72aa 25%,#3a4470 50%,#2b72aa 75%,#0bbcf0 100%)}';
    document.head.appendChild(st);
  }

  /* Etapas da página: cabeçalho e cada seção, sem vídeo, menus e janelas */
  function sections() {
    var list = document.querySelectorAll('header.band, section.band, main > header, main > .cards, main > .faq, main > .ask');
    return Array.prototype.filter.call(list, function (s) {
      return !s.closest('.share-pop') && !s.classList.contains('video') && s.offsetParent !== null;
    });
  }
  function contentRoot(sec) {
    return sec.querySelector(':scope > .wrap.step > div:last-child') ||
           sec.querySelector(':scope > .wrap') ||
           (sec.matches('.ask') ? sec.querySelector(':scope > div') : null) || sec;
  }
  function blocksOf(sec) {
    var root = contentRoot(sec);
    var kids = root === sec && sec.matches('.cards') ? [sec] : Array.prototype.slice.call(root.children);
    if (root === sec && !sec.matches('.cards')) kids = Array.prototype.slice.call(sec.children);
    return kids.filter(function (el) {
      if (el.matches('script,style,.nav,.pick,.share-pop,[data-share],video')) return false;
      if (getComputedStyle(el).display === 'none') return false;
      return el.textContent.trim() || el.querySelector('img,svg,table');
    }).map(function (el) {
      var c = el.cloneNode(true);
      c.querySelectorAll('details').forEach(function (d) { d.open = true; });
      c.querySelectorAll('[id]').forEach(function (n) { n.removeAttribute('id'); });
      c.removeAttribute('id');
      return c;
    });
  }
  function titleOf(sec) {
    var h = sec.querySelector('h1,h2');
    return h ? h.textContent.trim() : '';
  }

  /* Mede a altura de um conjunto de blocos na largura base */
  function measure(host, nodes) {
    var m = document.createElement('div');
    m.className = 'sl-in';
    m.style.position = 'absolute'; m.style.visibility = 'hidden';
    nodes.forEach(function (n) { m.appendChild(n); });
    host.appendChild(m);
    var h = m.scrollHeight;
    nodes.forEach(function (n) { m.removeChild(n); });
    host.removeChild(m);
    return h;
  }
  /* Divide listas e tabelas muito longas em partes menores */
  function splitBig(node, host) {
    var limit = CH / MINS;
    if (measure(host, [node]) <= limit) return [node];
    var isList = node.matches('ol,ul,dl');
    var inner = isList ? node : node.querySelector('ol,ul,dl');
    if (!inner || inner.children.length < 2) return [node];
    var items = [], kidsArr = Array.prototype.slice.call(inner.children);
    if (inner.tagName === 'DL') {
      kidsArr.forEach(function (k) { if (k.tagName === 'DT' || !items.length) items.push([k]); else items[items.length - 1].push(k); });
    } else items = kidsArr.map(function (k) { return [k]; });
    var parts = [], cur = [];
    function make(arr, startIdx) {
      var c = node.cloneNode(true);
      var li = isList ? c : c.querySelector('ol,ul,dl');
      while (li.firstChild) li.removeChild(li.firstChild);
      arr.forEach(function (g) { g.forEach(function (x) { li.appendChild(x.cloneNode(true)); }); });
      if (li.tagName === 'OL') li.setAttribute('start', String(startIdx + 1));
      return c;
    }
    var start = 0;
    items.forEach(function (it, i) {
      var tryArr = cur.concat([it]);
      if (cur.length && measure(host, [make(tryArr, start)]) > limit) {
        parts.push(make(cur, start)); start = i; cur = [it];
      } else cur = tryArr;
    });
    if (cur.length) parts.push(make(cur, start));
    return parts;
  }
  /* Monta as telas: agrupa blocos até a altura máxima e quebra o resto */
  function plan(host) {
    var slides = [];
    sections().forEach(function (sec) {
      var title = titleOf(sec);
      var blocks = [];
      blocksOf(sec).forEach(function (b) { blocks = blocks.concat(splitBig(b, host)); });
      var cur = [], limit = CH / MINS;
      blocks.forEach(function (b) {
        var next = cur.concat([b]);
        if (cur.length && measure(host, next) > limit) {
          slides.push({ title: title, nodes: cur });
          var cont = document.createElement('h2');
          cont.textContent = title + ' (continuação)';
          cur = title ? [cont, b] : [b];
        } else cur = next;
      });
      if (cur.length) slides.push({ title: title, nodes: cur });
    });
    return slides;
  }

  function frame(s, i, n) {
    var f = document.createElement('div');
    f.className = 'sl';
    var logo = document.querySelector('img[alt="PharmaScience"]');
    f.innerHTML =
      '<div class="sl-stripe"></div>' +
      '<div class="sl-head"><img alt="PharmaScience"><span class="t"></span><span class="sl-step"></span></div>' +
      '<div class="sl-body"><div class="sl-in"></div></div>' +
      '<div class="sl-foot"><span><b>PharmaScience</b> · Guia de Oportunidades da Reforma Tributária</span><span class="u"></span></div>' +
      '<div class="sl-bar"></div>';
    f.querySelector('img').src = logo ? logo.src : 'logo.png';
    f.querySelector('.t').textContent = document.title;
    f.querySelector('.sl-step').textContent = 'Etapa ' + (i + 1) + ' de ' + n;
    f.querySelector('.u').textContent = location.host + location.pathname;
    var inn = f.querySelector('.sl-in');
    s.nodes.forEach(function (x) { inn.appendChild(x); });
    return f;
  }
  function waitImgs(el) {
    return Promise.all(Array.prototype.map.call(el.querySelectorAll('img'), function (im) {
      return im.complete ? 0 : new Promise(function (r) { im.onload = im.onerror = r; });
    }));
  }

  function deliver(files, kind, base, n) {
    var touch = window.matchMedia('(pointer:coarse)').matches;
    if (touch && navigator.canShare && navigator.canShare({ files: files })) {
      say('');
      return navigator.share({ files: files, title: document.title }).catch(function () {});
    }
    function save(blob, name) {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = name;
      document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
    }
    if (kind === 'pdf') {
      save(files[0], files[0].name);
      say('PDF baixado, com ' + n + ' páginas.');
      return;
    }
    say('Compactando ' + files.length + ' imagens…');
    var zip = new window.JSZip();
    files.forEach(function (f) { zip.file(f.name, f); });
    return zip.generateAsync({ type: 'blob' }).then(function (z) {
      save(z, base + '-imagens.zip');
      say(files.length + ' imagens baixadas em um arquivo .zip.');
    });
  }

  /* kind 'img': uma imagem PNG por etapa; kind 'pdf': um PDF horizontal, uma etapa por página */
  function run(kind) {
    var b = kind === 'pdf' ? pdfBtn : btn;
    btn.disabled = pdfBtn.disabled = true;
    say(kind === 'pdf' ? 'Preparando o PDF…' : 'Preparando as imagens…');
    var base = slug(document.title), host, doc, total = 0;
    var libs = [load(H2C, function () { return !!window.html2canvas; })];
    libs.push(kind === 'pdf' ? load(PDF, function () { return !!(window.jspdf && window.jspdf.jsPDF); })
                             : load(ZIP, function () { return !!window.JSZip; }));
    Promise.all(libs).then(function () {
      return document.fonts && document.fonts.ready;
    }).then(function () {
      addCss();
      host = document.createElement('div');
      host.className = 'sl-host';
      host.setAttribute('aria-hidden', 'true');
      document.body.appendChild(host);
      var slides = plan(host), files = [];
      total = slides.length;
      if (kind === 'pdf') {
        doc = new window.jspdf.jsPDF({ orientation: 'landscape', unit: 'px', format: [W, H], hotfixes: ['px_scaling'], compress: true });
        doc.setProperties({ title: document.title, author: 'PharmaScience', subject: 'Guia de Oportunidades da Reforma Tributária', creator: 'PharmaScience' });
      }
      var chain = Promise.resolve();
      slides.forEach(function (s, i) {
        chain = chain.then(function () {
          say((kind === 'pdf' ? 'Montando a página ' : 'Gerando a imagem ') + (i + 1) + ' de ' + slides.length + '…');
          var f = frame(s, i, slides.length);
          host.appendChild(f);
          var inn = f.querySelector('.sl-in');
          var h = inn.scrollHeight;
          var sc = Math.min(MAXS, CW / BASE, CH / h);
          inn.style.transform = 'scale(' + sc + ')';
          return waitImgs(f).then(function () {
            return window.html2canvas(f, {
              scale: kind === 'pdf' ? 1.5 : 1, width: W, height: H, backgroundColor: '#ffffff', useCORS: true, logging: false,
              ignoreElements: function (e) { return e.tagName === 'VIDEO'; }
            });
          }).then(function (c) {
            host.removeChild(f);
            if (kind === 'pdf') {
              if (i > 0) doc.addPage([W, H], 'landscape');
              doc.addImage(c.toDataURL('image/jpeg', 0.9), 'JPEG', 0, 0, W, H, undefined, 'FAST');
              c.width = c.height = 0;
              return;
            }
            return new Promise(function (r) { c.toBlob(r, 'image/png'); }).then(function (blob) {
              var num = String(i + 1).padStart(2, '0');
              files.push(new File([blob], base + '-etapa-' + num + '.png', { type: 'image/png' }));
            });
          });
        });
      });
      return chain.then(function () {
        if (kind === 'pdf') return [new File([doc.output('blob')], base + '.pdf', { type: 'application/pdf' })];
        return files;
      });
    }).then(function (files) {
      if (host) host.remove();
      return deliver(files, kind, base, total);
    }).then(function () { btn.disabled = pdfBtn.disabled = false; }, function () {
      if (host) host.remove();
      pop.classList.add('open');
      say(kind === 'pdf' ? 'Não foi possível gerar o PDF neste navegador.' : 'Não foi possível gerar as imagens neste navegador.');
      btn.disabled = pdfBtn.disabled = false;
    });
  }
  btn.addEventListener('click', function () { run('img'); });
  pdfBtn.addEventListener('click', function () { run('pdf'); });
})();
