/* التنقل بين المشاهد، الكشف التدريجي للنصوص، شرائح الفيديو، والرسالة الختامية. */
(function () {
  var J = window.JOURNEY || {};
  var scenes = Array.prototype.slice.call(document.querySelectorAll('.scene'));
  var N = scenes.length, idx = 0, busy = false, wheelLock = 0;
  var el = function (id) { return document.getElementById(id); };
  var ar = function (n) { try { return n.toLocaleString('ar-EG'); } catch (e) { return String(n); } };

  document.documentElement.lang = 'ar';
  document.documentElement.dir = 'rtl';

  /* تقسيم العناوين إلى كلمات للظهور التدريجي (الكلمات كاملة حتى لا تنفصل الحروف العربية) */
  Array.prototype.forEach.call(document.querySelectorAll('[data-split]'), function (node) {
    var words = node.textContent.trim().split(/\s+/);
    node.setAttribute('aria-label', node.textContent.trim());
    node.innerHTML = words.map(function (w, i) {
      return '<span class="w" aria-hidden="true" style="--d:' + i + '">' + w + '</span>';
    }).join(' ');
  });

  scenes.forEach(function (s) { if (s.dataset.base) s.style.setProperty('--base', s.dataset.base); });

  function refresh() { el('next').textContent = idx === N - 1 ? 'أعد الرحلة' : idx === 0 ? 'ابدأ الرحلة' : 'التالي'; }

  function go(i, force) {
    if (i < 0 || i >= N || i === idx || (busy && !force)) return;
    busy = true;
    Array.prototype.forEach.call(document.querySelectorAll('video'), function (v) { v.pause(); });
    var from = scenes[idx], to = scenes[i], dir = i > idx ? 1 : -1;
    to.style.setProperty('--dir', dir); from.style.setProperty('--dir', dir);
    to.scrollTop = 0;
    from.classList.remove('is-active'); from.classList.add('is-leaving');
    to.classList.add('is-active');
    idx = i;
    if (window.FX) window.FX.set(to.dataset.fx);
    refresh();
    setTimeout(function () { from.classList.remove('is-leaving'); busy = false; }, 900);
  }
  var next = function () { if (idx === N - 1) go(0); else go(idx + 1); };
  var prev = function () { go(idx - 1); };

  el('next').addEventListener('click', next);

  /* لوحة المفاتيح: في الاتجاه من اليمين لليسار يكون السهم الأيسر هو التالي */
  document.addEventListener('keydown', function (e) {
    if ((e.target.tagName === 'VIDEO') || e.altKey || e.ctrlKey || e.metaKey) return;
    var k = e.key;
    if (k === 'ArrowLeft' || k === 'PageDown') { e.preventDefault(); next(); }
    else if (k === 'ArrowRight' || k === 'PageUp') { e.preventDefault(); prev(); }
    else if (k === 'Home') { e.preventDefault(); go(0); }
    else if (k === 'End') { e.preventDefault(); go(N - 1); }
  });

  /* العجلة: تنتقل فقط عند نهاية التمرير الداخلي للمشهد */
  window.addEventListener('wheel', function (e) {
    if (Math.abs(e.deltaY) < Math.abs(e.deltaX) || Math.abs(e.deltaY) < 24) return;
    var now = Date.now(); if (now < wheelLock) return;
    var sc = scenes[idx], over = sc.scrollHeight > sc.clientHeight + 4;
    if (over) {
      var atEnd = sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 2, atStart = sc.scrollTop <= 0;
      if (e.deltaY > 0 && !atEnd) return;
      if (e.deltaY < 0 && !atStart) return;
    }
    wheelLock = now + 1100;
    if (e.deltaY > 0) { if (idx < N - 1) go(idx + 1); } else prev();
  }, { passive: true });

  /* السحب الأفقي على اللمس: السحب لليمين يعني التالي في الاتجاه العربي */
  var sx = 0, sy = 0, sTrack = false;
  window.addEventListener('touchstart', function (e) {
    var t = e.touches[0]; sx = t.clientX; sy = t.clientY; sTrack = !!(e.target.closest && e.target.closest('video'));
  }, { passive: true });
  window.addEventListener('touchend', function (e) {
    if (sTrack) return;
    var t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.6) { if (dx > 0) next(); else prev(); }
  }, { passive: true });

  /* الخط الزمني للمقاطع المحلية */
  (J.clips || []).forEach(function (c) {
    var host = document.querySelector('[data-clips="' + c.group + '"]'), a = document.createElement('article');
    a.className = 'clip';
    a.innerHTML = '<span class="stage-tag">' + c.stage + '</span><h3>' + c.title + '</h3><p>' + c.desc + '</p>' +
      '<video controls playsinline preload="none" poster="assets/videos/' + c.id + '.jpg" src="assets/videos/' + c.id + '.mp4"></video>';
    host.appendChild(a);
  });
  document.addEventListener('play', function (e) {
    Array.prototype.forEach.call(document.querySelectorAll('video'), function (v) { if (v !== e.target) v.pause(); });
  }, true);

  if (J.social) { el('lnk-yt').href = J.social.youtube; el('lnk-fb').href = J.social.facebook; }

  refresh();
})();
