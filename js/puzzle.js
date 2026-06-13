// パズルモード(かたち/いろ/かず/なかま)
// 各問は「お題 + 選択肢2〜3個」。
// 正解 = キラッ+ごほうび+つぎへ。まちがい = やさしく揺れて再挑戦(減点・×音なし)。
// かたちあわせは「穴にドラッグしてはめる」操作にも対応(タップでも解ける)。
// 【拡張ポイント】Lv.2 では選択肢数や種別ミックスを増やせる。

const CHOICE_COUNT = 3; // 1問あたりの選択肢数

// ----- 小ヘルパ -----
function shapeHTML(key, hex) {
  return `<div class="shape ${key}" style="background:${hex}"></div>`;
}

// 正解 + ダミーで選択肢セットを作る
function withDistractors(correct, pool, n, keyFn) {
  const others = shuffle(pool.filter(x => keyFn(x) !== keyFn(correct))).slice(0, n - 1);
  return shuffle([correct, ...others]);
}

// ===== 出題生成(modes.js の buildSession から呼ばれる) =====
function buildPuzzle(type, cfg) {
  const qs = [];
  for (let i = 0; i < cfg.count; i++) qs.push(genPuzzleQ(type, cfg));
  return qs;
}

function genPuzzleQ(type, cfg) {
  if (type === 'shape') {
    const defs = cfg.shape.defs;
    const target = pick(defs);
    const choices = withDistractors(target, defs, CHOICE_COUNT, d => d.key).map(d => ({
      key: d.key,
      hex: pick(COLOR_DEFS).hex, // 色はランダム(正解は形で判定)
      correct: d.key === target.key,
    }));
    return { type, prompt: `${target.name}は どれ?`, targetKey: target.key, choices, correctSay: target.name };
  }

  if (type === 'color') {
    const defs = cfg.color.defs;
    const target = pick(defs);
    const choices = withDistractors(target, defs, CHOICE_COUNT, c => c.hex).map(c => ({
      html: shapeHTML('circle', c.hex),
      correct: c.hex === target.hex,
    }));
    return {
      type,
      prompt: 'おなじ いろは どれ?',
      targetHTML: shapeHTML('circle', target.hex),
      choices,
      correctSay: `${target.say} いろ`,
    };
  }

  if (type === 'number') {
    const max = cfg.number.max;
    const n = 1 + Math.floor(Math.random() * max);
    const item = pick(cfg.number.items);
    const nums = [];
    for (let i = 1; i <= max; i++) nums.push(i);
    const choices = withDistractors(n, nums, CHOICE_COUNT, x => x).map(x => ({
      html: `<span class="num-choice">${x}</span>`,
      correct: x === n,
    }));
    const itemsHTML = Array.from({ length: n }, () => `<span class="item show">${item}</span>`).join('');
    return {
      type,
      prompt: 'いくつ あるかな?',
      targetHTML: `<div class="count-items">${itemsHTML}</div>`,
      choices,
      correctSay: NUM_READING[n],
    };
  }

  if (type === 'match') {
    const pool = cfg.match.pool;
    const target = pick(pool);
    const choices = withDistractors(target, pool, CHOICE_COUNT, a => a.emoji).map(a => ({
      html: `<span class="big-emoji">${a.emoji}</span>`,
      correct: a.emoji === target.emoji,
      say: a.say,
    }));
    return {
      type,
      prompt: 'おなじ なかまは どれ?',
      targetHTML: `<span class="big-emoji">${target.emoji}</span>`,
      choices,
      correctSay: target.say,
    };
  }
  return null;
}

// ===== レンダリング(modes.js の renderQuestion から呼ばれる) =====
function renderPuzzle(content, q) {
  AudioMgr.speak(q.prompt);
  const prompt = document.createElement('div');
  prompt.className = 'puzzle-prompt';
  prompt.textContent = q.prompt;
  content.appendChild(prompt);

  if (q.type === 'shape') renderPuzzleShape(content, q);
  else renderPuzzleChoices(content, q);
}

// 正解・不正解の共通処理
function puzzleCorrect(nextBtn, say) {
  AudioMgr.sparkle();
  if (say) AudioMgr.speak(say);
  earnReward();
  armAdvance(nextBtn);
}
function puzzleWrong(el) {
  AudioMgr.tone(330, 0, 0.18, 'sine', 0.07); // やさしい低めの音
  el.classList.remove('wiggle');
  void el.offsetWidth;
  el.classList.add('wiggle');
}

// いろ/かず/なかま: タップで選択
function renderPuzzleChoices(content, q) {
  const target = document.createElement('div');
  target.className = 'puzzle-target';
  target.innerHTML = q.targetHTML;
  content.appendChild(target);

  const choices = document.createElement('div');
  choices.className = 'choices';
  content.appendChild(choices);

  const nextBtn = makeNextBtn(content);
  let solved = false;

  q.choices.forEach(c => {
    const btn = document.createElement('button');
    btn.className = 'choice';
    btn.innerHTML = c.html;
    btn.addEventListener('click', () => {
      if (solved) return;
      if (c.correct) {
        solved = true;
        btn.classList.add('correct');
        choices.classList.add('done');
        puzzleCorrect(nextBtn, q.correctSay);
      } else {
        puzzleWrong(btn);
      }
    });
    choices.appendChild(btn);
  });
}

// かたちあわせ: 穴 + 形の選択肢(タップ or ドラッグではめる)
function renderPuzzleShape(content, q) {
  const hole = document.createElement('div');
  hole.className = `shape-hole ${q.targetKey}`;
  content.appendChild(hole);

  const choices = document.createElement('div');
  choices.className = 'choices';
  content.appendChild(choices);

  const nextBtn = makeNextBtn(content);
  let solved = false;

  function choose(c, btn) {
    if (solved) return;
    if (c.correct) {
      solved = true;
      btn.classList.add('correct');
      choices.classList.add('done');
      hole.classList.add('filled');
      hole.style.background = c.hex; // 穴が埋まる演出
      puzzleCorrect(nextBtn, q.correctSay);
    } else {
      puzzleWrong(btn);
    }
  }

  q.choices.forEach(c => {
    const btn = document.createElement('button');
    btn.className = 'choice draggable';
    btn.innerHTML = shapeHTML(c.key, c.hex);
    makeDraggable(btn, () => hole.getBoundingClientRect(), {
      onTap: () => choose(c, btn),
      onDrop: () => choose(c, btn),
    });
    choices.appendChild(btn);
  });
}

// ===== ドラッグ補助(ポインタイベント。タップ判定フォールバック付き) =====
function makeDraggable(el, getHoleRect, handlers) {
  let startX = 0, startY = 0, dragging = false, moved = false, pid = null;

  function reset() { el.style.transition = 'none'; el.style.transform = ''; }
  function snapBack() { el.style.transition = 'transform 0.25s ease'; el.style.transform = ''; }

  el.addEventListener('pointerdown', e => {
    dragging = true; moved = false; pid = e.pointerId;
    startX = e.clientX; startY = e.clientY;
    try { el.setPointerCapture(pid); } catch (_) {}
    el.style.transition = 'none';
    el.classList.add('dragging');
  });

  el.addEventListener('pointermove', e => {
    if (!dragging) return;
    const dx = e.clientX - startX, dy = e.clientY - startY;
    if (Math.abs(dx) > 8 || Math.abs(dy) > 8) moved = true;
    el.style.transform = `translate(${dx}px, ${dy}px)`;
  });

  function end(e) {
    if (!dragging) return;
    dragging = false;
    el.classList.remove('dragging');
    try { el.releasePointerCapture(pid); } catch (_) {}

    if (!moved) {            // 動かさなければタップ扱い
      reset();
      handlers.onTap();
      return;
    }
    const r = getHoleRect();  // 穴の上で離したか
    const hit = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    if (hit) {
      reset();
      handlers.onDrop();
    } else {
      snapBack();
    }
  }

  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
}
