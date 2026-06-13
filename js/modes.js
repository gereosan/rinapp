// セッション管理・ランダム化・ごほうび(おぼえる/パズル両モードで共有)
// 【拡張ポイント】Lv.2 / Lv.3 を追加するときは buildSession() に level の分岐を足す。

// ===== ランダムユーティリティ =====
function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function sample(arr, n) { return shuffle(arr).slice(0, n); }
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

// ===== セッション状態 =====
const Session = {
  mode: null,       // 'numbers' | 'hiragana' | 'shapes' | 'puzzle-shape' ...
  questions: [],
  index: 0,
  stickers: [],     // この回で集めたごほうび
  autoTimer: null,
};

function clearAutoTimer() {
  if (Session.autoTimer) {
    clearTimeout(Session.autoTimer);
    Session.autoTimer = null;
  }
}

// ===== 出題生成 =====
// mode 文字列を「カテゴリ」と「パズル種別」に分解
function buildSession(mode, level) {
  if (mode.startsWith('puzzle-')) {
    const cfg = CONTENT.puzzle[level];
    if (!cfg) return null;
    return buildPuzzle(mode.slice('puzzle-'.length), cfg); // puzzle.js
  }

  const cfg = CONTENT[mode] && CONTENT[mode][level];
  if (!cfg) return null;

  if (mode === 'numbers') {
    const [lo, hi] = cfg.range;
    const qs = [];
    for (let n = lo; n <= hi; n++) {  // 1→hi 昇順を維持
      qs.push({ num: n, reading: NUM_READING[n], item: pick(cfg.items) });
    }
    return qs;
  }
  if (mode === 'hiragana') {
    return shuffle(sample(cfg.pool, cfg.count));
  }
  if (mode === 'shapes') {
    const qs = [];
    for (let i = 0; i < cfg.count; i++) {
      const shape = pick(cfg.shapes);
      const color = pick(cfg.colors);
      qs.push({ shape: shape.key, say: `${color.say} ${shape.name}`, color: color.hex });
    }
    return qs;
  }
  return null;
}

function startMode(mode) {
  const level = Settings.data.level;
  const questions = buildSession(mode, level);
  if (!questions || !questions.length) return; // 未実装レベルは何もしない

  Session.mode = mode;
  Session.questions = questions;
  Session.index = 0;
  Session.stickers = [];
  showScreen('screen-mode');
  renderRewardCount();
  renderQuestion();
}

// ===== 進行・ごほうび =====
function renderProgress() {
  const dots = document.getElementById('progress-dots');
  dots.innerHTML = '';
  Session.questions.forEach((_, i) => {
    const dot = document.createElement('span');
    dot.className = 'dot' + (i < Session.index ? ' done' : '');
    dots.appendChild(dot);
  });
}

function renderRewardCount() {
  const el = document.getElementById('reward-count');
  if (!Session.stickers.length) {
    el.textContent = '';
    return;
  }
  el.textContent = `⭐ ×${Session.stickers.length}`;
  el.classList.remove('pop');
  void el.offsetWidth; // アニメ再トリガー
  el.classList.add('pop');
}

// 1問クリア時に呼ぶ: ごほうびを1つ獲得
function earnReward() {
  Session.stickers.push(pick(STICKERS));
  renderRewardCount();
}

function renderQuestion() {
  clearAutoTimer();
  renderProgress();
  const content = document.getElementById('mode-content');
  content.innerHTML = '';

  const q = Session.questions[Session.index];
  if (Session.mode === 'numbers') renderNumber(content, q);
  else if (Session.mode === 'hiragana') renderHiragana(content, q);
  else if (Session.mode === 'shapes') renderShape(content, q);
  else if (Session.mode.startsWith('puzzle-')) renderPuzzle(content, q); // puzzle.js
}

// 回答後の「つぎへ」表示+自動進行
function armAdvance(nextBtn) {
  nextBtn.classList.add('show');
  clearAutoTimer();
  Session.autoTimer = setTimeout(nextQuestion, 4000);
}

function nextQuestion() {
  clearAutoTimer();
  Session.index++;
  if (Session.index >= Session.questions.length) {
    showEnd();
  } else {
    renderQuestion();
  }
}

function makeNextBtn(content) {
  const btn = document.createElement('button');
  btn.className = 'next-btn';
  btn.textContent = 'つぎへ ▶';
  btn.addEventListener('click', () => {
    AudioMgr.pop();
    nextQuestion();
  });
  content.appendChild(btn);
  return btn;
}

// ===== おぼえる: 数字モード =====
function renderNumber(content, q) {
  const numBtn = document.createElement('button');
  numBtn.className = 'big-tap';
  numBtn.textContent = q.num;
  content.appendChild(numBtn);

  const row = document.createElement('div');
  row.className = 'items-row';
  content.appendChild(row);

  const nextBtn = makeNextBtn(content);
  let revealed = false;

  numBtn.addEventListener('click', () => {
    AudioMgr.speak(q.reading);
    numBtn.classList.remove('tapped');
    void numBtn.offsetWidth;
    numBtn.classList.add('tapped');

    if (revealed) return; // 2回目以降は読み上げのみ
    revealed = true;

    for (let i = 0; i < q.num; i++) {
      const item = document.createElement('span');
      item.className = 'item';
      item.textContent = q.item;
      row.appendChild(item);
      setTimeout(() => {
        item.classList.add('pop');
        AudioMgr.pop();
      }, 450 * (i + 1));
    }
    earnReward();
    setTimeout(() => armAdvance(nextBtn), 450 * q.num + 500);
  });
}

// ===== おぼえる: ひらがなモード =====
function renderHiragana(content, q) {
  const charBtn = document.createElement('button');
  charBtn.className = 'big-tap';
  charBtn.textContent = q.char;
  content.appendChild(charBtn);

  const wordArea = document.createElement('div');
  wordArea.className = 'word-area';
  wordArea.innerHTML = `<div class="emoji">${q.emoji}</div><div class="word">${q.word}</div>`;
  content.appendChild(wordArea);

  const nextBtn = makeNextBtn(content);
  let revealed = false;

  charBtn.addEventListener('click', () => {
    AudioMgr.speak(`${q.char}。${q.word}`);
    charBtn.classList.remove('tapped');
    void charBtn.offsetWidth;
    charBtn.classList.add('tapped');

    if (revealed) return;
    revealed = true;
    wordArea.classList.add('show');
    AudioMgr.sparkle();
    earnReward();
    armAdvance(nextBtn);
  });
}

// ===== おぼえる: 形・色モード =====
function renderShape(content, q) {
  const shapeBtn = document.createElement('button');
  shapeBtn.className = 'shape-btn';
  const shape = document.createElement('div');
  shape.className = `shape ${q.shape}`;
  shape.style.background = q.color;
  shapeBtn.appendChild(shape);
  content.appendChild(shapeBtn);

  const label = document.createElement('div');
  label.className = 'shape-label';
  content.appendChild(label);

  const nextBtn = makeNextBtn(content);
  let revealed = false;

  shapeBtn.addEventListener('click', () => {
    AudioMgr.speak(q.say);
    shapeBtn.classList.remove('tapped');
    void shapeBtn.offsetWidth;
    shapeBtn.classList.add('tapped');
    label.textContent = q.say;

    if (revealed) return;
    revealed = true;
    AudioMgr.sparkle();
    earnReward();
    armAdvance(nextBtn);
  });
}

// ===== 終了画面 =====
function showEnd() {
  clearAutoTimer();

  // ごほうび累計を保存
  Settings.data.totalStickers = (Settings.data.totalStickers || 0) + Session.stickers.length;
  Settings.save();

  showScreen('screen-end');
  AudioMgr.tada();
  AudioMgr.speak('またあそぼうね');

  // ごほうびの表示
  const n = Session.stickers.length;
  document.getElementById('reward-summary').textContent = n ? `ごほうび ${n}こ あつめたね!` : '';
  const tray = document.getElementById('sticker-tray');
  tray.innerHTML = '';
  Session.stickers.forEach((s, i) => {
    const piece = document.createElement('span');
    piece.className = 'sticker';
    piece.textContent = s;
    piece.style.animationDelay = `${i * 0.12}s`;
    tray.appendChild(piece);
  });
  document.getElementById('reward-total').textContent =
    `これまで ぜんぶで ${Settings.data.totalStickers}こ`;

  // 控えめな花吹雪
  const confetti = document.getElementById('confetti');
  confetti.innerHTML = '';
  const emojis = ['🌸', '⭐', '🌼'];
  for (let i = 0; i < 12; i++) {
    const piece = document.createElement('span');
    piece.className = 'piece';
    piece.textContent = emojis[i % emojis.length];
    piece.style.left = `${5 + Math.random() * 90}%`;
    piece.style.animationDelay = `${Math.random() * 1.5}s`;
    confetti.appendChild(piece);
  }
}
