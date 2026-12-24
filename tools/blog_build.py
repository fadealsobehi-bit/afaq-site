#!/usr/bin/env python3
"""Blog lists for afaqskills.com: rebuilds the category chips and article cards in
blog/index.html and blog/cat-*/index.html from the articles themselves.

    python3 tools/blog_build.py && python3 tools/seo_build.py

An article belongs to the category named first in its «muted ameta» line.
New category: add it to CATS here and in seo_build.py (CATS + PAGES).
Only <main> list markup is rewritten; heads are seo_build's.
"""
import glob
import html
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AR = str.maketrans('0123456789', '٠١٢٣٤٥٦٧٨٩')
EN = str.maketrans('٠١٢٣٤٥٦٧٨٩', '0123456789')
MONTHS = {'يناير': 1, 'كانون الثاني': 1, 'فبراير': 2, 'مارس': 3, 'أبريل': 4, 'مايو': 5, 'يونيو': 6, 'يوليو': 7,
          'أغسطس': 8, 'سبتمبر': 9, 'أكتوبر': 10, 'نوفمبر': 11, 'ديسمبر': 12}

# id -> label (must equal the ameta label), hero line on the category page, line on the blog index
CATS = {
    'cat-kids': ('إنجليزي الأطفال', None, 'لأهالي الأطفال: كيف يتعلم طفلك الإنجليزية ويتابع تقدمه.'),
    'cat-adults': ('إنجليزي الكبار', None, 'للكبار: من الصفر إلى المحادثة، وكيف تتدرب وتتغلب على الخوف.'),
    'cat-ai': ('الذكاء الاصطناعي',
               'أدلة عملية لتتعلّم الذكاء الاصطناعي من الصفر: كيف تكتب الأوامر، وتختار الأداة، وتتأكد من الجواب. وعندنا <a href="resources/" style="color:var(--teal-ink);font-weight:800">كتيبات PDF</a> للتحميل.',
               'للمبتدئين: كيف تكتب الأوامر وتختار الأداة وتتعلّم بالترتيب.'),
    'cat-teacher': ('المعلّم الرقمي', None, 'للمعلمين والمدربين: كيف تدرّس أونلاين وتبني كورسك.'),
    'cat-marketing': ('التسويق والإعلانات',
                      'أدلة عملية لأصحاب المشاريع عن إعلانات فيسبوك وإنستغرام: الجمهور المستهدف، والترويج ومدير الإعلانات، وكيف تتعلّم الإعلانات الممولة. وعندنا <a href="resources/" style="color:var(--teal-ink);font-weight:800">كتيبات PDF</a> للتحميل.',
                      'لأصحاب المشاريع: الجمهور، والإعلان الممول، وقراءة الأرقام.'),
}
LABEL = {v[0]: k for k, v in CATS.items()}
LINK_STYLE = 'color:var(--teal-ink);font-weight:800;text-decoration:underline'


def count_ar(n):
    w = 'مقالات' if 3 <= n % 100 <= 10 else ('مقالان' if n == 2 else ('مقال' if n == 1 else 'مقالاً'))
    return f'{str(n).translate(AR)} {w}' if n > 2 else w


def articles():
    out = []
    for fp in glob.glob(os.path.join(ROOT, 'blog/*/index.html')):
        slug = fp.split('/')[-2]
        if slug.startswith('cat-'):
            continue
        s = open(fp, encoding='utf-8').read()
        body = s.split('</head>', 1)[1]
        h1 = html.unescape(re.sub(r'<[^>]+>', '', re.search(r'<h1>(.*?)</h1>', body, re.S).group(1))).strip()
        desc = html.unescape(re.search(r'<meta name="description" content="(.*?)"', s).group(1))
        meta = re.search(r'class="muted ameta">(.*?)</p>', body).group(1)
        bits = [b.strip() for b in re.split(r'[·|]', html.unescape(re.sub(r'<[^>]+>', '', meta)))]
        cat = LABEL[bits[0]]
        dt = bits[1]
        m = re.match(r'(\S+)\s+(.+?)\s+(\S+)$', dt.translate(EN))
        key = (int(m.group(3)), MONTHS.get(m.group(2), 0), int(m.group(1))) if m else (0, 0, 0)
        out.append({'slug': slug, 'h1': h1, 'desc': desc, 'date': dt, 'key': key, 'cat': cat})
    return out


def old_order(path):
    fp = os.path.join(ROOT, path)
    if not os.path.isfile(fp):
        return {}
    return {sl: i for i, sl in enumerate(re.findall(r'<h2><a href="blog/([^/"]+)/">', open(fp, encoding='utf-8').read()))}


def card(a):
    return (f'<article class="acard"><span class="badge">{html.escape(CATS[a["cat"]][0])}</span>\n'
            f'      <h2><a href="blog/{a["slug"]}/">{html.escape(a["h1"], quote=False)}</a></h2><p>{html.escape(a["desc"], quote=False)}</p>\n'
            f'      <p class="muted">{html.escape(a["date"])}</p></article>')


def chips(on):
    items = [('blog/', 'الكل', on == 'all')] + [(f'blog/{c}/', v[0], on == c) for c, v in CATS.items()]
    return '<div class="chips" style="margin-bottom:22px">' + ''.join(
        f'<a class="chip{" on" if o else ""}" href="{u}">{html.escape(t)}</a>' for u, t, o in items) + '</div>'


def sort(items, order):
    return sorted(items, key=lambda a: (tuple(-x for x in a['key']), order.get(a['slug'], -1)))


def main():
    arts = articles()
    tpl = open(os.path.join(ROOT, 'blog/cat-teacher/index.html'), encoding='utf-8').read()
    for cid, (label, hero, _) in CATS.items():
        path = f'blog/{cid}/index.html'
        fp = os.path.join(ROOT, path)
        s = open(fp, encoding='utf-8').read() if os.path.isfile(fp) else tpl
        if not os.path.isfile(fp):
            s = re.sub(r'<h1>.*?</h1><p>.*?</p>', lambda _: f'<h1>مقالات {label}</h1><p>{hero}</p>', s, count=1, flags=re.S)
            s = re.sub(r'<title>.*?</title>', f'<title>مقالات {html.escape(label)} | آفاق رقمية</title>', s, count=1)
            s = re.sub(r'<!-- seo:start -->.*?<!-- seo:end -->', '<!-- seo:start -->\n<!-- seo:end -->', s, count=1, flags=re.S)
        mine = sort([a for a in arts if a['cat'] == cid], old_order(path))
        s = re.sub(r'<div class="chips"[^>]*>.*?</div>', lambda _: chips(cid), s, count=1, flags=re.S)
        s = re.sub(r'<div class="alist">.*?</div>', lambda _: '<div class="alist">' + ''.join(card(a) for a in mine) + '</div>', s, count=1, flags=re.S)
        os.makedirs(os.path.dirname(fp), exist_ok=True)
        open(fp, 'w', encoding='utf-8').write(s)
    # index: one section per category, newest 6
    fp = os.path.join(ROOT, 'blog/index.html')
    s = open(fp, encoding='utf-8').read()
    order = old_order('blog/index.html')
    secs = []
    for cid, (label, _, line) in CATS.items():
        mine = sort([a for a in arts if a['cat'] == cid], order)
        if not mine:
            continue
        secs.append(f'<section class="asec" id="{cid}" style="margin-bottom:46px"><div class="sec-h" style="margin-bottom:18px">'
                    f'<h2>{html.escape(label)} <small class="muted" style="font-size:18px">({count_ar(len(mine))})</small></h2>'
                    f'<p>{line} <a href="blog/{cid}/" style="{LINK_STYLE}">عرض الكل</a></p></div>'
                    f'<div class="alist">' + ''.join(card(a) for a in mine[:6]) + '</div></section>')
    s = re.sub(r'<div class="chips"[^>]*>.*?</div>', lambda _: chips('all'), s, count=1, flags=re.S)
    i, j = s.find('<section class="asec"'), s.rfind('</section></div></section></main>')
    assert i > 0 and j > i
    s = s[:i] + ''.join(secs) + s[j + len('</section>'):]
    open(fp, 'w', encoding='utf-8').write(s)
    print(f'{len(arts)} articles in {len(CATS)} categories')


if __name__ == '__main__':
    main()
