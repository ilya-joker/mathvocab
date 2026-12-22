'use strict';
/* =====================================================================
   1.17.0: «Диктант» без формул.
   Диктовка проверяет английский, а не запись уравнений, поэтому:
     clean — в примере нет формул и не больше двух простых чисел/букв: фраза пишется целиком;
     gaps  — формулы уже стоят на экране, вписываются только слова (звучит вся фраза);
     null  — кроме формул слов почти нет: пример в диктовку не идёт.
   Файл общий для интерфейса (app.js) и сервера (server.js: какие слова брать в тренировку).
   ===================================================================== */
(function (root) {
  const MIN_WORDS = 3;      // столько слов нужно вписать, чтобы фраза с формулой годилась для диктовки
  const MAX_SIMPLE = 2;     // столько простых чисел («the 7», «solve for x») можно оставить для записи

  const JOINERS = new Set(['or', 'and']);   // «x = 3 or x = −3» — одна формула
  // словами считаются только сами по себе, а рядом с формулой — её часть: sin x, lim x², a + bi, f(x) dx
  const FUNCS = /^(sin|cos|tan|cot|sec|csc|ln|log|lim|exp|det|max|min|mod|bi|d[a-z])$/;

  function kindOf(t) {
    if (!t) return 'punct';
    if (/^\d+(?:[.,]\d+)*%?$/.test(t) || (/^[A-Za-z]$/.test(t) && !/^[aAI]$/.test(t))) return 'simple';
    if (/^\d+(st|nd|rd|th|s)$/i.test(t) || /^\d+-[a-z]{2,}(-[a-z]+)*$/i.test(t)) return 'word';   // 5th, 5-digit
    if (/^(km|m|cm|mi|ft)\/[a-z]+$/i.test(t)) return 'word';
    if (/[^\x20-\x7E“”‘’«»…—–éèêïöüç]/.test(t)) return 'math';           // ², √, ≤, −, π, ° …
    if (/[=+*<>^_|\\{}[\]\d]/.test(t) || /^-/.test(t)) return 'math';       // =, 2x, x1, [0
    if (/^\(?[A-Za-z]{1,3}\(/.test(t) || /^\(?[A-Za-z]\)?$/.test(t) && !/^[aAI]$/.test(t)) return 'math';   // f(x), (x
    if (/^d[A-Za-z]*\/d[a-z]+$/.test(t) || /^\(?[A-Za-z]\/[A-Za-z]\)?$/.test(t) || t === '/') return 'math';   // dy/dx, a/b
    return 'word';
  }

  /** Фраза → [{ raw, kind }], kind: word | simple | math | punct. */
  function tokens(en) {
    const list = String(en).split(/\s+/).filter(Boolean).map(raw => {
      if (/^[—–-]$/.test(raw)) return { raw, t: '', kind: 'punct' };
      const t = raw.replace(/^["“”‘’'«]+/, '').replace(/[.,;:!?"“”‘’'»…]+$/, '')
        .replace(/^\((?=[A-Za-z]{2,}[^()]*$)/, '').replace(/^([^()]*[A-Za-z]{2,})\)$/, '$1');   // скобки вокруг слов
      return { raw, t, kind: kindOf(t) };
    });
    // число, буква, sin… рядом с формулой — часть формулы (в обе стороны, пока есть что присоединять)
    for (let changed = true; changed;) {
      changed = false;
      list.forEach((x, i) => {
        if (x.kind === 'math' || x.kind === 'punct') return;
        const l = list[i - 1], r = list[i + 1];
        const lm = !!l && l.kind === 'math', rm = !!r && r.kind === 'math';
        const op = y => !!y && /^[=+*<>×·÷≤≥≠≈±−→⇒⇔∈]$/.test(y.t);
        const join = x.kind === 'simple' ? lm || rm
          : FUNCS.test(x.t) ? lm || rm || (!!r && r.kind === 'simple')
          : /^[aA]$/.test(x.t) ? op(l) || op(r)
          : JOINERS.has(x.raw.toLowerCase()) && lm && rm;
        if (join) { x.kind = 'math'; changed = true; }
      });
    }
    return list;
  }

  /** План диктовки: { full, tokens: [{ raw, shown }] } или null (фраза не годится). */
  function plan(en) {
    const list = tokens(en);
    const count = k => list.filter(x => x.kind === k).length;
    const manySimple = count('simple') > MAX_SIMPLE;
    const full = !count('math') && !manySimple;
    if (!full && count('word') < MIN_WORDS) return null;
    return { full, tokens: list.map(x => ({ raw: x.raw, shown: x.kind === 'math' || x.kind === 'punct' || (manySimple && x.kind === 'simple') })) };
  }

  /** Примеры слова для диктовки: сначала без формул; если таких нет — с готовой формулой. */
  function candidates(examples) {
    const all = (examples || []).filter(e => e && e.en).map(ex => ({ ex, plan: plan(ex.en) })).filter(x => x.plan);
    const full = all.filter(x => x.plan.full);
    return full.length ? full : all;
  }

  const api = { plan, candidates };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Dictation = api;
})(typeof window !== 'undefined' ? window : globalThis);
