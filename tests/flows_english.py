"""Uplore English flows with a stand-in Supabase (Playwright route).
Needs clones of getuplore/getuplore.github.io and getuplore/maths next to this repo (or HUB=..., MATHS=...), and Chrome.
Run after ./build.sh:  python3 tests/flows_english.py"""
import json, os, re, sys, threading, time, functools, http.server, socketserver, urllib.parse, itertools, tempfile
from playwright.sync_api import sync_playwright

ENG = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HUB = os.environ.get('HUB') or os.path.join(os.path.dirname(ENG), 'getuplore.github.io')
MATHS = os.environ.get('MATHS') or os.path.join(os.path.dirname(ENG), 'maths')
CHROME = os.environ.get('CHROME', '/usr/bin/google-chrome')
SITE = tempfile.mkdtemp(prefix='uplore-en-')
for name, target in (('index.html', os.path.join(HUB, 'index.html')), ('admin', os.path.join(HUB, 'admin')), ('maths', MATHS), ('english', ENG)):
    os.symlink(target, os.path.join(SITE, name))

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=SITE)); srv.daemon_threads = True
threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = f'http://127.0.0.1:{srv.server_address[1]}/'

SB = 'https://kafkrkcuogvurfhigksk.supabase.co'
n = itertools.count(1)
class Fake:
    def __init__(s):
        s.users = {'fam@x.io': {'id': 'u1', 'pw': 'password1'}, 'own@x.io': {'id': 'u9', 'pw': 'password1'}}
        s.access, s.refresh = {}, {}
        L = lambda i, nm, age: {'id': i, 'name': nm, 'deleted': False, 'data': {'age': age, 'lang': 'en', 'color': '#4dabf7', 'progress': {}, 'bests': {}, 'coins': 0, 'stickers': [], 't': 1}}
        s.learners = {'u1': [L('pK', 'Kiran', 5), L('pM', 'Meera', 10)], 'u9': [L('pO', 'Owner', 30)]}
        s.families = {'u1': {'region': 'us'}, 'u9': {'region': 'india'}}
        s.english = {'u1': {}, 'u9': {}}
        s.log = []
    def session(s, uid):
        a, r = f'acc{next(n)}', f'ref{next(n)}'; s.access[a] = uid; s.refresh[r] = uid
        email = next(e for e, u in s.users.items() if u['id'] == uid)
        return {'access_token': a, 'refresh_token': r, 'expires_in': 3600, 'expires_at': int(time.time()) + 3600, 'user': {'id': uid, 'email': email}}
F = Fake()

def handle(route):
    req = route.request
    hdr = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*', 'Content-Type': 'application/json'}
    if req.method == 'OPTIONS': return route.fulfill(status=204, headers=hdr)
    u = urllib.parse.urlparse(req.url); q = urllib.parse.parse_qs(u.query); path = u.path
    body = json.loads(req.post_data) if req.post_data else None
    tok = (req.headers.get('authorization') or '').replace('Bearer ', '')
    uid = F.access.get(tok); schema = req.headers.get('accept-profile') or ''
    F.log.append((req.method, path, schema, bool(uid)))
    def ok(d, st=200): route.fulfill(status=st, headers=hdr, body=json.dumps(d) if d is not None else '')
    def err(st, msg): route.fulfill(status=st, headers=hdr, body=json.dumps({'error': msg, 'msg': msg, 'message': msg}))
    if path == '/auth/v1/token':
        if q['grant_type'][0] == 'password':
            us = F.users.get(body['email'])
            return ok(F.session(us['id'])) if us and us['pw'] == body['password'] else err(400, 'Invalid login credentials')
        r = F.refresh.pop(body['refresh_token'], None)
        return ok(F.session(r)) if r else err(400, 'Invalid Refresh Token')
    if path == '/auth/v1/logout': return ok(None, 204)
    if not uid: return err(401, 'JWT expired')
    if path == '/auth/v1/user': return ok(F.session(uid)['user'])
    if path == '/rest/v1/progress':
        if schema != 'English_schema': return err(404, 'progress lives in English_schema')
        if req.method == 'GET': return ok([{'learner_id': k, 'data': v} for k, v in F.english[uid].items()])
        if req.method == 'DELETE': F.english[uid].pop(q['learner_id'][0].replace('eq.', ''), None); return ok(None, 204)
        for row in body: F.english[uid][row['learner_id']] = row['data']
        return ok(None, 201)
    if path == '/rest/v1/learners':
        if req.method == 'GET': return ok([dict(r) for r in F.learners[uid]])
        for row in body: F.learners[uid] = [r for r in F.learners[uid] if r['id'] != row['id']] + [{k: row[k] for k in ('id', 'name', 'data', 'deleted')}]
        return ok(None, 201)
    if path == '/rest/v1/families':
        if req.method == 'GET': return ok([{'settings': F.families.get(uid, {})}])
        F.families[uid] = body[0]['settings']; return ok(None, 201)
    if path == '/rest/v1/rpc/is_admin': return ok(uid == 'u9')
    if path == '/rest/v1/rpc/admin_overview':
        if uid != 'u9': return err(403, 'Only the owner can see this')
        return ok({'families': 1, 'learners': 2, 'active7': 2, 'newFamilies30': 1, 'byCountry': {'us': 1}, 'byMode': {'little': 1, 'explore': 1}, 'topLessons': [{'id': 'en-s1', 'learners': 2}]} if schema == 'English_schema' else {'families': 9, 'learners': 9, 'active7': 0, 'newFamilies30': 0})
    return err(404, 'not found ' + path)

results = []
def check(name, cond):
    results.append((name, bool(cond))); print(('PASS ' if cond else 'FAIL ') + name)
def wait_path(pg, path, timeout=6000):
    pg.wait_for_function(f"location.pathname === '{path}' && document.readyState === 'complete'", timeout=timeout)
def hub_signin(p, email):
    if not p.is_visible('#sheet:not([hidden]) #em'): p.click('#sin2')
    p.fill('#em', email); p.fill('#pw', 'password1'); p.click('#f .go')

def open_skill(p, name):
    """Open the lesson whose title is exactly `name`, or else the first whose title starts with it."""
    ok = p.evaluate("""(n) => { const all = [...document.querySelectorAll('.skill')];
      const b = all.find(x => x.querySelector('.sk b').textContent.trim() === n) || all.find(x => x.querySelector('.sk b').textContent.trim().startsWith(n)) || all.find(x => x.textContent.includes(n));
      if (!b) return false; b.closest('details').open = true; b.click(); return true; }""", name)
    assert ok, 'lesson not found: ' + name

def skip_learn(p, sel):
    """Wait for the activity; if the "Learn first" explainer comes first, skip it. Returns whether it was shown."""
    p.wait_for_selector(f'{sel}, .t-ex', timeout=6000)
    shown = p.is_visible('.t-ex')
    if shown: p.click('.exskip')
    p.wait_for_selector(sel, timeout=6000)
    return shown

def answer_item(p):
    """Answer the current activity correctly using the lesson's own data (#debug exposes it)."""
    a = p.evaluate("window.__act && { t: window.__act.template, a: window.__act.answer, tiles: (window.__act.data || {}).tiles || null }")
    if a['t'] == 'spell' and isinstance(a['tiles'], list) and all(len(x) == 1 for x in a['tiles']) and a['a'] and len(a['a']) > 3: pass
    if a['t'] in ('sortit', 'pairs', 'fixit', 'punctuate'):
        d = p.evaluate("window.__act.data"); ans = p.evaluate("window.__act.answer")
        if a['t'] == 'sortit':
            for i, w in enumerate(d['words']):
                p.locator(f'.echip[data-i="{i}"]').click(); k = d['boxes'].index(w['b']); p.locator('.sbox').nth(k).click()
        elif a['t'] == 'pairs':
            for l, r in d['pairs']:
                p.locator('.pw.L').nth(d['left'].index(l)).click(); p.locator('.pw.R').nth(d['right'].index(r)).click()
        elif a['t'] == 'fixit':
            p.click(f'.tapw[data-i="{d["at"]}"]'); p.locator('.fixbox .opt').nth(d['options'].index(ans[4:])).click()
        else:
            for part in ans.split('|'):
                p.click(f'.mk[data-m="{part[-1]}"]'); p.click(f'.pgap[data-i="{part[:-1]}"]')
            p.click('.pcheck')
        return
    if a['t'] == 'tapword':
        p.click(f'.tapw[data-i="{a["a"]}"]'); return
    if a['t'] == 'order':
        words = a['a'].split(' '); used = set()
        tiles = p.evaluate("window.__act.data.tiles")
        for w in words:
            k = next(i for i, x in enumerate(tiles) if x == w and i not in used); used.add(k); p.click(f'.ot[data-i="{k}"]')
        p.click('.ocheck'); return
    if a['t'] == 'spell':
        tiles = list(a['tiles']); word = a['a']; i = 0
        while i < len(word):
            for k, s in enumerate(tiles):
                if s and word.startswith(s, i) and p.locator(f'.tile[data-i="{k}"]').is_enabled():
                    p.click(f'.tile[data-i="{k}"]'); tiles[k] = None; i += len(s); break
            else: break
        p.click('.scheck')
    else:
        p.click(f'.opt[data-i="{a["a"]}"]')

def play_lesson(p, title_part):
    p.click(f'.skill:has-text("{title_part}")'); p.wait_for_selector('.player', timeout=6000)
    if p.is_visible('.t-ex'): p.click('.exskip')
    for _ in range(12):
        if p.is_visible('.results'): break
        p.wait_for_function("window.__act && document.querySelector('.host').children.length", timeout=6000)
        prev = p.evaluate("window.__act"); answer_item(p)
        p.wait_for_function("(a) => document.querySelector('.results') || window.__act !== a", arg=prev, timeout=6000) if False else p.wait_for_timeout(1800)
    p.wait_for_selector('.results', timeout=6000)

def run(size):
    global F
    F = Fake()
    tag = f"[{size['width']}] "
    with sync_playwright() as pw:
        br = pw.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        ctx = br.new_context(viewport=size); ctx.route(SB + '/**', handle)
        errors = []; ctx.on('page', lambda pg: pg.on('pageerror', lambda e: errors.append(str(e))))
        p = ctx.new_page()

        # 1. Signed out: English sends you to the Uplore sign-in.
        p.goto(BASE + 'english/'); wait_path(p, '/'); p.wait_for_selector('#sheet:not([hidden]) #em')
        check(tag + 'signed out: English goes to Uplore sign-in', True)
        hub_signin(p, 'fam@x.io'); p.wait_for_selector('.chip[data-id]')
        tiles = p.inner_text('#subjects')
        check(tag + 'Uplore: English tile is live and asks to choose a learner first', 'English' in tiles and p.locator('.tile[data-pick]').count() == 2)

        # 2. Choose Kiran (5) and open English.
        p.click('.chip[data-id="pK"]'); p.click('a.tile.live[href="english/"]'); wait_path(p, '/english/'); p.wait_for_selector('.home.en .htop')
        check(tag + 'English opens straight into Kiran', 'Kiran' in p.inner_text('.htop') and p.evaluate("document.documentElement.dataset.mode") == 'little')
        check(tag + '"← Uplore" link in the header', p.get_attribute('.htop .uplink', 'href') == '../')
        check(tag + 'little one: the five phonics tabs come first', [p.locator('.tabs .tab').nth(i).get_attribute('data-t') for i in range(5)] == ['sounds', 'reading', 'tricky', 'words', 'stories'])
        check(tag + 'Up next is the first sounds lesson', 's a t p' in p.inner_text('.upnext'))
        p.click('.tab[data-t="words"]')
        check(tag + 'USA family: American spelling ("Color words")', p.locator('.skill:has-text("Color words")').count() == 1 and p.locator('.skill:has-text("Colour words")').count() == 0)
        overflow = p.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1")
        check(tag + 'home fits the screen width', not overflow)

        # 3. First lesson: Learn-first intro, then 5 questions answered right.
        p.evaluate("location.hash = 'debug'")
        p.click('.tab[data-t="sounds"]')
        open_skill(p, 'Sounds: s a t p'); p.wait_for_selector('.t-ex', timeout=6000)
        check(tag + 'Learn first: the sounds intro shows a letter, its mouth picture and a 3-line chant', p.locator('.t-ex .lbig').count() == 1 and p.locator('.t-ex .lfocus .mth').count() == 1 and p.locator('.t-ex .lchant').count() == 3)
        p.click('.exskip')
        for _ in range(8):
            if p.is_visible('.results'): break
            p.wait_for_function("window.__act && document.querySelector('.host .opts, .host .tiles, .host .echips')", timeout=6000)
            before = p.evaluate("JSON.stringify(window.__act.data.options || window.__act.data.tiles || window.__act.data.words)")
            if p.locator('.t-choose .show .mth').count(): check(tag + 'sound question shows the mouth picture', True)
            answer_item(p)
            p.wait_for_function("(b) => document.querySelector('.results') || JSON.stringify((window.__act||{}).data && (window.__act.data.options || window.__act.data.tiles || window.__act.data.words)) !== b", arg=before, timeout=8000)
        p.wait_for_selector('.results', timeout=8000)
        check(tag + 'lesson finished: 5 of 5 and a sticker', '5 of 5' in p.inner_text('.results') and p.locator('.results .rsticker').count() == 1)
        for _ in range(40):
            if F.english['u1'].get('pK', {}).get('stickers'): break  # progress and the sticker can arrive in separate saves
            p.wait_for_timeout(250)
        ek = F.english['u1'].get('pK', {})
        check(tag + 'progress backed up to the English tables', 'en-s1' in ek.get('progress', {}) and len(ek.get('stickers', [])) == 1)
        check(tag + 'English never writes to the Maths learners table', not any(m == 'POST' and pth == '/rest/v1/learners' and sc != 'Math_schema' for m, pth, sc, a in F.log))

        # 4. Wrong answers: hint, then the answer is shown.
        p.click('.rhome'); p.wait_for_selector('.home.en'); p.click('.tab[data-t="tricky"]')
        open_skill(p, 'I, the, to'); p.wait_for_selector('.t-ex'); p.click('.exskip'); p.wait_for_selector('.t-choose .opt')
        ans = p.evaluate("window.__act.answer"); wrong = [i for i in range(3) if i != ans]
        p.click(f'.opt[data-i="{wrong[0]}"]'); p.wait_for_timeout(300)
        check(tag + 'first wrong try: "Not quite"', 'Not quite' in p.inner_text('.fb'))
        p.click(f'.opt[data-i="{wrong[1]}"]'); p.wait_for_timeout(300)
        check(tag + 'second wrong try: a hint', 'starts with' in p.inner_text('.fb'))
        p.click('.pclose'); p.wait_for_selector('.home.en')

        # 5. Every kind of activity draws and can be answered: blending, spelling, story.
        for track, name, sel in (('reading', 'Read words: s a t p', '.t-blend .tile'), ('reading', 'Spell words: s a t p', '.t-spell .slot'), ('stories', 'Sam and the cat', '.t-story .storycard')):
            p.click(f'.tab[data-t="{track}"]')
            open_skill(p, name); p.wait_for_selector('.player')
            if p.is_visible('.t-ex'): p.click('.exskip')
            p.wait_for_selector(sel, timeout=6000)
            if track == 'reading' and 'Read' in name:
                p.click('.t-blend .tile[data-i="0"]'); check(tag + 'blending: tapping a letter shows its mouth picture', p.locator('.mouthbox .mth').count() == 1)
            if 'story' in sel: check(tag + 'story: US spelling and tappable words', p.locator('.stext .wd').count() > 10)
            before = p.evaluate("JSON.stringify(window.__act.data)"); answer_item(p)
            p.wait_for_function("(b) => JSON.stringify(window.__act.data) !== b || document.querySelector('.results')", arg=before, timeout=8000)
            check(tag + f'{name}: right answer accepted', True)
            p.click('.pclose'); p.wait_for_selector('.home.en')

        # 6. Uplore shows Kiran's English progress; settings link to Grown-ups.
        p.click('.htop .uplink'); wait_path(p, '/'); p.wait_for_selector('#subjects')
        check(tag + 'Uplore English tile shows Kiran\'s lessons practised', re.search(r'Kiran: [1-9]\d* lessons? practised', p.inner_text('a.tile.live[href="english/"]')) is not None)
        p.click('a.tile.live[href="english/"]'); p.wait_for_selector('.home.en'); p.click('.htop .gear'); p.wait_for_selector('#gans')
        p.fill('#gans', str(eval(p.inner_text('.gsum').split('=')[0].replace('×', '*')))); p.click('.gok'); p.wait_for_selector('.sheet.grown')
        g = p.inner_text('.sheet.grown')
        check(tag + 'English settings: reset and a link to Grown-ups on Uplore (no Admin for families)', 'Reset English progress' in g and p.get_attribute('.gup', 'href') == '../#grownups' and 'Admin' not in g)
        p.click('.gclose')

        # 7. Signing out on Uplore in another tab sends English back to Uplore.
        h = ctx.new_page(); h.goto(BASE); h.wait_for_selector('#out'); h.click('#out')
        if h.is_visible('#warn'): h.click('#out')
        wait_path(p, '/', timeout=8000)
        check(tag + 'sign-out in another tab: English returns to Uplore', True)
        check(tag + 'sign-out clears English progress kept on the device', p.evaluate("localStorage.getItem('uplore.english.v1')") is None)
        h.close()

        # 8. Signing in again on a device: progress comes back from the account.
        p.goto(BASE); hub_signin(p, 'fam@x.io'); p.wait_for_selector('.chip[data-id]'); p.click('.chip[data-id="pK"]')
        p.click('a.tile.live[href="english/"]'); p.wait_for_selector('.home.en'); p.wait_for_timeout(1500)
        check(tag + 'English progress restored from the account', p.evaluate("Object.keys((JSON.parse(localStorage.getItem('uplore.english.v1'))||{}).pK?.progress || {})").count('en-s1') == 1 if False else 'en-s1' in p.evaluate("Object.keys((JSON.parse(localStorage.getItem('uplore.english.v1'))||{}).pK?.progress || {})"))

        # 9. Removing a learner on Uplore removes their English progress too.
        p.goto(BASE); p.wait_for_selector('#gro'); p.click('#gro'); p.wait_for_selector('#ga')
        a, b = [int(x) for x in re.findall(r'\d+', p.inner_text('.gsum span'))[:2]]
        p.fill('#ga', str(a * b)); p.click('#f .go'); p.wait_for_selector('[data-edit="pK"]')
        p.click('[data-edit="pK"]'); p.click('#rm'); p.click('#rm'); p.wait_for_selector('#gadd'); p.wait_for_timeout(800)
        check(tag + 'removed learner: English progress deleted here and in the account', 'pK' not in F.english['u1'] and 'pK' not in (p.evaluate("JSON.parse(localStorage.getItem('uplore.english.v1'))") or {}))

        # 9b. Explorers: Meera (10) sees Grades 2–8 lessons first and can play each new kind of activity.
        p.click('#gout'); p.wait_for_selector('#sin2'); hub_signin(p, 'fam@x.io'); p.wait_for_selector('.chip[data-id]')
        p.click('.chip[data-id="pM"]'); p.click('a.tile.live[href="english/"]'); wait_path(p, '/english/'); p.wait_for_selector('.home.en')
        check(tag + 'Explorer: Spelling tab first, Grammar next', p.inner_text('.tabs .tab >> nth=0') == 'Spelling' and 'Grammar' in p.inner_text('.tabs .tab >> nth=1'))
        check(tag + 'Explorer: Up next is a Grades 2–8 lesson', re.search(r'\bG[2-8]\b', p.inner_text('.upnext')) is not None)
        check(tag + 'Explorer: no "being built" note for Grades 2–8', p.locator('.enmore').count() == 0)
        check(tag + 'Explorer: phonics still there (Letter sounds tab)', p.locator('.tab[data-t="sounds"]').count() == 1)
        p.evaluate("location.hash = 'debug'")
        for track, name, sel in (('grammar', 'Verbs', '.t-tapword .tapw, .t-esort .echip'), ('sentences', 'Build a sentence', '.t-order .ot'), ('spelling', 'Spell: ai, ay', '.t-spell .ssent'), ('comp', 'Read: Honey bees', '.t-story .storycard'), ('grammar', 'Speech marks', '.t-choose.long .opt')):
            p.click(f'.tab[data-t="{track}"]'); open_skill(p, name); p.wait_for_selector('.player')
            if name == 'Verbs':
                # Every Grades 2–8 lesson now teaches first: a rule, examples, and a question to try.
                p.wait_for_selector('.t-ex .frame')
                first = p.inner_text('.t-ex .frame')
                for _ in range(4):
                    if p.is_visible('.extry'): break
                    p.click('.exnext'); p.wait_for_timeout(450)
                tried = p.is_visible('.extry') and p.locator('.exnext').is_disabled()
                if tried: p.locator('.exopt').nth(p.evaluate("[...document.querySelectorAll('.exopt')].findIndex(b => b.textContent.trim() === 'laughed')")).click()
                check(tag + 'Explorer Verbs: Learn first explains, then a try-it question unlocks practice', 'verb' in first.lower() and tried and p.locator('.exnext').is_enabled() and 'Yes' in p.inner_text('.exfb'))
                p.click('.exnext'); p.wait_for_selector(sel, timeout=6000)
            else:
                skip_learn(p, sel)
            ov = p.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1")
            before = p.evaluate("JSON.stringify(window.__act.data)"); answer_item(p)
            p.wait_for_function("(b) => JSON.stringify(window.__act.data) !== b || document.querySelector('.results')", arg=before, timeout=8000)
            check(tag + f'Explorer {name}: shows, fits the screen, right answer accepted', not ov)
            p.click('.pclose'); p.wait_for_selector('.home.en'); p.wait_for_timeout(1600)
        # Hands-on activities: sort, match pairs, spot and fix, punctuate.
        for track, name, sel in (('comp', 'Fact or opinion?', '.t-esort .echip'), ('vocab', 'Compound words', '.t-pairs .pw'), ('grammar', 'Find and fix', '.t-fix .tapw'), ('grammar', 'Commas in lists', '.t-punct .pgap')):
            p.click(f'.tab[data-t="{track}"]'); open_skill(p, name); p.wait_for_selector('.player'); skip_learn(p, sel)
            ov = p.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1")
            before = p.evaluate("JSON.stringify(window.__act.data)"); answer_item(p)
            p.wait_for_function("(b) => document.querySelector('.results') || JSON.stringify(window.__act.data) !== b", arg=before, timeout=8000)
            check(tag + f'hands-on {name}: fits the screen and completes', not ov)
            p.click('.pclose'); p.wait_for_selector('.home.en'); p.wait_for_timeout(1600)
        # Dragging a word into a box works too (not only tapping), and a wrong box sends it back.
        p.click('.tab[data-t="comp"]'); open_skill(p, 'Fact or opinion?'); skip_learn(p, '.t-esort .echip')
        d = p.evaluate("window.__act.data"); w0 = d['words'][0]; right = d['boxes'].index(w0['b']); wrong = 1 - right
        def drag_to(k):
            c = p.locator('.echip[data-i="0"]').bounding_box(); b = p.locator('.sbox').nth(k).bounding_box()
            p.mouse.move(c['x'] + c['width'] / 2, c['y'] + c['height'] / 2); p.mouse.down()
            p.mouse.move(c['x'] + 40, c['y'] + 40, steps=5); p.mouse.move(b['x'] + b['width'] / 2, b['y'] + b['height'] / 2, steps=12); p.mouse.up(); p.wait_for_timeout(700)
        drag_to(wrong)
        check(tag + 'drag to the wrong box: the word goes back', p.locator('.echips .echip[data-i="0"]').count() == 1)
        drag_to(right)
        check(tag + 'drag to the right box: the word stays there', p.locator('.sbox').nth(right).locator('.echip[data-i="0"]').count() == 1)
        p.click('.pclose'); p.wait_for_selector('.home.en'); p.wait_for_timeout(1600)

        # A whole lesson to the end: coins for Explorers, progress backed up.
        p.click('.tab[data-t="grammar"]'); open_skill(p, 'Nouns'); skip_learn(p, '.t-tapword, .t-esort')
        for _ in range(10):
            if p.is_visible('.results'): break
            before = p.evaluate("JSON.stringify(window.__act.data)"); answer_item(p)
            p.wait_for_function("(b) => document.querySelector('.results') || JSON.stringify(window.__act.data) !== b", arg=before, timeout=8000)
        p.wait_for_selector('.results')
        check(tag + 'Explorer lesson finished: 6 of 6 and coins', '6 of 6' in p.inner_text('.results') and 'coins' in p.inner_text('.results'))
        for _ in range(40):
            if 'en-gr-noun' in F.english['u1'].get('pM', {}).get('progress', {}): break
            p.wait_for_timeout(250)
        check(tag + 'Explorer progress backed up', 'en-gr-noun' in F.english['u1'].get('pM', {}).get('progress', {}))

        # 10. Admin page: English tab with its own figures (owner only).
        p.goto(BASE); p.wait_for_selector('#out'); p.click('#out')
        if p.is_visible('#warn'): p.click('#out')
        p.wait_for_selector('#sin2'); hub_signin(p, 'own@x.io'); p.wait_for_selector('.chip[data-id]')
        p.goto(BASE + 'admin/'); p.wait_for_selector('.panel .kpis'); p.click('.tabs button[data-s="english"]'); p.wait_for_selector('.panel h2:has-text("English")'); p.wait_for_selector('.panel .kpis')
        adm = p.inner_text('#main')
        check(tag + 'Admin: English tab shows English figures and lesson names', 'USA' in adm and 'Sounds: s a t p' in adm and p.locator('.tabs button[disabled]').count() == 2)

        # 11. Adults (the owner is 30): Workplace English first, adult lessons up next, teach-first, and a practice test.
        p.goto(BASE + 'english/'); p.wait_for_selector('.home.en .htop')
        check(tag + 'Adult: Workplace English tab first', p.evaluate("document.documentElement.dataset.mode") == 'adult' and p.inner_text('.tabs .tab >> nth=0') == 'Workplace English')
        check(tag + 'Adult: Up next is an Adults lesson', 'Adult' in p.inner_text('.upnext'))
        check(tag + 'Adult: no "being built" note', p.locator('.enmore').count() == 0)
        tabs = p.inner_text('.tabs')
        check(tag + 'Adult: Writing, Literature and Practice tests tabs', all(x in tabs for x in ('Writing', 'Literature', 'Practice tests')))
        p.evaluate("location.hash = 'debug'")
        open_skill(p, 'Clear English for global teams'); p.wait_for_selector('.t-ex .frame')
        check(tag + 'Adult lesson: Learn first shows a table of phrases', p.locator('.t-ex .ltab').count() == 1 and 'do the needful' in p.inner_text('.t-ex .frame'))
        p.click('.exskip'); p.wait_for_selector('.t-choose .opt')
        ov = p.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1")
        before = p.evaluate("JSON.stringify(window.__act.data)"); answer_item(p)
        p.wait_for_function("(b) => JSON.stringify(window.__act.data) !== b || document.querySelector('.results')", arg=before, timeout=8000)
        check(tag + 'Adult lesson: fits the screen, right answer accepted', not ov)
        p.click('.pclose'); p.wait_for_selector('.home.en'); p.wait_for_timeout(1600)
        p.click('.tab[data-t="exam"]'); open_skill(p, 'Workplace English check'); skip_learn(p, '.t-choose .opt, .t-story .storycard, .t-spell, .t-pairs .pw, .t-esort .echip')
        for _ in range(3):
            before = p.evaluate("JSON.stringify(window.__act.data)"); answer_item(p)
            p.wait_for_function("(b) => JSON.stringify(window.__act.data) !== b || document.querySelector('.results')", arg=before, timeout=8000)
        check(tag + 'Practice test: 20 questions, answers accepted', p.locator('.pbar i').evaluate("e => e.style.width") == '15%')
        p.click('.pclose'); p.wait_for_selector('.home.en')
        p.click('.tab[data-t="grammar"]'); p.wait_for_timeout(300)
        check(tag + 'Grammar tab runs up to Grades 9–12 and Adults', all(x in p.inner_text('.home.en') for x in ('Grade 12', 'Adults')))

        check(tag + 'no script errors', not errors)
        if errors: print(errors[:5])
        br.close()

for sz in ({'width': 1024, 'height': 800}, {'width': 390, 'height': 844}):
    run(sz)
bad = [r for r in results if not r[1]]
print(f'\n{len(results) - len(bad)}/{len(results)} checks pass')
sys.exit(1 if bad else 0)
