/* آفاق رقمية: Google Analytics 4 وأحداث موحّدة لكل الصفحات.
   - الصق رقم القياس من GA4 (Admin ← Data streams ← Measurement ID، شكله G-XXXXXXXXXX) بـ GA4_ID تحت.
     فاضي = ولا شي بيتحمّل من جوجل، وafaqTrack ما بتعمل شي.
   - gtag.js بيتحمّل بعد ما الصفحة تخلص تحميل (أو أول لمسة/تمرير)، فما بيأخر ظهور الصفحة.
     الأحداث اللي بتصير قبلها بتستنى بالـ dataLayer وما بتضيع.
   - بكسل ميتا مش هون: كل صفحة بتحمّله لحالها، وما تغيّر شي فيه.
   الأحداث (اعملها Key events بـ GA4، الشرح بـ 40-tech.md):
     generate_lead        فورم انبعت بنجاح        track, course, source
     whatsapp_click       ضغطة على أي رابط واتساب  track, course, page
     file_download        تحميل/فتح كتيب أو ملف     track, file_name
     level_test_complete  خلص اختبار المستوى       level, score */
(function () {
  'use strict';
  var GA4_ID = 'G-W4TZYP123Y'; // ← هون، مثلاً 'G-ABC123XYZ'

  var real = !!location.hostname && !/claude|anthropic|localhost|127\.0\.0\.1/i.test(location.hostname);
  var on = !!(GA4_ID && real);

  // كل صفحة ← مسارها (en/ai/dt/mk) وكود الكورس (نفس أكواد 40-tech.md)
  var MAP = {
    'kids-english': ['en', 'EN-K'], 'adults-english': ['en', 'EN-A'],
    'ai-basics': ['ai', 'AI-L'], 'ai-apps': ['ai', 'AI-R'],
    'digital-teacher': ['dt', 'DT-L'], 'digital-teacher-rec': ['dt', 'DT-R'],
    'ialanak-yabee': ['mk', 'MK-L'], 'ads-from-zero': ['mk', 'MK-R'],
    'english': ['en', ''], 'ai': ['ai', ''], 'teacher': ['dt', ''], 'marketing': ['mk', ''],
    'level-test.html': ['en', 'EN-A'], 'assessment.html': ['en', ''], 'stories.html': ['en', ''],
    'cat-kids': ['en', 'EN-K'], 'cat-adults': ['en', 'EN-A'], 'cat-teacher': ['dt', '']
  };
  function fromCourseSlug(c) {
    if (/^kids-/.test(c)) return ['en', 'EN-K'];
    if (/^adults-/.test(c)) return ['en', 'EN-A'];
    if (c === 'digital-teacher') return ['dt', 'DT-L'];
    return null;
  }
  function ctx() {
    var seg = location.pathname.split('/').filter(Boolean), key = seg[0] || '';
    if (key === 'blog' && seg[1]) key = seg[1];
    var m = MAP[key];
    if (!m && /^(program|lp)\.html$/.test(key)) {
      var c = (location.search.match(/[?&]c=([^&#]+)/) || [])[1];
      m = c && fromCourseSlug(decodeURIComponent(c));
    }
    return { track: m ? m[0] : '', course: m ? m[1] : '' };
  }

  window.dataLayer = window.dataLayer || [];
  if (on && typeof window.gtag !== 'function') {
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', GA4_ID);
  }

  // afaqTrack('generate_lead', { course: 'AI-L', source: 'lp-ai-basics' })
  window.afaqTrack = function (name, params) {
    var c = ctx(), p = { page: location.pathname };
    if (c.track) p.track = c.track;
    if (c.course) p.course = c.course;
    if (params) for (var k in params) if (params[k] !== undefined && params[k] !== null && params[k] !== '') p[k] = params[k];
    try { if (localStorage.getItem('afaq-debug')) console.log('[afaqTrack]', name, p); } catch (e) {}
    if (on && typeof window.gtag === 'function') window.gtag('event', name, p);
  };

  // gtag.js: بعد الـ load (أو أول تفاعل)، مرة وحدة
  var loaded = false;
  function loadGtag() {
    if (loaded || !on) return; loaded = true;
    var s = document.createElement('script');
    s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA4_ID);
    document.head.appendChild(s);
  }
  if (on) {
    if (document.readyState === 'complete') setTimeout(loadGtag, 0);
    else window.addEventListener('load', function () { setTimeout(loadGtag, 0); }, { once: true });
    ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) { window.addEventListener(ev, loadGtag, { once: true, passive: true }); });
  }

  // ضغطات الروابط: واتساب وتحميل الملفات (مرحلة الـ bubble، بعد ما الزر يحط رابطه النهائي)
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a) return;
    var h = a.href || '';
    if (/^https?:\/\/(wa\.me|api\.whatsapp\.com|chat\.whatsapp\.com|web\.whatsapp\.com)\//i.test(h)) {
      window.afaqTrack('whatsapp_click', { link_text: (a.getAttribute('aria-label') || a.textContent || '').trim().slice(0, 60) });
    } else if (a.hasAttribute('download') || a.hasAttribute('data-file') || /\.pdf([?#]|$)/i.test(h) || /drive\.google\.com\/uc\?export=download/i.test(h)) {
      var name = a.getAttribute('data-file') || decodeURIComponent((h.split(/[?#]/)[0].split('/').pop()) || '');
      window.afaqTrack('file_download', { file_name: name.slice(0, 100), link_url: h.split(/[?#]/)[0].slice(0, 200), track: a.getAttribute('data-track') || undefined });
    }
  }, false);
})();
