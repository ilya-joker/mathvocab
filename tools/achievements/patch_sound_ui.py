import sys
root=sys.argv[1]
def rd(p): return open(f'{root}/{p}',encoding='utf-8').read()
def wr(p,s): open(f'{root}/{p}','w',encoding='utf-8').write(s)
s=rd('static/index.html')
old="""      <label>Размер текста"""
assert old in s
s=s.replace(old,"""      <label>Звук достижения
        <span class="ach-snd-row"><select id="sAchSound"><option value="classic">🔔 Классический</option><option value="crystal">💎 Хрустальный</option><option value="arcade">👾 Аркадный (8-бит)</option><option value="fanfare">🎺 Фанфары</option><option value="soft">🪵 Мягкий (маримба)</option><option value="off">🔇 Без звука</option></select><button class="btn" type="button" id="sAchSoundPlay" title="Прослушать">▶</button></span>
      </label>
"""+old,1)
wr('static/index.html',s)
s=rd('static/app.js')
old="""function playAchSound() {
  if (store.get('ach_sound', true) === false) return;
  try { const au = new Audio('/static/ach/unlock.ogg');"""
assert old in s
s=s.replace(old,"""const ACH_SOUNDS = { classic: 'unlock.ogg', crystal: 'unlock_crystal.ogg', arcade: 'unlock_arcade.ogg', fanfare: 'unlock_fanfare.ogg', soft: 'unlock_soft.ogg' };
const achSoundKind = () => store.get('ach_sound_kind', store.get('ach_sound', true) === false ? 'off' : 'classic');
function playAchSound(kind = achSoundKind()) {
  if (!ACH_SOUNDS[kind]) return;
  try { const au = new Audio('/static/ach/' + ACH_SOUNDS[kind]);""")
old="""      <label class="ach-sound"><input type="checkbox" id="achSound" ${store.get('ach_sound', true) === false ? '' : 'checked'}> звук при получении</label></div>"""
assert old in s
s=s.replace(old,"""      <span class="ach-sound">${achSoundKind() === 'off' ? '🔇' : '🔔'} звук — в «Настройках»</span></div>""")
old="""  $('#achSound').onchange = e => { store.set('ach_sound', e.target.checked); if (e.target.checked) playAchSound(); };\n"""
assert old in s; s=s.replace(old,"")
old="""  $('#sDarkPal').value = store.get('dark_palette', 'indigo');"""
assert old in s
s=s.replace(old,"""  // звук достижений: хранится в этом окне, прослушать — кнопкой ▶
  $('#sAchSound').value = achSoundKind();
  $('#sAchSound').onchange = e => { store.set('ach_sound_kind', e.target.value); playAchSound(e.target.value); };
  $('#sAchSoundPlay').onclick = () => playAchSound($('#sAchSound').value);
"""+old,1)
wr('static/app.js',s)
s=rd('static/style.css')
s+="""
.ach-snd-row { display: flex; gap: 6px; align-items: center; }
.ach-snd-row select { flex: 1; }
.ach-snd-row .btn { padding: 6px 12px; }
"""
wr('static/style.css',s)
print('ok')
