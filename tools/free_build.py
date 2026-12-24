#!/usr/bin/env python3
"""Library build for afaqskills.com: the booklets hub and one page per booklet.

    python3 tools/free_build.py && python3 tools/seo_build.py

Writes (data in tools/booklets.py):
  - resources/index.html          the library hub (whole file; <head> SEO is seo_build's)
  - free/<slug>/index.html        one indexable page per booklet (whole file)
  - blocks between <!-- free:NAME:start --> and <!-- free:NAME:end --> in
    english/ ai/ teacher/ marketing/ (a card for the track's booklet) and the
    home page (library strip below the tracks).
Every download button carries data-booklet/... and opens the one gate in app.js.
"""
import html
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from booklets import BOOKLETS, LEGACY, STORY_BOOK_OF_LEGACY, TRACK_NAMES  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AR = str.maketrans('0123456789', '٠١٢٣٤٥٦٧٨٩')
BY = {b['slug']: b for b in BOOKLETS}


def e(s):
    return html.escape(str(s), quote=True)


def ver(name):
    """Current ?v= of a shared asset, read from the home page (so every page asks for the same file)."""
    s = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()
    return re.search(re.escape(name) + r'\?v=([\w]+)', s).group(1)


def dl_attrs(slug, title, code, pdf, wa=''):
    a = f'data-booklet="{e(slug)}" data-title="{e(title)}" data-code="{e(code)}" data-pdf="{e(pdf)}"'
    return a + (f' data-wa="{e(wa)}"' if wa else '')


def dl_button(b, cls='btn btn-coral', label='حمّل الكتيب'):
    pdf = b.get('pdf') or '/free/' + b['slug'] + '.pdf'
    return (f'<button type="button" class="{cls}" {dl_attrs(b.get("dl_slug", b["slug"]), b["title"], b["code"], pdf, b.get("thanks_wa", ""))}>'
            f'{label}</button>')


def kick(b):
    name, _, cls = TRACK_NAMES[b['track']]
    word = 'صفحات' if b['pages'] <= 10 else 'صفحة'
    k = f'kick trk {cls}' if cls else 'kick'
    return f'<span class="{k}">{e(b["kind"])}، {str(b["pages"]).translate(AR)} {word}</span>'


def card(b, lazy=True):
    """Card for a new booklet: thumbnail cover, title (link to its page), hook, download button."""
    lz = 'loading="lazy" ' if lazy else ''
    img = f'<img src="free/covers/{b["slug"]}-thumb.webp" width="600" height="849" alt="" {lz}decoding="async">'
    return (f'<article class="bk"><a class="bk-cv" href="free/{b["slug"]}/" tabindex="-1" aria-hidden="true">{img}</a>'
            f'<div class="bk-b">{kick(b)}<h3><a href="free/{b["slug"]}/">{e(b["title"])}</a></h3>'
            f'<p>{e(b["hook"])}</p>{dl_button(b, "btn btn-coral btn-sm")}</div></article>')


def legacy_card(l):
    slug, title, hook, pdf, cover, code, track = l
    return (f'<article class="bk bk-s"><div class="bk-cv"><img src="{cover.lstrip("/")}" width="1200" height="900" alt="" loading="lazy" decoding="async"></div>'
            f'<div class="bk-b"><h3>{e(title)}</h3><p>{e(hook)}</p>'
            f'<button type="button" class="btn btn-line btn-sm" {dl_attrs(slug, title, code, pdf)}>حمّل</button></div></article>')


# ------------------------------------------------------------------ page shell
def shell(title, body, crumbs_here):
    style_v, app_v = ver('style.css'), ver('app.js')
    return f'''<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<base href="/">
<title>{e(title)}</title>
<!-- seo:start -->
<!-- seo:end -->
<link rel="icon" type="image/png" href="/favicon.png">
<link rel="preload" href="fonts/tajawal-arabic-800.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="fonts.css">
<link rel="stylesheet" href="style.css?v={style_v}">
<script src="/preview.js"></script>
</head>
<body>
<header class="top"><div class="wrap nav"><a href="index.html" class="brand"><img src="logo-88.webp" alt="" width="44" height="44">آفاق رقمية</a><nav class="menu" aria-label="التنقل الرئيسي"><a href="english/">١ الإنجليزي</a><a href="ai/">٢ الذكاء الاصطناعي</a><a href="teacher/">٣ المعلم الرقمي</a><a href="marketing/">٤ التسويق</a><a href="resources/"{' aria-current="page"' if crumbs_here else ''}>المكتبة</a><a href="blog/">المقالات</a><a href="about.html">من نحن</a></nav></div></header>
<main>
{body}
</main>
<footer id="foot"><div class="wrap fgrid f5"><div><a href="index.html" class="brand">آفاق رقمية</a><p class="fabout">أكاديمية آفاق رقمية بتعلّم ١ ٢ ٣ ٤: الإنجليزي، الذكاء الاصطناعي، المعلم الرقمي، والتسويق والإعلانات.</p></div>
<div><h2 class="fh">المسارات</h2><a href="english/">١ الإنجليزي</a><a href="ai/">٢ الذكاء الاصطناعي</a><a href="teacher/">٣ المعلم الرقمي</a><a href="marketing/">٤ التسويق</a></div>
<div><h2 class="fh">الكورسات</h2><a href="kids-english/">English for Kids</a><a href="adults-english/">احكي إنجليزي</a><a href="ai-basics/">إتقان الذكاء الاصطناعي</a><a href="digital-teacher/">كن معلم رقمي</a><a href="ialanak-yabee/">إعلانك يبيع</a><a href="ads-from-zero/">ماستر كلاس الإعلانات الممولة</a></div>
<div><h2 class="fh">الموقع</h2><a href="index.html">الرئيسية</a><a href="courses.html">برامج الإنجليزي</a><a href="level-test.html">اختبر مستواك</a><a href="assessment.html">احجز تقييم المستوى</a><a href="stories.html">القصص المصورة</a><a href="blog/">المقالات</a><a href="resources/">المكتبة: كتيبات وقصص</a><a href="about.html">من نحن</a><a href="contact.html">تواصل معنا</a><a href="privacy.html">الخصوصية</a><a href="terms.html">الشروط</a></div>
<div><h2 class="fh">تواصل</h2><a href="https://wa.me/962796894302">واتساب</a><a href="https://instagram.com/academy_856">إنستغرام</a></div></div></footer>
<script src="app.js?v={app_v}"></script>
<script>initHeader();</script>
</body>
</html>
'''


# ------------------------------------------------------------------ one page per booklet
def booklet_page(b):
    name, hub, cls = TRACK_NAMES[b['track']]
    cname, curl, cline = b['course']
    if b['track'] == 'gen':
        nexts = ''.join(f'<a href="{TRACK_NAMES[t][1].lstrip("/")}">المسار {e(TRACK_NAMES[t][0])}</a>' for t in ('en', 'ai', 'dt', 'mk'))
        after = (f'<p>بعد ما تعرف مسارك، افتح صفحته وشوف الكورسات: </p><p class="links-row">{nexts}'
                 f'<a href="index.html#doors">لاقي كورسك</a></p>')
    else:
        after = (f'<p>الكتيب أول خطوة. وإذا بدك تكمّل مع مدرّب وبالترتيب، في كورس <a href="{curl.lstrip("/")}">{e(cname)}</a>: {e(cline)} '
                 f'وكل كورسات المسار بصفحة <a href="{hub.lstrip("/")}">المسار {e(name)}</a>.</p>')
    stories = '<a href="stories.html">القصص المصورة بالإنجليزي</a>' if b['track'] in ('en', 'gen') else ''
    body = f'''<section class="page-hero bkp-hero{' ' + cls if cls else ''}">
  <div class="wrap">
    <nav class="crumbs" aria-label="مسار التصفح" style="padding:0 0 18px"><a href="index.html">الرئيسية</a> › <a href="resources/">المكتبة</a> › {e(b["title"])}</nav>
    <div class="bkp">
      <div class="bkp-t">
        {kick(b)}
        <h1>{e(b["title"])}</h1>
        <p>{e(b["intro"])}</p>
        <p><strong style="color:var(--text)">{e(b["who"])}</strong></p>
        <p class="cta-row" style="margin-top:22px">{dl_button(b, label="حمّل الكتيب PDF")}</p>
      </div>
      <a class="bkp-cv" href="free/{b["slug"]}/#inside" tabindex="-1" aria-hidden="true"><img src="free/covers/{b["slug"]}-thumb.webp" width="600" height="849" alt="" fetchpriority="high" decoding="async"></a>
    </div>
  </div>
</section>

<section class="sec" id="inside" style="padding-top:24px">
  <div class="wrap">
    <div class="sec-h"><h2>شو جوّا الكتيب؟</h2></div>
    <ul class="bkp-list">{''.join(f"<li>{e(x)}</li>" for x in b["bullets"])}</ul>
    <h3 style="margin-top:28px">كيف تستعمله؟</h3>
    <p class="bkp-p">{e(b["use"])}</p>
    <p class="cta-row" style="margin-top:22px">{dl_button(b)}</p>
  </div>
</section>

<section class="sec" id="next" style="padding-top:8px">
  <div class="wrap">
    <div class="sec-h"><h2>وبعد الكتيب؟</h2></div>
    <div class="bkp-p">{after}</div>
    <p class="links-row"><a href="resources/">كل كتيبات المكتبة</a>{stories}</p>
  </div>
</section>{extra_sections(b)}'''
    return shell(b['seo_title'], body, True)


def article_title(slug):
    fp = os.path.join(ROOT, 'blog', slug, 'index.html')
    if not os.path.isfile(fp):
        return None
    m = re.search(r'<h1>(.*?)</h1>', open(fp, encoding='utf-8').read(), re.S)
    return html.unescape(re.sub(r'<[^>]+>', '', m.group(1))).strip() if m else None


def extra_sections(b):
    """Story links (story booklets), related articles and FAQ (SEO, 24 Dec). FAQ becomes FAQPage in seo_build."""
    out = ''
    if b.get('story_links'):
        items = ''.join(f'<li><a href="stories/{sl}/">{e(t)}</a></li>' for sl, t in b['story_links'])
        out += f'''

<section class="sec" id="stories-in" style="padding-top:8px">
  <div class="wrap">
    <div class="sec-h"><h2>اقرأ القصص على الموقع</h2><p>كل قصة بالكتيب إلها صفحة فيها ملخصها وأول صفحتين مع الترجمة وكلماتها.</p></div>
    <ul class="bkp-list">{items}</ul>
  </div>
</section>'''
    rel = [(sl, article_title(sl)) for sl in b.get('related', [])]
    rel = [(sl, t) for sl, t in rel if t]
    if rel:
        items = ''.join(f'<li><a href="blog/{sl}/">{e(t)}</a></li>' for sl, t in rel)
        out += f'''

<section class="sec" id="read" style="padding-top:8px">
  <div class="wrap">
    <div class="sec-h"><h2>مقالات بتكمّل الكتيب</h2></div>
    <ul class="bkp-list">{items}</ul>
  </div>
</section>'''
    if b.get('faq'):
        qs = ''.join(f'<details><summary>{e(x["q"])}</summary><p>{e(x["a"])}</p></details>' for x in b['faq'])
        out += f'''

<section class="sec" id="faqSec" style="padding-top:8px">
  <div class="wrap">
    <div class="sec-h"><h2>أسئلة عن الكتيب</h2></div>
    <div class="faq">{qs}</div>
  </div>
</section>'''
    return out


# ------------------------------------------------------------------ the hub
SECTIONS = [
    # id, heading, sub, new booklet slug, legacy codes/slugs
    ('en-k', 'لابنك: إنجليزي بالبيت', 'للأهل وأطفال من ٦ لـ ١٣ سنة: قصص وخطط قصيرة بتقرأوها سوا.', 'kids-english-at-home',
     ['afaq-stories-kids-foundation', 'afaq-stories-kids-level-1', 'afaq-stories-kids-level-2', 'afaq-stories-kids-level-3', 'kids-30-day-plan']),
    ('en-a', 'إلك: إنجليزي للكبار', 'خطط يومية قصيرة وقصص عن مواقف من حياتك، لتحكي مش بس تفهم.', 'english-30-days',
     ['afaq-stories-adults-a1', 'afaq-stories-adults-a2', 'adults-10-english-habits']),
    ('ai', 'الذكاء الاصطناعي', 'تسأل صح، وتفحص الجواب قبل ما تستعمله.', 'ai-4-questions', []),
    ('dt', 'المعلم الرقمي', 'للمعلم والمدرّب: من خبرتك لفكرة واضحة تعلّمها أونلاين.', 'what-to-teach-online', ['first-course-template']),
    ('mk', 'التسويق والإعلانات', 'لصاحب المشروع: كل اللي لازم يصير قبل الإعلان.', 'before-you-launch-ad', []),
]
LEG = {l[0]: l for l in LEGACY}


def hub():
    gen = BY['which-track-quiz']
    jump = ''.join(f'<a href="resources/#{sid}">{e(h)}</a>' for sid, h, *_ in SECTIONS)
    parts = [f'''<section class="page-hero">
  <div class="wrap">
    <nav class="crumbs" aria-label="مسار التصفح" style="padding:0 0 18px"><a href="index.html">الرئيسية</a> › المكتبة</nav>
    <span class="kick">المكتبة</span>
    <h1>مكتبة آفاق: كتيبات PDF وقصص بالإنجليزي</h1>
    <p>كتيبات قصيرة وعملية لكل مسار من «بتعلّم ١ ٢ ٣ ٤»، وقصص إنجليزي مصوّرة للأهل. بتعبّي بياناتك مرة وحدة، وبتحمّل اللي بدك ياه.</p>
    <p class="links-row">{jump}<a href="resources/#stories">القصص المصورة</a></p>
  </div>
</section>

<section class="sec" id="start" style="padding-top:16px">
  <div class="wrap">
    <div class="sec-h"><h2>مش متأكد من وين تبلّش؟</h2><p>اختبار قصير بيقلّك أي مسار أقرب لهدفك.</p></div>
    <div class="bkgrid">{card(gen, lazy=False)}</div>
  </div>
</section>''']
    for sid, h, sub, slug, legacy in SECTIONS:
        b = BY[slug]
        name, hubu, cls = TRACK_NAMES[b['track']]
        cards = card(b) + ''.join(card(BY[STORY_BOOK_OF_LEGACY[x]]) if x in STORY_BOOK_OF_LEGACY else legacy_card(LEG[x]) for x in legacy)
        parts.append(f'''<section class="sec" id="{sid}" style="padding-top:16px">
  <div class="wrap">
    <div class="sec-h"><span class="kick trk {cls}">المسار {e(name)}</span><h2>{e(h)}</h2><p>{e(sub)} <a href="{hubu.lstrip("/")}">صفحة المسار</a></p></div>
    <div class="bkgrid">{cards}</div>
  </div>
</section>''')
    parts.append('''<section class="sec" id="stories" style="padding-top:16px">
  <div class="wrap">
    <div class="sec-h"><h2>القصص المصورة للأهل</h2><p>قصص إنجليزي قصيرة بصور ملوّنة وترجمة عربية، مرتّبة حسب المستوى. بتقرأها مع طفلك على الموقع، ومعها صوت بيعلّم الكلمة وهي تنقرأ.</p></div>
    <p class="cta-row"><a class="btn btn-line" href="stories.html">افتح مكتبة القصص</a><a class="btn btn-line" href="resources/#en-k">كتيبات القصص PDF</a></p>
  </div>
</section>

<section class="sec hidden" id="more" style="padding-top:16px">
  <div class="wrap">
    <div class="sec-h"><h2>كتيبات تانية</h2><p id="libsub"></p></div>
    <div class="sgrid" id="grid" aria-live="polite"></div>
  </div>
</section>

<section class="sec" id="faqSec" style="padding-top:16px">
  <div class="wrap">
    <div class="sec-h"><h2>أسئلة بتخطر ببالك</h2></div>
    <div class="faq"><details><summary>كيف بحمّل الكتيب؟</summary><p>اضغط «حمّل الكتيب»، وعبّي اسمك وإيميلك ورقم الواتساب وسؤالين قصار، والملف بيفتح فوراً. بعدها بتحمّل أي كتيب تاني على نفس الجهاز بدون ما تعبّي شي لمدة شهر.</p></details><details><summary>ليش بتطلبوا الإيميل ورقم الواتساب؟</summary><p>لنبعتلك الخطوة الجاية بالمسار اللي اخترته، ولو بدك تسأل عن شي بالكتيب بترد علينا بنفس المكان. كيف منتعامل مع بياناتك مكتوب بسياسة الخصوصية.</p></details><details><summary>بقدر أطبع الكتيب؟</summary><p>إيه. الكتيبات بحجم A4 وفيها أوراق للتعبئة، فالأحسن تطبعها أو تعبّيها على الموبايل.</p></details><details><summary>الكتيب بيغني عن الكورس؟</summary><p>الكتيب بيعطيك أول خطوة وبتطبّقها لحالك. الكورس بيكمّل معك بالترتيب ومع مدرّب. وكل كتيب بآخره بيقلّك شو الخطوة الجاية.</p></details></div>
  </div>
</section>''')
    body = '\n\n'.join(parts)
    page = shell('مكتبة آفاق: كتيبات PDF وقصص', body, True)
    # extra booklets the team adds from the sheet (Booklets tab), shown only if there are any
    page = page.replace('<script>initHeader();</script>', '''<script>initHeader();
(async () => { let rows = []; try { rows = (await api('/library?tab=booklets')).items || []; } catch { rows = []; }
  if (rows.length) { $('#more').classList.remove('hidden'); libLoad({ tab: 'booklets', kind: 'booklet', grid: '#grid', count: '#libsub', rows }); } })();</script>''')
    return page


# ------------------------------------------------------------------ blocks in other pages
def block(path, name, inner, after_re):
    fp = os.path.join(ROOT, path)
    s = open(fp, encoding='utf-8').read()
    start, end = f'<!-- free:{name}:start -->', f'<!-- free:{name}:end -->'
    new = f'{start}\n{inner}\n{end}'
    if start in s:
        s2 = re.sub(re.escape(start) + r'.*?' + re.escape(end), lambda m: new, s, flags=re.S)
    else:
        m = re.search(after_re, s, flags=re.S)
        assert m, (path, after_re)
        s2 = s[:m.end()] + '\n\n' + new + s[m.end():]
    if s2 != s:
        open(fp, 'w', encoding='utf-8').write(s2)


def hub_block(slugs):
    one = len(slugs) == 1
    return f'''<section class="sec" id="booklet" style="padding-top:24px">
  <div class="wrap">
    <div class="sec-h"><h2>{'ابدأ بكتيب' if one else 'ابدأ بكتيب، لابنك أو إلك'}</h2><p>خطوة صغيرة بتعملها اليوم، قبل أي كورس. <a href="resources/">كل كتيبات المكتبة</a></p></div>
    <div class="bkgrid">{''.join(card(BY[s]) for s in slugs)}</div>
  </div>
</section>'''


def home_block():
    items = ''.join(
        f'<article class="bk bk-m"><a class="bk-cv" href="free/{b["slug"]}/" tabindex="-1" aria-hidden="true"><img src="free/covers/{b["slug"]}-thumb.webp" width="600" height="849" alt="" loading="lazy" decoding="async"></a>'
        f'<div class="bk-b">{kick(b)}<h3><a href="free/{b["slug"]}/">{e(b["title"])}</a></h3>{dl_button(b, "btn btn-line btn-sm", "حمّل")}</div></article>'
        for b in BOOKLETS if b.get('group') != 'stories')
    return f'''<section class="sec" id="free" style="padding-top:24px">
  <div class="wrap">
    <div class="sec-h"><h2>مكتبة آفاق: ابدأ بكتيب</h2><p>كتيب قصير لكل مسار، بتحمّله وبتطبّق منه اليوم. <a href="resources/">افتح المكتبة</a></p></div>
    <div class="bkrow">{items}</div>
  </div>
</section>'''


def keep_head(old, out):
    """Carry over what seo_build wrote last time (SEO block, shared head scripts), so a rebuild alone changes nothing."""
    m = re.search(r'<title>.*?</title>\n<!-- seo:start -->.*?<!-- seo:end -->', old, flags=re.S)
    if m:
        out = re.sub(r'<title>.*?</title>\n<!-- seo:start -->.*?<!-- seo:end -->', lambda _: m.group(0), out, count=1, flags=re.S)
    tags = re.findall(r'\n<script src="/(?:analytics|vfacade)\.js\?v=[^"]*" defer></script>', old.partition('</head>')[0])
    if tags:
        out = out.replace('\n</head>', ''.join(tags) + '\n</head>', 1)
    return out


def main():
    for b in BOOKLETS:
        d = os.path.join(ROOT, 'free', b['slug'])
        os.makedirs(d, exist_ok=True)
        fp = os.path.join(d, 'index.html')
        out = booklet_page(b)
        # keep what seo_build wrote last time, so a rebuild alone changes nothing
        if os.path.isfile(fp):
            out = keep_head(open(fp, encoding='utf-8').read(), out)
        open(fp, 'w', encoding='utf-8').write(out)
    fp = os.path.join(ROOT, 'resources/index.html')
    out = hub()
    out = keep_head(open(fp, encoding='utf-8').read(), out)
    open(fp, 'w', encoding='utf-8').write(out)
    for path, slugs in (('english/index.html', ['kids-english-at-home', 'english-30-days']),
                        ('ai/index.html', ['ai-4-questions']), ('teacher/index.html', ['what-to-teach-online']),
                        ('marketing/index.html', ['before-you-launch-ad'])):
        block(path, 'booklet', hub_block(slugs), r'<section class="sec" id="courses".*?</section>')
    block('index.html', 'library', home_block(), r'<section class="sec dark" id="map">.*?</section>')
    print(f'{len(BOOKLETS)} booklet pages, hub, 4 track cards, home strip')


if __name__ == '__main__':
    main()
