import sys
root=sys.argv[1]
def rd(p): return open(f'{root}/{p}',encoding='utf-8').read()
def wr(p,s): open(f'{root}/{p}','w',encoding='utf-8').write(s)
s=rd('static/app.js')
old='`<div class="mode-group"><span class="mode-group-label">${label}</span>`'
assert old in s
s=s.replace(old,'`<div class="mode-group g-${g}"><span class="mode-group-label">${label}</span>`',1)
wr('static/app.js',s)
s=rd('static/style.css')
s+="""
/* ===== Цветные акценты по всему приложению (1.7.2) =====
   У каждого блока свой цвет --tc: полоса сверху и лёгкий оттенок фона. */
.card { --tc: var(--primary); border-top: 3px solid color-mix(in srgb, var(--tc) 70%, transparent);
  background: linear-gradient(180deg, color-mix(in srgb, var(--tc) 7%, var(--card)) 0px, var(--card) 140px); }
.card > h3:first-child, .card .form-title h3 { color: color-mix(in srgb, var(--tc) 45%, var(--text)); }
.c-lesson, .rd-card { border-top-width: 1px; }
.rd-card { border-top-width: 4px; }
/* главная */
.streak-card { --tc: #f97316; } .goal-card { --tc: #22c55e; } .level-card { --tc: #8b5cf6; }
#tab-home > .card { --tc: #3b82f6; }
/* тренировка, словарь */
#trainSetup { --tc: #14b8a6; }
#tab-dict > .card:first-child { --tc: #22c55e; }
#tab-dict > .card + .card { --tc: #3b82f6; }
/* статистика */
.stats-grid > .card:nth-child(1) { --tc: #3b82f6; }
.stats-grid > .card:nth-child(2) { --tc: #22c55e; }
.stats-grid > .card:nth-child(3) { --tc: #f59e0b; }
.stats-grid > .card:nth-child(4) { --tc: #ef4444; }
#tab-stats > .card:has(#achGrid) { --tc: #eab308; }
#tab-stats > .card:has(#sessTable) { --tc: #64748b; }
/* настройки */
#tab-settings > .card:nth-of-type(1) { --tc: #8b5cf6; }
#tab-settings > .card:nth-of-type(2) { --tc: #14b8a6; }
#tab-settings > .card.help { --tc: #f59e0b; }
/* плитки-счётчики */
.tile { --tc: var(--primary); border-left: 4px solid var(--tc);
  background: linear-gradient(135deg, color-mix(in srgb, var(--tc) 12%, var(--card)) 0%, var(--card) 75%); }
.counts-row > .tile:nth-child(4n+1) { --tc: #3b82f6; }
.counts-row > .tile:nth-child(4n+2) { --tc: #f59e0b; }
.counts-row > .tile:nth-child(4n+3) { --tc: #22c55e; }
.counts-row > .tile:nth-child(4n+4) { --tc: #ec4899; }
/* режимы тренировки: цвет по группе (слова / фразы / на слух) */
.mode-group.g-words { --tc: #8b5cf6; } .mode-group.g-context { --tc: #14b8a6; } .mode-group.g-audio { --tc: #f59e0b; }
.mode-group .mode-group-label { color: var(--tc); font-weight: 700; }
.mode-group .mode-chip { border-left: 3px solid var(--tc);
  background: linear-gradient(135deg, color-mix(in srgb, var(--tc) 12%, var(--field)) 0%, var(--field) 80%); transition: transform .12s, box-shadow .12s; }
.mode-group .mode-chip:hover { transform: translateY(-1px); box-shadow: 0 3px 10px rgba(0,0,0,.15); border-color: var(--tc); }
.mode-group .mode-chip.on { border-color: var(--tc); color: var(--text);
  background: color-mix(in srgb, var(--tc) 22%, var(--field)); box-shadow: 0 0 0 1px var(--tc); }
/* кнопки главной */
#btnNew { border-left: 3px solid #eab308; } #btnErrors { border-left: 3px solid #ef4444; } #btnPractice { border-left: 3px solid #14b8a6; }
/* таблицы: чередование строк */
table.words tbody tr:nth-child(even), table.sessions tbody tr:nth-child(even) { background: color-mix(in srgb, var(--text) 3.5%, transparent); }
"""
wr('static/style.css',s)
print('ok')
