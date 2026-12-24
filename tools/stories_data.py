"""Story pages on afaqskills.com: one indexable page per story at /stories/<slug>/.

Single source for tools/stories_build.py (the pages, the static list in
stories.html) and tools/seo_build.py (head, sitemap, llms.txt).
Text comes from data/stories.json (the same file the reader uses).
Each page shows the first PREVIEW pages with their translation; the whole
story opens in the reader (stories.html?s=<title>), behind the same form.
"""
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SUFFIX = ' | آفاق رقمية'
PREVIEW = 2

# label in stories.json -> level data
LEVELS = {
    'المستوى التأسيسي': {
        'key': 'kids-foundation', 'kids': True, 'short': 'التأسيسي', 'cefr': 'A0',
        'who': 'للأطفال من ٦ سنين، أول خطوة بالإنجليزي',
        'booklet': 'stories-kids-foundation', 'program': ('إنجليزي الأطفال: المستوى التأسيسي', 'program.html?c=kids-foundation-a0'),
    },
    'المستوى الأول': {
        'key': 'kids-level-1', 'kids': True, 'short': 'المستوى الأول', 'cefr': 'A0+',
        'who': 'للأطفال اللي بيعرفوا أصوات الحروف وكلمات بسيطة',
        'booklet': 'stories-kids-level-1', 'program': ('إنجليزي الأطفال: المستوى الأول', 'program.html?c=kids-level1-a0plus'),
    },
    'المستوى الثاني': {
        'key': 'kids-level-2', 'kids': True, 'short': 'المستوى الثاني', 'cefr': 'A1',
        'who': 'للأطفال اللي بيقرأوا جمل قصيرة',
        'booklet': 'stories-kids-level-2', 'program': ('إنجليزي الأطفال: المستوى الثاني', 'program.html?c=kids-level2-a1'),
    },
    'المستوى الثالث': {
        'key': 'kids-level-3', 'kids': True, 'short': 'المستوى الثالث', 'cefr': 'A2',
        'who': 'للأطفال الأكبر، قصص بالماضي والوصف والمقارنة',
        'booklet': 'stories-kids-level-3', 'program': ('إنجليزي الأطفال: المستوى الثالث', 'program.html?c=kids-level3-a2'),
    },
    'الكبار · التأسيس A1': {
        'key': 'adults-a1', 'kids': False, 'short': 'الكبار A1', 'cefr': 'A1',
        'who': 'للكبار من الصفر أو بعد انقطاع: مواقف يومية بالشغل والسوق والعيادة',
        'booklet': 'stories-adults-a1', 'program': ('English Basics: تأسيس إنجليزي للكبار', 'program.html?c=adults-foundation'),
    },
    'الكبار · المحادثة A2': {
        'key': 'adults-a2', 'kids': False, 'short': 'الكبار A2', 'cefr': 'A2',
        'who': 'للكبار اللي بدهم يحكوا: مقابلات وسفر وحجوزات وزباين',
        'booklet': 'stories-adults-a2', 'program': ('Speak Up: محادثة إنجليزي للكبار', 'program.html?c=adults-conversation'),
    },
}


def slug_of(story):
    return os.path.splitext(os.path.basename(story['cover']))[0]


def topic_of(story):
    m = re.search(r'\(([^()]*)\)\s*$', story['description'])
    return m.group(1).strip() if m else ''


def summary_of(story):
    return re.sub(r'\s*\([^()]*\)\s*$', '', story['description']).strip()


def words_of(story):
    out = []
    for part in story.get('words', '').split(';'):
        if '=' in part:
            en, ar = part.split('=', 1)
            out.append((en.strip(), ar.strip()))
    return out


def seo_title(story):
    t = story['title']
    lv = LEVELS[story['label']]
    who = 'للأطفال' if lv['kids'] else 'للكبار'
    for cand in (f'{t}: قصة إنجليزي مترجمة {who}{SUFFIX}', f'{t}: قصة إنجليزي مترجمة {who}',
                 f'{t}: قصة بالإنجليزي مترجمة', f'{t}: قصة إنجليزي'):
        if len(cand) <= 60:
            return cand
    return t[:60]


def seo_desc(story):
    lv = LEVELS[story['label']]
    words = '، '.join(en for en, _ in words_of(story)[:4])
    who = f'للأطفال، {lv["short"]}' if lv['kids'] else f'للكبار، مستوى {lv["cefr"]}'
    d = f'قصة «{story["title"]}» بالإنجليزي مع الترجمة للعربي والصور ({who}): {summary_of(story)}'
    if len(d) > 155:
        d = d[:154].rsplit(' ', 1)[0] + '…'
    elif words and len(d + f' كلماتها: {words}.') <= 155:
        d += f' كلماتها: {words}.'
    return d


def load():
    d = json.load(open(os.path.join(ROOT, 'data/stories.json'), encoding='utf-8'))
    pages = {}
    for p in d['pages']:
        if str(p.get('text', '')).strip():
            pages.setdefault(p['story'], []).append(p)
    out = []
    for s in d['stories']:
        if s.get('label') not in LEVELS:
            continue
        ps = sorted(pages.get(s['title'], []), key=lambda p: int(p.get('page') or 0))
        out.append({**s, 'slug': slug_of(s), 'pages': ps, 'level': LEVELS[s['label']]})
    return out


STORIES = load()
STORY_PAGES = {f"stories/{s['slug']}/index.html": s for s in STORIES}
