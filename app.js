(function () {
  var root = document.querySelector('[data-carousel]');
  if (!root) return;

  var track = root.querySelector('.car-track');
  var slides = Array.prototype.slice.call(track.children);
  var dotsWrap = root.querySelector('.car-dots');
  var frame = root.querySelector('.car-viewport');
  if (!slides.length) return;

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var index = 0;
  var timer = null;
  var paused = false;
  var resumeAt = 0;

  dotsWrap.innerHTML = slides.map(function (_, n) {
    return '<button class="dot" type="button" aria-label="' + (n + 1) + '"></button>';
  }).join('');
  var dots = Array.prototype.slice.call(dotsWrap.children);

  function render() {
    track.style.transform = 'translateX(' + (-index * 100) + '%)';
    for (var n = 0; n < dots.length; n++) {
      dots[n].classList.toggle('is-active', n === index);
      dots[n].setAttribute('aria-current', n === index ? 'true' : 'false');
    }
  }

  function go(n) {
    index = (n + slides.length) % slides.length;
    render();
  }

  function stop() {
    if (timer) { clearInterval(timer); timer = null; }
  }

  function start() {
    stop();
    if (reduce || paused || document.hidden) return;
    timer = setInterval(function () { go(index + 1); }, 2000);
  }

  function hold(ms) {
    paused = true;
    stop();
    resumeAt = Date.now() + ms;
    window.setTimeout(function () {
      if (Date.now() >= resumeAt) { paused = false; start(); }
    }, ms);
  }

  dots.forEach(function (dot, n) {
    dot.addEventListener('click', function () { go(n); hold(7000); });
  });

  // Touch swipe
  var startX = 0, startY = 0, tracking = false;

  frame.addEventListener('touchstart', function (e) {
    if (e.touches.length !== 1) return;
    startX = e.touches[0].clientX;
    startY = e.touches[0].clientY;
    tracking = true;
    stop();
  }, { passive: true });

  frame.addEventListener('touchend', function (e) {
    if (!tracking) return;
    tracking = false;
    var t = e.changedTouches[0];
    var dx = t.clientX - startX;
    var dy = t.clientY - startY;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
      go(dx < 0 ? index + 1 : index - 1);
    }
    hold(7000);
  }, { passive: true });

  frame.addEventListener('touchcancel', function () { tracking = false; start(); }, { passive: true });

  // Desktop: pause on hover, keyboard arrows
  root.addEventListener('mouseenter', stop);
  root.addEventListener('mouseleave', function () { if (!paused) start(); });
  root.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') { go(index + 1); hold(7000); }
    if (e.key === 'ArrowLeft') { go(index - 1); hold(7000); }
  });

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { stop(); } else { start(); }
  });

  render();
  start();
})();

(function () {
  var btn = document.querySelector('.copy-btn');
  if (!btn) return;
  btn.addEventListener('click', function () {
    var url = btn.getAttribute('data-url');
    var done = function () {
      var old = btn.textContent;
      btn.textContent = btn.getAttribute('data-copied') || 'Copied';
      window.setTimeout(function () { btn.textContent = old; }, 1800);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(done, done);
    } else {
      var ta = document.createElement('textarea');
      ta.value = url;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch (err) {}
      document.body.removeChild(ta);
      done();
    }
  });
})();

(function () {
  var shots = document.querySelectorAll('.cert-shot');
  if (!shots.length) return;

  var lb = document.createElement('div');
  lb.className = 'lb';
  lb.setAttribute('role', 'dialog');
  lb.setAttribute('aria-modal', 'true');
  lb.innerHTML =
    '<img alt="">' +
    '<button class="lb-close" type="button" aria-label="Close">&#215;</button>' +
    '<div class="lb-bar"><span class="lb-name"></span><a class="lb-open" href="#" target="_blank" rel="noopener">Open original size</a></div>';
  document.body.appendChild(lb);

  var lbImg = lb.querySelector('img');
  var lbName = lb.querySelector('.lb-name');
  var lbOpen = lb.querySelector('.lb-open');
  var closeBtn = lb.querySelector('.lb-close');
  var lastFocus = null;

  function open(href, alt, thumb) {
    var token = href + '|' + Date.now();
    lbImg.setAttribute('data-token', token);
    lbImg.alt = alt || '';
    lbImg.src = thumb || href;
    lbName.textContent = alt || '';
    lbOpen.href = href;
    lb.classList.add('is-open');
    document.body.style.overflow = 'hidden';
    closeBtn.focus();
    var full = new Image();
    full.onload = function () {
      if (lb.classList.contains('is-open') && lbImg.getAttribute('data-token') === token) lbImg.src = href;
    };
    full.src = href;
  }

  function close() {
    lb.classList.remove('is-open');
    lbImg.removeAttribute('src');
    document.body.style.overflow = '';
    if (lastFocus) lastFocus.focus();
  }

  Array.prototype.forEach.call(shots, function (shot) {
    shot.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault();
      var img = shot.querySelector('img');
      lastFocus = shot;
      open(shot.getAttribute('href'), img ? img.alt : '', img ? img.currentSrc || img.src : '');
    });
  });

  closeBtn.addEventListener('click', close);
  lb.addEventListener('click', function (e) {
    if (e.target === lb || e.target.classList.contains('lb-bar')) close();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && lb.classList.contains('is-open')) close();
  });
})();

// Warm the rest of the carousel once the page itself is up, so a slide never
// arrives blank when the rotation reaches it.
(function () {
  var warm = function () {
    var lazy = document.querySelectorAll('.car-slide img[loading="lazy"]');
    Array.prototype.forEach.call(lazy, function (img) { img.loading = 'eager'; });
  };
  if (document.readyState === 'complete') { window.setTimeout(warm, 300); }
  else { window.addEventListener('load', function () { window.setTimeout(warm, 300); }); }
})();
