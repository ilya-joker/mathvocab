import sys
root=sys.argv[1]
def rd(p): return open(f'{root}/{p}',encoding='utf-8').read()
def wr(p,s): open(f'{root}/{p}','w',encoding='utf-8').write(s)
# ---- server: home returns new achievements
s=rd('server.js')
old="  const s = getSettings();\n  checkAchievements(s);\n  const [dueC, dueP] = dueSql();"
assert old in s; s=s.replace(old,"  const s = getSettings();\n  const newAch = checkAchievements(s);\n  const [dueC, dueP] = dueSql();")
old="    counts, total_words: counts.new + counts.learning + counts.learned,\n  };"
assert old in s; s=s.replace(old,"    counts, total_words: counts.new + counts.learning + counts.learned,\n    new_achievements: newAch,\n  };",1)
wr('server.js',s)
# ---- app.js
s=rd('static/app.js')
old="/** Диалог с кнопками."
ACH_JS=r'''// ---------- Достижения в стиле Steam: всплывающее окно справа внизу + звук ----------
const ACH_TIER = { common: 'Обычное', rare: 'Редкое', epic: 'Эпическое', legend: 'Легендарное', secret: 'Секретное' };
const achIcon = (a, cls = 'ach-img') => (a.img ? `<img class="${cls}" src="${a.img}" alt="">` : `<span class="${cls} ach-emoji">${a.icon}</span>`);
let ACH_QUEUE = Promise.resolve();
function playAchSound() {
  if (store.get('ach_sound', true) === false) return;
  try { const au = new Audio('/static/ach/unlock.ogg'); au.volume = 0.7; au.play().catch(() => {}); } catch (_) { /* без звука */ }
}
/** Показать полученные достижения по одному (как в Steam). */
function showAchievements(list) {
  (list || []).forEach(a => {
    ACH_QUEUE = ACH_QUEUE.then(() => new Promise(done => {
      let box = $('#achToasts');
      if (!box) { box = document.createElement('div'); box.id = 'achToasts'; document.body.appendChild(box); }
      const el = document.createElement('div');
      el.className = 'ach-toast tier-' + (a.tier || 'common');
      el.innerHTML = `${achIcon(a, 'ach-toast-img')}<div class="ach-toast-txt"><span>Достижение получено!</span><b>${esc(a.title)}</b><i>${esc(a.desc || '')}</i></div>`;
      box.appendChild(el);
      requestAnimationFrame(() => el.classList.add('show'));
      playAchSound();
      setTimeout(() => { el.classList.remove('show'); el.classList.add('hide'); }, 5200);
      setTimeout(() => { el.remove(); }, 5800);
      setTimeout(done, 1400);   // следующее выезжает чуть позже, окна складываются стопкой
    }));
  });
}

'''
assert old in s; s=s.replace(old,ACH_JS+old,1)
old="""  (r.new_achievements || []).forEach((a, i) =>
    setTimeout(() => toast(`${a.icon} Достижение: <b>${esc(a.title)}</b>`, 'ach', 5000), 400 + i * 600));"""
assert old in s; s=s.replace(old,"  showAchievements(r.new_achievements);")
old="""`<div class="ach"><span class="ic">${a.icon}</span><div><b>${esc(a.title)}</b><span>${esc(a.desc)}</span></div></div>`"""
assert old in s; s=s.replace(old,"""`<div class="ach tier-${a.tier}">${achIcon(a)}<div><b>${esc(a.title)}</b><span>${esc(a.desc)}</span></div></div>`""")
old="  const h = await api('home');\n"
assert old in s; s=s.replace(old,old+"  showAchievements(h.new_achievements);\n",1)
a=s.index("  $('#achGrid').innerHTML = st.achievements.map(a => `"); b=s.index("  $('#sessTable').innerHTML")
GRID=r'''  renderAchievements(st.achievements);

'''
s=s[:a]+GRID+s[b:]
old="// =====================================================================\nasync function finishSession("
FN=r'''/** Экран «Достижения» в стиле Steam: общий прогресс, полученные сверху, у остальных — полоса прогресса. */
function renderAchievements(list) {
  const got = list.filter(a => a.unlocked_at).length;
  const pctAll = list.length ? Math.round(100 * got / list.length) : 0;
  const sorted = [...list.filter(a => a.unlocked_at).sort((x, y) => (y.unlocked_at > x.unlocked_at ? 1 : -1)),
    ...list.filter(a => !a.unlocked_at && !a.hidden).sort((x, y) => (y.cur / (y.goal || 1)) - (x.cur / (x.goal || 1))),
    ...list.filter(a => !a.unlocked_at && a.hidden)];
  const hiddenLeft = list.filter(a => !a.unlocked_at && a.hidden).length;
  const fmtDate = d => { const [y, m, dd] = d.slice(0, 10).split('-'); return `${dd}.${m}.${y} в ${d.slice(11, 16)}`; };
  const row = a => {
    if (!a.unlocked_at && a.hidden) {
      return `<div class="ach-row locked hidden-ach"><span class="ach-img ach-emoji">？</span><div class="ach-body">
        <b>Скрытое достижение</b><span>Подробности откроются, когда вы его получите</span></div></div>`;
    }
    const prog = !a.unlocked_at && a.goal > 1
      ? `<div class="ach-prog"><div class="bar"><div style="width:${Math.round(100 * a.cur / a.goal)}%"></div></div><small>${a.cur} / ${a.goal}</small></div>` : '';
    return `<div class="ach-row tier-${a.tier} ${a.unlocked_at ? 'got' : 'locked'}">${achIcon(a)}
      <div class="ach-body"><b>${esc(a.title)}</b><span>${esc(a.desc)}</span>${prog}</div>
      <div class="ach-side"><em class="ach-tier">${ACH_TIER[a.tier] || ''}</em>${a.unlocked_at ? `<small>Получено ${fmtDate(a.unlocked_at)}</small>` : ''}</div></div>`;
  };
  $('#achGrid').innerHTML = `
    <div class="ach-summary"><div><b>${got}</b> из ${list.length} достижений (${pctAll}%)${hiddenLeft ? ` · скрытых осталось: ${hiddenLeft}` : ''}</div>
      <div class="bar"><div style="width:${pctAll}%"></div></div>
      <label class="ach-sound"><input type="checkbox" id="achSound" ${store.get('ach_sound', true) === false ? '' : 'checked'}> звук при получении</label></div>
    <div class="ach-list">${sorted.map(row).join('')}</div>`;
  $('#achSound').onchange = e => { store.set('ach_sound', e.target.checked); if (e.target.checked) playAchSound(); };
}

'''
assert old in s; s=s.replace(old,FN+old,1)
wr('static/app.js',s)
# ---- course.js
s=rd('static/course.js')
old="  } catch (e) { toast('Результат не сохранён: ' + esc(e.message), 'err', 6000); }\n"
assert old in s; s=s.replace(old,old+"  if (r) showAchievements(r.new_achievements);\n",1)
wr('static/course.js',s)
# ---- reading.js
s=rd('static/reading.js')
old="function setReadState(id, v) { const s = readState(); s[id] = { ...(s[id] || {}), ...v }; store.set('reading', s); }"
assert old in s
s=s.replace(old,old+r'''
/** Прочитанные статьи сообщаем серверу — для достижений «Чтения». */
function syncReadDone(ids, silent = false) {
  const items = ids.map(id => ({ id, topic: ((RD.index || []).find(a => a.id === id) || {}).topic || '' }));
  if (!items.length) return;
  api('course/reading-done', 'POST', { items })
    .then(r => { if (!silent || (r.new_achievements || []).length) showAchievements(r.new_achievements); })
    .catch(() => {});
}''')
old="  renderReadingList();\n}"
assert old in s
s=s.replace(old,"""  if (!RD.synced && RD.index && RD.index.length) {
    RD.synced = true;
    const st = readState();
    syncReadDone(Object.keys(st).filter(id => st[id] && st[id].done), true);
  }
  renderReadingList();
}""",1)
for old in ["  else setReadState(a.id, { done: true, at: new Date().toISOString() });",
            "  setReadState(a.id, { done: true, score: `${ok}/${qs.length}`, at: new Date().toISOString() });"]:
    assert old in s; s=s.replace(old,old+"\n  syncReadDone([a.id]);",1)
wr('static/reading.js',s)
# ---- css
s=rd('static/style.css')
s+=r'''
/* ===== Достижения в стиле Steam (1.6.0) ===== */
#achToasts { position: fixed; right: 16px; bottom: 16px; display: flex; flex-direction: column-reverse; gap: 8px; z-index: 80; pointer-events: none; }
.ach-toast {
  display: flex; align-items: center; gap: 12px; width: 330px; padding: 10px 14px 10px 10px; border-radius: 4px;
  background: linear-gradient(135deg, #2a475e 0%, #1b2838 60%, #171a21 100%); color: #c7d5e0;
  box-shadow: 0 8px 28px rgba(0,0,0,.55), inset 0 1px 0 rgba(255,255,255,.06); border-left: 3px solid #66c0f4;
  transform: translateY(120%); opacity: 0; transition: transform .45s cubic-bezier(.2,.9,.3,1.2), opacity .35s;
}
.ach-toast.show { transform: none; opacity: 1; }
.ach-toast.hide { transform: translateX(110%); opacity: 0; transition: transform .5s ease-in, opacity .5s; }
.ach-toast-img { width: 64px; height: 64px; border-radius: 3px; flex: none; object-fit: cover; box-shadow: 0 0 0 1px rgba(255,255,255,.12); }
.ach-toast-txt { display: flex; flex-direction: column; min-width: 0; }
.ach-toast-txt span { font-size: 12px; color: #8f98a0; }
.ach-toast-txt b { font-size: 15px; color: #fff; margin: 1px 0; }
.ach-toast-txt i { font-style: normal; font-size: 12px; color: #acb2b8; line-height: 1.25; }
.ach-toast.tier-rare { border-left-color: #c0ccd6; }
.ach-toast.tier-epic { border-left-color: #f0b232; }
.ach-toast.tier-legend { border-left-color: #4fe3e0; box-shadow: 0 8px 28px rgba(0,0,0,.55), 0 0 18px rgba(79,227,224,.35); }
.ach-toast.tier-secret { border-left-color: #b57cff; }
.ach-emoji { display: inline-flex; align-items: center; justify-content: center; background: #1b2838; color: #fff; font-size: 30px; }
.ach-img { width: 64px; height: 64px; border-radius: 4px; flex: none; object-fit: cover; }
.ach-new .ach .ach-img { width: 48px; height: 48px; }

#achGrid { display: block; }
.ach-summary { display: grid; grid-template-columns: 1fr auto; gap: 6px 14px; align-items: center; margin-bottom: 12px; }
.ach-summary .bar { grid-column: 1 / -1; height: 8px; }
.ach-summary .bar > div { background: linear-gradient(90deg, #47bfff, #1a44c2); }
.ach-sound { font-size: 13px; color: var(--muted); display: flex; gap: 6px; align-items: center; cursor: pointer; }
.ach-list { display: flex; flex-direction: column; gap: 6px; }
.ach-row {
  display: flex; align-items: center; gap: 14px; padding: 8px 12px 8px 8px; border-radius: 6px;
  background: var(--field); border: 1px solid var(--line);
}
.ach-row .ach-body { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.ach-row .ach-body b { font-size: 15px; }
.ach-row .ach-body span { font-size: 13px; color: var(--muted); }
.ach-row .ach-side { display: flex; flex-direction: column; align-items: flex-end; gap: 2px; text-align: right; }
.ach-row .ach-side small { font-size: 12px; color: var(--muted); }
.ach-tier { font-style: normal; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: .04em; }
.ach-row.tier-common .ach-tier { color: #b87333; }
.ach-row.tier-rare .ach-tier { color: #8a9aa8; }
.ach-row.tier-epic .ach-tier { color: #d39b16; }
.ach-row.tier-legend .ach-tier { color: #14b8b3; }
.ach-row.tier-secret .ach-tier { color: #9b5de5; }
.ach-row.got.tier-legend .ach-img { box-shadow: 0 0 0 2px #4fe3e0, 0 0 14px rgba(79,227,224,.6); }
.ach-row.got.tier-epic .ach-img { box-shadow: 0 0 0 2px #f0b232; }
.ach-row.locked .ach-img { filter: grayscale(1) brightness(.55); }
.ach-row.locked .ach-body b { color: var(--muted); }
.ach-prog { display: flex; align-items: center; gap: 8px; margin-top: 5px; max-width: 360px; }
.ach-prog .bar { flex: 1; height: 6px; }
.ach-prog .bar > div { background: #5c7e10; background: linear-gradient(90deg, #47bfff, #1a44c2); }
.ach-prog small { font-size: 12px; color: var(--muted); white-space: nowrap; }
.hidden-ach .ach-emoji { background: #2a2f3a; color: #8f98a0; font-size: 28px; }
'''
wr('static/style.css',s)
print('ok')
