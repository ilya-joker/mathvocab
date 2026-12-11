import sys
root=sys.argv[1]
def rd(p): return open(f'{root}/{p}',encoding='utf-8').read()
def wr(p,s): open(f'{root}/{p}','w',encoding='utf-8').write(s)
def rep(s,old,new,count=1):
    assert old in s, old[:60]; return s.replace(old,new) if count==0 else s.replace(old,new,count)
s=rd('static/app.js')
s=rep(s,"const modeName = id => { const m = MODES.find(x => x.id === id); return m ? `${m.icon} ${m.name}` : id; };",
"""// Красивые иконки (static/icons/<имя>.jpg) вместо эмодзи
const IC = (name, cls = '') => `<img class="ico ${cls}" src="/static/icons/${name}.jpg" alt="">`;
const modeIcon = m => IC('mode_' + m.id);
const modeName = id => { const m = MODES.find(x => x.id === id); return m ? `${modeIcon(m)} ${m.name}` : id; };""")
s=rep(s,"data-mode=\"${m.id}\">${m.icon} ${m.name}</button>","data-mode=\"${m.id}\">${modeIcon(m)} ${m.name}</button>")
s=rep(s,"$('#topStreak').textContent = '🔥 ' + streak;","$('#topStreak').innerHTML = IC('streak') + ' ' + streak;")
s=rep(s,"$('#topXp').textContent = '⭐ ' + xp;","$('#topXp').innerHTML = IC('xp') + ' ' + xp;")
s=rep(s,"<p class=\"muted\">Серия: 🔥 ${r.streak}","<p class=\"muted\">Серия: ${IC('streak')} ${r.streak}")
s=rep(s,"Итого: <b id=\"xpCount\">+0</b> ⭐</div>'","Итого: <b id=\"xpCount\">+0</b> ' + IC('xp') + '</div>'")
s=rep(s,"<div class=\"rank-head\"><span>🎖 Звание: <b id=\"sumRankName\">","<div class=\"rank-head\"><span>${IC('rank')} Звание: <b id=\"sumRankName\">")
s=rep(s,"toast(`🎖 Новое звание:","toast(`${IC('rank')} Новое звание:")
s=rep(s,"<div class=\"tile\"><b>🔥 ${st.streak}</b>","<div class=\"tile\"><b>${IC('streak')} ${st.streak}</b>")
s=rep(s,"<b style=\"color:var(--mid)\">⭐ ${st.xp_total}</b>","<b style=\"color:var(--mid)\">${IC('xp')} ${st.xp_total}</b>")
wr('static/app.js',s)
s=rd('static/index.html')
s=rep(s,'<button data-deck="math" class="on">🧮 Математика</button>','<button data-deck="math" class="on"><img class="ico" src="/static/icons/deck_math.jpg" alt=""> Математика</button>')
s=rep(s,'<button data-deck="en">🇬🇧 Английский</button>','<button data-deck="en"><img class="ico" src="/static/icons/deck_en.jpg" alt=""> Английский</button>')
s=rep(s,'title="Дней подряд">🔥 0</span>','title="Дней подряд"><img class="ico" src="/static/icons/streak.jpg" alt=""> 0</span>')
s=rep(s,'title="Очки опыта">⭐ 0</span>','title="Очки опыта"><img class="ico" src="/static/icons/xp.jpg" alt=""> 0</span>')
s=rep(s,'<div class="streak-flame" id="streakFlame">🔥</div>','<div class="streak-flame" id="streakFlame"><img src="/static/icons/streak.jpg" alt=""></div>')
s=rep(s,'<span>🎖 Звание: <b id="rankName">','<span><img class="ico" src="/static/icons/rank.jpg" alt=""> Звание: <b id="rankName">')
s=rep(s,'<div class="xp-line">⭐ <b id="xpTotal">','<div class="xp-line"><img class="ico" src="/static/icons/xp.jpg" alt=""> <b id="xpTotal">')
wr('static/index.html',s)
s=rd('static/course.js')
s=rep(s,"<p>⭐ +${r.xp} очков","<p>${IC('xp')} +${r.xp} очков")
s=rep(s,"· 🔥 серия ${r.streak}","· ${IC('streak')} серия ${r.streak}")
wr('static/course.js',s)
s=rd('static/style.css')
s+="""
/* ===== Иконки-картинки вместо эмодзи (1.7.0) ===== */
.ico { width: 1.35em; height: 1.35em; border-radius: 24%; object-fit: cover; vertical-align: -0.32em; display: inline-block;
  box-shadow: 0 1px 2px rgba(0,0,0,.25); }
.mode-chip .ico { width: 1.6em; height: 1.6em; vertical-align: -0.45em; margin-right: 2px; }
.deck-switch .ico { width: 1.4em; height: 1.4em; }
.streak-flame img { width: 64px; height: 64px; border-radius: 16px; box-shadow: 0 4px 14px rgba(0,0,0,.3); }
"""
wr('static/style.css',s)
print('ok')
