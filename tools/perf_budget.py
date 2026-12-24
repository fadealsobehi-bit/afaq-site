#!/usr/bin/env python3
"""Performance budget for afaqskills.com (static, read from the files, no browser).

For each public page it adds up what a first visit downloads before the
`load` event: the HTML, stylesheets, scripts, fonts and images that are not
lazy, all as gzip sizes for text (GitHub Pages serves gzip) and raw sizes
for fonts and images. Third parties are listed by host, split into "at load"
(they compete with the page) and "after load / on tap" (they don't).

    python3 tools/perf_budget.py          # markdown table
    python3 tools/perf_budget.py --json

Estimates, not a lab test: no network, no real browser. Third-party sizes are
not measured (their hosts can't be reached from here), only named.
"""
import json
import os
import re
import sys
import zlib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BUDGET_KB = 300

PAGES = ['index.html', 'english/index.html', 'ai/index.html', 'teacher/index.html', 'marketing/index.html',
         'kids-english/index.html', 'adults-english/index.html', 'ai-basics/index.html',
         'digital-teacher/index.html', 'ialanak-yabee/index.html', 'ads-from-zero/index.html',
         'courses.html', 'program.html', 'level-test.html', 'assessment.html', 'stories.html',
         'resources/index.html', 'blog/index.html', 'about.html', 'contact.html',
         'free/ai-4-questions/index.html', 'free/kids-english-at-home/index.html']
LANDING = {'kids-english', 'adults-english', 'ai-basics', 'digital-teacher', 'ialanak-yabee', 'ads-from-zero'}


def gz(b):
    return len(zlib.compress(b, 6))


def local(path_from_page, page):
    """Resolve a src/href to a repo file, or None for external."""
    u = path_from_page.split('#')[0].split('?')[0]
    if re.match(r'^(https?:)?//', u) or u.startswith('data:') or '{{' in u or '${' in u or not u:
        return None
    base = BASE.get(page, os.path.dirname(page))
    fp = os.path.normpath(os.path.join(ROOT, u.lstrip('/')) if u.startswith('/') else os.path.join(ROOT, base, u))
    return fp if os.path.isfile(fp) else None


def fonts_for(css_text):
    """Self-hosted Tajawal files a page will fetch: the weights its CSS uses, Arabic + Latin subsets."""
    weights = set(re.findall(r'font-weight:\s*(\d00)', css_text)) | {'400'}
    files = []
    for w in sorted(weights):
        for sub in ('arabic', 'latin'):
            fp = os.path.join(ROOT, 'fonts', f'tajawal-{sub}-{w}.woff2')
            if os.path.isfile(fp):
                files.append(fp)
    return files


BASE = {}


def measure(page):
    s = open(os.path.join(ROOT, page), encoding='utf-8').read()
    if re.search(r'<base href="/">', s):
        BASE[page] = ''
    b = s.encode('utf-8')
    row = {'page': page, 'html': gz(b), 'css': 0, 'js': 0, 'fonts': 0, 'img': 0, 'json': 0,
           'tp_load': set(), 'tp_later': set(), 'notes': []}
    css_text = ''
    for m in re.finditer(r'<style[^>]*>(.*?)</style>', s, re.S):
        css_text += m.group(1)
    css_text += ' '.join(re.findall(r'style="([^"]*)"', s))
    for m in re.finditer(r'<link\b[^>]*>', s):
        tag = m.group(0)
        href = re.search(r'href="([^"]+)"', tag)
        if not href:
            continue
        href = href.group(1)
        if 'rel="stylesheet"' in tag:
            fp = local(href, page)
            if fp:
                t = open(fp, 'rb').read()
                row['css'] += gz(t)
                css_text += t.decode('utf-8', 'ignore')
            else:
                row['tp_load'].add(re.sub(r'^https?://([^/]+).*$', r'\1', href))
        elif 'rel="preload"' in tag and 'as="font"' in tag:
            pass  # counted with the fonts below
    if 'fonts.css' in s or 'fonts-lp.css' in s:
        files = fonts_for(css_text)
        if 'fonts-lp.css' in s:  # landing pages: 500-900 only
            files = [f for f in files if not f.endswith('-400.woff2')]
        row['fonts'] += sum(os.path.getsize(f) for f in files)
    if 'fonts.googleapis.com/css' in s:
        row['tp_load'].add('fonts.gstatic.com')
        row['notes'].append('Tajawal from Google (render-blocking CSS + ~8 woff2)')
        # same font files as the self-hosted copy: count their sizes as the estimate
        ws = re.search(r'Tajawal:wght@([\d;]+)', s)
        for w in (ws.group(1).split(';') if ws else []):
            for sub in ('arabic', 'latin'):
                fp = os.path.join(ROOT, 'fonts', f'tajawal-{sub}-{w}.woff2')
                if os.path.isfile(fp):
                    row['fonts'] += os.path.getsize(fp)
        row['fonts'] += 1024  # the Google CSS itself
    for m in re.finditer(r'<script\b([^>]*)>', s):
        src = re.search(r'src="([^"]+)"', m.group(1))
        if not src:
            continue
        fp = local(src.group(1), page)
        if fp:
            row['js'] += gz(open(fp, 'rb').read())
            if os.path.basename(fp) == 'app.js':
                sj = os.path.join(ROOT, 'api/site.json')
                row['json'] += gz(open(sj, 'rb').read())
        else:
            row['tp_load'].add(re.sub(r'^https?://([^/]+).*$', r'\1', src.group(1)))
    for m in re.finditer(r'<img\b[^>]*>', s):
        tag = m.group(0)
        if 'loading="lazy"' in tag or ' hidden' in tag:
            continue
        src = re.search(r'src="([^"]+)"', tag)
        fp = src and local(src.group(1), page)
        if fp:
            row['img'] += os.path.getsize(fp)
    # third parties started by the page itself
    for m in re.finditer(r'<iframe\b[^>]*>', s):
        tag = m.group(0)
        if re.search(r'\ssrc="https://player\.vimeo\.com', tag):
            row['tp_load'].add('player.vimeo.com (autoplay iframe)')
        elif 'data-src="https://player.vimeo.com' in tag:
            row['tp_later'].add('player.vimeo.com (after load, in view)')
    if re.search(r"vimeo\.com/video/'\s*\+", s):
        row['tp_later'].add('player.vimeo.com (on tap)')
    pixel_inline = 'fbevents.js' in s
    pixel_app = 'app.js' in s
    later_pixel = re.search(r'afaqLater|addEventListener\(\'load\'.*?fbevents|pixelLater', s, re.S)
    if pixel_inline or pixel_app:
        app = open(os.path.join(ROOT, 'app.js'), encoding='utf-8').read()
        deferred = ('PIXEL_LATER' in s) or (pixel_app and not pixel_inline and 'PIXEL_LATER' in app)
        (row['tp_later'] if deferred else row['tp_load']).add('connect.facebook.net (Meta Pixel)')
    if 'analytics.js' in s:
        an = open(os.path.join(ROOT, 'analytics.js'), encoding='utf-8').read() if os.path.isfile(os.path.join(ROOT, 'analytics.js')) else ''
        gid = re.search(r"GA4_ID\s*=\s*'([^']*)'", an)
        if gid and gid.group(1):
            row['tp_later'].add('googletagmanager.com (GA4, after load)')
    row['total'] = row['html'] + row['css'] + row['js'] + row['json'] + row['fonts'] + row['img']
    row['tp_load'] = sorted(row['tp_load'])
    row['tp_later'] = sorted(row['tp_later'])
    return row


def kb(n):
    return f'{n / 1024:.0f}'


def main():
    rows = [measure(p) for p in PAGES if os.path.isfile(os.path.join(ROOT, p))]
    if '--json' in sys.argv:
        print(json.dumps(rows, ensure_ascii=False, indent=1))
        return
    print('| الصفحة | HTML | CSS | JS (+JSON) | خطوط | صور | المجموع KB | طرف تالت وقت التحميل | طرف تالت بعد التحميل/بالضغط |')
    print('|---|---:|---:|---:|---:|---:|---:|---|---|')
    for r in rows:
        flag = ' ⚠️' if r['total'] / 1024 > BUDGET_KB else ''
        print(f"| {r['page'].replace('/index.html', '/')} | {kb(r['html'])} | {kb(r['css'])} | {kb(r['js'])}"
              f"{'+' + kb(r['json']) if r['json'] else ''} | {kb(r['fonts'])} | {kb(r['img'])} | **{kb(r['total'])}**{flag} | "
              f"{'، '.join(r['tp_load']) or '—'} | {'، '.join(r['tp_later']) or '—'} |")


if __name__ == '__main__':
    main()
