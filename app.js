// أدوات مشتركة لكل الصفحات
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const AR = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const usd = n => AR(n) + '$';

/* بكسل ميتا: بيشتغل بس إذا انحط رقمه من الإدارة */
function loadPixel(site) {
  if (!site || !site.pixel || window.fbq) return;
  !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); }; if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = []; t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s); }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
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
const safeNext = n => (n && /^[a-z0-9\-_.]+\.html(\?[^\s#]*)?$/i.test(n) ? n : 'dashboard.html');

const NAV = [
  ['index.html', 'الرئيسية'], ['courses.html', 'البرامج'], ['level-test.html', 'اختبر مستواك'], ['blog', 'المقالات'],
  ['about.html', 'من نحن'], ['contact.html', 'تواصل معنا'],
];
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
const courseHref = c => (c.subscription || c.category === 'stories') ? 'stories.html' : (c.kind === 'live' ? 'program.html' : 'course.html') + '?c=' + encodeURIComponent(c.slug);
const catHref = c => c.id === 'stories' ? 'stories.html' : 'courses.html?cat=' + encodeURIComponent(c.id);
const priceText = c => c.free ? 'مجاناً' : (c.price > 0 ? usd(c.price) + (c.subscription ? ' / شهرياً' : '') : 'السعر عند الاستشارة');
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
  const here = location.pathname.startsWith('/blog') ? 'blog' : (location.pathname.split('/').pop() || 'index.html');

  if (!document.querySelector('link[rel=icon]')) { const l = document.createElement('link'); l.rel = 'icon'; l.type = 'image/png'; l.href = 'favicon.png'; document.head.append(l); }
  const mega = () => {
    const tops = CATS.filter(c => !c.parent);
    if (!tops.length) return '';
    return `<div class="mega" role="group" aria-label="كل البرامج">${tops.map(t => {
      const subs = CATS.filter(c => c.parent === t.id);
      return `<div class="mcol"><a class="mt" href="courses.html?cat=${esc(t.id)}">${esc(t.title)}</a>${subs.map(k => `<a href="courses.html?cat=${esc(k.id)}">${esc(k.title)}${k.courses ? '' : ' <em>قريباً</em>'}</a>`).join('')}</div>`;
    }).join('')}<a class="mall" href="courses.html">كل البرامج</a></div>`;
  };
  const navItem = ([h, t]) => h === 'courses.html'
    ? `<div class="has-mega"><a href="${h}" ${h === here ? 'aria-current="page"' : ''}>${t}</a>${mega()}</div>`
    : `<a href="${h}" ${h === here ? 'aria-current="page"' : ''}>${t}</a>`;
  const mn0 = $('main'); if (mn0 && !$('.skip')) { if (!mn0.id) mn0.id = 'content'; mn0.setAttribute('tabindex', '-1'); const sk = document.createElement('a'); sk.className = 'skip'; sk.href = '#' + mn0.id; sk.textContent = 'تخطّي إلى المحتوى'; document.body.prepend(sk); }
  let top = $('header.top');
  if (!top) { top = document.createElement('header'); top.className = 'top'; document.body.prepend(top); }
  top.innerHTML = `<div class="wrap nav">
    <a href="index.html" class="brand"><img src="logo.png" alt="" width="44" height="44">آفاق رقمية</a>
    <nav class="menu" id="menu" aria-label="التنقل الرئيسي">
      ${NAV.map(navItem).join('')}
      ${ME && ME.role === 'admin' ? '<a class="only-m" href="admin.html">الإدارة</a>' : ''}
      ${ME ? '<a class="only-m" href="#" id="logout2">خروج</a>' : ''}
      <a class="btn btn-coral only-m" href="assessment.html">احجز تقييم مجاني</a>
    </nav>
    <span class="auth" id="auth-slot">${ME
      ? `${ME.role === 'admin' ? '<a href="admin.html" class="btn btn-line btn-sm hide-m">الإدارة</a>' : ''}
         <a href="dashboard.html" class="btn btn-line btn-sm">برامجي</a>
         <button class="btn btn-line btn-sm hide-m" id="logout" type="button">خروج</button>`
      : ''}</span>
    <button class="burger" id="burger" type="button" aria-label="القائمة" aria-expanded="false" aria-controls="menu"><i></i><i></i><i></i></button>
  </div>`;
  const menu = $('#menu'), burger = $('#burger');
  const closeMenu = () => { menu.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); };
  burger.onclick = () => { const o = menu.classList.toggle('open'); burger.setAttribute('aria-expanded', o); };
  menu.addEventListener('click', e => { if (e.target.closest('a')) closeMenu(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });
  document.addEventListener('click', e => { if (!e.target.closest('.top')) closeMenu(); });
  window.addEventListener('scroll', () => { if (menu.classList.contains('open')) closeMenu(); }, { passive: true });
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
  }
  $('#foot').innerHTML = `<div class="wrap fgrid">
    <div><a href="index.html" class="brand"><img src="logo.png" alt="" width="44" height="44">آفاق رقمية</a>
      <p class="fabout">آفاق رقمية: برامج إنجليزي مباشرة بمجموعات صغيرة للأطفال والكبار.</p></div>
    <div><h2 class="fh">الموقع</h2>${NAV.map(([h, t]) => `<a href="${h}">${t}</a>`).join('')}</div>
    <div><h2 class="fh">معلومات</h2><a href="assessment.html">احجز تقييم مستوى مجاني</a><a href="stories.html">قصص الأطفال المصورة</a><a href="resources">كتيبات مجانية</a><a href="privacy.html">الخصوصية</a><a href="terms.html">الشروط والاسترجاع</a></div>
    <div><h2 class="fh">تواصل</h2>${waD ? `<a href="https://wa.me/${waD}" rel="noopener" target="_blank">واتساب</a>` : ''}${ct.email ? `<a href="mailto:${esc(ct.email)}" dir="ltr">${esc(ct.email)}</a>` : ''}<a href="${esc(igUrl(ig))}" rel="noopener" target="_blank" dir="ltr">${esc(ig)}</a>${fb ? `<a href="${esc(fb)}" rel="noopener" target="_blank">فيسبوك</a>` : ''}</div>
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


/* مكتبة مجانية (قصص وكتيبات): القائمة بتنقرأ من شيت Google، وكل ملف بيفتح بعد فورم بيانات بيتعبّى مرة وحدة على الجهاز */
const driveId = u => { const m = String(u || '').match(/\/d\/([\w-]{20,})|[?&]id=([\w-]{20,})/); return m ? (m[1] || m[2]) : ''; };
const okLink = u => /^https:\/\/[^\s"'<>]+$/i.test(u) || /^[a-z0-9][\w\-\/.]*$/i.test(u);
function libItem(o, kind) {
  const link = String(o.link || '').trim(), id = driveId(link), cv = String(o.cover || '').trim(), cid = driveId(cv);
  if (!o.title || (!id && !okLink(link))) return null;
  return {
    title: String(o.title), label: String(o.label || ''), description: String(o.description || ''), kind,
    read: id ? `https://drive.google.com/file/d/${id}/preview` : link,
    dl: id ? `https://drive.google.com/uc?export=download&id=${id}` : '',
    cover: cid ? `https://drive.google.com/thumbnail?id=${cid}&sz=w800` : (cv && okLink(cv) ? cv : (id ? `https://drive.google.com/thumbnail?id=${id}&sz=w800` : '')),
    embed: !!id || !/^https?:/i.test(link),
  };
}
const knownLead = () => { try { const l = JSON.parse(localStorage.getItem('afaq-lead') || 'null'); return l && l.name && l.email && l.whatsapp ? l : null; } catch { return null; } };
function libDialogs() {
  if ($('#libGate')) return;
  document.body.insertAdjacentHTML('beforeend', `<dialog id="libGate" aria-labelledby="lgT"><form class="dlg cform" id="lgF" novalidate>
    <button type="button" class="x" data-close>إغلاق ✕</button>
    <h3 id="lgT"></h3><p class="muted" id="lgS"></p>
    <label class="field"><span id="lgN">الاسم</span><input name="name" autocomplete="name" required maxlength="80"></label>
    <label class="field">البريد الإلكتروني<input name="email" type="email" dir="ltr" inputmode="email" autocomplete="email" placeholder="name@example.com" required maxlength="120"></label>
    <label class="field">رقم الواتساب (مع رمز الدولة)<input name="whatsapp" type="tel" dir="ltr" inputmode="tel" autocomplete="tel" placeholder="9627xxxxxxxx" required maxlength="30"></label>
    <input name="website" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;inset-inline-start:-9999px;width:1px;height:1px;opacity:0">
    <label class="check" style="display:flex;gap:10px;align-items:flex-start;font-weight:600"><input type="checkbox" name="consent" style="width:22px;height:22px;flex:none;margin-top:4px"><span>أوافق أن تتواصل معي آفاق رقمية على واتساب أو الإيميل. اطّلعت على <a href="privacy.html" target="_blank" rel="noopener" style="text-decoration:underline">سياسة الخصوصية</a>.</span></label>
    <p class="err hidden" role="alert" id="lgE"></p>
    <button class="btn btn-coral btn-block" type="submit" id="lgB">افتح مجاناً</button>
    <p class="muted" style="text-align:center;font-size:15px">بتعبّي بياناتك مرة وحدة، وبعدها بتفتح كل القصص والكتيبات على هالجهاز.</p>
  </form></dialog>
  <dialog id="libReader" class="reader" aria-labelledby="lrT"><div class="rbar">
    <h3 id="lrT"></h3><div class="ract"><a class="btn btn-line btn-sm hidden" id="lrD" target="_blank" rel="noopener">تحميل PDF</a><button type="button" class="btn btn-line btn-sm" data-close>إغلاق ✕</button></div>
  </div><div class="rbody" id="lrB"></div></dialog>`);
  $$('#libGate [data-close], #libReader [data-close]').forEach(b => b.addEventListener('click', () => b.closest('dialog').close()));
  $('#libReader').addEventListener('close', () => { $('#lrB').innerHTML = ''; });
}
function libRead(it) {
  libDialogs();
  $('#lrT').textContent = it.title;
  const d = $('#lrD'); d.classList.toggle('hidden', !it.dl); if (it.dl) d.href = it.dl;
  $('#lrB').innerHTML = it.embed
    ? `<iframe src="${esc(it.read)}" title="${esc(it.title)}" allow="autoplay" loading="lazy"></iframe>`
    : `<div class="rlink"><p>${it.kind === 'story' ? 'القصة' : 'الكتيب'} بيفتح بصفحة جديدة.</p><a class="btn btn-coral" target="_blank" rel="noopener" href="${esc(it.read)}">افتح الآن</a></div>`;
  $('#libReader').showModal();
}
function libOpen(it) {
  if (knownLead()) return libRead(it);
  libDialogs();
  const g = $('#libGate'), F = $('#lgF'), story = it.kind === 'story';
  $('#lgT').textContent = it.title;
  $('#lgS').textContent = story ? 'القصة مجانية. عبّي بياناتك وبتفتح معك فوراً.' : 'الكتيب مجاني. عبّي بياناتك وبيفتح معك فوراً.';
  $('#lgN').textContent = story ? 'اسم ولي الأمر' : 'الاسم';
  $('#lgE').classList.add('hidden');
  F.onsubmit = async e => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(F)), err = $('#lgE'), B = $('#lgB');
    const bad = !f.name.trim() ? 'اكتب الاسم لو سمحت.' : !/^\S+@\S+\.\S+$/.test(f.email.trim()) ? 'اكتب إيميل صحيح لو سمحت.'
      : String(f.whatsapp).replace(/\D/g, '').length < 8 ? 'اكتب رقم واتساب صحيح مع رمز الدولة.' : !f.consent ? 'لازم توافق على التواصل وسياسة الخصوصية لتكمل.' : '';
    if (bad) { err.textContent = bad; err.classList.remove('hidden'); return; }
    B.disabled = true; B.textContent = 'لحظة…';
    try {
      await api('/leads', { method: 'POST', body: { name: f.name.trim(), email: f.email.trim(), whatsapp: f.whatsapp.trim(), website: f.website, interest: it.title, source: story ? 'قصة' : 'كتيب', utm: utmString() } });
      try { localStorage.setItem('afaq-lead', JSON.stringify({ name: f.name.trim(), email: f.email.trim(), whatsapp: f.whatsapp.trim() })); } catch { /* تجاهل */ }
      if (window.fbq) fbq('track', 'Lead', { content_name: it.title, content_category: story ? 'story' : 'booklet' });
      g.close(); libRead(it);
    } catch (x) { err.textContent = x.message; err.classList.remove('hidden'); }
    finally { B.disabled = false; B.textContent = 'افتح مجاناً'; }
  };
  g.showModal();
}
async function libLoad({ tab, kind, grid, count, builtins = [] }) {
  let rows = [];
  try { rows = ((await api('/library?tab=' + tab)).items) || []; } catch { rows = []; }
  const items = rows.map(o => libItem(o, kind)).filter(Boolean).concat(builtins.map(o => libItem(o, kind)).filter(Boolean));
  const G = $(grid), word = kind === 'story' ? ['قصة', 'قصص'] : ['كتيب', 'كتيبات'];
  if (count) $(count).textContent = items.length ? `${AR(items.length)} ${items.length >= 3 && items.length <= 10 ? word[1] : word[0]} مجانية حالياً، وبنضيف باستمرار.` : '';
  G.innerHTML = items.length ? items.map((s, i) => `<article class="scard">
    <div class="scover"><span>${esc(s.title)}</span>${s.cover ? `<img src="${esc(s.cover)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}</div>
    <div class="sbody">${s.label ? `<p class="muted">${esc(s.label)}</p>` : ''}<h3>${esc(s.title)}</h3>${s.description ? `<p>${esc(s.description)}</p>` : ''}
      <button type="button" class="btn btn-coral btn-block" data-i="${i}">${kind === 'story' ? 'اقرأ القصة مجاناً' : 'افتح الكتيب مجاناً'}</button></div></article>`).join('')
    : `<div class="empty"><h3>${kind === 'story' ? 'القصص الأولى قريباً' : 'الكتيبات قريباً'}</h3><p>تابعنا على إنستغرام، وبنعلن أول ما تنزل.</p></div>`;
  $$('[data-i]', G).forEach(b => b.addEventListener('click', () => libOpen(items[+b.dataset.i])));
}
