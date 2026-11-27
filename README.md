# ロボットの感情の動き 実験システム

| ファイル | 役割 |
|---|---|
| `subject.html` | 被験者用ページ（`index.html` からも自動で開きます） |
| `experimenter.html` | 実験者用ページ（設定・データ閲覧） |
| `config.js` | Apps Script の URL を書く場所（ここだけ編集） |
| `js/robots.js` | ロボットの3Dモデルと動きの式（元のプログラムから移したもの） |
| `js/model.js` | 刺激の選び方とリッジ回帰（元のまま） |
| `js/api.js` | スプレッドシートとの通信（URL が空ならデモモード） |
| `js/three.min.js` | 3D描画ライブラリ three.js r159（元のファイルに埋め込まれていたもの） |
| `gas/Code.gs` | スプレッドシート側に貼る Apps Script |

## 1. スプレッドシートを準備する
1. Google スプレッドシートを新規作成 → メニュー「拡張機能 → Apps Script」
2. `gas/Code.gs` の中身をすべて貼り付けて保存
3. 左の歯車「プロジェクトの設定」→「スクリプト プロパティ」に `ADMIN_KEY` を追加（値は自分で決めたパスワード）
4. 右上「デプロイ → 新しいデプロイ」→ 種類「ウェブアプリ」
   - 次のユーザーとして実行：**自分**
   - アクセスできるユーザー：**全員**
5. 表示された `https://script.google.com/macros/s/…/exec` をコピー

シート（configs / sessions / trials / generated）は最初の書き込みのときに自動で作られます。
`Code.gs` を直したときは「デプロイを管理 → 編集 → 新バージョン」で更新してください（URLは変わりません）。

## 2. GitHub Pages に置く
1. `config.js` の `window.GAS_URL = '';` に 5 の URL を貼る
2. このフォルダの中身をリポジトリに push
3. リポジトリの Settings → Pages → Branch を `main` / `(root)` にして保存
4. `https://<ユーザー名>.github.io/<リポジトリ名>/experimenter.html` を開き、管理キーを入れて「確認」

## 3. 使い方
- 実験者用ページで設定を保存すると、参加者用URLが表示されます。
  - `subject.html?c=設定ID` … その設定に固定（条件ごとにURLを分けたいとき）
  - `subject.html` … いちばん最後に保存した設定
- データを見るタブでは、データのあるロボット×感情だけが押せます。

## 試すだけなら
`config.js` を空のままにすると「デモモード」で、データは同じブラウザの中だけに保存されます。
