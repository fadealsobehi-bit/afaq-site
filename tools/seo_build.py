#!/usr/bin/env python3
"""SEO build for afaqskills.com (static site).

Rewrites the SEO part of every page's <head> (title, description, canonical,
Open Graph / Twitter tags, JSON-LD) and regenerates sitemap.xml and llms.txt.
Safe to run again after adding or editing an article:

    python3 tools/seo_build.py

What it owns in each <head>: the <title>, everything between
<!-- seo:start --> and <!-- seo:end -->, and it removes any other
description / og: / twitter: / canonical / ld+json tags so they are not
duplicated. It never touches <body> markup.

It also keeps two shared scripts in the <head> of every public page,
landing pages included (one line each, version = hash of the file):
/analytics.js (GA4, see 40-tech.md) and, on pages with a Vimeo facade,
/vfacade.js. On the home page it leaves one commented
google-site-verification meta for a Search Console token (never rewritten).
"""
import glob
import hashlib
import html
import json
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from booklets import BOOKLETS, TRACK_NAMES  # noqa: E402  (library: /free/<slug>/)
from stories_data import STORY_PAGES, seo_title as story_title, seo_desc as story_desc, summary_of, topic_of  # noqa: E402
SITE = 'https://afaqskills.com'
BRAND = 'آفاق رقمية'
SUFFIX = ' | ' + BRAND
OG_IMAGE = SITE + '/og-image.jpg'
ORG_ID = SITE + '/#organization'
WEB_ID = SITE + '/#website'

site = json.load(open(os.path.join(ROOT, 'api/site.json')))['site']
contact = site.get('contact', {})
SAME_AS = []
if contact.get('instagram'):
    SAME_AS.append('https://www.instagram.com/' + contact['instagram'].lstrip('@') + '/')
if contact.get('facebook'):
    SAME_AS.append(contact['facebook'])

ORG_FULL = {
    '@type': 'EducationalOrganization',
    '@id': ORG_ID,
    'name': BRAND,
    'alternateName': ['أكاديمية آفاق', 'AFAQ Academy'],
    'url': SITE + '/',
    'logo': {'@type': 'ImageObject', 'url': SITE + '/logo.png', 'width': 192, 'height': 192},
    'image': OG_IMAGE,
    'description': 'أكاديمية أونلاين بتعلّم ٤ مسارات: الإنجليزي للأطفال من ٦ إلى ١٣ سنة وللكبار بحصص مباشرة ومجموعات صغيرة، والذكاء الاصطناعي من الصفر، والمعلّم الرقمي للتدريس أونلاين، والتسويق والإعلانات الممولة على فيسبوك وإنستغرام.',
    'foundingDate': '2024',
    'founder': {'@type': 'Person', 'name': site['instructor']['name']},
    'sameAs': SAME_AS,
    'knowsLanguage': ['ar', 'en'],
}
if contact.get('whatsapp'):
    ORG_FULL['contactPoint'] = {'@type': 'ContactPoint', 'telephone': '+' + contact['whatsapp'],
                                'contactType': 'customer support', 'availableLanguage': ['ar', 'en']}
ORG_REF = {'@type': 'EducationalOrganization', '@id': ORG_ID, 'name': BRAND,
           'url': SITE + '/', 'logo': {'@type': 'ImageObject', 'url': SITE + '/logo.png'}}
WEBSITE = {'@type': 'WebSite', '@id': WEB_ID, 'url': SITE + '/', 'name': BRAND,
           'alternateName': 'AFAQ Academy', 'inLanguage': 'ar', 'publisher': {'@id': ORG_ID}}

# ---------------------------------------------------------------- pages
# path -> title, description, url path ('' = skip canonical), sitemap priority
PAGES = {
    'index.html': ('آفاق رقمية: إنجليزي، ذكاء اصطناعي، معلم رقمي وتسويق أونلاين',
                   'أكاديمية آفاق رقمية بتعلّم ١ ٢ ٣ ٤: إنجليزي لابنك وإلك، ذكاء اصطناعي، معلم رقمي، وتسويق وإعلانات. من الصفر، بالترتيب، وبإيدك، ومعك مجتمع بعد الكورس.',
                   '/', '1.0'),
    # the four track hubs (70-seo §٣): «بتعلّم ١ ٢ ٣ ٤»
    'english/index.html': ('كورسات إنجليزي أونلاين للأطفال والكبار' + SUFFIX,
                           'إنجليزي أونلاين بحصص مباشرة ومجموعات صغيرة: للأطفال من ٦ لـ ١٣ سنة وللكبار من ١٥ وفوق. تقييم مستوى بالأول، وحكي إنجليزي بكل حصة.',
                           '/english/', '0.9'),
    'ai/index.html': ('تعلّم الذكاء الاصطناعي من الصفر وبالترتيب' + SUFFIX,
                      'تعلّم الذكاء الاصطناعي من الصفر وبالترتيب: كتابة الأوامر، الصور والفيديو والصوت، العروض والمواقع، ووين تنشر شغلك. كورس لايف مع مدرّب ومجتمع واتساب.',
                      '/ai/', '0.9'),
    'teacher/index.html': ('المعلم الرقمي: علّم أونلاين وحوّل علمك لكورس' + SUFFIX,
                           'للمعلمين والمدربين: كيف تنقل تعليمك للأونلاين، تحوّل مادتك لعرض، تبني اسمك ومحتواك، وتوصل لطلاب. كورس لايف ١٠ جلسات بشهر، ومعه مجتمع واتساب.',
                           '/teacher/', '0.9'),
    'marketing/index.html': ('كورسات التسويق وإعلانات فيسبوك وإنستغرام' + SUFFIX,
                             'تعلّم الإعلانات الممولة على فيسبوك وإنستغرام (Meta Ads) من الصفر: تعرف زبونك، تكتب إعلانك، تبني حملتك، وتقرأ أرقامك. كورس لايف أو ماستر كلاس مسجّل.',
                             '/marketing/', '0.9'),
    'courses.html': ('دورات إنجليزي أونلاين للأطفال والكبار' + SUFFIX,
                     'كل برامج آفاق رقمية: مستويات إنجليزي الأطفال ونادي المحادثة، وكورس التأسيس والمحادثة للكبار، وكورس كن معلم رقمي. حصص مباشرة على زوم.',
                     '/courses.html', '0.9'),
    'level-test.html': ('اختبار تحديد مستوى الإنجليزية أونلاين' + SUFFIX,
                        'اختبر مستواك بالإنجليزية بنفسك في حوالي ١٠ دقائق: ٣٠ سؤالاً في القواعد والمفردات والقراءة والاستماع، ونتيجة فورية وتوصية بالبرنامج المناسب.',
                        '/level-test.html', '0.8'),
    'assessment.html': ('احجز تقييم مستوى الإنجليزي' + SUFFIX,
                        'احجز تقييم مستوى واستشارة لطفلك أو لنفسك قبل التسجيل في كورسات الإنجليزي المباشرة من آفاق رقمية، وبنرشّح لك المجموعة المناسبة.',
                        '/assessment.html', '0.7'),
    'stories.html': ('قصص إنجليزي مصورة مترجمة للأطفال والكبار' + SUFFIX,
                     '٦٠ قصة قصيرة مصورة بالإنجليزي مع الترجمة للعربي، مرتّبة حسب المستوى: ٤ مستويات للأطفال ومستويين للكبار، وبتقرأها أونلاين على الموقع.',
                     '/stories.html', '0.8'),
    'about.html': ('من نحن: أكاديمية آفاق رقمية للتعلّم أونلاين' + SUFFIX,
                   'تعرّف على آفاق رقمية: بدأنا سنة ٢٠٢٤ بتعليم الإنجليزي للأطفال، ونقدّم حصصاً مباشرة بمجموعات صغيرة للأطفال والكبار مع مدرّبين من دول مختلفة.',
                   '/about.html', '0.6'),
    'contact.html': ('تواصل معنا على واتساب' + SUFFIX,
                     'راسل آفاق رقمية على واتساب أو إنستغرام، واحجز استشارة وتقييم مستوى قبل التسجيل في كورسات الإنجليزي للأطفال والكبار.',
                     '/contact.html', '0.5'),
    'privacy.html': ('سياسة الخصوصية' + SUFFIX,
                     'كيف تجمع آفاق رقمية بياناتك وبيانات أطفالك، وكيف نستخدمها ونحميها، وكيف تطلب حذفها.',
                     '/privacy.html', '0.2'),
    'terms.html': ('شروط التسجيل' + SUFFIX,
                   'شروط التسجيل والحضور في برامج الإنجليزي المباشرة من آفاق رقمية للأطفال والكبار.',
                   '/terms.html', '0.2'),
    'blog/index.html': ('مقالات آفاق رقمية: إنجليزي وذكاء اصطناعي وتعليم وتسويق',
                        'مقالات وأدلة عملية من آفاق رقمية: الإنجليزية للأطفال والكبار، والذكاء الاصطناعي للمبتدئين، والتدريس أونلاين، وإعلانات فيسبوك وإنستغرام.',
                        '/blog/', '0.7'),
    'blog/cat-ai/index.html': ('تعلّم الذكاء الاصطناعي للمبتدئين: مقالات وأدلة' + SUFFIX,
                               'أدلة عملية لتعلّم الذكاء الاصطناعي من الصفر: كيف تكتب أمر ChatGPT صحيح، وتختار بين الأدوات، وتختار كورس ذكاء اصطناعي يناسبك.',
                               '/blog/cat-ai/', '0.6'),
    'blog/cat-marketing/index.html': ('إعلانات فيسبوك وإنستغرام: مقالات وأدلة' + SUFFIX,
                                      'أدلة عملية لأصحاب المشاريع عن الإعلانات الممولة: الجمهور المستهدف، وترويج المنشور أم مدير الإعلانات، وكيف تتعلّم Meta Ads من الصفر.',
                                      '/blog/cat-marketing/', '0.6'),
    'blog/cat-kids/index.html': ('تعليم الإنجليزية للأطفال: نصائح للأهل' + SUFFIX,
                                 'مقالات عملية لأهالي الأطفال من ٦ إلى ١٣ سنة: كيف يتعلم طفلك الإنجليزية في البيت، والفونكس، ومعرفة مستواه، واختيار الكورس المناسب.',
                                 '/blog/cat-kids/', '0.6'),
    'blog/cat-adults/index.html': ('تعلّم الإنجليزية للكبار: مقالات ونصائح' + SUFFIX,
                                   'مقالات وأدلة عملية لتعلّم الإنجليزية للكبار: من الصفر، ومعرفة مستواك، والتغلب على الخوف من الكلام، والمحادثة اليومية، ومقابلة العمل.',
                                   '/blog/cat-adults/', '0.6'),
    'blog/cat-teacher/index.html': ('التدريس أونلاين للمعلمين: مقالات وأدلة' + SUFFIX,
                                    'أدلة عملية للمعلمين وأصحاب الخبرات عن التدريس أونلاين: كيف تبدأ، وتصمم الدروس، وتسعّر الكورس، وتحصل على أول طالب.',
                                    '/blog/cat-teacher/', '0.6'),
    'resources/index.html': ('مكتبة آفاق: كتيبات PDF وقصص إنجليزي للتحميل' + SUFFIX,
                             'كتيبات PDF قصيرة لكل مسار: قصص إنجليزي للأطفال ودليل للأهل، خطة ٣٠ يوم للكبار، أوامر الذكاء الاصطناعي، ورقة للمعلم الرقمي، وقوائم فحص الإعلانات.',
                             '/resources/', '0.7'),
}
# one indexable page per booklet (data: tools/booklets.py, pages: tools/free_build.py)
BOOKLET_PAGES = {f"free/{b['slug']}/index.html": b for b in BOOKLETS}
for _p, _b in BOOKLET_PAGES.items():
    PAGES[_p] = (_b['seo_title'], _b['seo_desc'], f"/free/{_b['slug']}/", '0.6')
# track hubs: name in the breadcrumb + the landing pages each one lists (only courses that have a page)
HUBS = {
    'english/index.html': ('الإنجليزي', [('English for Kids', '/kids-english/'), ('احكي إنجليزي', '/adults-english/')]),
    'ai/index.html': ('الذكاء الاصطناعي', [('إتقان الذكاء الاصطناعي', '/ai-basics/')]),
    'teacher/index.html': ('المعلم الرقمي', [('كن معلم رقمي', '/digital-teacher/')]),
    'marketing/index.html': ('التسويق والإعلانات', [('إعلانك يبيع', '/ialanak-yabee/'),
                                                    ('ماستر كلاس: الإعلانات الممولة من الصفر', '/ads-from-zero/')]),
}
# pages that must stay out of the index (kept crawlable so the tag is seen)
NOINDEX = {
    'lp.html': 'ad landing page: same content as the course pages, built for paid traffic',
}
CATS = {'cat-kids': ('إنجليزي الأطفال', '/blog/cat-kids/'),
        'cat-adults': ('إنجليزي الكبار', '/blog/cat-adults/'),
        'cat-ai': ('الذكاء الاصطناعي', '/blog/cat-ai/'),
        'cat-teacher': ('المعلّم الرقمي', '/blog/cat-teacher/'),
        'cat-marketing': ('التسويق والإعلانات', '/blog/cat-marketing/')}
CAT_BY_LABEL = {v[0]: k for k, v in CATS.items()}

# article title overrides: (keyword-led, <= 60 chars). Default: H1 + suffix, or H1 alone if too long.
ARTICLE_TITLES = {
    'best-age-to-start-english-for-kids': 'ما أفضل عمر لتعليم الطفل الإنجليزية؟' + SUFFIX,
    'how-long-does-child-need-to-learn-english': 'كم يحتاج الطفل ليتعلم الإنجليزية؟' + SUFFIX,
    'how-to-choose-english-books-and-picture-stories-for-kids': 'قصص وكتب إنجليزي للأطفال: كيف أختارها؟' + SUFFIX,
    'how-to-choose-online-english-course-for-kids': 'كورس إنجليزي أونلاين للأطفال: كيف تختار؟' + SUFFIX,
    'small-group-vs-private-english-for-kids': 'مجموعة صغيرة أم دروس خصوصية لطفلك بالإنجليزي؟',
    'what-is-phonics-for-kids': 'ما هو الفونكس (Phonics) وكيف يعلّم طفلك القراءة؟',
    'cefr-levels-explained': 'مستويات الإنجليزية A1 وA2 وB1 وB2: كيف أعرف مستواي؟',
    'english-foundation-or-conversation-course': 'كورس تأسيس أم كورس محادثة إنجليزي؟ كيف تختار',
    'why-small-groups-help-adults-speak-english': 'لماذا المجموعات الصغيرة أفضل لمحادثة الإنجليزية؟',
    'how-to-choose-online-english-course-for-adults': 'كورس إنجليزي أونلاين للكبار: كيف تختار؟' + SUFFIX,
    'common-mistakes-new-online-teachers': 'أخطاء المعلم في بداية التدريس أونلاين وكيف تتجنبها',
    'how-to-deal-with-shy-silent-students-online': 'كيف أتعامل مع صمت وخجل الطلاب في الصف الأونلاين؟',
    'english-homework-for-kids-how-much-and-how-to-help': 'الواجب المنزلي بالإنجليزية: كم يكفي وكيف أساعد طفلي؟',
}
ARTICLE_DESC = {
    'how-to-choose-online-english-course-for-adults': 'كيف تختار كورس إنجليزي أونلاين للكبار؟ معايير واضحة: تقييم المستوى، حجم المجموعة، المنهج، وقت المحادثة، والمواعيد، وأسئلة تسألها قبل التسجيل.',
}

# course pages (program.html?c=slug), rendered in the browser from api/courses/<slug>.json
COURSE_META = {
    'kids-foundation-a0': ('كورس إنجليزي للأطفال المبتدئين مع الفونكس' + SUFFIX,
                           'المستوى التأسيسي لإنجليزي الأطفال من ٦ إلى ١٣ سنة: أصوات الحروف بالفونكس وقراءة كلمات بسيطة والتعريف بالنفس. حصص مباشرة على زوم بمجموعات صغيرة.'),
    'kids-level1-a0plus': ('إنجليزي الأطفال أونلاين: المستوى الأول' + SUFFIX,
                           'المستوى الأول لإنجليزي الأطفال من ٦ إلى ١٣ سنة على Super Minds 1 وOxford Phonics World: جمل ومحادثة عن المدرسة والألعاب والبيت، حصص مباشرة على زوم.'),
    'kids-level2-a1': ('إنجليزي الأطفال أونلاين: المستوى الثاني' + SUFFIX,
                       'المستوى الثاني لإنجليزي الأطفال: الأصوات الطويلة والمضارع البسيط والكلام عن اليوم والمدينة والتسوق. حصص مباشرة على زوم بمجموعات من ٦ إلى ٨ أطفال.'),
    'kids-level3-a2': ('إنجليزي الأطفال أونلاين: المستوى الثالث' + SUFFIX,
                       'المستوى الثالث لإنجليزي الأطفال: تراكيب صوتية أصعب ومقارنة وماضٍ بسيط ومحادثة أطول. حصص مباشرة على زوم بمجموعات صغيرة.'),
    'kids-conversation-club': ('نادي محادثة إنجليزي للأطفال أونلاين' + SUFFIX,
                               'نادي محادثة إنجليزي للأطفال بعد المستوى الثالث: حوارات وقصص وتمثيل أدوار بمجموعة صغيرة على زوم، ليتكلم طفلك بثقة.'),
    'adults-foundation': ('كورس إنجليزي للكبار من الصفر (A1)' + SUFFIX,
                          'كورس تأسيس إنجليزي للكبار من الصفر على منهج Cambridge Evolve 1 (مستوى A1)، حصتان بالأسبوع على زوم بمجموعات من ٦ إلى ٩ طلاب، بعد تقييم مستوى.'),
    'adults-conversation': ('دورة محادثة إنجليزي للكبار أونلاين' + SUFFIX,
                            'دورة محادثة إنجليزي للكبار على منهج Cambridge Evolve 2 (مستوى A2): تتدرّب على الكلام وتكسر حاجز الخوف بمجموعة صغيرة وحصص مباشرة على زوم.'),
    'digital-teacher': ('كن معلم رقمي: كورس التدريس أونلاين' + SUFFIX,
                        'كورس كن معلم رقمي للمعلمين والمدربين: من خبرتك لكورسك الأول. ١٠ جلسات لايف بشهر على Google Meet: منهج، ذكاء اصطناعي، محتوى، ووين تنشر شغلك.'),
}

AR_DIGITS = str.maketrans('٠١٢٣٤٥٦٧٨٩', '0123456789')
MONTHS = {'يناير': 1, 'فبراير': 2, 'مارس': 3, 'أبريل': 4, 'ابريل': 4, 'مايو': 5, 'يونيو': 6, 'يوليو': 7,
          'أغسطس': 8, 'اغسطس': 8, 'سبتمبر': 9, 'أكتوبر': 10, 'اكتوبر': 10, 'نوفمبر': 11, 'ديسمبر': 12}


def text(s):
    """HTML fragment -> plain text."""
    s = re.sub(r'<[^>]+>', ' ', s)
    return ' '.join(html.unescape(s).split())


def attr(s):
    return html.escape(s, quote=True)


def ld(obj):
    return '<script type="application/ld+json">' + json.dumps(obj, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/') + '</script>'


# FAQ items about paying or refunds are left out of structured data (they stay visible on the page)
NO_FAQ = re.compile(r'دفع|استرجاع|استرداد')


def faq_from(body):
    """Visible FAQ items: <details><summary>Q</summary><p>A</p></details> in the static HTML (scripts ignored)."""
    body = re.sub(r'<script\b.*?</script>', '', body, flags=re.S)
    if 'class="faq"' not in body:
        return []
    return [{'@type': 'Question', 'name': text(q), 'acceptedAnswer': {'@type': 'Answer', 'text': text(a)}}
            for q, a in re.findall(r'<details><summary>(.*?)</summary>(.*?)</details>', body, flags=re.S)
            if not NO_FAQ.search(q + a)]


def crumbs(items):
    return {'@type': 'BreadcrumbList', 'itemListElement': [
        {'@type': 'ListItem', 'position': i + 1, 'name': n, 'item': SITE + u} for i, (n, u) in enumerate(items)]}


def head_block(title, desc, url, og_type='website', extra_ld=None, robots=None, image=OG_IMAGE):
    t = title
    parts = []
    if robots:
        parts.append(f'<meta name="robots" content="{robots}">')
    parts.append(f'<meta name="description" content="{attr(desc)}">')
    if url:
        parts.append(f'<link rel="canonical" href="{SITE}{url}">')
    parts += [
        f'<meta property="og:type" content="{og_type}">',
        '<meta property="og:locale" content="ar_AR">',
        f'<meta property="og:site_name" content="{BRAND}">',
        f'<meta property="og:title" content="{attr(t)}">',
        f'<meta property="og:description" content="{attr(desc)}">',
    ]
    if url:
        parts.append(f'<meta property="og:url" content="{SITE}{url}">')
    parts += [
        f'<meta property="og:image" content="{image}">',
        '<meta property="og:image:width" content="1200">',
        '<meta property="og:image:height" content="630">',
        f'<meta property="og:image:alt" content="{BRAND}: إنجليزي، ذكاء اصطناعي، معلم رقمي، وتسويق وإعلانات">',
        '<meta name="twitter:card" content="summary_large_image">',
        f'<meta name="twitter:title" content="{attr(t)}">',
        f'<meta name="twitter:description" content="{attr(desc)}">',
        f'<meta name="twitter:image" content="{image}">',
    ]
    if extra_ld:
        parts.append(ld({'@context': 'https://schema.org', '@graph': extra_ld}))
    return '<!-- seo:start -->\n' + '\n'.join(parts) + '\n<!-- seo:end -->'


def apply(path, title, block, strip_robots=True):
    fp = os.path.join(ROOT, path)
    s = open(fp, encoding='utf-8').read()
    head, sep, rest = s.partition('</head>')
    assert sep, path
    head = re.sub(r'\n?<!-- seo:start -->.*?<!-- seo:end -->', '', head, flags=re.S)
    head = re.sub(r'<meta name="description"[^>]*>', '', head)
    head = re.sub(r'<meta (?:property|name)="(?:og|twitter):[^"]*"[^>]*>', '', head)
    head = re.sub(r'<link rel="canonical"[^>]*>\n?', '', head)
    head = re.sub(r'<script type="application/ld\+json">.*?</script>', '', head, flags=re.S)
    if strip_robots:
        head = re.sub(r'<meta name="robots"[^>]*>\n?', '', head)
    head, n = re.subn(r'<title>.*?</title>', lambda m: '<title>' + html.escape(title, quote=False) + '</title>\n' + block, head, count=1, flags=re.S)
    assert n == 1, path
    if 'rel="icon"' not in head:
        head = head.replace('<!-- seo:end -->', '<!-- seo:end -->\n<link rel="icon" type="image/png" href="/favicon.png">', 1)
    head = re.sub(r'\n{3,}', '\n\n', head)
    out = head + sep + rest
    if out != s:
        open(fp, 'w', encoding='utf-8').write(out)
    return s.split('</head>', 1)[1]


def git_date(path):
    try:
        d = subprocess.run(['git', '-C', ROOT, 'log', '-1', '--format=%cs', '--', path],
                           capture_output=True, text=True).stdout.strip()
    except Exception:
        d = ''
    return d or None


sitemap = []  # (url, lastmod, priority)
problems = []


def check_len(where, title, desc):
    if len(title) > 60:
        problems.append(f'title > 60 ({len(title)}): {where}')
    if len(desc) > 155:
        problems.append(f'description > 155 ({len(desc)}): {where}')


# ---- static pages
for path, (title, desc, url, prio) in PAGES.items():
    s = open(os.path.join(ROOT, path), encoding='utf-8').read()
    body = s.split('</head>', 1)[1]
    graph = []
    if path == 'index.html':
        graph += [ORG_FULL, WEBSITE]
    elif path == 'about.html':
        graph += [ORG_FULL, {'@type': 'AboutPage', 'url': SITE + url, 'name': title, 'about': {'@id': ORG_ID}, 'inLanguage': 'ar'}]
    elif path in HUBS:
        name, items = HUBS[path]
        graph += [{'@type': 'CollectionPage', 'url': SITE + url, 'name': title.replace(SUFFIX, ''), 'inLanguage': 'ar',
                   'isPartOf': {'@id': WEB_ID}, 'publisher': {'@id': ORG_ID},
                   'mainEntity': {'@type': 'ItemList', 'itemListElement': [
                       {'@type': 'ListItem', 'position': i + 1, 'name': n, 'url': SITE + u} for i, (n, u) in enumerate(items)]}},
                  crumbs([('الرئيسية', '/'), (name, url)])]
    elif path.startswith('blog/cat-') or path == 'blog/index.html':
        name = text(re.search(r'<h1>(.*?)</h1>', body).group(1))
        items = [('الرئيسية', '/'), ('المقالات', '/blog/')]
        if path != 'blog/index.html':
            items.append((name, url))
        graph += [{'@type': 'CollectionPage', 'url': SITE + url, 'name': name, 'inLanguage': 'ar',
                   'isPartOf': {'@id': WEB_ID}}, crumbs(items)]
    elif path == 'resources/index.html':
        graph += [{'@type': 'CollectionPage', 'url': SITE + url, 'name': title.replace(SUFFIX, ''), 'inLanguage': 'ar',
                   'isPartOf': {'@id': WEB_ID}, 'publisher': {'@id': ORG_ID},
                   'mainEntity': {'@type': 'ItemList', 'itemListElement': [
                       {'@type': 'ListItem', 'position': i + 1, 'name': b['title'], 'url': f"{SITE}/free/{b['slug']}/"}
                       for i, b in enumerate(BOOKLETS)]}},
                  crumbs([('الرئيسية', '/'), ('المكتبة', url)])]
    elif path in BOOKLET_PAGES:
        b = BOOKLET_PAGES[path]
        tname, thub, _ = TRACK_NAMES[b['track']]
        doc = {'@type': 'DigitalDocument', '@id': SITE + url + '#document', 'name': b['title'],
               'description': b['seo_desc'], 'inLanguage': 'ar', 'encodingFormat': 'application/pdf',
               'url': SITE + url, 'image': f"{SITE}/free/covers/{b['slug']}-card.webp",
               'learningResourceType': b['kind'], 'audience': {'@type': 'Audience', 'audienceType': b['who']},
               'publisher': {'@id': ORG_ID}, 'author': {'@id': ORG_ID}, 'isPartOf': {'@id': SITE + '/resources/'}}
        if b['track'] != 'gen':
            doc['about'] = {'@type': 'Thing', 'name': 'المسار ' + tname, 'url': SITE + thub}
        graph += [{'@type': 'WebPage', 'url': SITE + url, 'name': b['title'], 'inLanguage': 'ar',
                   'isPartOf': {'@id': WEB_ID}, 'mainEntity': {'@id': SITE + url + '#document'},
                   'primaryImageOfPage': f"{SITE}/free/covers/{b['slug']}-card.webp"}, doc,
                  crumbs([('الرئيسية', '/'), ('المكتبة', '/resources/'), (b['title'], url)])]
    elif path in ('level-test.html', 'assessment.html', 'stories.html', 'courses.html', 'contact.html'):
        graph += [{'@type': 'WebPage', 'url': SITE + url, 'name': title.replace(SUFFIX, ''), 'inLanguage': 'ar',
                   'isPartOf': {'@id': WEB_ID}, 'publisher': {'@id': ORG_ID}}]
    faq = faq_from(body)
    if faq:
        graph.append({'@type': 'FAQPage', 'url': SITE + url, 'mainEntity': faq})
    check_len(path, title, desc)
    # og/twitter: PNG (WhatsApp and some apps don't preview WebP); the page itself uses the WebP files
    img = f"{SITE}/free/covers/{BOOKLET_PAGES[path]['slug']}-card.png" if path in BOOKLET_PAGES else OG_IMAGE
    apply(path, title, head_block(title, desc, url, extra_ld=graph or None, image=img))
    sitemap.append((SITE + url, git_date(path), prio))

# ---- noindex pages
for path in NOINDEX:
    s = open(os.path.join(ROOT, path), encoding='utf-8').read()
    title = re.search(r'<title>(.*?)</title>', s, re.S).group(1)
    apply(path, title, '<!-- seo:start -->\n<meta name="robots" content="noindex, follow">\n<!-- seo:end -->')

# ---- articles
articles = []
for fp in sorted(glob.glob(os.path.join(ROOT, 'blog/*/index.html'))):
    slug = fp.split('/')[-2]
    if slug.startswith('cat-'):
        continue
    path = f'blog/{slug}/index.html'
    s = open(fp, encoding='utf-8').read()
    body = s.split('</head>', 1)[1]
    h1 = text(re.search(r'<h1>(.*?)</h1>', body).group(1))
    old_desc = re.search(r'<meta name="description" content="(.*?)"', s)
    desc = ARTICLE_DESC.get(slug) or html.unescape(old_desc.group(1))
    cur = re.search(r'<title>(.*?)</title>', s, re.S)
    cur = html.unescape(cur.group(1)).strip() if cur else ''
    title = (ARTICLE_TITLES.get(slug) or (cur if cur.endswith(SUFFIX) and len(cur) <= 60 else None)
             or (h1 + SUFFIX if len(h1 + SUFFIX) <= 60 else h1))
    url = f'/blog/{slug}/'
    meta = re.search(r'class="muted ameta">(.*?)</p>', body)
    cat_label, published = None, None
    if meta:
        bits = [b.strip() for b in re.split(r'[·|]', text(meta.group(1)))]
        cat_label = bits[0]
        m = re.match(r'(\S+)\s+(\S+)\s+(\S+)', bits[1].translate(AR_DIGITS)) if len(bits) > 1 else None
        if m and m.group(2) in MONTHS:
            published = f'{int(m.group(3)):04d}-{MONTHS[m.group(2)]:02d}-{int(m.group(1)):02d}'
    cat = CAT_BY_LABEL.get(cat_label)
    post = {'@type': 'BlogPosting', '@id': SITE + url + '#article', 'mainEntityOfPage': SITE + url,
            'headline': h1, 'description': desc, 'inLanguage': 'ar', 'image': OG_IMAGE,
            'author': {'@type': 'Organization', '@id': ORG_ID, 'name': BRAND, 'url': SITE + '/'},
            'publisher': ORG_REF, 'isPartOf': {'@id': WEB_ID}}
    if published:
        post['datePublished'] = published
    if cat:
        post['articleSection'] = CATS[cat][0]
    items = [('الرئيسية', '/'), ('المقالات', '/blog/')]
    if cat:
        items.append(CATS[cat])
    items.append((h1, url))
    graph = [post, crumbs(items)]
    faq = faq_from(body)
    if faq:
        graph.append({'@type': 'FAQPage', 'url': SITE + url, 'mainEntity': faq})
    check_len(path, title, desc)
    apply(path, title, head_block(title, desc, url, og_type='article', extra_ld=graph))
    sitemap.append((SITE + url, git_date(path), '0.6'))
    articles.append((cat, h1, url, desc))

# ---- story pages (data: tools/stories_data.py, pages: tools/stories_build.py)
story_rows = []
for path, st in STORY_PAGES.items():
    if not os.path.isfile(os.path.join(ROOT, path)):
        continue
    url = f"/stories/{st['slug']}/"
    title, desc = story_title(st), story_desc(st)
    lv = st['level']
    work = {'@type': 'CreativeWork', '@id': SITE + url + '#story', 'name': st['title'],
            'alternateName': 'قصة ' + st['title'] + ' بالإنجليزي مع الترجمة', 'description': summary_of(st),
            'genre': 'قصة قصيرة مصورة', 'inLanguage': ['en', 'ar'], 'image': SITE + '/' + st['cover'],
            'educationalLevel': st['label'] + ' (' + lv['cefr'] + ')', 'learningResourceType': 'قصة إنجليزي مصورة مع الترجمة',
            'audience': {'@type': 'EducationalAudience', 'educationalRole': 'student',
                         'audienceType': 'أطفال من ٦ إلى ١٣ سنة' if lv['kids'] else 'كبار يتعلّمون الإنجليزية'},
            'publisher': {'@id': ORG_ID}, 'author': {'@id': ORG_ID}, 'isPartOf': {'@id': SITE + '/stories.html'}}
    if topic_of(st):
        work['about'] = topic_of(st)
    graph = [{'@type': 'WebPage', 'url': SITE + url, 'name': title.replace(SUFFIX, ''), 'inLanguage': 'ar',
              'isPartOf': {'@id': WEB_ID}, 'mainEntity': {'@id': SITE + url + '#story'},
              'primaryImageOfPage': SITE + '/' + st['cover']}, work,
             crumbs([('الرئيسية', '/'), ('القصص المصورة', '/stories.html'), (st['title'], url)])]
    check_len(path, title, desc)
    apply(path, title, head_block(title, desc, url, extra_ld=graph))
    sitemap.append((SITE + url, git_date(path), '0.5'))
    story_rows.append((st, title, url, desc))

# ---- course pages (one HTML file, content chosen by ?c=slug in the browser)
courses = {}
for slug, (title, desc) in COURSE_META.items():
    d = json.load(open(os.path.join(ROOT, f'api/courses/{slug}.json'), encoding='utf-8'))
    c, sales = d['course'], d.get('sales', {})
    L, X = sales.get('live', {}), d.get('extra', {})
    url = f'/program.html?c={slug}'
    course = {'@type': 'Course', '@id': SITE + url + '#course', 'name': c['title'], 'description': sales.get('sub') or c['summary'],
              'url': SITE + url, 'inLanguage': 'ar', 'provider': ORG_REF,
              'isAccessibleForFree': False}
    if L.get('level'):
        course['educationalLevel'] = L['level']
    if L.get('age'):
        course['audience'] = {'@type': 'EducationalAudience', 'audienceType': L['age'].replace('للأعمار', 'أطفال بأعمار').strip()}
    if c.get('outcomes'):
        course['teaches'] = c['outcomes']
    if c.get('price'):
        course['offers'] = {'@type': 'Offer', 'category': 'Paid', 'price': c['price'], 'priceCurrency': 'USD', 'url': SITE + url}
    inst = {'@type': 'CourseInstance', 'courseMode': 'Online', 'location': {'@type': 'VirtualLocation', 'name': 'Zoom'}}
    if L.get('sessionMinutes') and L.get('perWeek'):
        sched = {'@type': 'Schedule', 'repeatFrequency': 'Weekly',
                 'duration': f"PT{L['sessionMinutes'] * L['perWeek'] // 60}H{(L['sessionMinutes'] * L['perWeek']) % 60}M".replace('H0M', 'H')}
        if L.get('sessions'):
            sched['repeatCount'] = L['sessions'] // L['perWeek']
        inst['courseSchedule'] = sched
    course['hasCourseInstance'] = [inst]
    graph = [course, crumbs([('الرئيسية', '/'), ('البرامج', '/courses.html'), (c['title'], url)])]
    faq = [x for x in (X.get('faq') or sales.get('faq') or []) if not NO_FAQ.search(x['q'] + x['a'])]
    if faq:
        graph.append({'@type': 'FAQPage', 'url': SITE + url, 'mainEntity': [
            {'@type': 'Question', 'name': x['q'], 'acceptedAnswer': {'@type': 'Answer', 'text': x['a']}} for x in faq]})
    check_len('program ' + slug, title, desc)
    courses[slug] = {'t': title, 'd': desc, 'ld': {'@context': 'https://schema.org', '@graph': graph}}
    after = next(i for i, row in enumerate(sitemap) if row[0] == SITE + '/courses.html')  # programs right after the catalogue
    sitemap.insert(after + len(courses), (SITE + url.replace('&', '&amp;'), git_date(f'api/courses/{slug}.json'), '0.9'))

prog_title = 'كورسات إنجليزي أونلاين' + SUFFIX
prog_desc = PAGES['courses.html'][1]
script = ('<script>(function(){var M=' + json.dumps(courses, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/') +
          ';var s=new URLSearchParams(location.search).get("c"),m=s&&M.hasOwnProperty(s)?M[s]:null,h=document.head;'
          'function q(sel){return h.querySelector(sel)}'
          'if(!m){var r=document.createElement("meta");r.name="robots";r.content="noindex, follow";h.appendChild(r);return}'
          'var u="' + SITE + '/program.html?c="+s;document.title=m.t;'
          'q(\'meta[name="description"]\').content=m.d;'
          '["og:title","twitter:title"].forEach(function(k){var e=q(\'meta[property="\'+k+\'"],meta[name="\'+k+\'"]\');if(e)e.content=m.t});'
          '["og:description","twitter:description"].forEach(function(k){var e=q(\'meta[property="\'+k+\'"],meta[name="\'+k+\'"]\');if(e)e.content=m.d});'
          'var l=document.createElement("link");l.rel="canonical";l.href=u;h.appendChild(l);'
          'var o=document.createElement("meta");o.setAttribute("property","og:url");o.content=u;h.appendChild(o);'
          'var j=document.createElement("script");j.type="application/ld+json";j.text=JSON.stringify(m.ld);h.appendChild(j)})();</script>')
block = head_block(prog_title, prog_desc, '')
block = block.replace('<!-- seo:end -->', script + '\n<!-- seo:end -->')
apply('program.html', prog_title, block)

# ---- landing pages: hand-written <head>s (this script never edits them), listed in the sitemap only
LANDING = ['kids-english', 'adults-english', 'ai-basics', 'digital-teacher', 'ialanak-yabee', 'ads-from-zero']
for slug in LANDING:
    sitemap.append((SITE + '/' + slug + '/', git_date(slug + '/index.html'), '0.9'))

# ---- shared head scripts: analytics on every public page, the Vimeo facade where a page has one
def asset_tag(name):
    v = hashlib.md5(open(os.path.join(ROOT, name), 'rb').read()).hexdigest()[:8]
    return f'<script src="/{name}?v={v}" defer></script>'


def ensure_scripts(path):
    fp = os.path.join(ROOT, path)
    s = open(fp, encoding='utf-8').read()
    head, sep, rest = s.partition('</head>')
    assert sep, path
    for name in ('analytics.js', 'vfacade.js'):
        head = re.sub(r'\n?<script src="/' + re.escape(name) + r'\?v=[^"]*" defer></script>', '', head)
    names = ['analytics.js'] + (['vfacade.js'] if 'data-src="https://player.vimeo.com/' in rest else [])
    if path == 'index.html' and 'google-site-verification' not in head:
        head = head.rstrip() + '\n' + GSC_META
    m = re.match(r'(.*?)(\s*)$', head, re.S)
    head = m.group(1) + ''.join('\n' + asset_tag(n) for n in names) + m.group(2)
    out = head + sep + rest
    if out != s:
        open(fp, 'w', encoding='utf-8').write(out)


# Search Console (HTML tag method): paste the token in content="" and remove the comment marks.
# Written once; this script never rewrites or removes it afterwards.
GSC_META = '<!-- Google Search Console: الصق الرمز بـ content وشيل علامات التعليق --><!-- <meta name="google-site-verification" content=""> -->'
PUBLIC = (list(PAGES) + list(NOINDEX) + ['program.html', 'instructor.html']
          + [f'blog/{a[2].split("/")[2]}/index.html' for a in articles]
          + [slug + '/index.html' for slug in LANDING]
          + [f"stories/{r[0]['slug']}/index.html" for r in story_rows])
for path in PUBLIC:
    ensure_scripts(path)

# ---- sitemap.xml
seen, rows = set(), []
for loc, lastmod, prio in sitemap:
    if loc in seen:
        continue
    seen.add(loc)
    rows.append(f'  <url><loc>{loc}</loc>' + (f'<lastmod>{lastmod}</lastmod>' if lastmod else '') + f'<priority>{prio}</priority></url>')
open(os.path.join(ROOT, 'sitemap.xml'), 'w', encoding='utf-8').write(
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + '\n'.join(rows) + '\n</urlset>\n')

# ---- llms.txt (plain summary for AI assistants; facts only from the site's own files)
lines = [f'# {BRAND} (AFAQ Academy)', '',
         '> أكاديمية أونلاين بتعلّم ٤ مسارات ("بتعلّم ١ ٢ ٣ ٤"): ١ الإنجليزي للأطفال والكبار بحصص مباشرة على زوم ومجموعات صغيرة، '
         '٢ الذكاء الاصطناعي من الصفر، ٣ المعلّم الرقمي للتدريس أونلاين، ٤ التسويق والإعلانات الممولة على فيسبوك وإنستغرام. '
         'وفيها قصص إنجليزي مصورة واختبار مستوى. التسجيل عبر فورم صفحة كل كورس، والترتيب على واتساب.', '',
         '## المسارات الأربعة']
for hp, (hname, hitems) in HUBS.items():
    lines.append(f'- [{PAGES[hp][0].replace(SUFFIX, "")}]({SITE}{PAGES[hp][2]}): {PAGES[hp][1]}')
lines += ['', '## صفحات الكورسات']
for slug in LANDING:
    ls = open(os.path.join(ROOT, slug, 'index.html'), encoding='utf-8').read()
    lt = re.search(r'<title>(.*?)</title>', ls, re.S)
    ldsc = re.search(r'<meta name="description" content="(.*?)"', ls)
    if lt and ldsc:
        lines.append(f'- [{html.unescape(lt.group(1)).replace(SUFFIX, "").strip()}]({SITE}/{slug}/): {html.unescape(ldsc.group(1))}')
lines += ['', '## تفاصيل البرامج']
for slug, m in courses.items():
    c = m['ld']['@graph'][0]
    lines.append(f'- [{c["name"]}]({SITE}/program.html?c={slug}): {COURSE_META[slug][1]}')
lines += ['', '## اختبار المستوى والقصص والكتيبات',
          f'- [اختبار تحديد مستوى الإنجليزية]({SITE}/level-test.html): {PAGES["level-test.html"][1]}',
          f'- [تقييم مستوى واستشارة قبل التسجيل]({SITE}/assessment.html): {PAGES["assessment.html"][1]}',
          f'- [قصص إنجليزي مصورة للأطفال والكبار]({SITE}/stories.html): {PAGES["stories.html"][1]}',
          f'- [المكتبة: كتيبات PDF]({SITE}/resources/): {PAGES["resources/index.html"][1]}']
lines += [f"- [{b['title']}]({SITE}/free/{b['slug']}/): {b['seo_desc']}" for b in BOOKLETS]
lines += [
          '', '## عن الأكاديمية',
          f'- [من نحن]({SITE}/about.html): {PAGES["about.html"][1]}',
          f'- [تواصل معنا]({SITE}/contact.html): {PAGES["contact.html"][1]}']
lines += ['', '## القصص المصورة: صفحة لكل قصة (أول صفحتين مع الترجمة وكلمات القصة)']
lines += [f"- [{st['title']} ({st['label']})]({SITE}{url}): {summary_of(st)}" for st, _t, url, _d in story_rows]
for cat, (label, curl) in CATS.items():
    lines += ['', f'## مقالات: {label}', f'- [كل مقالات {label}]({SITE}{curl})']
    for c, h1, url, desc in articles:
        if c == cat:
            lines.append(f'- [{h1}]({SITE}{url}): {desc}')
open(os.path.join(ROOT, 'llms.txt'), 'w', encoding='utf-8').write('\n'.join(lines) + '\n')

print(f'{len(rows)} URLs in sitemap, {len(articles)} articles, {len(courses)} course pages')
for p in problems:
    print('WARN', p)
sys.exit(1 if problems else 0)
