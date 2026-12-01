(function(){
  var slides = Array.prototype.slice.call(document.querySelectorAll('.slide'));
  var N = slides.length, cur = 0;
  var prev = document.getElementById('prev'), next = document.getElementById('next');
  var counter = document.getElementById('counter'), bar = document.getElementById('bar');
  var baseTitle = document.title;

  function fromHash(){
    var n = parseInt((location.hash || '').replace('#',''), 10);
    return (n >= 1 && n <= N) ? n - 1 : null;
  }
  function show(i, updateHash){
    i = Math.max(0, Math.min(N - 1, i));
    slides.forEach(function(s, k){
      var on = k === i;
      s.classList.toggle('active', on);
      s.setAttribute('aria-hidden', on ? 'false' : 'true');
    });
    cur = i;
    slides[i].scrollTop = 0;
    counter.textContent = (i + 1) + ' / ' + N;
    bar.style.width = ((i + 1) / N * 100) + '%';
    prev.disabled = i === 0;
    next.disabled = i === N - 1;
    document.title = (i + 1) + '. ' + (slides[i].dataset.title || '') + '｜' + baseTitle;
    if (updateHash !== false && fromHash() !== i) {
      history.replaceState(null, '', '#' + (i + 1));
    }
  }
  function go(d){ show(cur + d); }

  prev.addEventListener('click', function(){ go(-1); });
  next.addEventListener('click', function(){ go(1); });
  window.addEventListener('hashchange', function(){ var h = fromHash(); if (h !== null && h !== cur) show(h, false); });

  document.addEventListener('keydown', function(e){
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    var t = e.target && e.target.tagName;
    if (t === 'INPUT' || t === 'TEXTAREA') return;
    switch (e.key) {
      case 'ArrowRight': case 'PageDown': go(1); e.preventDefault(); break;
      case 'ArrowLeft': case 'PageUp': go(-1); e.preventDefault(); break;
      case 'Home': show(0); e.preventDefault(); break;
      case 'End': show(N - 1); e.preventDefault(); break;
    }
  });

  // swipe (horizontal only; vertical scrolling inside a slide stays normal)
  var deck = document.getElementById('deck'), sx = null, sy = 0, st = 0;
  deck.addEventListener('touchstart', function(e){
    if (e.touches.length !== 1) { sx = null; return; }
    sx = e.touches[0].clientX; sy = e.touches[0].clientY; st = Date.now();
  }, {passive:true});
  deck.addEventListener('touchend', function(e){
    if (sx === null) return;
    var t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
    sx = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5 && Date.now() - st < 800) {
      go(dx < 0 ? 1 : -1);
    }
  }, {passive:true});

  var h = fromHash();
  show(h === null ? 0 : h);
})();

  // audit mode: ?audit=1 writes JSON into #AUDIT for headless checks
  if (/(?:^|[?&])audit=1(?:&|$)/.test(location.search)) {
    setTimeout(function(){
      var slide = document.querySelector('.slide.active');
      var html = document.documentElement, issues = [];
      if (html.scrollWidth > html.clientWidth + 1) issues.push('html-overflow-x ' + html.scrollWidth + '>' + html.clientWidth);
      if (document.body.scrollWidth > document.body.clientWidth + 1) issues.push('body-overflow-x');
      if (slide && slide.scrollWidth > slide.clientWidth + 1) issues.push('slide-overflow-x ' + slide.scrollWidth + '>' + slide.clientWidth);
      var minAllowed = window.innerWidth <= 860 ? 17 : 10;
      var small = [];
      if (slide) {
        slide.querySelectorAll('h1,h2,h3,h4,p,li,span,a,b,em,figcaption,div').forEach(function(el){
          var text = (el.innerText || '').trim();
          if (!text) return;
          var cs = getComputedStyle(el);
          if (cs.display === 'none' || cs.visibility === 'hidden') return;
          var size = parseFloat(cs.fontSize);
          if (size + 0.15 < minAllowed) {
            small.push((el.className || el.tagName) + ' ' + size.toFixed(1) + 'px ' + text.slice(0,20).replace(/\s+/g,' '));
          }
        });
      }
      var uniq = [];
      small.forEach(function(s){ if (uniq.indexOf(s)<0) uniq.push(s); });
      if (uniq.length) issues.push('small-text(' + uniq.length + '): ' + uniq.slice(0,6).join(' | '));
      var clip = 0;
      if (slide) {
        slide.querySelectorAll('*').forEach(function(el){
          var r = el.getBoundingClientRect();
          if (r.width > 1 && r.right > html.clientWidth + 3 && r.left < html.clientWidth) clip++;
        });
      }
      if (clip) issues.push('elems-clip-right:' + clip);
      var btns = Array.prototype.map.call(document.querySelectorAll('#controls button'), function(b){
        var r=b.getBoundingClientRect();
        return {t:b.textContent.trim(), w:Math.round(r.width), h:Math.round(r.height)};
      });
      var links = Array.prototype.map.call(slide?slide.querySelectorAll('a'):[], function(a){
        var r=a.getBoundingClientRect();
        return {t:a.textContent.trim().slice(0,24), w:Math.round(r.width), h:Math.round(r.height), href:a.getAttribute('href')};
      });
      var data = {
        title: slide && slide.dataset.title,
        scrollH: slide && slide.scrollHeight,
        clientH: slide && slide.clientHeight,
        needsScroll: !!(slide && slide.scrollHeight > slide.clientHeight + 8),
        issues: issues,
        btns: btns,
        links: links,
        vw: innerWidth,
        vh: innerHeight
      };
      var pre = document.getElementById('AUDIT') || document.createElement('pre');
      pre.id = 'AUDIT';
      pre.textContent = JSON.stringify(data);
      pre.style.cssText = 'position:fixed;left:-9999px;top:0;';
      document.body.appendChild(pre);
    }, 200);
  }

