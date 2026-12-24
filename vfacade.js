/* آفاق رقمية: فيديوهات Vimeo بكل الموقع (الرئيسية، صفحات الهبوط، assessment، level-test). ملف واحد لكل الصفحات.
   القاعدة (فادي 17/12 و24/12): الفيديو بيشتغل لحاله صامت أول ما توصله، زر «🔊 شغّل الصوت»، وفيديو واحد بس شغّال بنفس الوقت.
   - الـ iframe بالصفحة رابطه بـ data-src (مش src): ولا شي من Vimeo مع فتح الصفحة. بعد الـ load، أول ما الفيديو يقرّب
     للشاشة (٢٠٠px) بيتحمّل الـ iframe، ومعه player.js تبع Vimeo مرة وحدة بس.
   - لما ٥٠٪ من الفيديو يبين: بيشتغل صامت. لما يصير أقل من ٢٠٪: بيوقف. لما يرجع: بيكمّل (صامت، إلا إذا الزائر شغّل صوته وهو الأوضح عالشاشة).
   - أي فيديو بيبلّش (لحاله أو بضغطة) بيوقّف كل الباقي. فيديو واحد بس بالصوت.
   - الزائر وقّف الفيديو بإيده: ما منرجّع نشغّله لحاله لحد ما هو يشغّله.
   - توفير البيانات (Save-Data) أو تقليل الحركة: ما في تشغيل تلقائي؛ صورة الغلاف وزر التشغيل لحد الضغط.
   الواجهة: زر فوق الفيديو (صورة الغلاف img.vfp من نفس الصندوق، أو خلفية غامقة، + أيقونة تشغيل)، بيختفي لما المشغّل يجهز.
   فيديو بينضاف بعد فتح الصفحة (متل فيديو الرئيسية): (window.afaqVQ = window.afaqVQ || []).push(iframe).
   تتبّع: afaqTrack('video_play', { video, mode: auto | tap | sound }). */
(function () {
  'use strict';
  var ORIGIN = 'https://player.vimeo.com';
  var nc = navigator.connection || {};
  var still = !!nc.saveData || !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var items = [], styled = false, started = false, lazyIO = null, seeIO = null;
  var apiState = 0, apiWait = [];

  function addCss() {
    if (styled) return; styled = true;
    var css = document.createElement('style');
    css.textContent = '.vf{position:absolute;inset:0;z-index:1;display:flex;align-items:center;justify-content:center;width:100%;height:100%;margin:0;padding:0;border:0;cursor:pointer;overflow:hidden;' +
      'background:radial-gradient(circle at 50% 45%,#232c55 0,#0B1020 72%);color:#fff;font:inherit;-webkit-tap-highlight-color:transparent}' +
      '.vf svg{position:relative;width:84px;height:84px;filter:drop-shadow(0 10px 24px rgba(0,0,0,.45));transition:transform .2s}' +
      '.vf .vfp{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}.vf.vfi svg{width:64px;height:64px}' +
      '.vf:hover svg,.vf:focus-visible svg{transform:scale(1.06)}.vf[hidden],.vs[hidden]{display:none}' +
      '.vs{position:absolute;z-index:2;bottom:12px;left:50%;transform:translateX(-50%);display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 18px;border-radius:999px;' +
      'background:rgba(11,16,32,.86);color:#fff;border:1.5px solid rgba(255,255,255,.55);font:inherit;font-weight:800;font-size:16px;line-height:1;white-space:nowrap;cursor:pointer;box-shadow:0 8px 20px -8px rgba(0,0,0,.6)}' +
      '.vs.vt{top:12px;bottom:auto}.vs.vm{animation:vsp 2s ease-in-out infinite}' +
      '@keyframes vsp{0%,100%{box-shadow:0 0 0 0 rgba(255,255,255,.55)}50%{box-shadow:0 0 0 9px rgba(255,255,255,0)}}' +
      '.vs:focus-visible{outline:3px solid #fff;outline-offset:2px}' +
      '@media(prefers-reduced-motion:reduce){.vf svg{transition:none}.vs.vm{animation:none}}';
    document.head.appendChild(css);
  }
  function track(e, mode) {
    if (typeof window.afaqTrack === 'function') window.afaqTrack('video_play', { video: e.id, mode: mode });
  }
  function setP(url, k, v) {
    var re = new RegExp('([?&])' + k + '=[^&]*');
    if (re.test(url)) return url.replace(re, '$1' + k + '=' + v);
    return url + (url.indexOf('?') < 0 ? '?' : '&') + k + '=' + v;
  }
  function quiet(pr) { if (pr && pr.catch) pr.catch(function () {}); return pr; }
  // player.js تبع Vimeo: مرة وحدة، وبس لما أول فيديو يقرّب
  function api(cb) {
    if (window.Vimeo && window.Vimeo.Player) return cb();
    apiWait.push(cb);
    if (apiState) return;
    apiState = 1;
    var s = document.createElement('script');
    s.src = ORIGIN + '/api/player.js'; s.async = true;
    s.onload = function () { var q = apiWait; apiWait = []; q.forEach(function (f) { try { f(); } catch (err) {} }); };
    s.onerror = function () { apiState = 0; apiWait = []; };
    document.head.appendChild(s);
  }

  function others(e, fn) { items.forEach(function (o) { if (o !== e) fn(o); }); }
  function pauseIt(e) {
    e.want = false;
    if (!e.player || !e.playing) return;
    e.ourPause = true; e.playing = false;
    quiet(e.player.pause());
  }
  function hush(e) { // ما في غير فيديو واحد بالصوت
    if (!e.loud) return;
    e.loud = false; paint(e);
    if (e.player) quiet(e.player.setMuted(true));
  }
  function playIt(e) {
    if (!e.player) return;
    others(e, pauseIt);
    e.want = true;
    var go = function () {
      e.player.play().then(function () {
        if (!e.autoTracked && !e.loud) { e.autoTracked = true; track(e, 'auto'); }
      }).catch(function () {
        // المتصفح منع التشغيل: منرجّع زر التشغيل، والضغطة بتشغّله
        e.want = false; e.b.hidden = false;
      });
    };
    if (e.loud) go();
    else e.player.setMuted(true).then(go, go);
  }
  // مين لازم يشتغل هلق؟ بينادى مع كل تغيير بالظهور
  function decide() {
    items.forEach(function (e) { if ((e.playing || e.want) && e.ratio < 0.2) pauseIt(e); });
    if (still) return;
    var act = null, best = null;
    items.forEach(function (e) {
      if ((e.playing || e.want) && e.ratio >= 0.2) act = e;
      if (!e.player || e.userPaused || e.ended || e.ratio < 0.5) return;
      if (!best || e.ratio > best.ratio + 0.01) best = e;
    });
    if (!best || best === act) return;
    if (act && act.ratio >= best.ratio) return;
    playIt(best);
  }
  function paint(e) {
    if (!e.s) return;
    e.s.textContent = e.loud ? '🔇 كتم الصوت' : '🔊 شغّل الصوت';
    e.s.setAttribute('aria-pressed', e.loud ? 'true' : 'false');
    e.s.className = 'vs' + (e.top ? ' vt' : '') + (e.loud ? '' : ' vm');
  }

  function bind(e) {
    var p = e.player = new window.Vimeo.Player(e.f);
    p.ready().then(function () {
      if (e.s) e.s.hidden = false;
      decide();
    }).catch(function () {});
    p.on('play', function () {
      e.playing = true; e.want = false; e.ended = false; e.userPaused = false; e.b.hidden = true;
      others(e, pauseIt);
    });
    p.on('pause', function () {
      var ours = e.ourPause; e.ourPause = false; e.playing = false;
      if (!ours && e.ratio >= 0.2) { e.userPaused = true; e.want = false; }
    });
    p.on('ended', function () { e.ended = true; e.playing = false; e.want = false; });
    p.on('volumechange', function () {
      quiet(p.getMuted().then(function (m) {
        if (!m && !e.loud) { others(e, hush); others(e, pauseIt); e.loud = true; e.heard = true; paint(e); }
        else if (m && e.loud) { e.loud = false; paint(e); }
      }));
    });
  }

  function load(e, byTap) {
    if (e.loaded) return;
    e.loaded = true;
    var url = e.f.getAttribute('data-src');
    url = setP(setP(url, 'autopause', '0'), 'playsinline', '1');
    if (byTap) {
      // ضغطة من الزائر: بيشتغل بالصوت ومع أزرار التحكم
      url = setP(setP(setP(url, 'autoplay', '1'), 'muted', '0'), 'controls', '1');
      others(e, hush); others(e, pauseIt);
      e.loud = true; e.heard = true; e.top = true; paint(e);
    } else {
      // تلقائي: صامت، وما بيبلّش غير لما ٥٠٪ منه يبين (play() من decide)
      url = setP(setP(url, 'autoplay', '0'), 'muted', '1');
    }
    e.f.addEventListener('load', function () { setTimeout(function () { e.b.hidden = true; }, 300); }, { once: true });
    e.f.src = url;
    e.f.removeAttribute('data-src');
    if (byTap) track(e, 'tap');
    api(function () { bind(e); });
  }

  function soundClick(e) {
    if (e.loud) { // كتم
      e.loud = false; paint(e);
      if (e.player) quiet(e.player.setMuted(true));
      return;
    }
    others(e, hush); others(e, pauseIt);
    var first = !e.heard;
    e.loud = true; e.heard = true; e.userPaused = false; e.ended = false; paint(e);
    track(e, 'sound');
    if (!e.player) return;
    var p = e.player;
    quiet(p.setVolume(1));
    quiet(p.setMuted(false));
    if (first) quiet(p.setCurrentTime(0));
    playIt(e);
    // آيفون أحيانًا بيرفض الصوت ويوقف الفيديو: لفيديو بدون أزرار تحكم منرجّع نحمّله مع الأزرار والصوت
    setTimeout(function () {
      if (!e.loud || e.rebuilt) return;
      quiet(p.getPaused().then(function (paused) {
        if (!paused || !/[?&]controls=0/.test(e.f.src)) return;
        e.rebuilt = true;
        var nf = e.f.cloneNode(false);
        nf.src = setP(setP(setP(e.f.src, 'controls', '1'), 'muted', '0'), 'autoplay', '1');
        if (seeIO) seeIO.unobserve(e.f);
        e.f.parentNode.replaceChild(nf, e.f);
        e.f = nf; e.top = true; paint(e);
        if (seeIO) seeIO.observe(nf);
        bind(e);
      }));
    }, 1200);
  }

  function setup(f) {
    if (!f || f.__vf || !/player\.vimeo\.com/.test(f.getAttribute('data-src') || '')) return;
    f.__vf = true;
    addCss();
    var box = f.parentNode, src = f.getAttribute('data-src');
    var idm = /\/video\/(\d+)/.exec(src);
    var e = { f: f, id: idm ? idm[1] : '', ratio: 0, top: !/[?&]controls=0/.test(src) };
    var b = e.b = document.createElement('button');
    b.type = 'button'; b.className = 'vf';
    b.setAttribute('aria-label', 'شغّل الفيديو' + (f.title ? ': ' + f.title : ''));
    var poster = box.querySelector('img.vfp');
    if (poster) { b.className += ' vfi'; b.appendChild(poster); }
    Array.prototype.forEach.call(box.querySelectorAll('.vfc'), function (c) { b.appendChild(c); });
    b.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 84 84" aria-hidden="true"><circle cx="42" cy="42" r="42" fill="rgba(255,255,255,.16)"/><circle cx="42" cy="42" r="32" fill="#fff"/><path d="M36 29l19 13-19 13z" fill="#0B1020"/></svg>');
    box.insertBefore(b, f);
    b.addEventListener('click', function () {
      if (!e.loaded) return load(e, true);
      // بعد ما المتصفح منع التشغيل التلقائي: الضغطة بتشغّله بالصوت
      b.hidden = true;
      soundClick(e);
    });
    if (!still) {
      var s = e.s = document.createElement('button');
      s.type = 'button'; s.hidden = true;
      s.addEventListener('click', function () { soundClick(e); });
      paint(e);
      box.appendChild(s);
    }
    items.push(e);
    if (started) observe(e);
  }

  function observe(e) {
    if (!('IntersectionObserver' in window)) { e.ratio = 1; if (!still) load(e, false); return; }
    if (!lazyIO) {
      lazyIO = new IntersectionObserver(function (es) {
        es.forEach(function (x) {
          if (!x.isIntersecting) return;
          lazyIO.unobserve(x.target);
          items.forEach(function (e2) { if (e2.f === x.target && !still) load(e2, false); });
        });
      }, { rootMargin: '200px 0px' });
      seeIO = new IntersectionObserver(function (es) {
        es.forEach(function (x) {
          items.forEach(function (e2) { if (e2.f === x.target) e2.ratio = x.isIntersecting ? x.intersectionRatio : 0; });
        });
        decide();
      }, { threshold: [0, 0.2, 0.35, 0.5, 0.65, 0.8, 1] });
    }
    if (!e.loaded) lazyIO.observe(e.f);
    seeIO.observe(e.f);
  }

  function start() {
    started = true;
    items.forEach(observe);
  }

  Array.prototype.forEach.call(document.querySelectorAll('iframe[data-src*="player.vimeo.com"]'), setup);
  var q = window.afaqVQ || [];
  window.afaqVQ = { push: function (f) { setup(f); } };
  Array.prototype.forEach.call(q, setup);
  if (document.readyState === 'complete') setTimeout(start, 0);
  else window.addEventListener('load', function () { setTimeout(start, 0); }, { once: true });
})();
