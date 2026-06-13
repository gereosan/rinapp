// 音声(Web Speech API)と効果音・BGM(Web Audio API)の管理
const AudioMgr = {
  ctx: null,
  bgmTimer: null,
  bgmGain: null,
  jaVoice: null,

  // iOS Safari は自動再生制限があるため、最初のタップで呼んで AudioContext を起こす
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  },

  // ===== 読み上げ =====
  pickVoice() {
    if (this.jaVoice || !('speechSynthesis' in window)) return;
    const voices = speechSynthesis.getVoices();
    this.jaVoice = voices.find(v => v.lang === 'ja-JP') || voices.find(v => v.lang.startsWith('ja')) || null;
  },

  speak(text) {
    if (!Settings.data.speech || !('speechSynthesis' in window)) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'ja-JP';
    u.rate = 0.9;  // 2歳児向けにややゆっくり
    u.pitch = 1.1;
    this.pickVoice();
    if (this.jaVoice) u.voice = this.jaVoice;
    speechSynthesis.speak(u);
  },

  // ===== 効果音(合成) =====
  tone(freq, startDelay, dur, type, peak) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + startDelay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(peak || 0.12, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  },

  pop() {
    this.tone(660, 0, 0.18, 'sine', 0.15);
  },

  sparkle() {
    this.tone(880, 0, 0.15, 'triangle', 0.1);
    this.tone(1320, 0.1, 0.2, 'triangle', 0.08);
  },

  tada() {
    [523, 659, 784, 1047].forEach((f, i) => this.tone(f, i * 0.15, 0.35, 'triangle', 0.12));
  },

  // ===== BGM(優しいペンタトニックのループ) =====
  startBgm() {
    if (!Settings.data.bgm || !this.ctx || this.bgmTimer) return;
    const phrase = [523, 587, 659, 784, 659, 587, 523, 392]; // ドレミソミレドソ
    const noteDur = 0.55;
    const playPhrase = () => {
      phrase.forEach((f, i) => this.tone(f, i * noteDur, noteDur * 0.9, 'sine', 0.035));
    };
    playPhrase();
    this.bgmTimer = setInterval(playPhrase, phrase.length * noteDur * 1000 + 800);
  },

  stopBgm() {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  },
};

// iOS は voices の読み込みが非同期
if ('speechSynthesis' in window) {
  speechSynthesis.onvoiceschanged = () => AudioMgr.pickVoice();
}
