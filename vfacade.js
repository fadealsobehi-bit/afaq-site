/* آفاق رقمية: فيديو Vimeo خفيف (صفحات الهبوط، assessment، level-test).
   الـ iframe بالصفحة رابطه بـ data-src (مش src)، فما بيتحمّل شي من Vimeo مع فتح الصفحة.
   - عادي: بعد ما الصفحة تخلص تحميل، وأول ما الفيديو يقرّب للشاشة، بيتحمّل بنفس الرابط.
     فيديو جوّا عنصر مخفي (متل شاشة «خطوة أخيرة» بعد الفورم) ما بيتحمّل لحد ما يبين.
   - توفير البيانات (Save-Data) أو تقليل الحركة: ما في تشغيل تلقائي؛ بتضل الواجهة وزر التشغيل لحد الضغط.
   الواجهة: زر فوق الفيديو (خلفية غامقة، أو صورة الغلاف img.vfp من نفس الصندوق، + أيقونة تشغيل)، بيختفي لما المشغّل يجهز.
   data-sound على الـ iframe (فيديو تلقائي صامت): زر «🔊 اسمع» بيرجّعه من الأول بالصوت. الضغط على الواجهة نفسها = تشغيل بالصوت.
   تتبّع: afaqTrack('video_play', { video, mode: auto | tap | sound }). */
(function () {
  'use strict';
  var frames = document.querySelectorAll('iframe[data-src*="player.vimeo.com"]');
  if (!frames.length) return;
  var css = document.createElement('style');
  css.textContent = '.vf{position:absolute;inset:0;z-index:1;display:flex;align-items:center;justify-content:center;margin:0;padding:0;border:0;cursor:pointer;overflow:hidden;' +
    'background:radial-gradient(circle at 50% 45%,#232c55 0,#0B1020 72%);color:#fff;font:inherit;-webkit-tap-highlight-color:transparent}' +
    '.vf svg{position:relative;width:84px;height:84px;filter:drop-shadow(0 10px 24px rgba(0,0,0,.45));transition:transform .2s}' +
    '.vf .vfp{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}.vf.vfi svg{width:64px;height:64px}' +
    '.vf:hover svg,.vf:focus-visible svg{transform:scale(1.06)}.vf[hidden],.vs[hidden]{display:none}' +
    '.vs{position:absolute;z-index:2;bottom:12px;left:50%;transform:translateX(-50%);display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 18px;border:0;border-radius:999px;' +
    'background:rgba(11,16,32,.82);color:#fff;font:inherit;font-weight:800;font-size:16px;line-height:1;white-space:nowrap;cursor:pointer;box-shadow:0 8px 20px -8px rgba(0,0,0,.6)}' +
    '.vs:focus-visible{outline:3px solid #fff;outline-offset:2px}' +
    '@media(prefers-reduced-motion:reduce){.vf svg{transition:none}}';
  document.head.appendChild(css);
  var nc = navigator.connection || {};
  var still = !!nc.saveData || !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var ORIGIN = 'https://player.vimeo.com';
  function track(id, mode) {
    if (typeof window.afaqTrack === 'function') window.afaqTrack('video_play', { video: id, mode: mode });
  }

  Array.prototype.forEach.call(frames, function (f) {
    var box = f.parentNode, sound = f.hasAttribute('data-sound');
    var idm = /\/video\/(\d+)/.exec(f.getAttribute('data-src')), id = idm ? idm[1] : '';
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'vf';
    b.setAttribute('aria-label', 'شغّل الفيديو' + (f.title ? ': ' + f.title : ''));
    var poster = box.querySelector('img.vfp');
    if (poster) { b.className += ' vfi'; b.appendChild(poster); }
    b.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 84 84" aria-hidden="true"><circle cx="42" cy="42" r="42" fill="rgba(255,255,255,.16)"/><circle cx="42" cy="42" r="32" fill="#fff"/><path d="M36 29l19 13-19 13z" fill="#0B1020"/></svg>');
    box.insertBefore(b, f);
    var done = false, s = null, loud = false;
    function send(method, value) {
      var w = f.contentWindow;
      if (w) w.postMessage(JSON.stringify(value === undefined ? { method: method } : { method: method, value: value }), ORIGIN);
    }
    function load(byTap) {
      if (done) return; done = true;
      var url = f.getAttribute('data-src');
      // ضغطة من الزائر على فيديو صامت: بيشتغل بالصوت ومع أزرار التحكم، فما بيلزم زر «اسمع»
      if (byTap && sound) {
        url = url.replace(/([?&])muted=1/, '$1muted=0').replace(/([?&])controls=0/, '$1controls=1');
        if (s) { s.remove(); s = null; }
      }
      f.addEventListener('load', function () {
        setTimeout(function () { b.hidden = true; if (s) s.hidden = false; }, 300);
      }, { once: true });
      f.src = url;
      f.removeAttribute('data-src');
      track(id, byTap ? 'tap' : 'auto');
    }
    if (sound) {
      s = document.createElement('button');
      s.type = 'button'; s.className = 'vs'; s.hidden = true;
      s.textContent = '🔊 اسمع';
      s.addEventListener('click', function () {
        loud = !loud;
        if (loud) { send('setMuted', false); send('setVolume', 1); send('setCurrentTime', 0); send('play'); track(id, 'sound'); }
        else send('setMuted', true);
        s.textContent = loud ? '🔇 كتم الصوت' : '🔊 اسمع';
      });
      box.appendChild(s);
    }
    b.addEventListener('click', function () { load(true); });
    if (still) return;
    function watch() {
      if (!('IntersectionObserver' in window)) return load(false);
      var io = new IntersectionObserver(function (es) {
        if (es[0].isIntersecting) { io.disconnect(); load(false); }
      }, { rootMargin: '200px 0px' });
      io.observe(f);
    }
    if (document.readyState === 'complete') setTimeout(watch, 0);
    else window.addEventListener('load', function () { setTimeout(watch, 0); }, { once: true });
  });
})();
