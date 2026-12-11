import sys
root=sys.argv[1]
def rd(p): return open(f'{root}/{p}',encoding='utf-8').read()
def wr(p,s): open(f'{root}/{p}','w',encoding='utf-8').write(s)
def rep(s,old,new):
    assert old in s, old[:70]; return s.replace(old,new,1)
s=rd('static/course.js')
s=rep(s,"""          ${b.weeks.map(w => `<div class="c-week-row ${w.n === curWeek ? 'cur' : ''}">""",
"""          ${b.weeks.map(w => `<div class="c-week-row ${w.n === curWeek ? 'cur' : ''} ${w.n % 4 === 0 ? 'review' : ''}">""")
s=rep(s,"""      ${C.index.diag ? lessonRow(""","""      ${(C._next = nextLessonId(), '')}
      ${C.index.diag ? lessonRow(""")
s=rep(s,"""function lessonRow(l, cls = '') {
  const d = doneOf(l.id);""","""/** Первое готовое и ещё не пройденное занятие — его подсвечиваем как «следующее». */
function nextLessonId() {
  const all = [...(C.index.diag ? [C.index.diag] : []), ...C.index.blocks.flatMap(b => b.weeks.flatMap(w => w.lessons))];
  const n = all.find(l => l.ready && !doneOf(l.id));
  return n ? n.id : null;
}
const lessonType = l => (l.id === 'diag' ? 't-diag' : /a$/.test(l.id) ? 't-a' : /b$/.test(l.id) ? 't-b' : /c$/.test(l.id) ? 't-c' : '');

function lessonRow(l, cls = '') {
  const d = doneOf(l.id);
  cls += ' ' + lessonType(l) + (l.id === C._next ? ' next' : '');""")
s=rep(s,"""    <span class="c-lab">${d ? '✔' : '▶'} ${esc(l.label)}</span><span>${esc(l.title)}</span>${st}</button>`;""",
"""    <span class="c-lab">${d ? '✔' : '▶'} ${esc(l.label)}</span><span class="c-title">${esc(l.title)}</span>${st}${l.id === C._next ? '<span class="c-next">следующее</span>' : ''}</button>`;""")
wr('static/course.js',s)
s=rd('static/reading.js')
s=rep(s,"""      return `<button class="rd-card ${s.done ? 'done' : ''}" data-id="${esc(a.id)}">""",
"""      const hue = [...String(a.topic || '')].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) % 360, 7);
      return `<button class="rd-card ${s.done ? 'done' : ''}" style="--tc: hsl(${hue} 70% 55%)" data-id="${esc(a.id)}">""")
wr('static/reading.js',s)
s=rd('static/style.css')
s+="""
/* ===== Карточки занятий и статей различаются без наведения (1.7.1) =====
   А — грамматика (фиолетовый), Б — слова и текст (бирюзовый), В — повторение и речь (янтарный),
   диагностика — розовая. Цветная полоса слева + лёгкий оттенок фона. */
.c-lesson { --tc: var(--primary); border-left: 4px solid var(--tc);
  background: linear-gradient(135deg, color-mix(in srgb, var(--tc) 14%, var(--card)) 0%, var(--card) 70%);
  box-shadow: 0 1px 3px rgba(0,0,0,.12); transition: transform .12s, box-shadow .12s, border-color .12s; padding: 9px 12px; }
.c-lesson.t-a { --tc: #8b5cf6; } .c-lesson.t-b { --tc: #14b8a6; } .c-lesson.t-c { --tc: #f59e0b; } .c-lesson.t-diag { --tc: #ec4899; }
.c-lesson .c-lab { color: var(--tc); text-transform: uppercase; letter-spacing: .03em; font-size: 11px; }
.c-lesson .c-title { font-weight: 500; }
.c-lesson:hover { border-color: var(--tc); transform: translateY(-1px); box-shadow: 0 4px 12px rgba(0,0,0,.18); }
.c-lesson.done { background: linear-gradient(135deg, color-mix(in srgb, var(--tc) 10%, var(--good-soft)) 0%, var(--good-soft) 70%); border-color: var(--good-line); border-left-color: var(--tc); }
.c-lesson.next { box-shadow: 0 0 0 2px var(--tc), 0 6px 18px color-mix(in srgb, var(--tc) 35%, transparent); }
.c-next { align-self: flex-start; margin-top: 4px; font-size: 11px; font-weight: 700; color: #fff; background: var(--tc); border-radius: 99px; padding: 1px 8px; }
.c-lesson.off { filter: saturate(.4); }
.c-week-row { margin: 6px 0; padding: 10px 12px 10px 14px; border-radius: 12px; background: color-mix(in srgb, var(--text) 3%, transparent); border: 1px solid transparent; }
.c-week-row:nth-child(odd of .c-week-row) { background: color-mix(in srgb, var(--text) 5%, transparent); }
.c-week-row.cur { border-color: color-mix(in srgb, var(--primary) 55%, transparent); background: color-mix(in srgb, var(--primary) 8%, transparent); }
.c-week-row.review { border: 1px dashed color-mix(in srgb, #f59e0b 60%, transparent); background: color-mix(in srgb, #f59e0b 6%, transparent); }
.c-week-row.review .c-wn { color: #d97706; font-weight: 600; }
.c-wn { padding-top: 6px; font-weight: 600; }
.c-block { padding: 14px 0; }
.c-block summary { padding: 8px 12px; border-radius: 10px; background: color-mix(in srgb, var(--primary) 10%, transparent); font-size: 16px; }
.c-block summary:hover { background: color-mix(in srgb, var(--primary) 16%, transparent); }
/* статьи «Чтения»: цвет по теме */
.rd-card { --tc: var(--primary); border-top: 4px solid var(--tc);
  background: linear-gradient(160deg, color-mix(in srgb, var(--tc) 12%, var(--card)) 0%, var(--card) 65%); transition: transform .12s, box-shadow .12s; }
.rd-card:hover { border-color: var(--tc); transform: translateY(-2px); box-shadow: 0 6px 16px rgba(0,0,0,.18); }
.rd-card.done { border-top-color: var(--tc); }
"""
wr('static/style.css',s)
print('ok')
