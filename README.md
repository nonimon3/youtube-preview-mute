# YouTube Preview Mute

YouTubeのホームフィード等でサムネイルにホバーした際の**プレビュー再生の音声のみをミュート**するTampermonkeyユーザースクリプトです。

プレビュー映像はそのまま再生され、メインプレーヤー・ミニプレーヤー・Shortsには影響しません。

## 背景

YouTubeが「Previews with Sound」機能を展開して以降、ホームフィードのサムネイルにマウスをホバーすると約5秒後に音声付きでプレビュー再生が始まる問題が多数報告されています。

- 公式設定（設定 → 再生とパフォーマンス → インライン再生 オフ）ではプレビュー映像ごと消えてしまう
- 「Previews with sound」設定は勝手にリセットされるバグが報告されている
- 既存の拡張機能・スクリプトはプレビュー再生自体をブロックするものが大半

**→ プレビュー映像は残しつつ、音声だけミュートするツールが存在しなかったため作成しました。**

## インストール

### 前提条件

ブラウザに [Tampermonkey](https://www.tampermonkey.net/) をインストールしてください。

### ワンクリックインストール

以下のリンクをクリックすると、Tampermonkeyのインストール画面が開きます。

**[youtube-preview-mute.user.js をインストール](https://raw.githubusercontent.com/nonimon3/youtube-preview-mute/main/youtube-preview-mute.user.js)**

### 手動インストール

1. Tampermonkeyのダッシュボードを開く
2. 「新規スクリプト作成」をクリック
3. `youtube-preview-mute.user.js` の内容を貼り付けて保存
4. YouTubeをリロード

## 仕組み

| 手法 | 説明 |
|------|------|
| DOM監視 | `MutationObserver` で新規追加される `<video>` 要素を検知 |
| プレビュー判定 | `ytd-video-preview`, `ytd-thumbnail`, `#inline-player` 等の親要素でメインプレーヤーと区別 |
| プロトタイプフック | `HTMLMediaElement.prototype` の `play`, `volume`, `muted` をフックし、プレビュー用videoの音量変更を根本から阻止 |
| SPA対応 | `yt-navigate-finish` イベント + 定期チェックでYouTubeのページ遷移に追従 |

### ミュート対象（プレビュー）

- ホームフィードのサムネイルホバー時のインライン再生
- `ytd-video-preview`, `ytd-thumbnail`, `ytd-rich-item-renderer` 内の video
- `#inline-player` 内の video
- チャンネルページのトレーラー

### ミュートしない（通常再生）

- メインプレーヤー（`ytd-watch-flexy` 内の `#movie_player`）
- ミニプレーヤー（`ytd-miniplayer`）
- Shorts（`ytd-shorts`）
- ピクチャーインピクチャー

## 対応ブラウザ

Tampermonkey / Violentmonkey / Greasemonkey が動作するブラウザで利用できます。

- Chrome / Edge / Brave（Chromium系）
- Firefox

> **注意**: Chrome 139以降でManifest V2が廃止されると、Tampermonkey等が動作しなくなる可能性があります。Firefoxでは引き続き利用可能です。

## ライセンス

[MIT](LICENSE)
