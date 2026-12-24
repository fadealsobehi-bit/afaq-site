#!/usr/bin/env python3
"""Story pages for afaqskills.com (SEO): one page per story + a static list in stories.html.

    python3 tools/stories_build.py && python3 tools/seo_build.py

Writes:
  - stories/<slug>/index.html   whole file (<head> SEO is seo_build's): title, summary,
                                cover, the first pages with translation, vocabulary,
                                other stories of the level, the level's PDF and course.
  - block between <!-- stories:list:start --> and <!-- stories:list:end --> in
    stories.html: every story as a plain link, grouped by level (crawlable).
The full story opens in the reader (stories.html?s=<title>), behind the same form.
"""
import html
import os
import re
import sys
from urllib.parse import quote

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from stories_data import LEVELS, PREVIEW, STORIES, summary_of, topic_of, words_of, seo_title  # noqa: E402
from free_build import shell, keep_head  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AR = str.maketrans('0123456789', '٠١٢٣٤٥٦٧٨٩')


def e(s):
    return html.escape(str(s), quote=True)


def reader(s):
    return 'stories.html?s=' + quote(s['title'])


def by_level():
    out = {}
    for s in STORIES:
        out.setdefault(s['label'], []).append(s)
    return out


def tips(lv):
    if lv['kids']:
        return [
            'قبل القراءة: تفرّجوا عالصورة سوا، واسأل طفلك «شو شايف؟» حتى لو جاوب بالعربي.',
            'خلال القراءة: اقرأ الجملة بالإنجليزي، وخلّيه يعيدها وراك، وبعدين افتحوا الترجمة إذا احتاج.',
            'بعد القراءة: اختاروا كلمتين من جدول الكلمات، واستعملوهم بجملة من يومكم.',
        ]
    return [
        'اقرأ الصفحة بالإنجليزي أول، وخمّن المعنى قبل ما تفتح الترجمة.',
        'اقرأها بصوت عالي، لأنك بتتعوّد تحكي الجملة مش بس تفهمها.',
        'اكتب جملة وحدة من القصة عن حياتك أنت، بنفس الكلمات.',
    ]


def story_page(s, level_list):
    lv = s['level']
    kids = lv['kids']
    t = s['title']
    topic = topic_of(s)
    pname, purl = lv['program']
    preview = ''.join(
        f'<div class="sp-pg"><p class="sp-en" lang="en" dir="ltr">{e(p["text"])}</p>'
        f'<p class="sp-ar">{e(p["translation"])}</p></div>' for p in s['pages'][:PREVIEW])
    total = len(s['pages'])
    rest = max(total - PREVIEW, 0)
    words = ''.join(f'<tr><td lang="en" dir="ltr">{e(en)}</td><td>{e(ar)}</td></tr>' for en, ar in words_of(s))
    others = [o for o in level_list if o['slug'] != s['slug']]
    olinks = ''.join(f'<li><a href="stories/{o["slug"]}/">{e(o["title"])}</a>: {e(summary_of(o))}</li>' for o in others)
    i = level_list.index(s)
    nxt = level_list[(i + 1) % len(level_list)]
    art = ('<a href="blog/english-short-stories-for-kids-with-translation/">كيف تقرأ قصص الإنجليزي مع طفلك</a>' if kids
           else '<a href="blog/english-phrases-for-daily-conversation/">جمل إنجليزي للمحادثة اليومية</a>')
    course = ('<a href="kids-english/">English for Kids</a>' if kids else '<a href="adults-english/">احكي إنجليزي</a>')
    if kids:
        cta = (f'<h2>بدك طفلك يحكي، مش بس يقرأ؟</h2><p>بكورس {course} طفلك بيتعلّم بحصص مباشرة على زوم بمجموعة صغيرة، '
               f'وهالقصة من مستوى <a href="{purl}">{e(pname)}</a>. منبلّش بتقييم مستوى لنعرف من وين يبلّش.</p>'
               f'<div class="cta-row"><a class="btn btn-coral" href="kids-english/">شوف الكورس</a>'
               f'<a class="btn btn-line" href="assessment.html?t={quote("English for Kids")}">احجز تقييم مستوى لابنك</a></div>')
    else:
        cta = (f'<h2>بدك تحكي إنجليزي بمواقف متل هاي؟</h2><p>بكورس {course} بتحكي إنجليزي جوّا الحصة بمجموعة صغيرة، '
               f'وهالقصة من مستوى <a href="{purl}">{e(pname)}</a>. اعرف مستواك بالأول باختبار قصير.</p>'
               f'<div class="cta-row"><a class="btn btn-coral" href="adults-english/">شوف الكورس</a>'
               f'<a class="btn btn-line" href="level-test.html">اختبر مستواك</a></div>')
    body = f'''<section class="page-hero sp-hero">
  <div class="wrap">
    <nav class="crumbs" aria-label="مسار التصفح" style="padding:0 0 18px"><a href="index.html">الرئيسية</a> › <a href="stories.html">القصص المصورة</a> › <a href="stories.html#lv-{lv["key"]}">{e(s["label"])}</a> › {e(t)}</nav>
    <div class="sp">
      <div class="sp-t">
        <span class="kick">{e(s["label"])}{" · " + e(topic) if topic else ""}</span>
        <h1>قصة {e(t)} بالإنجليزي مع الترجمة</h1>
        <p>{e(summary_of(s))}</p>
        <p class="muted">{e(lv["who"])}. {str(total).translate(AR)} صفحات بالصور، ومع كل صفحة ترجمتها للعربي.</p>
        <p class="cta-row" style="margin-top:20px"><a class="btn btn-coral" href="{reader(s)}">اقرأ القصة كاملة</a><a class="btn btn-line" href="free/{lv["booklet"]}/">قصص المستوى PDF</a></p>
      </div>
      <img class="sp-cv" src="{e(s["cover"])}" width="1200" height="900" alt="غلاف قصة {e(t)}" fetchpriority="high" decoding="async">
    </div>
  </div>
</section>

<section class="sec" id="read" style="padding-top:24px">
  <div class="wrap sp-w">
    <div class="sec-h"><h2>أول {"صفحتين" if PREVIEW == 2 else "صفحات"} من القصة</h2></div>
    {preview}
    <p class="cta-row"><a class="btn btn-coral" href="{reader(s)}">كمّل القصة ({str(rest).translate(AR)} صفحات كمان)</a></p>
    <p class="muted">بتعبّي اسمك وإيميلك ورقم الواتساب مرة وحدة، وبعدها بتفتح معك كل القصص على نفس الجهاز.</p>
  </div>
</section>

<section class="sec" id="words" style="padding-top:8px">
  <div class="wrap sp-w">
    <div class="sec-h"><h2>كلمات القصة بالإنجليزي ومعناها</h2></div>
    <div class="tscroll"><table class="cmp"><thead><tr><th>بالإنجليزي</th><th>بالعربي</th></tr></thead><tbody>{words}</tbody></table></div>
    <h3 style="margin-top:26px">كيف {"تقرأوها سوا" if kids else "تستفيد منها"}؟</h3>
    <ul class="bkp-list">{''.join(f"<li>{e(x)}</li>" for x in tips(lv))}</ul>
    <p>اقرأ كمان: {art}.</p>
  </div>
</section>

<section class="sec" id="more" style="padding-top:8px">
  <div class="wrap sp-w">
    <div class="sec-h"><h2>قصص تانية من {e(s["label"])}</h2><p>القصة الجاية: <a href="stories/{nxt["slug"]}/">{e(nxt["title"])}</a>. وكل قصص المستوى بملف واحد: <a href="free/{lv["booklet"]}/">قصص {e(s["label"])} PDF</a>.</p></div>
    <ul class="sp-list">{olinks}</ul>
    <aside class="cta-box" aria-label="خطوتك التالية">{cta}</aside>
  </div>
</section>'''
    return shell(seo_title(s), body, False).replace('\n</head>', '\n' + CSS + '\n</head>', 1)


# page-only styles (kept here so the shared style.css and its cache version stay untouched)
CSS = ('<style>.sp{display:grid;grid-template-columns:minmax(0,1fr) minmax(220px,420px);gap:36px;align-items:center}'
       '.sp-cv{display:block;width:100%;height:auto;border-radius:14px;box-shadow:var(--shadow)}'
       '.sp-w{max-width:820px}.sp-pg{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:16px 18px;margin:0 0 14px}'
       '.sp-en{font-size:20px;font-weight:700;margin:0 0 6px;text-align:left}.sp-ar{margin:0;color:var(--muted)}'
       '.sp-list{display:grid;gap:8px;padding-inline-start:1.2em;font-size:17px}.sl-lv{margin:0 0 26px}.sl-lv h3 small{font-size:15px;font-weight:500}'
       '.tscroll{overflow-x:auto}'
       '@media(max-width:760px){.sp{grid-template-columns:1fr;gap:20px}.sp-cv{order:-1;max-width:420px}}</style>')


def list_block():
    parts = []
    for label, ss in by_level().items():
        lv = LEVELS[label]
        items = ''.join(f'<li><a href="stories/{s["slug"]}/">{e(s["title"])}</a>: {e(summary_of(s))}</li>' for s in ss)
        parts.append(f'<div class="sl-lv" id="lv-{lv["key"]}"><h3>{e(label)} <small class="muted">({e(lv["who"])})</small></h3>'
                     f'<ul class="sp-list">{items}</ul><p><a href="free/{lv["booklet"]}/">قصص {e(label)} بملف PDF واحد</a></p></div>')
    return f'''<section class="sec" id="all-stories" style="padding-top:16px">
  <div class="wrap">
    <div class="sec-h"><h2>كل القصص حسب المستوى</h2><p>لكل قصة صفحة فيها ملخصها وأول صفحتين مع الترجمة وكلماتها، ومنها بتكمّل القراءة.</p></div>
    {''.join(parts)}
  </div>
</section>'''


def main():
    lv = by_level()
    n = 0
    for s in STORIES:
        d = os.path.join(ROOT, 'stories', s['slug'])
        os.makedirs(d, exist_ok=True)
        fp = os.path.join(d, 'index.html')
        out = story_page(s, lv[s['label']])
        if os.path.isfile(fp):
            out = keep_head(open(fp, encoding='utf-8').read(), out)
        open(fp, 'w', encoding='utf-8').write(out)
        n += 1
    fp = os.path.join(ROOT, 'stories.html')
    page = open(fp, encoding='utf-8').read()
    start, end = '<!-- stories:list:start -->', '<!-- stories:list:end -->'
    new = f'{start}\n{list_block()}\n{end}'
    if start in page:
        page2 = re.sub(re.escape(start) + r'.*?' + re.escape(end), lambda m: new, page, flags=re.S)
    else:
        m = re.search(r'<section class="sec" id="library">.*?</section>', page, flags=re.S)
        assert m
        page2 = page[:m.end()] + '\n\n' + new + page[m.end():]
    if page2 != page:
        open(fp, 'w', encoding='utf-8').write(page2)
    print(f'{n} story pages, list in stories.html')


if __name__ == '__main__':
    main()
