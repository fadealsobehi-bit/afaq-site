// أدوات مشتركة لكل الصفحات
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const AR = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const usd = n => AR(n) + '$';

/* بكسل ميتا: بيشتغل بس إذا انحط رقمه من الإدارة */
function loadPixel(site) {
  if (!site || !site.pixel || window.fbq) return;
  !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); }; if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = []; t = b.createElement(e); t.async = !0; t.src = v; /* PIXEL_LATER: fbevents.js بعد الـ load أو أول تفاعل، والأحداث بتستنى بالـ queue */ var go = function () { if (t.parentNode) return; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s); }; if (b.readyState === 'complete') setTimeout(go, 0); else f.addEventListener('load', function () { setTimeout(go, 0); }); ['pointerdown', 'keydown', 'touchstart', 'scroll'].forEach(function (x) { f.addEventListener(x, go, { once: true, passive: true }); }); }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
  fbq('init', site.pixel); fbq('track', 'PageView');
}
async function api(path, { method = 'GET', body } = {}) {
  let r;
  try {
    r = await fetch('/api' + path, {
      method, credentials: 'same-origin',
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch { throw Object.assign(new Error('تعذّر الاتصال. تأكد من الإنترنت وجرّب مرة ثانية'), { status: 0 }); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error || 'صار خطأ، جرّب مرة ثانية'), { status: r.status, late: !!j.late });
  return j;
}

// مصدر الزيارة (UTM وfbclid): بنحفظ أول مصدر ونرسله مع الطلب أو الليد
(function captureUtm() {
  try {
    const sp = new URLSearchParams(location.search), keys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'fbclid'];
    const cur = keys.filter(k => sp.get(k)).map(k => (k === 'fbclid' ? 'fbclid' : k.slice(4)) + '=' + sp.get(k).slice(0, 40)).join(' | ').slice(0, 160);
    if (cur && !localStorage.getItem('afaq-utm')) localStorage.setItem('afaq-utm', cur);
  } catch { /* بدون تخزين */ }
})();
const utmString = () => { try { return localStorage.getItem('afaq-utm') || ''; } catch { return ''; } };
// رابط داخلي آمن فقط (يمنع التحويل لمواقع خارجية)
const safeNext = n => (n && /^[a-z0-9\-_.]+\.html(\?[^\s#]*)?$/i.test(n) ? n : 'index.html');

// «بتعلّم ١ ٢ ٣ ٤»: المسارات الأربعة بالقائمة، وصفحات الهبوط بالفوتر
const TRACKS = [['english/', '١ الإنجليزي'], ['ai/', '٢ الذكاء الاصطناعي'], ['teacher/', '٣ المعلم الرقمي'], ['marketing/', '٤ التسويق']];
const NAV = [...TRACKS, ['resources/', 'المكتبة'], ['blog/', 'المقالات'], ['about.html', 'من نحن']];
const COURSES_NAV = [['kids-english/', 'English for Kids'], ['adults-english/', 'احكي إنجليزي'], ['ai-basics/', 'إتقان الذكاء الاصطناعي'],
  ['digital-teacher/', 'كن معلم رقمي'], ['ialanak-yabee/', 'إعلانك يبيع'], ['ads-from-zero/', 'ماستر كلاس الإعلانات الممولة']];
// الرئيسية وصفحات المسارات: ما في زر تسجيل أو واتساب بأول ٣٠٪ من الصفحة
const QUIET = ['index.html', 'english/', 'ai/', 'teacher/', 'marketing/', 'resources/'];
// الاسم المختصر: الأول + الأخير (فادي خالد الصبيحي -> فادي الصبيحي)
const shortName = n => { const p = String(n || '').replace(/[\[\]]/g, '').trim().split(/\s+/); return p.length > 2 ? p[0] + ' ' + p[p.length - 1] : p.join(' '); };
const initial = n => String(n || '؟').replace(/[\[\]]/g, '').trim().charAt(0) || '؟';
const photoOk = ins => !!(ins && /^[\w.\-]+\.(jpg|jpeg|png|webp)$/i.test(ins.photo || ''));
const avatarCls = ins => photoOk(ins) ? ' ph-img' : '';
const avatarStyle = ins => photoOk(ins) ? `background-image:url(${esc(ins.photo)})` : '';
const avatarText = ins => photoOk(ins) ? '' : initial(ins && ins.name);
function setAvatar(el, ins) {
  if (!el) return;
  if (photoOk(ins)) { el.style.backgroundImage = `url(${ins.photo})`; el.classList.add('ph-img'); el.textContent = ''; }
  else el.textContent = initial(ins && ins.name);
}
const bylineHtml = ins => `<div class="byline"><span class="avatar-sm${avatarCls(ins)}" style="${avatarStyle(ins)}">${esc(avatarText(ins))}</span><span>مع ${esc(shortName(ins.name))}<small>${esc(ins.title || '')}</small></span></div>`;
// كل دفعة بتبدأ أول كل شهر: التاريخ القادم بيتحسب من تاريخ اليوم
const nextCohort = () => { const n = new Date(); return String(new Intl.DateTimeFormat('ar', { day: 'numeric', month: 'long' }).format(new Date(n.getFullYear(), n.getMonth() + 1, 1))).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]); };
const courseHref = c => (c.subscription || c.category === 'stories') ? 'stories.html' : (c.kind === 'live' ? 'program.html' : 'courses.html') + '?c=' + encodeURIComponent(c.slug);
const catHref = c => c.id === 'stories' ? 'stories.html' : 'courses.html?cat=' + encodeURIComponent(c.id);
const priceText = c => c.free ? 'اقرأ أونلاين' : (c.price > 0 ? usd(c.price) : 'السعر عند الاستشارة');
const consultHref = (site, title) => 'assessment.html' + (title ? '?t=' + encodeURIComponent(title) : '');
const igUrl = h => 'https://instagram.com/' + String(h || '').replace(/^@/, '');

// تقييم الطلاب: بيكتبه صاحب الموقع من الإدارة (تبويب الموقع). ما في تقييم مخترع.
const starsHtml = (v, cnt) => v ? `<span class="rating" role="img" aria-label="تقييم الطلاب ${AR(String(v).replace('.', '٫'))} من ٥"><span class="stars" style="--p:${Math.round(v / 5 * 100)}%" aria-hidden="true">★★★★★</span> <b>${AR(String(v).replace('.', '٫'))}</b> من ٥${cnt ? ' (' + AR(cnt) + ' تقييماً)' : ' (تقييم الطلاب)'}</span>` : '';
const WA_SVG = '<svg viewBox="0 0 24 24" width="30" height="30" fill="#fff" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.2 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.2-4.6-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.8 0-1.3.7-2 .9-2.3.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.9 2.2c.1.2.1.4 0 .5l-.4.6c-.1.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.8-1c.2-.3.4-.2.7-.1l2 1c.3.1.5.2.5.3 0 .2 0 .8-.2 1.3z"/></svg>';
let ME = null;
async function initHeader() {
  // 3 طلبات بالتوازي بدل التتابع (أسرع، وأقل قفزة بالتخطيط)
  const [meR, catR, siteR] = await Promise.allSettled([api('/me'), api('/categories'), api('/site')]);
  ME = meR.status === 'fulfilled' ? meR.value.user : null;
  const CATS = catR.status === 'fulfilled' ? catR.value.categories : [];
  const SITE0 = siteR.status === 'fulfilled' ? siteR.value.site : {};
  const seg = location.pathname.split('/')[1] || '';
  const here = seg === 'blog' ? 'blog/' : seg === 'resources' || seg === 'free' ? 'resources/' : TRACKS.some(([h]) => h === seg + '/') ? seg + '/' : (location.pathname.split('/').pop() || 'index.html');
  const quiet = QUIET.includes(here);
  // زر الهيدر: بالرئيسية وصفحات المسارات «لاقي كورسك» (مش تسجيل)، وبباقي الصفحات حجز تقييم المستوى
  const cta = quiet ? [here === 'index.html' ? '#doors' : here === 'resources/' ? 'index.html#doors' : here + '#courses', 'لاقي كورسك'] : ['assessment.html', 'احجز تقييم المستوى'];

  if (!document.querySelector('link[rel=icon]')) { const l = document.createElement('link'); l.rel = 'icon'; l.type = 'image/png'; l.href = 'favicon.png'; document.head.append(l); }
  const mega = () => {
    const tops = CATS.filter(c => !c.parent);
    if (!tops.length) return '';
    return `<div class="mega" role="group" aria-label="كل البرامج">${tops.map(t => {
      const subs = CATS.filter(c => c.parent === t.id);
      return `<div class="mcol"><a class="mt" href="${esc(catHref(t))}">${esc(t.title)}</a>${subs.map(k => `<a href="${esc(catHref(k))}">${esc(k.title)}${k.courses ? '' : ' <em>قريباً</em>'}</a>`).join('')}</div>`;
    }).join('')}<a class="mall" href="courses.html">كل البرامج</a></div>`;
  };
  const navItem = ([h, t]) => h === 'courses.html'
    ? `<div class="has-mega"><a href="${h}" ${h === here ? 'aria-current="page"' : ''}>${t}</a>${mega()}</div>`
    : `<a href="${h}" ${h === here ? 'aria-current="page"' : ''}>${t}</a>`;
  const mn0 = $('main'); if (mn0 && !$('.skip')) { if (!mn0.id) mn0.id = 'content'; mn0.setAttribute('tabindex', '-1'); const sk = document.createElement('a'); sk.className = 'skip'; sk.href = location.pathname + '#' + mn0.id; sk.textContent = 'تخطّي إلى المحتوى'; document.body.prepend(sk); }
  let top = $('header.top');
  if (!top) { top = document.createElement('header'); top.className = 'top'; document.body.prepend(top); }
  top.innerHTML = `<div class="wrap nav">
    <a href="index.html" class="brand"><img src="logo-88.webp" alt="" width="44" height="44">آفاق رقمية</a>
    <nav class="menu" id="menu" aria-label="التنقل الرئيسي">
      ${NAV.map(navItem).join('')}
      ${ME && ME.role === 'admin' ? '' : ''}
      ${ME ? '<a class="only-m" href="#" id="logout2">خروج</a>' : ''}
      <a class="btn btn-coral only-m" href="${cta[0]}">${cta[1]}</a>
    </nav>
    <a class="btn btn-coral btn-sm hdr-cta" href="${cta[0]}">${cta[1]}</a>
    <span class="auth" id="auth-slot">${ME
      ? `${ME.role === 'admin' ? '' : ''}
         
         <button class="btn btn-line btn-sm hide-m" id="logout" type="button">خروج</button>`
      : ''}</span>
    <button class="burger" id="burger" type="button" aria-label="القائمة" aria-expanded="false" aria-controls="menu"><i></i><i></i><i></i></button>
  </div>`;
  const menu = $('#menu'), burger = $('#burger');
  let openY = 0;
  const closeMenu = (keep) => { if (!menu.classList.contains('open')) return; menu.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); if (keep !== true && Math.abs(scrollY - openY) > 2) scrollTo({ top: openY, behavior: 'instant' }); };
  burger.onclick = () => { if (menu.classList.contains('open')) return closeMenu(); document.documentElement.style.setProperty('--hdrH', Math.round($('.top').getBoundingClientRect().bottom) + 'px'); openY = scrollY; menu.classList.add('open'); burger.setAttribute('aria-expanded', 'true'); };
  menu.addEventListener('click', e => { if (e.target.closest('a')) closeMenu(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });
  document.addEventListener('click', e => { if (!e.target.closest('.top')) closeMenu(); });
  const doLogout = async e => { if (e) e.preventDefault(); await api('/logout', { method: 'POST' }); location.href = 'index.html'; };
  const lo = $('#logout'); if (lo) lo.onclick = doLogout;
  const lo2 = $('#logout2'); if (lo2) lo2.onclick = doLogout;

  if (!$('#foot')) { const f = document.createElement('footer'); f.id = 'foot'; document.body.append(f); }
  const ct = SITE0.contact || {};
  const ig = ct.instagram || '@academy_856', fb = ct.facebook || '';
  const waD = String(ct.whatsapp || '').replace(/\D/g, '');
  loadPixel(SITE0);
  if (waD && !/^(admin|auth|learn|certificate)\.html$/.test(here) && !$('.wa-fab')) {   // زر واتساب عائم: أسهل طريق لسؤال قبل التسجيل
    const fab = document.createElement('a'); fab.className = 'wa-fab'; fab.target = '_blank'; fab.rel = 'noopener'; fab.setAttribute('aria-label', 'راسلنا على واتساب');
    fab.href = 'https://wa.me/' + waD; fab.innerHTML = WA_SVG;
    fab.addEventListener('click', () => { fab.href = 'https://wa.me/' + waD + '?text=' + encodeURIComponent('أهلاً آفاق رقمية، عندي سؤال عن: ' + document.title.split('|')[0].trim()); if (window.fbq) fbq('track', 'Contact'); });
    document.body.append(fab);
    if (quiet) {
      const far = () => scrollY > (document.documentElement.scrollHeight - innerHeight) * .3;
      const wait = () => fab.classList.toggle('wait', !far());
      addEventListener('scroll', wait, { passive: true }); wait();
    }
  }
  // شريط سفلي على الموبايل: زر الحجز وزر واتساب، بيطلع بعد أول شاشة. مش على صفحات فيها فورم أو شريط خاص
  const noBar = /^(assessment|level-test|program|lp|stories)\.html$/.test(here);
  if (!noBar && !$('.mbar')) {
    const bar = document.createElement('div'); bar.className = 'mbar'; bar.setAttribute('aria-hidden', 'true');
    bar.innerHTML = `<a class="btn btn-coral" href="${cta[0]}" tabindex="-1">${cta[1]}</a>${waD ? `<a class="btn btn-wa" href="https://wa.me/${waD}" target="_blank" rel="noopener" tabindex="-1" aria-label="راسلنا على واتساب">${WA_SVG}<span>واتساب</span></a>` : ''}`;
    const wb = bar.querySelector('.btn-wa');
    if (wb) wb.addEventListener('click', () => { wb.href = 'https://wa.me/' + waD + '?text=' + encodeURIComponent('أهلاً آفاق رقمية، عندي سؤال عن: ' + document.title.split('|')[0].trim()); if (window.fbq) fbq('track', 'Contact'); });
    document.body.append(bar); document.body.classList.add('has-mbar');
    const mq = matchMedia('(max-width:900px)');
    const past = () => quiet ? scrollY > (document.documentElement.scrollHeight - innerHeight) * .3 : scrollY > Math.min(520, innerHeight * .7);
    const sync = () => { const on = mq.matches && past() && !document.body.classList.contains('has-player') && !document.querySelector('dialog[open]');
      bar.classList.toggle('on', on); bar.setAttribute('aria-hidden', String(!on)); $$('a', bar).forEach(a => on ? a.removeAttribute('tabindex') : a.setAttribute('tabindex', '-1')); };
    addEventListener('scroll', sync, { passive: true }); mq.addEventListener('change', sync); sync();
  }
  $('#foot').innerHTML = `<div class="wrap fgrid f5">
    <div><a href="index.html" class="brand"><img src="logo-88.webp" alt="" width="44" height="44">آفاق رقمية</a>
      <p class="fabout">أكاديمية آفاق رقمية بتعلّم ١ ٢ ٣ ٤: الإنجليزي، الذكاء الاصطناعي، المعلم الرقمي، والتسويق والإعلانات.</p></div>
    <div><h2 class="fh">المسارات</h2>${TRACKS.map(([h, t]) => `<a href="${h}">${t}</a>`).join('')}</div>
    <div><h2 class="fh">الكورسات</h2>${COURSES_NAV.map(([h, t]) => `<a href="${h}">${t}</a>`).join('')}</div>
    <div><h2 class="fh">الموقع</h2><a href="index.html">الرئيسية</a><a href="courses.html">برامج الإنجليزي</a><a href="level-test.html">اختبر مستواك</a><a href="assessment.html">احجز تقييم المستوى</a><a href="stories.html">القصص المصورة</a><a href="blog/">المقالات</a><a href="resources/">المكتبة: كتيبات وقصص</a><a href="about.html">من نحن</a><a href="contact.html">تواصل معنا</a><a href="privacy.html">الخصوصية</a><a href="terms.html">الشروط</a></div>
    <div><h2 class="fh">تواصل</h2>${waD ? `<a href="https://wa.me/${waD}" rel="noopener" target="_blank">واتساب</a>` : ''}${ct.email ? `<a href="mailto:${esc(ct.email)}" dir="ltr">${esc(ct.email)}</a>` : ''}<a href="${esc(igUrl(ig))}" rel="noopener" target="_blank">إنستغرام</a>${fb ? `<a href="${esc(fb)}" rel="noopener" target="_blank">فيسبوك</a>` : ''}</div>
  </div>
  <div class="wrap fcopy">© آفاق رقمية</div>`;
  return ME;
}

function toast(msg, bad) {
  const t = document.createElement('div');
  t.className = 'toast' + (bad ? ' bad' : '');
  t.setAttribute('role', 'status');
  t.textContent = msg;
  document.body.append(t);
  setTimeout(() => t.remove(), 3500);
}

/* ---------- فحص الفورمات: رسالة واضحة تحت كل حقل، وأول حقل ناقص بياخد الفوكس ---------- */
const EMAIL_OK = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v || '').trim());
const PHONE_OK = v => String(v || '').replace(/[\u0660-\u0669\u06F0-\u06F9]/g, '0').replace(/\D/g, '').length >= 8; // أرقام عربية كمان
const FORM_MSG = {
  name: 'اكتب الاسم لو سمحت.',
  email: 'اكتب إيميل صحيح، مثل name@example.com',
  whatsapp: 'اكتب رقم واتساب صحيح مع رمز الدولة، مثل 9627xxxxxxxx',
  consent: 'لازم توافق على التواصل وسياسة الخصوصية لنكمل.',
  who: 'اختار جواب من القائمة لو سمحت.',
  goal: 'اختار شو أهم شي إلك لو سمحت.',
  spec: 'اختار وضعك من القائمة لو سمحت.',
  interest: 'اختار شو مهتم تتعلّم لو سمحت.',
  age: 'اكتب عمر الطفل لو سمحت.',
};
let ferrN = 0;
function fieldErr(el, msg) {
  const box = el.closest('.field, .check') || el;
  let e = box.nextElementSibling && box.nextElementSibling.classList.contains('ferr') ? box.nextElementSibling : null;
  if (!msg) { el.removeAttribute('aria-invalid'); el.removeAttribute('aria-describedby'); if (e) e.remove(); return; }
  if (!e) { e = document.createElement('p'); e.className = 'ferr'; e.id = 'ferr' + (++ferrN); box.after(e); }
  e.textContent = msg; el.setAttribute('aria-invalid', 'true'); el.setAttribute('aria-describedby', e.id);
}
const formEl = (F, k) => k === 'consent' ? F.querySelector('[name=consent], #consent') : F.elements[k];
// need: أسماء الحقول المطلوبة بالترتيب، مثل ['name', 'email', 'whatsapp', 'consent']
function checkForm(F, need) {
  let first = null;
  need.forEach(k => {
    const el = formEl(F, k); if (!el) return;
    const v = el.type === 'checkbox' ? el.checked : el.value.trim();
    const bad = k === 'email' ? !EMAIL_OK(v) : k === 'whatsapp' ? !PHONE_OK(v) : k === 'name' ? String(v).length < 2 : !v;
    fieldErr(el, bad ? FORM_MSG[k] : '');
    if (bad && !first) first = el;
  });
  if (first) first.focus();
  return !first;
}
// أول ما يصلّح الزائر الحقل، بتختفي رسالته
function liveFix(F) {
  if (F.dataset.live) return; F.dataset.live = '1';
  const fix = e => { const el = e.target; if (el.getAttribute && el.getAttribute('aria-invalid') === 'true') { const k = el.name || (el.id === 'consent' ? 'consent' : ''); const v = el.type === 'checkbox' ? el.checked : el.value.trim(); if (k === 'email' ? EMAIL_OK(v) : k === 'whatsapp' ? PHONE_OK(v) : k === 'name' ? String(v).length >= 2 : !!v) fieldErr(el, ''); } };
  F.addEventListener('input', fix); F.addEventListener('change', fix);
}

/* ---------- أيقونات الأقسام (SVG خطي، بدون إيموجي) ---------- */
const ICON_PATHS = {
  english: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
  kids: '<path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>',
  teens: '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>',
  adults: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  digital: '<path d="M2 3h20"/><path d="M21 3v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V3"/><path d="m7 21 5-5 5 5"/>',
  stories: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
};
const catIcon = (id, n) => `<span class="ico t${(n || 0) % 4}" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICON_PATHS[id] || ICON_PATHS.english}</svg></span>`;


/* مكتبة القصص والكتيبات: القائمة بتنقرأ من شيت Google، وكل ملف بيفتح بعد فورم بيانات بيتعبّى مرة وحدة على الجهاز */
const driveId = u => { const m = String(u || '').match(/\/d\/([\w-]{20,})|[?&]id=([\w-]{20,})/); return m ? (m[1] || m[2]) : ''; };
const okLink = u => /^https:\/\/[^\s"'<>]+$/i.test(u) || /^[a-z0-9][\w\-\/.]*$/i.test(u);
function libItem(o, kind) {
  const link = String(o.link || '').trim(), id = driveId(link), cv = String(o.cover || '').trim(), cid = driveId(cv);
  if (!o.title) return null;
  // قصة مكتوبة بالشيت (صفحات وصور) بتنقرأ بصفحة خاصة فيها
  if (!id && !okLink(link)) return kind === 'story' ? { title: String(o.title), label: String(o.label || ''), description: String(o.description || ''), kind, href: 'stories.html?s=' + encodeURIComponent(String(o.title)), cover: imgUrl(cv) } : null;
  // ملف PDF مرفوع على الموقع نفسه: بيفتح بصفحة جديدة وفي زر تحميل
  if (!id && /^[\w\-\/.]+\.pdf$/i.test(link)) return { title: String(o.title), label: String(o.label || ''), description: String(o.description || ''), kind, read: link, dl: link, cover: imgUrl(cv), embed: false, href: '' };
  return {
    title: String(o.title), label: String(o.label || ''), description: String(o.description || ''), kind,
    read: id ? `https://drive.google.com/file/d/${id}/preview` : link,
    dl: id ? `https://drive.google.com/uc?export=download&id=${id}` : '',
    cover: cid ? `https://drive.google.com/thumbnail?id=${cid}&sz=w800` : (cv && okLink(cv) ? cv : (id ? `https://drive.google.com/thumbnail?id=${id}&sz=w800` : '')),
    embed: !!id || !/^https?:/i.test(link),
    href: kind === 'story' ? 'stories.html?s=' + encodeURIComponent(String(o.title)) : '',
  };
}
const imgUrl = u => { u = String(u || '').trim(); const i = driveId(u); return i ? `https://drive.google.com/thumbnail?id=${i}&sz=w1200` : (u && okLink(u) ? u : ''); };
/* ---------- بوابة الكتيبات والقصص: فورم وحدة، بتنعبّى مرة كل ٣٠ يوم على الجهاز ----------
   كل كتيب بيبعت للشيت: source = booklet-<slug> و interest = كود الكورس (EN-K، EN-A، AI-L، DT-L، MK-L، GEN)،
   عشان داتا كل مسار تضل لحالها (40-tech §٢، 22-crm). الاختصاص والاهتمام بيروحوا كمان بالـ message. */
const WA_TEAM = '962796894302';
const A02_SRC = ''; // فويس A02 (صفحة الشكر بعد الكتيب، ١٥ ث): حط رابط ملف الصوت هون وبيطلع لحاله
const LEAD_DAYS = 30;
const knownLead = () => {
  try {
    const l = JSON.parse(localStorage.getItem('afaq-lead') || 'null');
    if (!(l && l.name && l.email && l.whatsapp)) return null;
    if (!l.t) { l.t = Date.now(); localStorage.setItem('afaq-lead', JSON.stringify(l)); }
    return Date.now() - l.t < LEAD_DAYS * 864e5 ? l : null;
  } catch { return null; }
};
const saveLead = l => { try { localStorage.setItem('afaq-lead', JSON.stringify(l)); } catch { /* بدون تخزين */ } };
const SPECS = ['ولي أمر', 'طالب', 'موظف', 'معلّم أو مدرّب', 'صاحب مشروع', 'بدوّر على شغل', 'غير هيك'];
const INTERESTS = [['EN-K', 'إنجليزي لابني أو بنتي'], ['EN-A', 'إنجليزي إلي'], ['AI-L', 'الذكاء الاصطناعي'], ['DT-L', 'التدريس أونلاين (المعلم الرقمي)'], ['MK-L', 'التسويق والإعلانات'], ['GEN', 'لسا مش متأكد']];
const TRACK_OF = c => ({ EN: 'en', AI: 'ai', DT: 'dt', MK: 'mk' })[String(c || '').slice(0, 2)] || 'gen';
// رقم الواتساب بنفس قواعد صفحات الهبوط: أرقام عربية، 00، صفر بعد مفتاح الدولة، ومفتاح الدولة من المنطقة الزمنية للجهاز إذا ما انكتب
const DIAL_TZ = { 'Asia/Amman': '962', 'Asia/Riyadh': '966', 'Asia/Dubai': '971', 'Asia/Qatar': '974', 'Asia/Bahrain': '973', 'Asia/Muscat': '968', 'Asia/Kuwait': '965',
  'Asia/Damascus': '963', 'Africa/Cairo': '20', 'Asia/Baghdad': '964', 'Asia/Beirut': '961', 'Asia/Gaza': '970', 'Asia/Hebron': '970', 'Asia/Aden': '967',
  'Africa/Tripoli': '218', 'Africa/Tunis': '216', 'Africa/Algiers': '213', 'Africa/Casablanca': '212', 'Africa/Khartoum': '249' };
const DIAL_CODES = [...new Set(Object.values(DIAL_TZ))];
function normWa(raw) {
  let s = String(raw || '').replace(/[\u0660-\u0669]/g, c => String(c.charCodeAt(0) - 0x660)).replace(/[\u06F0-\u06F9]/g, c => String(c.charCodeAt(0) - 0x6F0)).replace(/[^\d+]/g, '');
  if (s.indexOf('00') === 0) s = '+' + s.slice(2);
  const plus = s.charAt(0) === '+';
  let d = s.replace(/\D/g, '');
  if (d.length < 8 || d.length > 16) return { ok: false, err: 'bad' };
  const fix0 = x => { const c = DIAL_CODES.find(k => x.indexOf(k + '0') === 0); return c ? c + x.slice(c.length + 1) : x; };
  let dial = ''; try { dial = DIAL_TZ[Intl.DateTimeFormat().resolvedOptions().timeZone] || ''; } catch { dial = ''; }
  if (plus) { d = fix0(d); return d.length >= 8 && d.length <= 15 ? { ok: true, v: '+' + d } : { ok: false, err: 'bad' }; }
  if (d.charAt(0) === '0') return dial ? { ok: true, v: '+' + dial + d.slice(1) } : { ok: false, err: 'cc' };
  if (d.length >= 11) { d = fix0(d); return d.length <= 15 ? { ok: true, v: '+' + d } : { ok: false, err: 'bad' }; }
  return dial ? { ok: true, v: '+' + dial + d } : { ok: false, err: 'cc' };
}
function libDialogs() {
  if ($('#libGate')) return;
  document.body.insertAdjacentHTML('beforeend', `<dialog id="libGate" aria-labelledby="lgT"><form class="dlg cform" id="lgF" novalidate>
    <button type="button" class="x" data-close>إغلاق ✕</button>
    <h3 id="lgT"></h3><p class="muted" id="lgS"></p>
    <label class="field"><span id="lgN">الاسم</span><input name="name" autocomplete="name" required maxlength="80"></label>
    <label class="field">الإيميل<input name="email" type="email" dir="ltr" inputmode="email" autocomplete="email" placeholder="name@example.com" required maxlength="120"></label>
    <label class="field">رقم الواتساب<input name="whatsapp" type="tel" dir="ltr" inputmode="tel" autocomplete="tel" placeholder="+9627xxxxxxxx" required maxlength="30"></label>
    <label class="field">شو وضعك؟<select name="spec" required><option value="">اختار</option>${SPECS.map(o => `<option>${o}</option>`).join('')}</select></label>
    <label class="field">شو مهتم تتعلّم؟<select name="interest" required><option value="">اختار</option>${INTERESTS.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></label>
    <input name="website" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;inset-inline-start:-9999px;width:1px;height:1px;opacity:0">
    <label class="check"><input type="checkbox" name="consent"><span>أوافق أن تتواصل معي آفاق رقمية على واتساب أو الإيميل. اطّلعت على <a href="privacy.html" target="_blank" rel="noopener">سياسة الخصوصية</a>.</span></label>
    <p class="err hidden" role="alert" id="lgE"></p>
    <button class="btn btn-coral btn-block" type="submit" id="lgB">حمّل الآن</button>
    <p class="muted form-note">بتعبّي بياناتك مرة وحدة، وبتفتح كل الكتيبات والقصص على هالجهاز لمدة شهر.</p>
  </form></dialog>
  <dialog id="libThanks" aria-labelledby="ltT"><div class="dlg">
    <button type="button" class="x" data-close>إغلاق ✕</button>
    <h3 id="ltT">وصلك الملف؟</h3>
    <p class="muted" id="ltS"></p>
    <p>افتحه هلق وجرّب أول صفحة اليوم، ولو خمس دقايق بس. وإذا وقفت عند شي، ابعتلنا على واتساب ومنساعدك.</p>
    <!-- A02: فويس صفحة الشكر (90-videos-voices). بيطلع بس لما A02_SRC فوق يكون فيه رابط -->
    <audio id="a02" preload="none" controls hidden></audio>
    <p class="cta-row"><a class="btn btn-coral" id="ltO" target="_blank" rel="noopener">افتح الكتيب</a><a class="btn btn-wa" id="ltW" target="_blank" rel="noopener">اسألنا على واتساب</a></p>
  </div></dialog>
  <dialog id="libReader" class="reader" aria-labelledby="lrT"><div class="rbar">
    <h3 id="lrT"></h3><div class="ract"><a class="btn btn-line btn-sm hidden" id="lrD" target="_blank" rel="noopener">تحميل PDF</a><button type="button" class="btn btn-line btn-sm" data-close>إغلاق ✕</button></div>
  </div><div class="rbody" id="lrB"></div></dialog>`);
  $$('#libGate [data-close], #libReader [data-close], #libThanks [data-close]').forEach(b => b.addEventListener('click', () => b.closest('dialog').close()));
  $('#libReader').addEventListener('close', () => { $('#lrB').innerHTML = ''; });
  $('#ltW').addEventListener('click', () => { if (window.fbq) fbq('track', 'Contact'); });
  const a = $('#a02'); if (A02_SRC) { a.src = A02_SRC; a.hidden = false; }
}
// مسار القصة أو الكتيب للتحليلات: قوالب المعلّمين = dt، والباقي إنجليزي
const libTrack = it => it.track || (/معلّ?م|first-course|كورس/.test((it.title || '') + ' ' + (it.dl || '') + ' ' + (it.read || '')) ? 'dt' : 'en');
// كود الكورس لكل عنصر: الكتيبات معلّمة؛ القصص حسب المستوى (الكبار = EN-A)
const libCode = it => it.code || (it.kind === 'story' ? (/^الكبار/.test(it.label || '') ? 'EN-A' : 'EN-K') : libTrack(it) === 'dt' ? 'DT-L' : 'EN-K');
const localPdf = it => it.pdf || (it.read && /^[\w\-\/.]+\.pdf$/i.test(it.read) ? '/' + it.read.replace(/^\//, '') : '');
function libRead(it) {
  if (it.href) { location.href = it.href; return; }
  libDialogs();
  $('#lrT').textContent = it.title;
  const d = $('#lrD'); d.classList.toggle('hidden', !it.dl); if (it.dl) d.href = it.dl;
  d.dataset.file = String(it.title || ''); d.dataset.track = libTrack(it);
  if (it.kind !== 'story' && window.afaqTrack) afaqTrack('file_download', { track: libTrack(it), file_name: String(it.title || '').slice(0, 100), method: 'open' });
  $('#lrB').innerHTML = it.embed
    ? `<iframe src="${esc(it.read)}" title="${esc(it.title)}" allow="autoplay" loading="lazy"></iframe>`
    : `<div class="rlink"><p>${it.kind === 'story' ? 'القصة' : 'الكتيب'} بيفتح بصفحة جديدة.</p><a class="btn btn-coral" target="_blank" rel="noopener" href="${esc(it.read)}">افتح الآن</a></div>`;
  $('#libReader').showModal();
}
// إرسال صف للشيت (ما منستنى الرد: الملف لازم يفتح بنفس الضغطة)
function libSend(it, l, extra) {
  const code = libCode(it), sp = INTERESTS.find(([v]) => v === l.interest);
  const src = it.slug ? 'booklet-' + it.slug : it.kind === 'story' ? 'قصة' : 'كتيب';
  api('/leads', { method: 'POST', body: { name: l.name, email: l.email, whatsapp: l.whatsapp, website: l.website || '', interest: code, goal: sp ? sp[1] : '',
    message: [(it.kind === 'story' ? 'قصة: ' : 'كتيب: ') + it.title, 'الكود: ' + code, 'الاختصاص: ' + (l.spec || '-'), 'الاهتمام: ' + (sp ? sp[1] : '-'), extra].filter(Boolean).join(' · '),
    source: src, utm: utmString() } }).catch(() => { /* الملف بيفتح حتى لو الإرسال فشل */ });
  return src;
}
// بعد الفورم أو للزائر المعروف: الملف بيفتح بصفحة جديدة، وبتطلع رسالة شكر فيها زر الملف وواتساب
function bookletDeliver(it, fresh) {
  const pdf = localPdf(it), code = libCode(it), track = TRACK_OF(code);
  const w = window.open(pdf, '_blank'); try { if (w) w.opener = null; } catch { /* تجاهل */ }
  if (window.afaqTrack) afaqTrack('file_download', { track, course: code, source: it.slug ? 'booklet-' + it.slug : 'booklet', file_name: pdf.split('/').pop().slice(0, 100), link_url: pdf, method: fresh ? 'gate' : 'remembered' });
  libDialogs();
  $('#ltS').textContent = `«${it.title}» بيفتح بصفحة جديدة. إذا ما فتح، اضغط «افتح الكتيب».`;
  const o = $('#ltO'); o.href = pdf; o.dataset.file = pdf.split('/').pop(); o.dataset.track = track;
  $('#ltW').href = 'https://wa.me/' + WA_TEAM + '?text=' + encodeURIComponent(it.wa || `أهلاً آفاق رقمية، حمّلت «${it.title}» وعندي سؤال.`);
  $('#libThanks').showModal();
}
function libOpen(it) {
  const pdf = localPdf(it), known = knownLead();
  if (known) {
    // زائر معروف: ما منسأل مرة تانية. أول مرة بكورس جديد منسجّل صف للكورس هاد بس (بدون بكسل Lead)
    const code = libCode(it), codes = known.codes || [];
    if (it.slug && !codes.includes(code)) { libSend(it, known, 'بيانات محفوظة على الجهاز'); known.codes = codes.concat(code); saveLead(known); }
    return pdf ? bookletDeliver(it, false) : libRead(it);
  }
  libDialogs();
  const g = $('#libGate'), F = $('#lgF'), story = it.kind === 'story';
  $('#lgT').textContent = it.title;
  $('#lgS').textContent = story ? 'عبّي بياناتك مرة وحدة وبتفتح القصة معك فوراً.' : 'عبّي بياناتك مرة وحدة وبيفتح الكتيب معك فوراً.';
  $('#lgN').textContent = story && !/^الكبار/.test(it.label || '') ? 'اسم ولي الأمر' : 'الاسم';
  $('#lgB').textContent = story ? 'افتح القصة' : 'حمّل الآن';
  F.elements.interest.value = libCode(it);
  $('#lgE').classList.add('hidden'); liveFix(F);
  F.onsubmit = e => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(F));
    if (!checkForm(F, ['name', 'email', 'whatsapp', 'spec', 'interest', 'consent'])) return;
    const ph = normWa(f.whatsapp);
    if (!ph.ok) { const el = F.elements.whatsapp; fieldErr(el, ph.err === 'cc' ? 'اكتب الرقم مع مفتاح الدولة، مثل \u2066+962…\u2069' : FORM_MSG.whatsapp); el.focus(); return; }
    const code = libCode(it), track = TRACK_OF(code);
    const l = { name: f.name.trim(), email: f.email.trim().toLowerCase(), whatsapp: ph.v, spec: f.spec, interest: f.interest, website: f.website, t: Date.now(), codes: [code] };
    const src = libSend(it, l);
    delete l.website; saveLead(l);
    if (window.fbq) fbq('track', 'Lead', { content_name: code, content_category: track.toUpperCase(), content_ids: [code], course_title: String(it.title || '').slice(0, 80) });
    if (window.afaqTrack) afaqTrack('generate_lead', { track, course: code, source: src });
    g.close();
    if (pdf) bookletDeliver(it, true); else libRead(it);
  };
  g.showModal();
}
// أي زر أو رابط عليه data-booklet (المكتبة، صفحة الكتيب، المسارات، الرئيسية) بيفتح نفس البوابة
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-booklet]');
  if (!b) return;
  e.preventDefault();
  const d = b.dataset;
  libOpen({ kind: 'booklet', slug: d.booklet, title: d.title || '', code: d.code || 'GEN', track: TRACK_OF(d.code), pdf: d.pdf, wa: d.wa || '' });
});
async function libLoad({ tab, kind, grid, count, builtins = [], rows, coverFor, tools }) {
  if (!rows) { try { rows = ((await api('/library?tab=' + tab)).items) || []; } catch { rows = []; } }
  const all = rows.map(o => libItem(o, kind)).filter(Boolean).concat(builtins.map(o => libItem(o, kind)).filter(Boolean));
  if (coverFor) all.forEach(it => { if (!it.cover) it.cover = coverFor(it.title); });
  if (tools && all.length > 3) {
    const T = $(tools), labels = [...new Set(all.map(i => i.label).filter(Boolean))];
    T.innerHTML = `${labels.length > 1 ? `<label class="ltool">المستوى أو العمر<select id="lvl"><option value="">الكل</option>${labels.map(l => `<option>${esc(l)}</option>`).join('')}</select></label>` : ''}<label class="ltool grow">دوّر على ${kind === 'story' ? 'قصة' : 'كتيب'}<input id="q" type="search" placeholder="اكتب اسم أو موضوع"></label>`;
    T.classList.remove('hidden');
    const run = () => { const q = ($('#q').value || '').trim().toLowerCase(), l = $('#lvl') ? $('#lvl').value : ''; draw(all.filter(i => (!l || i.label === l) && (!q || (i.title + ' ' + i.description + ' ' + i.label).toLowerCase().includes(q)))); };
    $('#q').addEventListener('input', run); if ($('#lvl')) $('#lvl').addEventListener('change', run);
  }
  draw(all);
  function draw(items) {
  const G = $(grid), word = kind === 'story' ? ['قصة', 'قصص'] : ['كتيب', 'كتيبات'];
  if (count) $(count).textContent = items.length && items.length < all.length ? `النتائج: ${AR(items.length)} ${items.length === 1 ? word[0] : items.length <= 10 ? word[1] : word[0]} من ${AR(all.length)}.` : items.length ? `حالياً في ${items.length === 1 ? word[0] + (kind === 'story' ? ' وحدة' : ' واحد') : items.length === 2 ? (kind === 'story' ? 'قصتين' : 'كتيبين') : AR(items.length) + ' ' + (items.length <= 10 ? word[1] : word[0])}، وبنضيف باستمرار.` : '';
  G.innerHTML = items.length ? items.map((s, i) => `<article class="scard">
    <div class="scover${s.cover ? '' : ' noimg'}"><span>${esc(s.label || (kind === 'story' ? 'قصة مصورة' : 'كتيب'))}</span>${s.cover ? `<img src="${esc(s.cover)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}</div>
    <div class="sbody">${s.label ? `<p class="muted">${esc(s.label)}</p>` : ''}<h3>${esc(s.title)}</h3>${s.description ? `<p>${esc(s.description)}</p>` : ''}
      <button type="button" class="btn btn-coral btn-block" data-i="${i}">${kind === 'story' ? 'اقرأ القصة' : 'افتح الكتيب'}</button></div></article>`).join('')
    : all.length ? `<div class="empty"><h3>ما لقينا ${kind === 'story' ? 'قصة' : 'كتيب'} بهالبحث</h3><p>جرّب كلمة ثانية أو اختار الكل.</p></div>`
    : `<div class="empty"><h3>${kind === 'story' ? 'القصص الأولى قريباً' : 'الكتيبات قريباً'}</h3><p>${kind === 'story' ? 'تابعنا على إنستغرام، وبنعلن أول ما تنزل.' : 'لحد ما تنزل، اقرأ قصصنا المصورة أو اختبر مستواك.'}</p>${kind === 'story' ? '' : '<p class="cta-row" style="justify-content:center"><a class="btn btn-coral" href="stories.html">القصص المصورة</a><a class="btn btn-line" href="level-test.html">اختبر مستواك</a></p>'}</div>`;
  $$('[data-i]', G).forEach(b => b.addEventListener('click', () => libOpen(items[+b.dataset.i])));
  }
  return all;
}


/* عرض القصة: كل صفحة صورة ونص، مع مشغّل صوت يعلّم الكلمة وهي تنقرأ */
const storySlug = t => String(t || '').trim().toLowerCase();
function parseWords(w) {
  const m = {};
  String(w || '').split(/[;\n؛]+/).forEach(p => { const x = p.split(/\s*[=:]\s*|\s+-\s+/); if (x.length >= 2 && x[0].trim()) m[x[0].trim().toLowerCase()] = x.slice(1).join(' ').trim(); });
  return m;
}
// كل كلمة زر، ومعها مكانها بالنص عشان نعلّمها وقت القراءة
function storyText(t, words) {
  let out = '', pos = 0;
  String(t).split(/(\s+)/).forEach(tok => {
    const at = pos; pos += tok.length;
    if (!tok || /^\s+$/.test(tok)) { out += tok; return; }
    const m = tok.match(/[A-Za-z][A-Za-z'’]*/);
    if (!m) { out += esc(tok); return; }
    const core = m[0], k = core.toLowerCase().replace(/’/g, "'"), mean = words[k] || words[k.replace(/'s$/, '')];
    out += esc(tok.slice(0, m.index)) + `<button type="button" class="w${mean ? ' kw' : ''}" data-c="${at + m.index}" data-w="${esc(core)}"${mean ? ` data-m="${esc(mean)}"` : ''}>${esc(core)}</button>` + esc(tok.slice(m.index + core.length));
  });
  return out;
}
const trCache = (() => { try { return JSON.parse(localStorage.getItem('afaq-tr') || '{}'); } catch { return {}; } })();
async function meaning(w) {
  const k = String(w).toLowerCase();
  if (trCache[k]) return trCache[k];
  let ar = '';
  try { ar = ((await api('/tr?w=' + encodeURIComponent(k))).ar || '').trim(); } catch { ar = ''; }
  if (ar && ar.toLowerCase() !== k) { trCache[k] = ar; try { localStorage.setItem('afaq-tr', JSON.stringify(trCache)); } catch { /* ممتلئ */ } }
  return ar && ar.toLowerCase() !== k ? ar : '';
}
const canSpeak = () => 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
const enVoice = () => { const v = speechSynthesis.getVoices(); return v.find(x => /^en[-_]US/i.test(x.lang) && /google|natural|samantha|aria|jenny/i.test(x.name)) || v.find(x => /^en[-_](US|GB)/i.test(x.lang)) || null; };
if (canSpeak()) { speechSynthesis.getVoices(); speechSynthesis.onvoiceschanged = () => {}; }
function utter(text, rate) {
  const u = new SpeechSynthesisUtterance(text); u.lang = 'en-US'; u.rate = rate; const v = enVoice(); if (v) u.voice = v; return u;
}
async function showStory(sel, { root, after }) {
  const R = $(root);
  let stories = [], pages = [];
  try { [stories, pages] = await Promise.all([api('/library?tab=stories').then(j => j.items || []), api('/library?tab=pages').then(j => j.items || [])]); } catch { /* فاضي */ }
  const st = stories.find(x => storySlug(x.title) === storySlug(sel));
  if (!st) { R.innerHTML = `<div class="wrap empty"><h3>ما لقينا هالقصة</h3><p><a class="btn btn-coral" href="stories.html">شوف كل القصص</a></p></div>`; return; }
  document.title = st.title + ' | قصص آفاق رقمية';
  const ps = pages.filter(p => storySlug(p.story) === storySlug(st.title) && String(p.text || '').trim()).sort((a, b) => (+a.page || 0) - (+b.page || 0));
  const words = parseWords(st.words), wl = Object.keys(words);
  const it = libItem(st, 'story');
  if (!knownLead()) {
    R.innerHTML = `<div class="wrap story-lock">${it && it.cover ? `<img class="scov-lock" src="${esc(it.cover)}" alt="" width="1200" height="900">` : ''}<h1>${esc(st.title)}</h1>${st.label ? `<p class="muted">${esc(st.label)}</p>` : ''}<p>عبّي بياناتك مرة وحدة وبتفتح القصة معك فوراً.</p><button type="button" class="btn btn-coral" id="unlock">اقرأ القصة</button></div>`;
    $('#unlock').addEventListener('click', () => libOpen(it)); libOpen(it); return;
  }
  const hasTr = ps.some(p => String(p.translation || '').trim()), voice = canSpeak() && ps.length;
  R.innerHTML = `<div class="wrap story">
    <div class="story-hero"><div><h1 dir="ltr">${esc(st.title)}</h1><p class="chips">${st.label ? `<span>${esc(st.label)}</span>` : ''}${ps.length ? `<span>${AR(ps.length)} ${ps.length >= 3 && ps.length <= 10 ? 'صفحات' : 'صفحة'}</span>` : ''}</p></div>
      <div class="story-tools">${voice ? '<button type="button" class="btn btn-coral" id="playAll">🎧 استمع للقصة كاملة</button>' : ''}
        <p class="note">اضغط على أي كلمة لتسمع لفظها وتشوف معناها بالعربي.</p>
        ${hasTr ? '<label class="trsw"><input type="checkbox" id="trOn"> اعرض الترجمة تحت كل صفحة</label>' : ''}</div></div>
    ${it && it.cover && !ps.some(p => imgUrl(p.image)) ? `<div class="spic scov-top"><img src="${esc(it.cover)}" alt="${esc('صورة قصة ' + st.title)}" width="1200" height="900"></div>` : ''}
    ${wl.length ? `<details class="kvocab"><summary><b>${AR(wl.length)}</b> كلمات مهمة بالقصة</summary><ul>${wl.map(w => `<li><button type="button" class="w kw" data-w="${esc(w)}" data-m="${esc(words[w])}" dir="ltr">${esc(w)}</button><span>${esc(words[w])}</span></li>`).join('')}</ul></details>` : ''}
    ${ps.length ? ps.map((p, i) => `<article class="spage" id="p${i}">
      <div class="stxt"><span class="pn">${AR(String(i + 1).padStart(2, '0'))}</span><p class="en" dir="ltr" lang="en">${storyText(p.text, words)}</p>${String(p.translation || '').trim() ? `<p class="tr hidden">${esc(p.translation)}</p>` : ''}${voice ? `<button type="button" class="btn btn-line btn-sm pplay" data-p="${i}">🔊 استمع لهالصفحة</button>` : ''}</div>
      ${imgUrl(p.image) ? `<div class="spic"><img src="${esc(imgUrl(p.image))}" alt="${esc('صورة من القصة، صفحة ' + AR(i + 1))}" loading="${i ? 'lazy' : 'eager'}" referrerpolicy="no-referrer" onerror="this.parentNode.remove()"></div>` : ''}</article>`).join('')
      : (it && it.read ? `<p><button type="button" class="btn btn-coral" id="openPdf">افتح القصة</button></p>` : '<p class="muted">صفحات القصة قريباً.</p>')}
    <div class="story-end"><a class="btn btn-line" href="stories.html">قصص ثانية</a>${it && it.dl ? `<a class="btn btn-line" href="${esc(it.dl)}" target="_blank" rel="noopener">تحميل PDF</a>` : ''}</div>
    ${typeof after === 'function' ? after(st) : (after || '')}
  </div><div class="wpop hidden" id="wpop" role="status"></div>
  ${voice ? `<div class="splayer hidden" id="player" dir="rtl">
    <div class="spbar"><i id="pfill"></i></div>
    <div class="sprow">
      <button type="button" class="pbtn" id="pClose" aria-label="إغلاق">✕</button>
      <button type="button" class="pbtn" id="pRate" aria-label="السرعة">١×</button>
      <button type="button" class="pbtn" id="pPrev" aria-label="الصفحة السابقة">⏮</button>
      <button type="button" class="pbtn pmain" id="pPlay" aria-label="تشغيل">▶</button>
      <button type="button" class="pbtn" id="pNext" aria-label="الصفحة التالية">⏭</button>
      <div class="pnow"><small>يتم التشغيل 🎧</small><b dir="ltr">${esc(st.title)}</b><span id="pPos"></span></div>
    </div></div>` : ''}`;
  if ($('#openPdf')) $('#openPdf').addEventListener('click', () => { const x = Object.assign({}, it); delete x.href; libRead(x); });
  if ($('#trOn')) $('#trOn').addEventListener('change', e => $$('.tr', R).forEach(t => t.classList.toggle('hidden', !e.target.checked)));
  const pop = $('#wpop'); let popT;
  // المعنى بيطلع جنب الكلمة: من قائمة الكلمات المهمة إن وجدت، وإلا ترجمة تلقائية
  const place = b => { const r = b.getBoundingClientRect(), w = pop.offsetWidth; pop.style.left = Math.min(innerWidth - w - 8, Math.max(8, r.left + r.width / 2 - w / 2)) + 'px'; pop.style.top = (r.bottom + 8 + pop.offsetHeight > innerHeight - 10 ? r.top - pop.offsetHeight - 8 : r.bottom + 8) + 'px'; };
  const fill = (b, m) => { pop.innerHTML = `<b dir="ltr">${esc(b.dataset.w)}</b><span>${m ? esc(m) : '…'}</span>`; pop.classList.remove('hidden'); place(b); };
  const showMean = async b => {
    clearTimeout(popT); fill(b, b.dataset.m);
    if (!b.dataset.m) { const m = await meaning(b.dataset.w); if (pop.dataset.for !== b.dataset.c + b.dataset.w) return; if (m) fill(b, m); else pop.querySelector('span').textContent = 'المعنى مش متوفر هلأ'; }
    popT = setTimeout(() => pop.classList.add('hidden'), 4500);
  };
  const tap = b => { pop.dataset.for = b.dataset.c + b.dataset.w; showMean(b); };
  addEventListener('scroll', () => pop.classList.add('hidden'), { passive: true });
  if (!voice) { R.addEventListener('click', e => { const b = e.target.closest('.w'); if (b) tap(b); }); return; }

  // المشغّل
  const RATES = [.75, 1, 1.25], base = .9;
  const P = { i: 0, playing: false, all: false, r: 1, timer: null, gotB: false, run: 0 };
  const btns = i => $$('#p' + i + ' .en .w', R);
  const clearHl = () => $$('.w.say', R).forEach(x => x.classList.remove('say'));
  const hlAt = (i, c) => { const bs = btns(i); let hit = null; for (const b of bs) { if (+b.dataset.c <= c) hit = b; else break; } clearHl(); if (hit) hit.classList.add('say'); };
  const ui = () => {
    $('#player').classList.remove('hidden'); document.body.classList.add('has-player');
    $('#pPlay').textContent = P.playing ? '❚❚' : '▶'; $('#pPlay').setAttribute('aria-label', P.playing ? 'إيقاف مؤقت' : 'تشغيل');
    $('#pPos').textContent = `صفحة ${AR(P.i + 1)} من ${AR(ps.length)}`;
    $('#pfill').style.width = ((P.i + (P.playing ? .5 : 0)) / ps.length * 100) + '%';
    $$('.spage', R).forEach((el, j) => el.classList.toggle('on', P.playing && j === P.i));
  };
  const stop = () => { P.run++; clearInterval(P.timer); speechSynthesis.cancel(); P.playing = false; clearHl(); ui(); };
  function playPage(i, all) {
    P.run++; const run = P.run; clearInterval(P.timer); speechSynthesis.cancel(); clearHl();
    P.i = i; P.all = all; P.playing = true; P.gotB = false; ui();
    $('#p' + i).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
    const text = ps[i].text, u = utter(text, base * RATES[P.r]);
    u.onboundary = e => { if (run !== P.run || (e.name && e.name !== 'word')) return; P.gotB = true; clearInterval(P.timer); hlAt(i, e.charIndex); };
    u.onstart = () => {
      // بعض المتصفحات ما بتبعث مكان الكلمة، فبنمشي على الكلمات بتقدير الوقت
      setTimeout(() => {
        if (run !== P.run || P.gotB) return;
        const bs = btns(i); let k = 0, left = 0;
        P.timer = setInterval(() => { if (run !== P.run) return clearInterval(P.timer); if (left-- > 0) return; if (k >= bs.length) return clearInterval(P.timer); clearHl(); bs[k].classList.add('say'); left = Math.max(2, Math.round((bs[k].dataset.w.length + 2) * .75 / RATES[P.r])); k++; }, 50);
      }, 350);
    };
    u.onend = () => { if (run !== P.run) return; clearInterval(P.timer); clearHl(); if (P.all && i + 1 < ps.length) playPage(i + 1, true); else { P.playing = false; if (P.all) P.i = 0; ui(); } };
    u.onerror = u.onend;
    speechSynthesis.speak(u);
  }
  $('#playAll').addEventListener('click', () => playPage(0, true));
  $$('.pplay', R).forEach(b => b.addEventListener('click', () => playPage(+b.dataset.p, false)));
  $('#pPlay').addEventListener('click', () => P.playing ? stop() : playPage(P.i, true));
  $('#pPrev').addEventListener('click', () => playPage(Math.max(0, P.i - 1), true));
  $('#pNext').addEventListener('click', () => { if (P.i + 1 < ps.length) playPage(P.i + 1, true); });
  $('#pRate').addEventListener('click', () => { P.r = (P.r + 1) % RATES.length; $('#pRate').textContent = ['٠٫٧٥×', '١×', '١٫٢٥×'][P.r]; if (P.playing) playPage(P.i, P.all); });
  $('#pClose').addEventListener('click', () => { stop(); $('#player').classList.add('hidden'); document.body.classList.remove('has-player'); });
  R.addEventListener('click', e => {
    const b = e.target.closest('.w'); if (!b) return;
    if (P.playing) stop();
    clearHl(); b.classList.add('say'); const u = utter(b.dataset.w, base * RATES[P.r]); u.onend = () => b.classList.remove('say'); speechSynthesis.cancel(); speechSynthesis.speak(u);
    tap(b);
  });
  addEventListener('pagehide', () => speechSynthesis.cancel());
  if (window.fbq) fbq('track', 'ViewContent', { content_name: st.title, content_category: 'story' });
}

/* السعر بعملة بلد الزائر (تقريبي) */
(function () { var s = document.createElement('script'); s.src = '/geo-price.js?v=20261224a'; s.async = true; document.head.appendChild(s); })();
