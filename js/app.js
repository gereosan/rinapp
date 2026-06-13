// 画面遷移・設定・初期化
const Settings = {
  KEY: 'rinapp-settings',
  data: { speech: true, bgm: true, level: 1, totalStickers: 0 },

  load() {
    try {
      const saved = JSON.parse(localStorage.getItem(this.KEY));
      if (saved) Object.assign(this.data, saved);
    } catch (e) { /* 壊れた保存データは無視して既定値を使う */ }
  },

  save() {
    localStorage.setItem(this.KEY, JSON.stringify(this.data));
  },
};

// カテゴリ → サブメニュー定義
const MENUS = {
  learn: {
    title: 'おぼえる',
    cards: [
      { mode: 'numbers',  icon: '１２３', label: 'すうじ',   cls: 'card-numbers' },
      { mode: 'hiragana', icon: 'あいう', label: 'ひらがな', cls: 'card-hiragana' },
      { mode: 'shapes',   icon: '⬤▲◼', label: 'かたち',   cls: 'card-shapes' },
    ],
  },
  puzzle: {
    title: 'パズル',
    cards: [
      { mode: 'puzzle-shape',  icon: '🔷', label: 'かたち', cls: 'card-shapes' },
      { mode: 'puzzle-color',  icon: '🎨', label: 'いろ',   cls: 'card-numbers' },
      { mode: 'puzzle-number', icon: '🍎', label: 'かず',   cls: 'card-hiragana' },
      { mode: 'puzzle-match',  icon: '🐶', label: 'なかま', cls: 'card-shapes' },
    ],
  },
};

function showScreen(id) {
  clearAutoTimer();
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
}

function showMenu(category) {
  const menu = MENUS[category];
  if (!menu) return;
  document.getElementById('menu-title').textContent = menu.title;
  const wrap = document.getElementById('menu-cards');
  wrap.innerHTML = '';
  menu.cards.forEach(c => {
    const btn = document.createElement('button');
    btn.className = `mode-card ${c.cls}`;
    btn.innerHTML = `<span class="card-icon">${c.icon}</span><span class="card-label">${c.label}</span>`;
    btn.addEventListener('click', () => {
      AudioMgr.pop();
      startMode(c.mode);
    });
    wrap.appendChild(btn);
  });
  showScreen('screen-menu');
}

// モードに対応するカテゴリ(メニューへ戻る用)
function categoryOf(mode) {
  return mode && mode.startsWith('puzzle-') ? 'puzzle' : 'learn';
}

function syncSettingsUI() {
  document.getElementById('toggle-speech').checked = Settings.data.speech;
  document.getElementById('toggle-bgm').checked = Settings.data.bgm;
  document.querySelectorAll('.level-btn').forEach(btn => {
    btn.classList.toggle('active', Number(btn.dataset.level) === Settings.data.level);
  });
}

// タッチ反応エフェクト: タップ位置にキラッと1つ出す
const TAP_FX = ['✨', '⭐', '💫', '🌟'];
function spawnTapFx(x, y) {
  const fx = document.getElementById('tap-fx');
  if (fx.childElementCount > 12) return; // 出しすぎ防止
  const s = document.createElement('span');
  s.className = 'spark';
  s.textContent = TAP_FX[Math.floor(Math.random() * TAP_FX.length)];
  s.style.left = `${x}px`;
  s.style.top = `${y}px`;
  fx.appendChild(s);
  s.addEventListener('animationend', () => s.remove());
}

function init() {
  Settings.load();
  syncSettingsUI();

  // 最初のタップで AudioContext を起こし、BGM を開始(iOS の自動再生制限対策)
  // あわせてタップ反応エフェクトを出す(preventDefault しないのでボタン操作は阻害しない)
  document.body.addEventListener('pointerdown', e => {
    AudioMgr.unlock();
    AudioMgr.startBgm();
    spawnTapFx(e.clientX, e.clientY);
  });

  // ピンチズーム抑止(iPad Safari)
  document.addEventListener('gesturestart', e => e.preventDefault());

  // ホーム: カテゴリ選択
  document.querySelectorAll('.category-card').forEach(card => {
    card.addEventListener('click', () => {
      AudioMgr.pop();
      showMenu(card.dataset.category);
    });
  });

  // サブメニューから戻る
  document.getElementById('btn-menu-back').addEventListener('click', () => showScreen('screen-home'));

  // モード中・終了画面からメニューへ戻る
  document.getElementById('btn-home').addEventListener('click', () => showMenu(categoryOf(Session.mode)));
  document.getElementById('btn-end-home').addEventListener('click', () => showMenu(categoryOf(Session.mode)));

  // もういっかい: 同じサブモードを再生成(出題は毎回ちがう)
  document.getElementById('btn-again').addEventListener('click', () => {
    AudioMgr.pop();
    startMode(Session.mode);
  });

  // 設定画面
  document.getElementById('btn-settings').addEventListener('click', () => {
    syncSettingsUI();
    showScreen('screen-settings');
  });
  document.getElementById('btn-settings-back').addEventListener('click', () => showScreen('screen-home'));

  document.getElementById('toggle-speech').addEventListener('change', e => {
    Settings.data.speech = e.target.checked;
    Settings.save();
    if (Settings.data.speech) AudioMgr.speak('おしゃべりするよ');
  });

  document.getElementById('toggle-bgm').addEventListener('change', e => {
    Settings.data.bgm = e.target.checked;
    Settings.save();
    if (Settings.data.bgm) AudioMgr.startBgm();
    else AudioMgr.stopBgm();
  });

  document.querySelectorAll('.level-btn:not([disabled])').forEach(btn => {
    btn.addEventListener('click', () => {
      Settings.data.level = Number(btn.dataset.level);
      Settings.save();
      syncSettingsUI();
    });
  });

  // Service Worker 登録(PWA / オフライン対応)
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => { /* file:// などでは失敗するが動作に支障なし */ });
  }
}

document.addEventListener('DOMContentLoaded', init);
