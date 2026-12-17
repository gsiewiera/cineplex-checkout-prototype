import random, math, sys
out = sys.argv[1]
W, H = 400, 600
FONT = "font-family=\"'Figtree','Helvetica Neue',Arial,sans-serif\""

def wrap(svg_body, defs, title_lines, tag, date, title_color="#fff", tag_color="rgba(255,255,255,.85)", title_size=52, title_y=470):
    t = ''.join(f'<text x="200" y="{title_y + i*(title_size*0.98)}" text-anchor="middle" {FONT} font-size="{title_size}" font-weight="800" letter-spacing="1" fill="{title_color}">{l}</text>' for i, l in enumerate(title_lines))
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">
<defs>{defs}
<linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".85"/></linearGradient>
</defs>
{svg_body}
<rect width="{W}" height="{H}" fill="url(#fade)"/>
<text x="200" y="44" text-anchor="middle" {FONT} font-size="12" font-weight="700" letter-spacing="4" fill="{tag_color}">{tag}</text>
{t}
<text x="200" y="578" text-anchor="middle" {FONT} font-size="13" font-weight="700" letter-spacing="3" fill="{tag_color}">{date}</text>
</svg>'''

R = random.Random(7)

# 1 Avengers: Doomsday - storm sky, cracked emblem, green glow
cracks = ''.join(f'<path d="M200 230 L{200+math.cos(a)*R.uniform(90,150):.0f} {230+math.sin(a)*R.uniform(90,150):.0f}" stroke="#b9ffd0" stroke-width="{R.uniform(1,3):.1f}" opacity=".8"/>' for a in [i*math.pi/6+R.uniform(-.2,.2) for i in range(12)])
bolts = ''.join(f'<path d="M{x} 0 l-18 70 l16 -6 l-24 90" stroke="#7dffb0" stroke-width="2" fill="none" opacity=".5"/>' for x in (70, 330))
body = f'''<rect width="400" height="600" fill="url(#sky)"/>{bolts}
<circle cx="200" cy="230" r="170" fill="url(#glow)"/>
<polygon points="200,105 308,168 308,292 200,355 92,292 92,168" fill="#14211c" stroke="#8fa69c" stroke-width="8"/>
<polygon points="200,150 270,190 270,270 200,310 130,270 130,190" fill="none" stroke="#5dff9a" stroke-width="4" opacity=".8"/>
<circle cx="200" cy="230" r="26" fill="#b9ffd0"/>
{cracks}
<rect x="0" y="380" width="400" height="220" fill="url(#ground)"/>'''
defs = '''<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#05120c"/><stop offset=".6" stop-color="#16362a"/><stop offset="1" stop-color="#030806"/></linearGradient>
<radialGradient id="glow"><stop offset="0" stop-color="#5dff9a" stop-opacity=".55"/><stop offset="1" stop-color="#5dff9a" stop-opacity="0"/></radialGradient>
<linearGradient id="ground" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000"/></linearGradient>'''
open(f'{out}/avengers-doomsday.svg','w').write(wrap(body, defs, ['AVENGERS:', 'DOOMSDAY'], 'DAS ENDE BEGINNT', 'AB 17. DEZEMBER IM KINO', title_color="#d8f5e4"))

# 2 Dune: Part Three - sun over dunes, two travellers
body = '''<rect width="400" height="600" fill="url(#dsky)"/>
<circle cx="200" cy="250" r="110" fill="#ffe2a8"/>
<circle cx="200" cy="250" r="160" fill="#ffd28a" opacity=".25"/>
<path d="M0 330 Q100 290 210 330 T400 315 L400 600 L0 600Z" fill="#c9843f"/>
<path d="M0 380 Q140 340 260 385 T400 370 L400 600 L0 600Z" fill="#a8622b"/>
<path d="M0 440 Q120 410 230 445 T400 430 L400 600 L0 600Z" fill="#7a4220"/>
<g fill="#2a160a"><path d="M150 428 l6 -34 h8 l6 34z"/><circle cx="160" cy="388" r="7"/><path d="M232 432 l5 -28 h7 l5 28z"/><circle cx="240" cy="398" r="6"/></g>'''
defs = '''<linearGradient id="dsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a1d0e"/><stop offset=".5" stop-color="#d98a42"/><stop offset="1" stop-color="#f3c27c"/></linearGradient>'''
open(f'{out}/dune-part-three.svg','w').write(wrap(body, defs, ['DUNE', 'PART THREE'], 'DIE WÜSTE ERINNERT SICH', 'AB 17. DEZEMBER IM KINO', title_color="#fff4e0", title_size=50))

# 3 Jumanji: Open World - jungle, glowing die
leaves = ''
for i in range(26):
    x, y, r, a = R.uniform(-30, 430), R.uniform(-20, 360), R.uniform(40, 95), R.uniform(0, 360)
    c = R.choice(['#0e3d1c', '#17562a', '#226b33', '#2f8a3f', '#0a2a14'])
    leaves += f'<ellipse cx="{x:.0f}" cy="{y:.0f}" rx="{r:.0f}" ry="{r*0.38:.0f}" transform="rotate({a:.0f} {x:.0f} {y:.0f})" fill="{c}"/>'
body = f'''<rect width="400" height="600" fill="#061a0c"/>{leaves}
<circle cx="200" cy="250" r="130" fill="url(#jglow)"/>
<g transform="translate(200 250) rotate(18)"><rect x="-62" y="-62" width="124" height="124" rx="18" fill="#f3e9c6" stroke="#8a6a2a" stroke-width="5"/>
<g fill="#3b2a10"><circle cx="-30" cy="-30" r="11"/><circle cx="30" cy="-30" r="11"/><circle cx="0" cy="0" r="11"/><circle cx="-30" cy="30" r="11"/><circle cx="30" cy="30" r="11"/></g></g>'''
defs = '''<radialGradient id="jglow"><stop offset="0" stop-color="#b6ff6a" stop-opacity=".6"/><stop offset="1" stop-color="#b6ff6a" stop-opacity="0"/></radialGradient>'''
open(f'{out}/jumanji-open-world.svg','w').write(wrap(body, defs, ['JUMANJI', 'OPEN WORLD'], 'DAS SPIEL HAT KEINE GRENZEN', 'AB 10. DEZEMBER IM KINO', title_color="#ffe27a", title_size=50))

# 4 Angry Birds 3 - bright sky, slingshot, feathers
feathers = ''.join(f'<path d="M{x:.0f} {y:.0f} q12 -22 0 -44 q-12 22 0 44z" fill="{c}" transform="rotate({a:.0f} {x:.0f} {y:.0f})"/>' for x, y, a, c in [(R.uniform(30,370), R.uniform(80,330), R.uniform(0,360), R.choice(['#ffffff','#ffd84a','#ff6b4a'])) for _ in range(14)])
body = f'''<rect width="400" height="600" fill="url(#bsky)"/>
<circle cx="320" cy="90" r="46" fill="#fff2a0"/>
<ellipse cx="90" cy="120" rx="60" ry="22" fill="#fff" opacity=".85"/><ellipse cx="300" cy="200" rx="70" ry="24" fill="#fff" opacity=".7"/>
{feathers}
<path d="M0 420 Q200 360 400 420 L400 600 L0 600Z" fill="#5cc23d"/>
<g stroke="#6b3b16" stroke-width="16" stroke-linecap="round" fill="none"><path d="M200 470 L200 380"/><path d="M200 385 L165 320"/><path d="M200 385 L235 320"/></g>
<path d="M165 322 Q200 360 235 322" stroke="#3a2008" stroke-width="6" fill="none"/>'''
defs = '''<linearGradient id="bsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2aa7ff"/><stop offset="1" stop-color="#bfe8ff"/></linearGradient>'''
open(f'{out}/angry-birds-3.svg','w').write(wrap(body, defs, ['ANGRY BIRDS 3', 'DER FILM'], 'BEREIT ZUM ABFLUG', 'AB 20. DEZEMBER IM KINO', title_color="#fff", title_size=44))

# 5 Ebenezer - snowy Victorian night, lamp, top hat
snow = ''.join(f'<circle cx="{R.uniform(0,400):.0f}" cy="{R.uniform(0,600):.0f}" r="{R.uniform(1,3.2):.1f}" fill="#fff" opacity="{R.uniform(.4,.95):.2f}"/>' for _ in range(140))
body = f'''<rect width="400" height="600" fill="url(#nsky)"/>
<circle cx="300" cy="110" r="40" fill="#f2f6ff" opacity=".9"/>
<g fill="#0b1428"><rect x="0" y="230" width="90" height="250"/><path d="M0 230 l45 -40 l45 40z"/><rect x="300" y="200" width="100" height="280"/><path d="M300 200 l50 -50 l50 50z"/></g>
<g fill="#ffcf6b" opacity=".9"><rect x="20" y="270" width="18" height="26"/><rect x="55" y="320" width="18" height="26"/><rect x="320" y="250" width="18" height="26"/><rect x="360" y="300" width="18" height="26"/></g>
<circle cx="200" cy="260" r="70" fill="url(#lamp)"/>
<g fill="#121212"><rect x="195" y="270" width="10" height="200"/><path d="M182 238 h36 l-6 30 h-24z"/></g>
<rect x="186" y="242" width="28" height="22" fill="#ffd77a"/>
<g fill="#0a0a0a"><rect x="262" y="380" width="40" height="36"/><rect x="250" y="414" width="64" height="8" rx="3"/></g>
<path d="M0 470 Q200 440 400 470 L400 600 L0 600Z" fill="#e9eef8"/>{snow}'''
defs = '''<linearGradient id="nsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a1633"/><stop offset="1" stop-color="#3b5a8f"/></linearGradient>
<radialGradient id="lamp"><stop offset="0" stop-color="#ffd77a" stop-opacity=".7"/><stop offset="1" stop-color="#ffd77a" stop-opacity="0"/></radialGradient>'''
open(f'{out}/ebenezer.svg','w').write(wrap(body, defs, ['EBENEZER'], 'EINE WEIHNACHTSGESCHICHTE', 'AB 3. DEZEMBER IM KINO', title_color="#fff", title_size=54, title_y=500))
