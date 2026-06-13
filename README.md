# りんちゃんのあそびば

2歳児向けの知育 PWA。ホームで「おぼえる」「パズル」を選んで遊ぶ。

- **おぼえる**(タップ=反応): すうじ / ひらがな / かたち
- **パズル**(タップで選択、かたちはドラッグも可): かたちあわせ / いろあわせ / かずあわせ / なかまさがし
- 出題は毎回ランダム(数字だけ 1→5 の昇順を維持)。1問クリアごとにごほうびシールが集まり、終了画面で「○こ あつめたね!」+累計を表示。終了画面の「もういっかい」で同じモードをすぐ遊び直せる。
- 画面のどこをタップしてもキラッと反応するタッチエフェクト付き。パズルのまちがいは減点なし(やさしく揺れて再挑戦)。

## 動かし方(ローカル)

Service Worker と音声のため、HTTP サーバー経由で開く(`file://` 直開きは不可)。

```
python -m http.server 8765 --directory I:\RinApp
```

ブラウザで http://localhost:8765 を開く。

## iPad で使う

1. HTTPS でホスティングする(GitHub Pages が手軽。リポジトリに push して Pages を有効化するだけ)
2. iPad の Safari で URL を開く
3. 共有ボタン → 「ホーム画面に追加」
4. ホーム画面のアイコンから起動するとフルスクリーンで動作(オフラインでも可)

※ 音声(読み上げ・BGM)は最初のタップ以降に有効になる(iOS の自動再生制限のため)。

## ファイル構成

- [index.html](index.html) — 全画面(ホーム / サブメニュー / モード / 終了 / 設定)
- [css/style.css](css/style.css) — スタイル
- [js/data.js](js/data.js) — 出題プール(レベル別構造)。ひらがな・色・動物などの素材
- [js/audio.js](js/audio.js) — 読み上げ(Web Speech API)+効果音/BGM(Web Audio API、音声ファイル不要)
- [js/modes.js](js/modes.js) — 共通土台(`buildSession`/ランダム/ごほうび/進行)+おぼえる3モード
- [js/puzzle.js](js/puzzle.js) — パズル4種の出題生成・描画+ドラッグ補助 `makeDraggable`
- [js/app.js](js/app.js) — 画面遷移・サブメニュー・タッチエフェクト・設定(localStorage)
- [sw.js](sw.js) — オフラインキャッシュ。**ファイルを更新したら `VERSION` を上げること**
- [tools/make-icons.ps1](tools/make-icons.ps1) — アイコン PNG の再生成スクリプト

## 将来拡張(Lv.2 / Lv.3)

- データは `CONTENT[モード][レベル]` の構造。プール/設定を追加する形で難度を増やせる([js/data.js](js/data.js) のコメント参照)
- おぼえるの描画分岐は [js/modes.js](js/modes.js) の `renderQuestion()`、パズルの出題生成は [js/puzzle.js](js/puzzle.js) の `genPuzzleQ()` に追加する
- 設定画面のレベルボタンは Lv.2/3 実装時に `disabled` を外す
