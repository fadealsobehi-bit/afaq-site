/* آفاق رقمية: فيديو Vimeo خفيف بصفحات الهبوط.
   الـ iframe بالصفحة رابطه بـ data-src (مش src)، فما بيتحمّل شي من Vimeo مع فتح الصفحة.
   - عادي: بعد ما الصفحة تخلص تحميل، وأول ما الفيديو يقرّب للشاشة، بيتحمّل بنفس الرابط
     (نفس التشغيل التلقائي المكتوم ونفس زر الصوت تبع الصفحة).
   - توفير البيانات (Save-Data) أو تقليل الحركة: ما في تشغيل تلقائي؛ بتضل الواجهة وزر التشغيل لحد الضغط.
   الواجهة: زر فوق الفيديو (خلفية غامقة + أيقونة تشغيل)، بيختفي لما مشغّل Vimeo يجهز. */
(function () {
  'use strict';
  var frames = document.querySelectorAll('iframe[data-src*="player.vimeo.com"]');
  if (!frames.length) return;
  var css = document.createElement('style');
  css.textContent = '.vf{position:absolute;inset:0;z-index:1;display:flex;align-items:center;justify-content:center;margin:0;padding:0;border:0;cursor:pointer;' +
    'background:radial-gradient(circle at 50% 45%,#232c55 0,#0B1020 72%);color:#fff;font:inherit;-webkit-tap-highlight-color:transparent}' +
    '.vf svg{width:84px;height:84px;filter:drop-shadow(0 10px 24px rgba(0,0,0,.45));transition:transform .2s}' +
    '.vf:hover svg,.vf:focus-visible svg{transform:scale(1.06)}.vf[hidden]{display:none}';
  document.head.appendChild(css);
  var nc = navigator.connection || {};
  var still = !!nc.saveData || !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  Array.prototype.forEach.call(frames, function (f) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'vf';
    b.setAttribute('aria-label', 'شغّل الفيديو' + (f.title ? ': ' + f.title : ''));
    b.innerHTML = '<svg viewBox="0 0 84 84" aria-hidden="true"><circle cx="42" cy="42" r="42" fill="rgba(255,255,255,.16)"/><circle cx="42" cy="42" r="32" fill="#fff"/><path d="M36 29l19 13-19 13z" fill="#0B1020"/></svg>';
    f.parentNode.insertBefore(b, f);
    var done = false;
    function load() {
      if (done) return; done = true;
      f.addEventListener('load', function () { setTimeout(function () { b.hidden = true; }, 150); }, { once: true });
      f.src = f.getAttribute('data-src');
      f.removeAttribute('data-src');
    }
    b.addEventListener('click', load);
    if (still) return;
    function watch() {
      if (!('IntersectionObserver' in window)) return load();
      var io = new IntersectionObserver(function (es) {
        if (es[0].isIntersecting) { io.disconnect(); load(); }
      }, { rootMargin: '200px 0px' });
      io.observe(f);
    }
    if (document.readyState === 'complete') setTimeout(watch, 0);
    else window.addEventListener('load', function () { setTimeout(watch, 0); }, { once: true });
  });
})();
