(function () {
  // Mobil menü
  var toggle = document.querySelector('.nav-toggle');
  var links = document.querySelector('.nav-links');
  if (toggle && links) {
    toggle.addEventListener('click', function () {
      var open = links.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
    });
  }

  // İletişim formu: Netlify Forms'a arka planda gönder, sonucu sayfada göster
  var form = document.querySelector('.js-contact');
  if (form) {
    var ok = form.querySelector('.form-success');
    var err = form.querySelector('.form-error');
    if (/[?&]success=1/.test(window.location.search)) ok.hidden = false;

    form.addEventListener('submit', function (e) {
      if (!window.fetch || !window.URLSearchParams) return; // eski tarayıcı: normal gönderim
      e.preventDefault();
      var btn = form.querySelector('button[type="submit"]');
      var label = btn.textContent;
      btn.disabled = true;
      btn.textContent = form.getAttribute('data-sending') || label;
      ok.hidden = true; err.hidden = true;

      fetch('/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(new FormData(form)).toString()
      }).then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        form.reset();
        ok.hidden = false;
        ok.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }).catch(function () {
        err.hidden = false;
      }).then(function () {
        btn.disabled = false;
        btn.textContent = label;
      });
    });
  }

  // Yazı sayfası: okuma ilerlemesi ve içindekilerde aktif bölüm
  var bar = document.querySelector('.read-progress span');
  var article = document.querySelector('.post-body');
  if (bar && article) {
    var onScroll = function () {
      var r = article.getBoundingClientRect();
      var total = r.height - window.innerHeight;
      var p = total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 1;
      bar.style.transform = 'scaleX(' + p + ')';
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // Dar ekranda içindekiler kutusu kapalı başlasın
  var tocBox = document.querySelector('.toc details');
  if (tocBox && window.matchMedia('(max-width: 980px)').matches) tocBox.open = false;

  var tocLinks =document.querySelectorAll('.toc a[href^="#"]:not(.toc-top)');
  if (tocLinks.length && 'IntersectionObserver' in window) {
    var map = {};
    tocLinks.forEach(function (a) { map[decodeURIComponent(a.hash.slice(1))] = a; });
    var heads = document.querySelectorAll('.prose h2[id]');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting && map[en.target.id]) {
          tocLinks.forEach(function (a) { a.removeAttribute('aria-current'); });
          map[en.target.id].setAttribute('aria-current', 'true');
        }
      });
    }, { rootMargin: '-15% 0px -75% 0px' });
    heads.forEach(function (h) { io.observe(h); });
  }
})();
