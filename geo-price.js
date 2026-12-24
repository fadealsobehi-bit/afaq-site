/* آفاق رقمية: السعر بعملة بلد الزائر (تقريبي)
   - السعر الأساسي دايماً بالدولار.
   - بنعرف البلد من المنطقة الزمنية للجهاز (بدون أي طلب للإنترنت).
   - الأسعار بالدولار للعملات المربوطة بالدولار بس، عشان التقريب يضل صحيح.
   - الأردن: إذا للمنتج سعر ثابت بالدينار (data-jod) بيطلع هو، وإلا بنحوّل.
     كورسات الكبار (أو أي عنصر عليه data-jo-wa): سعر الأردن بالدينار على واتساب، فما منحوّل.
   - للتجربة: أضف ?cc=SA أو ?cc=JO للرابط. */
(function () {
  'use strict';
  // أسعار ثابتة: عملات مربوطة بالدولار (البنوك المركزية)، والدينار الكويتي حسب متوسط بنك الكويت المركزي (أيلول ٢٠٢٦)
  var C = {
    SA: { r: 3.75, n: 'ريال سعودي' },
    AE: { r: 3.6725, n: 'درهم إماراتي' },
    QA: { r: 3.64, n: 'ريال قطري' },
    BH: { r: 0.376, n: 'دينار بحريني' },
    OM: { r: 0.3845, n: 'ريال عماني' },
    KW: { r: 0.308, n: 'دينار كويتي' },
    JO: { r: 0.709, n: 'دينار أردني' }
  };
  var TZ = {
    'Asia/Riyadh': 'SA', 'Asia/Dubai': 'AE', 'Asia/Qatar': 'QA', 'Asia/Bahrain': 'BH',
    'Asia/Muscat': 'OM', 'Asia/Kuwait': 'KW', 'Asia/Amman': 'JO'
  };
  var cc = null;
  try {
    var q = /[?&]cc=([A-Za-z]{2})/.exec(location.search);
    if (q) cc = q[1].toUpperCase();
    else cc = TZ[Intl.DateTimeFormat().resolvedOptions().timeZone] || null;
  } catch (e) { cc = null; }
  if (cc && !C[cc]) cc = null;

  var AR = function (n) { return String(n).replace(/\d/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[d]; }); };
  var EN = function (s) { return String(s).replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }); };
  var nice = function (v) { return v < 100 ? Math.round(v) : v < 2000 ? Math.round(v / 5) * 5 : Math.round(v / 50) * 50; };

  function jodOf(el) {
    if (el.getAttribute('data-jod')) return +el.getAttribute('data-jod');
    if (el.hasAttribute('data-jo-wa')) return -1;
    // صفحات الموقع: الأطفال ٧٠ دينار بالأردن، والكبار سعرهم بالدينار على واتساب (-1)
    var a = el.closest('a[href]'), box = el.closest('.buy, .cta-box, .card, article, .prow');
    var h = (a && a.getAttribute('href')) || '';
    if (!/c=(kids|adults)-/.test(h) && box) { var b = box.querySelector('a[href*="c="]'); if (b) h = b.getAttribute('href'); }
    if (!/c=(kids|adults)-/.test(h) && el.closest('#sticky, .sticky, .pbuy, main') && /c=(kids|adults)-/.test(location.search)) h = location.search;
    if (/c=kids-(?!stories)/.test(h)) return 70;
    if (/c=adults-/.test(h)) return -1;
    return 0;
  }

  function usdOf(el) {
    if (el.getAttribute('data-usd')) return +el.getAttribute('data-usd');
    // نص زي «١٠٠$» أو «$99» (بدون السعر المشطوب)
    var t = '';
    for (var i = 0; i < el.childNodes.length; i++) {
      var n = el.childNodes[i];
      if (n.nodeType === 3 || (n.nodeType === 1 && n.tagName !== 'S' && n.tagName !== 'SMALL')) t += n.textContent;
    }
    var m = /^\s*\$?\s*([0-9٠-٩]+)\s*\$?/.exec(t);
    return (m && /\$/.test(t)) ? +EN(m[1]) : 0;
  }

  function line(el) {
    if (el.getAttribute('data-geo')) return;
    el.setAttribute('data-geo', '1');
    // عنصر كبير (كرت كامل مثلاً) مش سعر: منتجاوزه إلا إذا معلّم بـ data-usd
    if (!el.hasAttribute('data-usd') && (el.textContent.length > 40 || el.querySelector('div,p,form,a,button,h2,h3'))) return;
    var usd = usdOf(el); if (!usd) return;
    var txt = '';
    if (cc === 'JO') {
      var jod = jodOf(el);
      if (jod === -1) txt = el.hasAttribute('data-jo-note') ? '' : 'سعر الأردن بالدينار على واتساب';
      else if (jod) txt = el.hasAttribute('data-jo-note') ? '' : 'بالأردن: ' + AR(jod) + ' دينار';
      else txt = 'يعني تقريباً ' + AR(nice(usd * C.JO.r)) + ' ' + C.JO.n;
    } else if (cc) {
      txt = 'يعني تقريباً ' + AR(nice(usd * C[cc].r)) + ' ' + C[cc].n;
    } else if (el.hasAttribute('data-usd')) {
      txt = 'بالدولار الأمريكي';
    }
    if (!txt) return;
    var s = document.createElement('span');
    s.className = 'geo-price';
    s.textContent = txt;
    s.setAttribute('style', 'display:block;flex-basis:100%;font-size:max(12px,.42em);font-weight:700;opacity:.8;margin-top:4px;line-height:1.5;letter-spacing:0');
    el.appendChild(s);
  }

  var SEL = '[data-usd], .price, .pr';
  function run() {
    var els = document.querySelectorAll(SEL);
    for (var i = 0; i < els.length; i++) if (!els[i].getAttribute('data-geo') && !els[i].closest('.geo-price')) line(els[i]);
  }
  run();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
  if (window.MutationObserver) {
    var t = 0;
    new MutationObserver(function () { clearTimeout(t); t = setTimeout(run, 60); })
      .observe(document.documentElement, { childList: true, subtree: true });
  }
  window.afaqGeo = { country: cc, run: run };
})();
