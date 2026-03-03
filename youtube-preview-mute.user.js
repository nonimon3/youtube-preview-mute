// ==UserScript==
// @name         YouTube Preview Mute
// @name:ja      YouTube プレビュー再生ミュート
// @namespace    https://github.com/nonimon3/youtube-preview-mute
// @version      1.0.0
// @description  Mutes only YouTube's inline/hover preview playback while keeping the main player unaffected.
// @description:ja YouTubeのサムネイルホバー時のプレビュー再生の音声のみをミュートします。メインプレーヤーには影響しません。
// @author       nonimon3
// @match        https://www.youtube.com/*
// @match        https://youtube.com/*
// @grant        none
// @run-at       document-start
// @license      MIT
// @downloadURL  https://raw.githubusercontent.com/nonimon3/youtube-preview-mute/main/youtube-preview-mute.user.js
// @updateURL    https://raw.githubusercontent.com/nonimon3/youtube-preview-mute/main/youtube-preview-mute.user.js
// ==/UserScript==

(function () {
    'use strict';

    // メインプレーヤーの video 要素かどうかを判定
    function isMainPlayer(video) {
        // メインプレーヤーは #movie_player 内、または ytd-watch-flexy 内にある
        const moviePlayer = video.closest('#movie_player');
        if (moviePlayer) {
            // #movie_player 内でも、インライン再生用の場合がある
            // メインプレーヤーは ytd-watch-flexy の中にある #movie_player
            const watchFlexy = moviePlayer.closest('ytd-watch-flexy');
            if (watchFlexy) return true;
        }

        // ミニプレーヤーも除外
        const miniPlayer = video.closest('ytd-miniplayer');
        if (miniPlayer) return true;

        // Shorts プレーヤーも除外
        const shortsPlayer = video.closest('ytd-shorts');
        if (shortsPlayer) return true;

        // ピクチャーインピクチャーも除外（ブラウザネイティブ）
        // → PiP は同じ video 要素を使うので、メインプレーヤーとして除外される

        return false;
    }

    // プレビュー用 video 要素かどうかを判定
    function isPreviewVideo(video) {
        // メインプレーヤーでなければプレビュー用とみなす
        if (isMainPlayer(video)) return false;

        // インラインプレビュー用の要素を特定
        // ytd-video-preview 内の video
        if (video.closest('ytd-video-preview')) return true;

        // サムネイル内の video（ytd-thumbnail 内）
        if (video.closest('ytd-thumbnail')) return true;

        // ytd-rich-item-renderer や ytd-compact-video-renderer 内の video
        if (video.closest('ytd-rich-item-renderer')) return true;
        if (video.closest('ytd-compact-video-renderer')) return true;
        if (video.closest('ytd-grid-video-renderer')) return true;

        // #inline-player 内の video
        if (video.closest('#inline-player')) return true;

        // チャンネルページのトレーラー
        if (video.closest('ytd-channel-video-player-renderer')) return true;

        // フィード内のプレビュー（一般的なフォールバック）
        // メインプレーヤーでもミニプレーヤーでもなければプレビューとみなす
        if (!isMainPlayer(video)) return true;

        return false;
    }

    // video 要素を強制ミュートする
    function muteVideo(video) {
        if (!video.muted) {
            video.muted = true;
        }
        if (video.volume !== 0) {
            video.volume = 0;
        }
    }

    // video 要素を監視して、ミュート解除を防止
    function watchVideo(video) {
        if (video._previewMuteWatched) return;
        video._previewMuteWatched = true;

        // 初期ミュート
        muteVideo(video);

        // volumechange イベントでミュート解除を阻止
        video.addEventListener('volumechange', function () {
            if (isPreviewVideo(video)) {
                muteVideo(video);
            }
        });

        // play イベントでもチェック
        video.addEventListener('play', function () {
            if (isPreviewVideo(video)) {
                muteVideo(video);
            }
        });
    }

    // 既存の video 要素を処理
    function processExistingVideos() {
        const videos = document.querySelectorAll('video');
        videos.forEach(function (video) {
            if (isPreviewVideo(video)) {
                watchVideo(video);
            }
        });
    }

    // MutationObserver で DOM 変更を監視
    const observer = new MutationObserver(function (mutations) {
        for (const mutation of mutations) {
            for (const node of mutation.addedNodes) {
                if (node.nodeType !== Node.ELEMENT_NODE) continue;

                // 追加されたノード自体が video の場合
                if (node.tagName === 'VIDEO') {
                    if (isPreviewVideo(node)) {
                        watchVideo(node);
                    }
                    continue;
                }

                // 追加されたノードの子孫に video がある場合
                const videos = node.querySelectorAll && node.querySelectorAll('video');
                if (videos) {
                    videos.forEach(function (video) {
                        if (isPreviewVideo(video)) {
                            watchVideo(video);
                        }
                    });
                }
            }
        }
    });

    // HTMLMediaElement.prototype.play をフックして、
    // プレビュー用 video が再生開始時に自動ミュートされるようにする
    const originalPlay = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
        if (this.tagName === 'VIDEO' && isPreviewVideo(this)) {
            muteVideo(this);
            watchVideo(this);
        }
        return originalPlay.apply(this, arguments);
    };

    // volume セッターもフックして、プレビュー用 video の音量変更を阻止
    const videoProto = HTMLMediaElement.prototype;
    const volumeDescriptor = Object.getOwnPropertyDescriptor(videoProto, 'volume');
    const mutedDescriptor = Object.getOwnPropertyDescriptor(videoProto, 'muted');

    if (volumeDescriptor && volumeDescriptor.set) {
        const originalVolumeSetter = volumeDescriptor.set;
        Object.defineProperty(videoProto, 'volume', {
            get: volumeDescriptor.get,
            set: function (val) {
                if (this.tagName === 'VIDEO' && isPreviewVideo(this)) {
                    return originalVolumeSetter.call(this, 0);
                }
                return originalVolumeSetter.call(this, val);
            },
            configurable: true,
            enumerable: true
        });
    }

    if (mutedDescriptor && mutedDescriptor.set) {
        const originalMutedSetter = mutedDescriptor.set;
        Object.defineProperty(videoProto, 'muted', {
            get: mutedDescriptor.get,
            set: function (val) {
                if (this.tagName === 'VIDEO' && isPreviewVideo(this)) {
                    return originalMutedSetter.call(this, true);
                }
                return originalMutedSetter.call(this, val);
            },
            configurable: true,
            enumerable: true
        });
    }

    // DOM が読み込まれたら監視開始
    if (document.documentElement) {
        observer.observe(document.documentElement, {
            childList: true,
            subtree: true
        });
    } else {
        document.addEventListener('DOMContentLoaded', function () {
            observer.observe(document.documentElement, {
                childList: true,
                subtree: true
            });
        });
    }

    // 既存の video 要素を定期チェック（SPAナビゲーション対応）
    setInterval(processExistingVideos, 2000);

    // ページ遷移時のイベントでも処理
    window.addEventListener('yt-navigate-finish', processExistingVideos);

    console.log('[YouTube Preview Mute] スクリプトが有効になりました');
})();
