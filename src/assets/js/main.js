(function () {
  var toggle = document.querySelector('.nav-toggle');
  var links = document.querySelector('.nav-links');
  if (toggle && links) {
    toggle.addEventListener('click', function () {
      var open = links.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
    });
  }
  // İletişim formu gönderildikten sonra onay mesajını göster
  var ok = document.querySelector('.form-success');
  if (ok && /[?&]success=1/.test(window.location.search)) {
    ok.hidden = false;
  }
})();
