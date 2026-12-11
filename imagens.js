/* Baixar PDF e imagens por etapa: monta telas horizontais (1600x900) no computador ou verticais (1080x1920) no celular, uma por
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
  pdfBtn.textContent = 'Enviar PDF pelo WhatsApp';
  var intro = pop && pop.querySelector('.share-card p');
  if (intro) intro.textContent = 'Envie o PDF desta página pelo WhatsApp, baixe as imagens ou copie o link.';
  /* Janela enxuta: só Enviar PDF pelo WhatsApp, Baixar imagens por etapa e Copiar link */
  ['shWa', 'shMail', 'shIn', 'shNative'].forEach(function (id) { var e = document.getElementById(id); if (e) e.style.display = 'none'; });
  var opts = btn.parentNode, copyBtn = document.getElementById('shCopy');
  opts.insertBefore(pdfBtn, opts.firstChild);
  opts.insertBefore(btn, pdfBtn.nextSibling);
  if (copyBtn) { copyBtn.style.gridColumn = '1/-1'; opts.insertBefore(copyBtn, btn.nextSibling); }
  var H2C = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';
  var ZIP = 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js';
  var PDF = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
  /* Celular: PDF e imagens na vertical (ocupam a tela em pé). Computador e tablet: horizontal */
  var VERT = (function () {
    try {
      var coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
      var small = Math.min(screen.width, screen.height) < 600;
      return !!(coarse && small) || /iPhone|iPod|Android.+Mobile/i.test(navigator.userAgent);
    } catch (e) { return false; }
  })();
  var W = VERT ? 1080 : 1600, H = VERT ? 1920 : 900, PADX = VERT ? 60 : 80,
      BODY_TOP = VERT ? 150 : 118, BODY_BOT = VERT ? 130 : 74;
  var CW = W - 2 * PADX, CH = H - BODY_TOP - BODY_BOT;
  var BASE = VERT ? 680 : 1080, MAXS = VERT ? 1.42 : 1.3, MINS = VERT ? 1.3 : 1.1;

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
      '.sl-host{position:absolute;left:-30000px;top:0;width:' + W + 'px;-webkit-text-size-adjust:100%;text-size-adjust:100%}' +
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
      '.sl-bar{position:absolute;left:0;right:0;bottom:0;height:6px;background:linear-gradient(90deg,#0bbcf0 0%,#2b72aa 25%,#3a4470 50%,#2b72aa 75%,#0bbcf0 100%)}' +
      '.sl-foot a{color:#161f78;font-weight:700;text-decoration:underline}' +
      '.sl-in .lei,.sl-in p.lei,.sl-in .base,.sl-qa small{font-size:10.5px!important;line-height:1.4!important;color:#5a6178!important}' +
      '.sl-in .lei b{font-size:inherit!important}.sl-in .fine,.sl-in .fine li,.sl-in .fine p{font-size:11.5px!important;line-height:1.45!important}' +
      '.sl-in .sl-h{font-size:34px;line-height:1.15;color:#161f78;margin:0 0 18px;font-weight:800}' +
      '.sl-menu{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}' +
      '.sl-menu li{border:2px solid #0bbcf0;border-radius:16px;padding:14px 18px;background:#fff;display:flex;gap:14px;align-items:flex-start}' +
      '.sl-menu li.off{border:2px dashed #d3d8e4;background:#f6f7fa}' +
      '.sl-menu.three{grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}.sl-menu.three li{padding:12px 14px}.sl-menu.three b{font-size:17px}.sl-menu.three p{font-size:13px}' +
      '.sl-menu .n{flex:none;width:34px;height:34px;border-radius:50%;background:#161f78;color:#fff;font-weight:800;font-size:16px;display:flex;align-items:center;justify-content:center}' +
      '.sl-menu li.off .n{background:#9aa1b5}' +
      '.sl-menu img.av{flex:none;width:64px;height:64px;border-radius:50%;object-fit:cover}' +
      '.sl-menu b{display:block;font-size:19px;line-height:1.2;color:#161f78}' +
      '.sl-menu li.off b{color:#7d8499}' +
      '.sl-menu p{margin:4px 0 8px;font-size:14px;line-height:1.35;color:#5a6178}' +
      '.sl-menu .st{display:inline-block;border-radius:999px;padding:3px 12px;font-size:12px;font-weight:800;background:#00a05a;color:#fff;text-decoration:none}' +
      '.sl-menu .st.web{background:#161f78}.sl-menu li.off .st{background:#d3d8e4;color:#5a6178}' +
      '.sl-menu a.lk{display:inline-block;border-radius:999px;padding:6px 16px;font-size:15px;font-weight:800;background:#0a66c2;color:#fff;text-decoration:none}' +
      '.sl-qa{background:#f3f6fb;border-radius:14px;padding:14px 18px;margin:0 0 10px}' +
      '.sl-qa b{display:block;color:#161f78;font-size:18px;margin-bottom:4px}' +
      '.sl-qa p{margin:0;font-size:16px;line-height:1.45;color:#141a3d}' +
      '.sl-qa small{display:block;margin-top:6px;font-size:13px;color:#5a6178}' +
      '.sl-note{font-size:16px;color:#5a6178;margin:12px 0 0}.sl-note b{color:#161f78}' +
      '.sl-more{margin:22px 0 0;font-size:16px;color:#5a6178}.sl-more a{color:#2b72aa;font-weight:700;text-decoration:underline}' +
      '.sl-site{display:block;margin:0 0 26px;padding:18px 22px;border-radius:16px;background:#161f78;color:#fff;text-decoration:none}' +
      '.sl-site small{display:block;font-size:15px;color:#bfe9fb;margin-bottom:4px}' +
      '.sl-site span{font-size:24px;font-weight:800;text-decoration:underline}';
    if (VERT) st.textContent +=
      '.sl-head{top:36px;height:84px}.sl-head img{height:56px}.sl-head .t{display:none}' +
      '.sl-step{padding:10px 24px;font-size:24px}' +
      '.sl-foot{bottom:30px;flex-direction:column;align-items:center;gap:6px;font-size:21px}' +
      '.sl-in .authors,.sl-menu.three.people{grid-template-columns:1fr!important}' +
      '.sl-menu.three{grid-template-columns:repeat(2,minmax(0,1fr))}' +
      '.sl-menu.three.people li{padding:18px 20px}.sl-menu.three.people b{font-size:22px}.sl-menu.three.people p{font-size:16px}';
    document.head.appendChild(st);
  }

  /* Etapas da página: cabeçalho e cada seção, sem vídeo, menus e janelas */
  function sections() {
    var list = document.querySelectorAll('header.band, section.band, main > header, main > .cards, main > .faq, main > .ask');
    return Array.prototype.filter.call(list, function (s) {
      return !s.closest('.share-pop') && !s.classList.contains('video') && s.id !== 'redacao' && s.offsetParent !== null;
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
  function chunk(title, blocks, host, slides) {
    var all = [];
    blocks.forEach(function (b) { all = all.concat(splitBig(b, host)); });
    var limit = CH / MINS, out = [], cur = [];
    function contHead() {
      var c = document.createElement('h2');
      c.className = 'sl-h';
      c.textContent = title + ' (continuação)';
      c.__cont = true;
      return c;
    }
    all.forEach(function (b) {
      var next = cur.concat([b]);
      if (!cur.length) { cur = next; return; }
      var h = measure(host, next);
      if (h <= limit) { cur = next; return; }
      /* tela atual ainda vazia demais: aceita apertar um pouco em vez de abrir outra quase vazia */
      if (measure(host, cur) < limit * 0.5 && h <= limit * 1.45) { cur = next; return; }
      /* título não fica sozinho no fim da tela: desce junto com o bloco seguinte */
      var carry = [];
      while (cur.length > 1 && /^H[1-6]$/.test(cur[cur.length - 1].tagName)) carry.unshift(cur.pop());
      out.push(cur);
      cur = (title && !carry.length ? [contHead()] : []).concat(carry, [b]);
    });
    if (cur.length) out.push(cur);
    /* sobra pequena no fim: junta com a tela anterior */
    if (out.length > 1) {
      var last = out[out.length - 1].filter(function (n) { return !n.__cont; });
      var merged = out[out.length - 2].concat(last);
      if (measure(host, merged) <= limit * 1.3) out.splice(out.length - 2, 2, merged);
    }
    out.forEach(function (n) { slides.push({ title: title, nodes: n }); });
    return slides;
  }
  function plan(host) {
    var slides = [], limit = CH / MINS;
    sections().forEach(function (sec) { chunk(titleOf(sec), blocksOf(sec), host, slides); });
    /* bloco pequeno sozinho numa tela (observações, base legal): junta com a tela anterior */
    for (var i = slides.length - 1; i > 0; i--) {
      var s = slides[i];
      if (measure(host, s.nodes) >= limit * 0.4) continue;
      var merged = slides[i - 1].nodes.concat(s.nodes);
      if (measure(host, merged) <= limit * 1.3) { slides[i - 1].nodes = merged; slides.splice(i, 1); }
    }
    return slides;
  }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function isHome() { return !!document.querySelector('main > .cards'); }
  function guideUrl() { return new URL('./', location.href).href; }

  /* Página inicial: capa, menu organizado, conteúdo das páginas liberadas, dúvidas e redação */
  function homeParts(host) {
    var parts = [];
    var head = document.querySelector('main > header');
    if (head) parts.push({ slides: chunk('', blocksOf(head), host, []) });

    var ul = el('ul', 'sl-menu three'), pages = [];
    document.querySelectorAll('main > .cards .card').forEach(function (c) {
      var off = c.classList.contains('locked') || !c.getAttribute('href');
      var li = el('li', off ? 'off' : '');
      var n = c.querySelector('.num');
      li.appendChild(el('span', 'n', n ? n.textContent.trim() : '•'));
      var d = el('div');
      d.appendChild(el('b', '', (c.querySelector('h2') || c).textContent.trim()));
      var pp = c.querySelector('p');
      if (pp) d.appendChild(el('p', '', pp.textContent.trim()));
      d.appendChild(el('span', 'st', off ? 'Em avaliação tributária' : 'Neste PDF'));
      li.appendChild(d); ul.appendChild(li);
      if (!off) pages.push(c.getAttribute('href'));
    });
    [['Ficha técnica de produtos', 'Planilha em Excel com EAN, registro, NCM, CEST e preços CMED.', 'No site', '#ficha'],
     ['Vídeo', 'Do remédio na fábrica até você: como a CBS muda cada etapa da cadeia.', 'No site', '#video'],
     ['Dúvidas frequentes', 'Respostas curtas, com a base legal de cada uma.', 'Neste PDF', '']].forEach(function (it) {
      var li = el('li'); li.appendChild(el('span', 'n', '+'));
      var d = el('div'); d.appendChild(el('b', '', it[0])); d.appendChild(el('p', '', it[1]));
      var st = el(it[3] ? 'a' : 'span', it[3] ? 'st web' : 'st', it[2]);
      if (it[3]) st.href = guideUrl() + it[3];
      d.appendChild(st);
      li.appendChild(d); ul.appendChild(li);
    });
    parts.push({ slides: chunk('Menu', [el('h2', 'sl-h', 'O que tem no Guia'), ul], host, []) });

    pages.forEach(function (href) { parts.push({ page: href }); });

    var faq = document.querySelector('main > .faq');
    if (faq) {
      var qs = [];
      faq.querySelectorAll('details').forEach(function (dt) {
        var box = el('div', 'sl-qa');
        box.appendChild(el('b', '', dt.querySelector('summary').textContent.trim()));
        var pa = dt.querySelector('p').cloneNode(true), base = pa.querySelector('.base');
        if (base) pa.removeChild(base);
        box.appendChild(el('p', '', pa.textContent.trim()));
        if (base) box.appendChild(el('small', '', base.textContent.trim()));
        qs.push(box);
      });
      var note = el('p', 'sl-note');
      note.appendChild(el('b', '', 'Ficou com alguma dúvida? '));
      var ask = el('a', '', 'envie pelo Guia');
      ask.href = guideUrl() + '#pergunte';
      note.appendChild(ask);
      qs.push(note);
      parts.push({ slides: chunk('Dúvidas frequentes', [el('h2', 'sl-h', 'Dúvidas frequentes')].concat(qs), host, []) });
    }
    return parts;
  }

  /* Tela final de todo PDF e conjunto de imagens: link do Guia e LinkedIn de quem escreve */
  function followSlide(host) {
    var nodes = [el('h2', 'sl-h', 'Redação')];
    var ul = el('ul', 'sl-menu');
    var people = [];
    document.querySelectorAll('#redacao .author').forEach(function (a) {
      var l = a.querySelector('a.li'), im = a.querySelector('img');
      people.push({ name: (a.querySelector('b') || a).textContent.trim(), role: (a.querySelector('small') || {}).textContent || '',
                    url: l ? l.href : '', img: im ? im.src : '' });
    });
    if (!people.length) people = [
      { name: 'Daniele Bitencourt', role: 'Estratégia Comercial', url: 'https://www.linkedin.com/in/danielebitencourt/', img: 'daniele-bitencourt.png' },
      { name: 'Pollyanna Bruno', role: 'Tributarista', url: 'https://www.linkedin.com/in/pollyanna-bruno-182a01181/', img: 'pollyanna-bruno.png' },
      { name: 'Oscar Lopes da Silva', role: 'Consultor Tributário', url: 'https://www.linkedin.com/in/oscar-lopes-da-silva-984b55245/', img: 'oscar-lopes-da-silva.png' }];
    people.forEach(function (pp) {
      var li = el('li');
      if (pp.img) { var im = el('img', 'av'); im.src = pp.img; im.alt = ''; li.appendChild(im); }
      var d = el('div');
      d.appendChild(el('b', '', pp.name));
      d.appendChild(el('p', '', pp.role.trim() + ' · ' + pp.url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')));
      if (pp.url) { var a = el('a', 'lk', 'in  Seguir no LinkedIn'); a.href = pp.url; d.appendChild(a); }
      li.appendChild(d); ul.appendChild(li);
    });
    if (people.length > 2) ul.className = 'sl-menu three people';
    nodes.push(ul);
    var more = el('p', 'sl-more');
    var site = el('a', '', 'Acompanhe novidades');
    site.href = guideUrl();
    more.appendChild(site);
    nodes.push(more);
    return chunk('Redação', nodes, host, []);
  }

  /* Abre uma página liberada em segundo plano e usa o mesmo gerador dentro dela */
  function openPage(href, full) {
    return new Promise(function (res) {
      var f = document.createElement('iframe');
      f.setAttribute('aria-hidden', 'true'); f.tabIndex = -1;
      f.style.cssText = 'position:absolute;left:-30000px;top:0;width:1280px;height:900px;border:0';
      var done = false;
      function fail() { if (!done) { done = true; f.remove(); res(null); } }
      var t = setTimeout(fail, full ? 120000 : 45000);
      f.onload = function () {
        var tries = 0;
        (function wait() {
          var ex = f.contentWindow && f.contentWindow.__psExport;
          if (ex) {
            (full ? ex.prepareFull() : ex.prepare()).then(function (n) {
              if (!n) return fail();
              clearTimeout(t); done = true; res({ frame: f, ex: ex, count: n });
            }, fail);
          } else if (++tries < 100) setTimeout(wait, 100); else fail();
        })();
      };
      f.src = href;
      document.body.appendChild(f);
    });
  }

  function frame(s, i, n) {
    var f = document.createElement('div');
    f.className = 'sl';
    var logo = document.querySelector('img[alt="PharmaScience"]');
    f.innerHTML =
      '<div class="sl-stripe"></div>' +
      '<div class="sl-head"><img alt="PharmaScience"><span class="t"></span><span class="sl-step"></span></div>' +
      '<div class="sl-body"><div class="sl-in"></div></div>' +
      '<div class="sl-foot"><span><b>PharmaScience</b> · Guia de Oportunidades da Reforma Tributária</span><a class="u"></a></div>' +
      '<div class="sl-bar"></div>';
    f.querySelector('img').src = logo ? logo.src : 'logo.png';
    f.querySelector('.t').textContent = document.title;
    f.querySelector('.sl-step').textContent = 'Etapa ' + (i + 1) + ' de ' + n;
    var u = f.querySelector('.u');
    u.href = location.origin + location.pathname;
    u.textContent = location.host + location.pathname;
    var inn = f.querySelector('.sl-in');
    s.nodes.forEach(function (x) { inn.appendChild(x); });
    return f;
  }
  function waitImgs(el) {
    return Promise.all(Array.prototype.map.call(el.querySelectorAll('img'), function (im) {
      return im.complete ? 0 : new Promise(function (r) { im.onload = im.onerror = r; });
    }));
  }

  function save(blob, name) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  }
  var touch = window.matchMedia('(pointer:coarse)').matches;
  function canShareFiles(files) {
    try { return !!(navigator.share && navigator.canShare && navigator.canShare({ files: files })); } catch (e) { return false; }
  }
  /* Botão que aparece quando o arquivo fica pronto: o toque nele abre o compartilhamento */
  var send = document.createElement('button');
  send.type = 'button'; send.id = 'shSend'; send.className = 'wide';
  send.style.cssText = 'display:none;background:#00a05a;border-color:#00a05a;color:#fff';
  opts.insertBefore(send, pdfBtn.nextSibling);
  var sendAction = null;
  send.addEventListener('click', function () { if (sendAction) sendAction(); });
  function offer(label, action) {
    send.textContent = label; sendAction = action; send.style.display = '';
    try { send.focus(); } catch (e) {}
  }
  function hideOffer() { send.style.display = 'none'; sendAction = null; }
  var target = null;
  function curTitle() { return target ? target.title : document.title; }
  function curUrl() { return target ? target.url : location.href.split('#')[0]; }
  function shareText() {
    return 'Material da PharmaScience sobre a Reforma Tributária: ' + curTitle() + '\n' + curUrl();
  }

  /* Entrega: no celular, um toque em "Enviar" abre o compartilhamento do aparelho com o arquivo;
     no computador, o arquivo é baixado (e, se veio de WhatsApp, e-mail ou LinkedIn, a conversa é aberta) */
  function deliver(files, kind, base, n, channel) {
    if (touch && canShareFiles(files)) {
      var what = kind === 'pdf' ? 'o PDF' : 'as ' + files.length + ' imagens';
      say((kind === 'pdf' ? 'PDF pronto, com ' + n + ' páginas.' : files.length + ' imagens prontas.') +
          (channel ? ' Toque no botão verde e escolha o ' + channel.name + '.' : ' Toque no botão verde para enviar ou salvar.'));
      offer(channel ? 'Toque aqui para enviar pelo ' + channel.name : 'Enviar ou salvar ' + what, function () {
        var data = { files: files, title: curTitle() };
        if (channel) data.text = shareText();
        navigator.share(data).catch(function (e) {
          if (e && e.name === 'AbortError') return;
          if (channel) { delete data.text; navigator.share(data).catch(function () {}); }
        });
      });
      return;
    }
    if (kind === 'pdf') {
      if (channel) {
        say('PDF pronto, com ' + n + ' páginas. No computador, o PDF é baixado e o ' + channel.name + ' abre: é só anexar o arquivo na mensagem.');
        offer('Baixar o PDF e abrir o ' + channel.name, function () {
          save(files[0], files[0].name);
          if (/^mailto:/.test(channel.link)) location.href = channel.link;
          else window.open(channel.link, '_blank', 'noopener');
          hideOffer();
        });
        return;
      }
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

  function libsFor(kind) {
    var l = [load(H2C, function () { return !!window.html2canvas; })];
    if (kind === 'pdf') l.push(load(PDF, function () { return !!(window.jspdf && window.jspdf.jsPDF); }));
    if (kind === 'img') l.push(load(ZIP, function () { return !!window.JSZip; }));
    return Promise.all(l).then(function () {
      /* carrega antes todos os pesos da fonte usados nas telas, para medir e desenhar com a mesma letra */
      if (!document.fonts || !document.fonts.load) return;
      return Promise.all(['400', '600', '700', '800'].map(function (w) {
        return document.fonts.load(w + ' 16px Figtree').catch(function () {});
      })).then(function () { return document.fonts.ready; });
    });
  }
  function newHost() {
    addCss();
    var h = document.createElement('div');
    h.className = 'sl-host';
    h.setAttribute('aria-hidden', 'true');
    document.body.appendChild(h);
    return h;
  }
  /* Encaixa o conteúdo na área da tela: mede sem escala e reduz o que for preciso */
  function fit(inn) {
    inn.style.transform = 'none';
    var h = Math.max(inn.scrollHeight, inn.getBoundingClientRect().height, 1);
    var w = Math.max(inn.scrollWidth, BASE);
    var sc = Math.min(MAXS, CW / w, CH / h);
    inn.style.transform = 'scale(' + sc + ')';
    return sc;
  }
  function linksOf(f) {
    var fr = f.getBoundingClientRect();
    return Array.prototype.map.call(f.querySelectorAll('a[href]'), function (a) {
      var r = a.getBoundingClientRect();
      return { x: r.left - fr.left, y: r.top - fr.top, w: r.width, h: r.height, url: a.href };
    }).filter(function (l) { return l.w > 0 && l.h > 0 && /^https?:/.test(l.url); });
  }
  /* Desenha uma tela (numeração do conjunto inteiro) e devolve o canvas, com as áreas de link */
  function draw(host, s, idx, total, scale) {
    var f = frame(s, idx, total);
    host.appendChild(f);
    var inn = f.querySelector('.sl-in');
    var sc = Math.min(MAXS, CW / BASE, CH / inn.scrollHeight);
    inn.style.transform = 'scale(' + sc + ')';
    var links = [];
    return waitImgs(f).then(function () {
      return window.html2canvas(f, {
        scale: scale, width: W, height: H, backgroundColor: '#ffffff', useCORS: true, logging: false,
        ignoreElements: function (e) { return e.tagName === 'VIDEO' || e.tagName === 'IFRAME'; },
        /* Mede de novo na cópia que vai virar imagem: se a fonte ou o celular (ajuste automático de texto)
           mudarem a quebra das linhas, a escala é refeita ali e o conteúdo nunca sai da tela */
        onclone: function (doc, cf) {
          var root = doc.documentElement.style;
          root.webkitTextSizeAdjust = root.textSizeAdjust = '100%';
          var ci = cf.querySelector('.sl-in');
          if (ci) {
            ci.style.transform = 'none';
            var h = Math.max(ci.scrollHeight, ci.offsetHeight), w = Math.max(ci.scrollWidth, BASE);
            var s2 = Math.min(MAXS, CW / w, CH / h) * 0.985;
            ci.style.transform = 'scale(' + s2 + ')';
          }
          var fr = cf.getBoundingClientRect();
          links = Array.prototype.map.call(cf.querySelectorAll('a[href]'), function (a) {
            var r = a.getBoundingClientRect();
            return { x: r.left - fr.left, y: r.top - fr.top, w: r.width, h: r.height, url: a.href };
          }).filter(function (l) { return l.w > 0 && l.h > 0 && /^https?:/.test(l.url); });
        }
      }).then(function (c) { c.__links = links; return c; });
    }).then(function (c) { host.removeChild(f); return c; });
  }
  /* Usado quando esta página é aberta pela página inicial */
  var mine = null;
  window.__psExport = {
    prepare: function () {
      return libsFor('none').then(function () {
        var host = newHost();
        mine = { host: host, slides: plan(host) };
        return mine.slides.length;
      });
    },
    render: function (i, idx, total, scale) { return draw(mine.host, mine.slides[i], idx, total, scale); },
    /* conjunto completo desta página (inclusive as páginas que ela junta e a Redação),
       montado numa cópia da página com largura de computador */
    prepareFull: function () {
      return libsFor('none').then(function () {
        var host = newHost(), frames = [];
        return collect(host, frames, null).then(function (list) {
          full = { host: host, list: list, frames: frames };
          return list.length;
        });
      });
    },
    renderFull: function (i, idx, total, scale) { return full.list[i](idx, total, scale); }
  };
  var full = null;

  /* Lista de telas: cada item desenha uma tela e devolve o canvas */
  function collect(host, frames, href) {
    var parts = href ? [{ page: href }] : isHome() ? homeParts(host) : [{ slides: plan(host) }];
    parts.push({ slides: followSlide(host) });
    var opening = Promise.resolve();
    parts.forEach(function (p) {
      if (!p.page) return;
      opening = opening.then(function () {
        say('Juntando o conteúdo das páginas liberadas…');
        return openPage(p.page).then(function (r) { if (r) { frames.push(r.frame); p.ext = r; } });
      });
    });
    return opening.then(function () {
      var list = [];
      parts.forEach(function (p) {
        if (p.page) {
          if (!p.ext) return;
          for (var k = 0; k < p.ext.count; k++) (function (k) {
            list.push(function (i, total, scale) { return p.ext.ex.render(k, i, total, scale); });
          })(k);
        } else p.slides.forEach(function (s) {
          list.push(function (i, total, scale) { return draw(host, s, i, total, scale); });
        });
      });
      return list;
    });
  }

  /* kind 'img': uma imagem PNG por etapa; kind 'pdf': um PDF horizontal, uma etapa por página */
  var ready = {}, busy = false;
  function run(kind, channel) {
    if (busy) return;
    hideOffer();
    var key = kind + '|' + (target ? target.href : '');
    if (ready[key]) { var r = ready[key]; deliver(r.files, kind, r.base, r.total, channel); return; }
    busy = true;
    btn.disabled = pdfBtn.disabled = true;
    say(kind === 'pdf' ? 'Preparando o PDF…' : 'Preparando as imagens…');
    var base = slug(curTitle()), host, doc, total = 0, frames = [], tgt = target;
    var scale = kind === 'pdf' ? 1.5 : 1;
    libsFor(kind).then(function () {
      host = newHost();
      /* As telas são montadas numa cópia oculta da página com largura de computador:
         assim o celular não aplica o layout de tela pequena (nem aumenta letras) no PDF */
      say('Montando as telas…');
      return openPage(tgt ? tgt.href : location.href.split('#')[0], true).then(function (r) {
        if (r) {
          frames.push(r.frame);
          var list = [];
          for (var k = 0; k < r.count; k++) (function (k) {
            list.push(function (i, total, scale) { return r.ex.renderFull(k, i, total, scale); });
          })(k);
          return list;
        }
        return collect(host, frames, tgt ? tgt.href : null);
      });
    }).then(function (list) {
      total = list.length;
      if (!total) throw new Error('sem telas');
      {
        if (kind === 'pdf') {
          doc = new window.jspdf.jsPDF({ orientation: VERT ? 'portrait' : 'landscape', unit: 'px', format: [W, H], hotfixes: ['px_scaling'], compress: true });
          doc.setProperties({ title: tgt ? tgt.title : document.title, author: 'PharmaScience', subject: 'Guia de Oportunidades da Reforma Tributária', creator: 'PharmaScience' });
        }
        var files = [], idx = 0, chain = Promise.resolve();
        function add(getCanvas) {
          chain = chain.then(function () {
            var i = idx++;
            say((kind === 'pdf' ? 'Montando a página ' : 'Gerando a imagem ') + (i + 1) + ' de ' + total + '…');
            return getCanvas(i).then(function (c) {
              if (kind === 'pdf') {
                if (i > 0) doc.addPage([W, H], VERT ? 'portrait' : 'landscape');
                doc.addImage(c.toDataURL('image/jpeg', 0.9), 'JPEG', 0, 0, W, H, undefined, 'FAST');
                (c.__links || []).forEach(function (l) { doc.link(l.x, l.y, l.w, l.h, { url: l.url }); });
                c.width = c.height = 0;
                return;
              }
              return new Promise(function (r) { c.toBlob(r, 'image/png'); }).then(function (blob) {
                files.push(new File([blob], base + '-etapa-' + String(i + 1).padStart(2, '0') + '.png', { type: 'image/png' }));
              });
            });
          });
        }
        list.forEach(function (fn) { add(function (i) { return fn(i, total, scale); }); });
        return chain.then(function () {
          if (kind === 'pdf') return [new File([doc.output('blob')], base + '.pdf', { type: 'application/pdf' })];
          return files;
        });
      }
    }).then(function (files) {
      if (host) host.remove();
      frames.forEach(function (f) { f.remove(); });
      ready[key] = { files: files, base: base, total: total };
      return deliver(files, kind, base, total, channel);
    }).then(function () { busy = false; btn.disabled = pdfBtn.disabled = false; }, function () {
      busy = false;
      if (host) host.remove();
      frames.forEach(function (f) { f.remove(); });
      pop.classList.add('open');
      say(kind === 'pdf' ? 'Não foi possível gerar o PDF neste navegador.' : 'Não foi possível gerar as imagens neste navegador.');
      btn.disabled = pdfBtn.disabled = false;
    });
  }
  btn.addEventListener('click', function () { run('img'); });

  var head = document.getElementById('shareTitle');
  function setTarget(t) {
    target = t;
    hideOffer(); say('');
    if (head) head.textContent = t ? 'Compartilhar: ' + t.title : 'Compartilhar com cliente';
    if (intro) intro.textContent = t ? 'Envie o PDF deste material pelo WhatsApp, baixe as imagens ou copie o link.'
                                     : 'Envie o PDF desta página pelo WhatsApp, baixe as imagens ou copie o link.';
  }
  /* o botão do topo volta a compartilhar a página atual */
  document.querySelectorAll('[data-share]').forEach(function (b) {
    b.addEventListener('click', function () { setTarget(null); }, true);
  });
  /* Copiar link copia o endereço do material escolhido */
  if (copyBtn) copyBtn.addEventListener('click', function (e) {
    if (!target) return;
    e.preventDefault(); e.stopImmediatePropagation();
    var u = target.url;
    var done = function () { say('Link copiado. É só colar na mensagem.'); };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(u).then(done, function () { say(u); });
    else say(u);
  }, true);

  /* Página inicial: um botão "Compartilhar com cliente" em cada material liberado */
  if (isHome()) {
    var st = document.createElement('style');
    st.textContent = '.cardbox{position:relative;display:flex;flex-direction:column;min-width:0}.cardbox>.card{flex:1}' +
      '.card-share{position:absolute;top:18px;right:18px;z-index:2;display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;padding:0;border-radius:50%;border:2px solid #161f78;background:#fff;color:#161f78;cursor:pointer;box-shadow:0 4px 12px rgba(22,31,120,.15)}' +
      '.card-share:hover,.card-share:focus-visible{background:#161f78;color:#fff;outline:none}.card-share svg{width:20px;height:20px;flex:none}';
    document.head.appendChild(st);
    var icon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg>';
    document.querySelectorAll('main > .cards > a.card[href]').forEach(function (card) {
      var href = card.getAttribute('href');
      var t = { href: href, url: new URL(href, location.href).href,
                title: ((card.querySelector('h2') || card).textContent || '').trim() };
      var box = document.createElement('div');
      box.className = 'cardbox';
      card.parentNode.insertBefore(box, card);
      box.appendChild(card);
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'card-share';
      b.setAttribute('aria-haspopup', 'dialog');
      b.setAttribute('aria-label', 'Compartilhar com cliente: ' + t.title);
      b.innerHTML = icon;
      b.title = 'Compartilhar com cliente';
      b.addEventListener('click', function () {
        setTarget(t);
        pop.classList.add('open');
        try { pdfBtn.focus(); } catch (e) {}
      });
      box.appendChild(b);
    });
  }
  pdfBtn.addEventListener('click', function () {
    run('pdf', { name: 'WhatsApp', link: 'https://wa.me/?text=' + encodeURIComponent(shareText()) });
  });

  /* Botão flutuante "Compartilhar com cliente": aparece quando o botão do topo sai da tela */
  (function () {
    var top = document.querySelector('[data-share]');
    var end = document.getElementById('redacao') || document.querySelector('footer');
    if (!top || !end || window.self !== window.top) return;
    var css = document.createElement('style');
    css.textContent = '.fab-share{position:fixed;right:20px;bottom:calc(20px + env(safe-area-inset-bottom,0px));z-index:900;display:inline-flex;align-items:center;gap:10px;min-height:52px;padding:12px 22px;border:0;border-radius:999px;background:#161f78;color:#fff;font:inherit;font-size:16px;font-weight:800;cursor:pointer;box-shadow:0 10px 28px rgba(22,31,120,.35),0 0 0 3px rgba(11,188,240,.55);opacity:0;transform:translateY(16px);pointer-events:none;transition:opacity .25s,transform .25s}' +
      '.fab-share.on{opacity:1;transform:none;pointer-events:auto}.fab-share:hover,.fab-share:focus-visible{background:#0bbcf0;color:#161f78;outline:none}.fab-share svg{width:20px;height:20px;flex:none}' +
      '@media(max-width:600px){.fab-share{left:16px;right:16px;justify-content:center}}' +
      'body.has-fab>footer,body.has-fab footer.foot{padding-bottom:calc(96px + env(safe-area-inset-bottom,0px))!important}' +
      '.fab-share.on{box-shadow:0 10px 28px rgba(0,0,0,.35),0 0 0 3px #0bbcf0}' +
      '@media(prefers-reduced-motion:reduce){.fab-share{transition:none}}';
    document.head.appendChild(css);
    var fab = document.createElement('button');
    fab.type = 'button'; fab.className = 'fab-share';
    fab.setAttribute('aria-haspopup', 'dialog'); fab.setAttribute('aria-hidden', 'true'); fab.tabIndex = -1;
    fab.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg><span>Compartilhar com cliente</span>';
    /* depois que a pessoa compartilhou uma vez, o botão flutuante some (nesta visita) */
    var KEY = 'ps-shared:' + location.pathname, done = false;
    try { done = sessionStorage.getItem(KEY) === '1'; } catch (e) {}
    if (done) return;
    document.body.classList.add('has-fab');
    fab.addEventListener('click', function () { top.click(); });
    document.body.appendChild(fab);
    document.addEventListener('click', function (ev) {
      if (done || !ev.target.closest || !ev.target.closest('[data-share], .card-share, .fab-share')) return;
      done = true;
      try { sessionStorage.setItem(KEY, '1'); } catch (e) {}
      show(false);
      window.removeEventListener('scroll', check);
      window.removeEventListener('resize', check);
      setTimeout(function () { fab.remove(); document.body.classList.remove('has-fab'); }, 300);
    }, true);
    function show(on) {
      fab.classList.toggle('on', on);
      fab.setAttribute('aria-hidden', on ? 'false' : 'true');
      fab.tabIndex = on ? 0 : -1;
    }
    function check() {
      /* aparece assim que o botão do topo sai da tela e fica até o fim da página */
      show(top.getBoundingClientRect().bottom < 0 || window.scrollY > 500);
    }
    window.addEventListener('scroll', check, { passive: true });
    window.addEventListener('resize', check);
    check();
  })();
})();
