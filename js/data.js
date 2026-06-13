// コンテンツデータ
// レベル番号をキーに持たせ、Lv.2 / Lv.3 のデータを後から追加できる構造にしている。
// - Lv.2: ドラッグ操作によるマッチング(かたちあわせのドラッグは puzzle.js で先行実装済み)
// - Lv.3: 簡単な単語タップ
//
// 各レベルは「固定の出題配列」ではなく「出題プール(設定)」を持ち、
// 実際の出題は modes.js / puzzle.js の buildSession() が毎回ランダム生成する。

// くだもの(数字モード・かずあわせで使う絵文字プール)
const FRUITS = ['🍎', '🍓', '🍊', '🍌', '🍇', '🍑', '🍒', '🍐'];

// 数字 → よみ
const NUM_READING = { 1: 'いち', 2: 'に', 3: 'さん', 4: 'よん', 5: 'ご' };

// ひらがなプール(ここから毎回ランダムに数問抽選)
const HIRAGANA_POOL = [
  { char: 'あ', word: 'あり',     emoji: '🐜' },
  { char: 'い', word: 'いぬ',     emoji: '🐶' },
  { char: 'う', word: 'うさぎ',   emoji: '🐰' },
  { char: 'え', word: 'えほん',   emoji: '📖' },
  { char: 'お', word: 'おにぎり', emoji: '🍙' },
  { char: 'か', word: 'かさ',     emoji: '☂️' },
  { char: 'き', word: 'きのこ',   emoji: '🍄' },
  { char: 'く', word: 'くるま',   emoji: '🚗' },
  { char: 'け', word: 'けーき',   emoji: '🍰' },
  { char: 'こ', word: 'こあら',   emoji: '🐨' },
  { char: 'さ', word: 'さかな',   emoji: '🐟' },
  { char: 'す', word: 'すいか',   emoji: '🍉' },
  { char: 'て', word: 'てんとうむし', emoji: '🐞' },
  { char: 'と', word: 'とけい',   emoji: '🕐' },
  { char: 'は', word: 'はな',     emoji: '🌸' },
  { char: 'ひ', word: 'ひこうき', emoji: '✈️' },
  { char: 'ふ', word: 'ふうせん', emoji: '🎈' },
  { char: 'ほ', word: 'ほし',     emoji: '⭐' },
  { char: 'み', word: 'みかん',   emoji: '🍊' },
  { char: 'ら', word: 'らいおん', emoji: '🦁' },
];

// 形(おぼえる「かたち」・パズル「かたちあわせ」で使う)
const SHAPE_DEFS = [
  { key: 'circle',   name: 'まる' },
  { key: 'triangle', name: 'さんかく' },
  { key: 'square',   name: 'しかく' },
  { key: 'star',     name: 'ほし' },
];

// 色(say は読み上げ用の連体形。「あかい まる」のようにつなぐ)
const COLOR_DEFS = [
  { hex: '#f08080', say: 'あかい' },
  { hex: '#7eb6e8', say: 'あおい' },
  { hex: '#f5cf6e', say: 'きいろい' },
  { hex: '#8fce91', say: 'みどりの' },
  { hex: '#f5a25d', say: 'オレンジの' },
  { hex: '#c79be0', say: 'むらさきの' },
];

// なかまさがし用の動物プール
const ANIMALS = [
  { emoji: '🐶', say: 'いぬ' },
  { emoji: '🐱', say: 'ねこ' },
  { emoji: '🐰', say: 'うさぎ' },
  { emoji: '🐻', say: 'くま' },
  { emoji: '🐸', say: 'かえる' },
  { emoji: '🐷', say: 'ぶた' },
  { emoji: '🐯', say: 'とら' },
  { emoji: '🐵', say: 'さる' },
];

// ごほうびシール
const STICKERS = ['⭐', '🌟', '🌸', '🎈', '🍭', '🎀', '🌈'];

const CONTENT = {
  // ===== おぼえるモード =====
  numbers:  { 1: { range: [1, 5], items: FRUITS } },              // 1→5 昇順・くだものランダム
  hiragana: { 1: { pool: HIRAGANA_POOL, count: 5 } },             // プールから5問抽選
  shapes:   { 1: { shapes: SHAPE_DEFS, colors: COLOR_DEFS, count: 4 } }, // 形×色をランダム結合

  // ===== パズルモード =====
  // count = 1セッションの出題数。各パズルの素材プールを持つ。
  puzzle: {
    1: {
      count: 5,
      shape: { defs: SHAPE_DEFS },              // かたちあわせ
      color: { defs: COLOR_DEFS },              // いろあわせ
      number: { max: 5, items: FRUITS },        // かずあわせ
      match: { pool: ANIMALS },                 // なかまさがし
    },
    // 2: { ... }  ← Lv.2(難度アップ:選択肢を増やす等)はここに追加
  },
};
