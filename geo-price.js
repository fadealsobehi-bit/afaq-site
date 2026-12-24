/* آفاق رقمية: السعر بعملة بلد الزائر (تقريبي)
   - السعر الأساسي دايماً بالدولار.
   - بنعرف البلد من المنطقة الزمنية للجهاز (بدون أي طلب للإنترنت).
   - الأسعار بالدولار للعملات المربوطة بالدولار بس، عشان التقريب يضل صحيح.
   - الأردن (قرار فادي: «اسعار الاردن بالدينار… باقي الدول بالدولار»):
     عنصر عليه data-jod="70": لزوار الأردن الرقم بالدولار جوّاته بيتبدّل لـ «70 دينار» (بدون ذكر البلد).
     data-jod على رقم جوّا جملة (بدون data-usd): بيتبدّل للأردن بس، وما بيتغيّر شي لباقي الدول.
     data-jo-text="…": لزوار الأردن نص العنصر كله بيتبدّل بهالنص.
     صفحات الموقع (program/courses) بدون data-jod: سطر تحت السعر بالدينار (الأسعار تحت بـ jodOf).
     التقريب: 1$ = 0.709 دينار، لأقرب ٥ (10-courses-registry قسم ٠).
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

  var jodDT = false;
  function jodOf(el) {
    jodDT = false;
    if (el.getAttribute('data-jod')) return +el.getAttribute('data-jod');
    if (el.hasAttribute('data-jo-wa')) return -1;
    // صفحات الموقع (program/courses): السعر بالدينار حسب الكورس من رابطه
    var a = el.closest('a[href]'), box = el.closest('.buy, .cta-box, .card, article, .prow');
    var h = (a && a.getAttribute('href')) || '';
    if (!/c=(kids|adults|digital-teacher)/.test(h) && box) { var b = box.querySelector('a[href*="c="]'); if (b) h = b.getAttribute('href'); }
    if (!/c=(kids|adults|digital-teacher)/.test(h) && el.closest('#sticky, .sticky, .pbuy, main') && /c=(kids|adults|digital-teacher)/.test(location.search)) h = location.search;
    if (/c=kids-(?!stories)/.test(h)) return 70;
    if (/c=adults-foundation/.test(h)) return 70;      // English Basics
    if (/c=adults-conversation/.test(h)) return 105;   // Speak Up
    if (/c=digital-teacher/.test(h)) { jodDT = true; return 105; } // كن معلم رقمي (لايف)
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

  // أول رقم بالدولار جوّا العنصر بيصير «… دينار» (بنفس شكل الأرقام: لاتيني أو عربي)
  function swapJod(el, jod) {
    var tw = document.createTreeWalker(el, 4, null), n, m;
    while ((n = tw.nextNode())) {
      var p = n.parentNode;
      if (p && p.closest && p !== el && p.closest('s, small, .geo-price')) continue;
      m = /\$\s*([0-9٠-٩]+)|([0-9٠-٩]+)\s*\$/.exec(n.nodeValue);
      if (!m) continue;
      var v = /[0-9]/.test(m[1] || m[2]) ? String(jod) : AR(jod);
      n.nodeValue = n.nodeValue.slice(0, m.index) + v + ' دينار' + n.nodeValue.slice(m.index + m[0].length);
      el.setAttribute('data-cur', 'JOD');
      return;
    }
  }

  function line(el) {
    if (el.getAttribute('data-geo')) return;
    el.setAttribute('data-geo', '1');
    if (el.hasAttribute('data-jo-text')) { if (cc === 'JO') el.textContent = el.getAttribute('data-jo-text'); return; }
    var fixed = +el.getAttribute('data-jod') || 0;
    if (fixed && cc === 'JO') { swapJod(el, fixed); return; }
    if (fixed && !el.hasAttribute('data-usd')) return; // رقم جوّا جملة: بيتغيّر للأردن بس
    // عنصر كبير (كرت كامل مثلاً) مش سعر: منتجاوزه إلا إذا معلّم بـ data-usd
    if (!el.hasAttribute('data-usd') && (el.textContent.length > 40 || el.querySelector('div,p,form,a,button,h2,h3'))) return;
    var usd = usdOf(el); if (!usd) return;
    var txt = '';
    if (cc === 'JO') {
      var jod = jodOf(el);
      if (jod === -1) txt = el.hasAttribute('data-jo-note') ? '' : 'سعر الأردن بالدينار على واتساب';
      else if (jod) txt = el.hasAttribute('data-jo-note') ? '' : (jodDT ? 'يعني ' : 'بالأردن: ') + AR(jod) + ' دينار'; // المعلم الرقمي: بدون اسم بلد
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

  var SEL = '[data-usd], [data-jod], [data-jo-text], .price, .pr';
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
