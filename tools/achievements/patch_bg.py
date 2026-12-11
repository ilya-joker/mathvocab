import sys, urllib.parse
root=sys.argv[1]
def rd(p): return open(f'{root}/{p}',encoding='utf-8').read()
def wr(p,s): open(f'{root}/{p}','w',encoding='utf-8').write(s)
def svg(x): return "url(\"data:image/svg+xml," + urllib.parse.quote(x, safe=" =:/;,'()") + "\")"
import random
random.seed(7)
def stars(n,w,h,col,rmax=1.3):
    return svg(f"<svg xmlns='http://www.w3.org/2000/svg' width='{w}' height='{h}'>"+''.join(
        f"<circle cx='{random.randint(0,w)}' cy='{random.randint(0,h)}' r='{random.uniform(.4,rmax):.1f}' fill='{col}' opacity='{random.uniform(.25,.9):.2f}'/>" for _ in range(n))+"</svg>")
grid = lambda col,step: svg(f"<svg xmlns='http://www.w3.org/2000/svg' width='{step*4}' height='{step*4}'><path d='M0 0H{step*4}M0 0V{step*4}' stroke='{col}' stroke-width='1.2' fill='none'/>" + ''.join(f"<path d='M0 {i*step}H{step*4}M{i*step} 0V{step*4}' stroke='{col}' stroke-width='.5' fill='none' opacity='.6'/>" for i in range(1,4)) + "</svg>")
dots = lambda col: svg(f"<svg xmlns='http://www.w3.org/2000/svg' width='28' height='28'><circle cx='2' cy='2' r='1.2' fill='{col}'/></svg>")
math = svg("<svg xmlns='http://www.w3.org/2000/svg' width='420' height='420' font-family='Georgia,serif' fill='#c9a46a' opacity='.17' font-size='30'>"
  "<text x='30' y='60'>∑</text><text x='250' y='90'>π</text><text x='120' y='190' font-size='26'>∫</text><text x='330' y='230'>√</text>"
  "<text x='40' y='320'>∞</text><text x='210' y='370' font-size='24'>Δ</text><text x='360' y='380' font-size='22'>θ</text></svg>")
waves = svg("<svg xmlns='http://www.w3.org/2000/svg' width='600' height='120'><path d='M0 60 Q75 30 150 60 T300 60 T450 60 T600 60' stroke='#5eead4' stroke-width='1.4' fill='none' opacity='.16'/><path d='M0 90 Q75 60 150 90 T300 90 T450 90 T600 90' stroke='#38bdf8' stroke-width='1.1' fill='none' opacity='.11'/><path d='M0 30 Q75 0 150 30 T300 30 T450 30 T600 30' stroke='#93c5fd' stroke-width='.9' fill='none' opacity='.08'/></svg>")
leaves = svg("<svg xmlns='http://www.w3.org/2000/svg' width='360' height='360'>"+''.join(
  f"<circle cx='{random.randint(0,360)}' cy='{random.randint(0,360)}' r='{random.uniform(1,2.4):.1f}' fill='#d9f99d' opacity='{random.uniform(.15,.5):.2f}'/>" for _ in range(14))+"</svg>")
CSS = f"""
/* ===== Фон с градиентом и украшением для каждой темы (1.7.0) =====
   html[data-mode] — светлая/тёмная (с учётом «как в Windows»), html[data-dark] — палитра,
   html[data-bg]: anim (живой, по умолчанию) / static (без движения) / plain (однотонный). */
body::before, body::after {{ content: ''; position: fixed; inset: 0; z-index: -1; pointer-events: none; }}
body::after {{ inset: -10%; }}
html[data-bg="plain"] body::before, html[data-bg="plain"] body::after {{ display: none; }}
html:not([data-bg="plain"]) body {{ background-attachment: fixed; }}

/* светлая: лавандово-мятный рассвет + точечная сетка */
html[data-mode="light"]:not([data-bg="plain"]) body {{
  background: radial-gradient(1200px 700px at 10% -10%, #e0e7ff 0%, transparent 60%),
              radial-gradient(900px 600px at 110% 110%, #ccfbf1 0%, transparent 60%),
              linear-gradient(160deg, #f5f3ff 0%, #f4f5f9 45%, #effaf6 100%) fixed; }}
html[data-mode="light"] body::before {{ background: {dots('#6366f1')}; opacity: .10; }}
html[data-mode="light"] body::after {{ background: radial-gradient(400px 300px at 80% 20%, rgba(168,85,247,.10), transparent 70%),
  radial-gradient(500px 350px at 20% 80%, rgba(20,184,166,.08), transparent 70%); }}

/* индиго: северное сияние + звёзды */
html[data-mode="dark"][data-dark="indigo"]:not([data-bg="plain"]) body {{
  background: linear-gradient(180deg, #121428 0%, #171a30 50%, #101224 100%) fixed; }}
html[data-mode="dark"][data-dark="indigo"] body::before {{ background: {stars(70,500,500,'#c7d2fe')}; opacity: .55; }}
html[data-mode="dark"][data-dark="indigo"] body::after {{
  background: radial-gradient(700px 300px at 20% 0%, rgba(99,102,241,.28), transparent 70%),
              radial-gradient(600px 260px at 70% 5%, rgba(45,212,191,.16), transparent 70%),
              radial-gradient(500px 300px at 90% 100%, rgba(168,85,247,.16), transparent 70%); }}

/* графит: тёплое свечение + миллиметровка и математические знаки */
html[data-mode="dark"][data-dark="graphite"]:not([data-bg="plain"]) body {{
  background: radial-gradient(1000px 600px at 100% 0%, #3a2c1c 0%, transparent 60%),
              linear-gradient(160deg, #1f1d1a 0%, #1c1b19 50%, #161513 100%) fixed; }}
html[data-mode="dark"][data-dark="graphite"] body::before {{ background: {grid('#e0a458',24)}; opacity: .09; }}
html[data-mode="dark"][data-dark="graphite"] body::after {{ background: {math}; }}

/* лес: зелёная глубина, лучи света и светлячки */
html[data-mode="dark"][data-dark="forest"]:not([data-bg="plain"]) body {{
  background: radial-gradient(900px 700px at 0% 0%, #1d3a2c 0%, transparent 60%),
              linear-gradient(170deg, #12201a 0%, #0f1714 60%, #0b120f 100%) fixed; }}
html[data-mode="dark"][data-dark="forest"] body::before {{
  background: repeating-linear-gradient(115deg, rgba(190,242,100,.035) 0 60px, transparent 60px 160px),
              radial-gradient(800px 500px at 15% -5%, rgba(190,242,100,.10), transparent 70%); }}
html[data-mode="dark"][data-dark="forest"] body::after {{ background: {leaves}; }}

/* океан: глубина и волны */
html[data-mode="dark"][data-dark="ocean"]:not([data-bg="plain"]) body {{
  background: radial-gradient(900px 500px at 50% -10%, #134e6f 0%, transparent 65%),
              linear-gradient(180deg, #0d1a2b 0%, #0b1624 55%, #071018 100%) fixed; }}
html[data-mode="dark"][data-dark="ocean"] body::before {{ background: {waves} repeat; }}
html[data-mode="dark"][data-dark="ocean"] body::after {{
  background: radial-gradient(500px 280px at 85% 90%, rgba(45,212,191,.14), transparent 70%),
              radial-gradient(400px 240px at 10% 70%, rgba(56,189,248,.10), transparent 70%); }}

/* OLED: чёрный космос — звёзды и туманность */
html[data-mode="dark"][data-dark="oled"]:not([data-bg="plain"]) body {{ background: #000 fixed; }}
html[data-mode="dark"][data-dark="oled"] body::before {{ background: {stars(90,600,600,'#ffffff',1.1)}; opacity: .6; }}
html[data-mode="dark"][data-dark="oled"] body::after {{
  background: radial-gradient(600px 400px at 85% 15%, rgba(124,58,237,.14), transparent 70%),
              radial-gradient(500px 350px at 10% 90%, rgba(37,99,235,.10), transparent 70%); }}

/* шапка полупрозрачная — фон чуть виден */
html:not([data-bg="plain"]) .topbar {{ background: color-mix(in srgb, var(--card) 86%, transparent); backdrop-filter: blur(8px); }}

/* движение: медленный дрейф свечения и мерцание звёзд/волн */
@keyframes mvDrift {{ 0% {{ transform: translate(0,0) scale(1); }} 50% {{ transform: translate(2%, 1.5%) scale(1.04); }} 100% {{ transform: translate(0,0) scale(1); }} }}
@keyframes mvTwinkle {{ 0%,100% {{ opacity: var(--tw-a, .55); }} 50% {{ opacity: var(--tw-b, .3); }} }}
@keyframes mvWaves {{ from {{ background-position: 0 0; }} to {{ background-position: 600px 0; }} }}
html[data-bg="anim"] body::after {{ animation: mvDrift 28s ease-in-out infinite; }}
html[data-bg="anim"][data-mode="dark"][data-dark="indigo"] body::before,
html[data-bg="anim"][data-mode="dark"][data-dark="oled"] body::before {{ animation: mvTwinkle 6s ease-in-out infinite; }}
html[data-bg="anim"][data-mode="dark"][data-dark="ocean"] body::before {{ animation: mvWaves 60s linear infinite; }}
@media (prefers-reduced-motion: reduce) {{ html[data-bg="anim"] body::before, html[data-bg="anim"] body::after {{ animation: none; }} }}
"""
s=rd('static/style.css'); s+=CSS; wr('static/style.css',s)
# html: bg select + early attrs
s=rd('static/index.html')
old="  try { document.documentElement.dataset.dark = JSON.parse(localStorage.getItem('mv_dark_palette')) || 'indigo'; } catch (e) {}"
assert old in s
s=s.replace(old,old+"\n  try { document.documentElement.dataset.bg = JSON.parse(localStorage.getItem('mv_bg')) || 'anim'; } catch (e) { document.documentElement.dataset.bg = 'anim'; }",1)
old="      <label>Звук достижения"
assert old in s
s=s.replace(old,"""      <label>Фон
        <select id="sBg"><option value="anim">✨ Живой (градиент + украшение, медленно движется)</option><option value="static">🖼 Градиент с украшением, без движения</option><option value="plain">⬜ Однотонный (как раньше)</option></select>
      </label>
"""+old,1)
wr('static/index.html',s)
s=rd('static/app.js')
old="  document.documentElement.dataset.theme = theme;\n  store.set('theme', theme);\n  const dark = isDarkNow();"
assert old in s
s=s.replace(old,old+"\n  document.documentElement.dataset.mode = dark ? 'dark' : 'light';",1)
old="  // звук достижений: хранится в этом окне"
assert old in s
s=s.replace(old,"""  // фон: живой / без движения / однотонный (хранится в этом окне)
  $('#sBg').value = store.get('bg', 'anim');
  $('#sBg').onchange = e => { store.set('bg', e.target.value); document.documentElement.dataset.bg = e.target.value; };
"""+old,1)
wr('static/app.js',s)
print('ok')
