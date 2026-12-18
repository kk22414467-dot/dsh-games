# 羽毛球计分

单舞台 Canvas 计分板。网页版是 `dist/index.html`（单文件、离线可用，语音素材已内嵌）。
安卓 App 和 iOS 工程在 `../badminton-app/`，微信小游戏在 `wx-minigame/`。

## 功能

- 计分制：**21 分制**（三局两胜）、**15 分制**（三局两胜）、**31 分制**（单局定胜负）。
- 中文语音：每局局点、局中休息、休息剩余时间（30 / 10 / 5 / 3 / 2 / 1 秒）、休息结束、局间休息、整场结束。
- 历史记录：**一场一条**，一条里包含本场每局比分；点击记录可改名称（最多 20 字；留空恢复默认「第 N 场 · 某分制」）。
- 撤销、长按「结束本局」、整场结束后「新开一场」。
- 设置页的「语音播报」开关可随时静音。

历史记录和设置和以前一样只保存在本次打开期间，刷新或重开 App 会清空（没有做本地持久化）。

## 规则口径（2026-12-18 查证）

依据：[BWF — Key Changes Under the 3×15 Scoring System](https://bwfbadminton.com/news-single/2026/04/26/key-changes-under-the-3x15-scoring-system)、[BWF AGM 2026 Follow Up](https://corporate.bwfbadminton.com/news-single/2026/05/08/members-forum-2026-bwf-agm-2026-follow-up-agm-decisions-agm-voting-record)。

- **21 分制**（现行标准，至 2027-01-04）：每球得分，先到 21 分且领先 2 分胜；20 平后需净胜 2 分；29 平后先到 30 分胜；领先方到 11 分时 60 秒局中休息。
- **15 分制**（BWF 2027-01-04 起标准）：每球得分，先到 15 分且领先 2 分胜；14 平后需净胜 2 分；20 平后先到 21 分胜；领先方到 8 分时 60 秒局中休息；决胜第三局先到 8 分换边。三局两胜，局间休息 120 秒，胜方下一局先发球。
- **31 分制**（单局）：先到 31 分胜，30 平后先到 31 分胜（不加分）；一方到 16 分后 60 秒局中休息；单局定胜负。
  **注意**：我没有查到 BWF 把「单局 31 分」列为正式赛制的官方条文；它常见于业余、地方赛（林丹杯、香港学界等），BWF 的正式赛制仍是 3×21（现在是）→ 3×15（2027-01-04 起），3×21 保留为备选。所以这里作为可选的业余赛制提供，不当成 BWF 官方赛制。

另外：本版把「三局两胜打满 2 胜就结束整场」也补上了（以前 2:0 后还能继续打第 3 局）。整场结束比分保留在屏幕上，长按按钮变成「新开一场」。

## 语音播报

- 引擎：浏览器有中文 `speechSynthesis` 就优先用它（自定义队名也能读）；没有时（安卓 WebView、微信小游戏）播放内嵌的 Tingting 录音片段（53 段：数字 0–31、60、90、120 加词）。音频是 macOS `say -v Tingting` 合成、AAC 24kbps 22.05kHz。
- 触发：
  - 局点出现或换边（如「二十比十九，A 队局点」「二十九平，双方局点」）；局点消失不播。
  - 局中休息：「局中休息，六十秒」；剩余 30 / 10 / 5 / 3 / 2 / 1 秒；到点「休息时间到，继续比赛」。
  - 一局结束：「第一局结束，A 队获胜，局间休息一百二十秒」；局间休息剩余 90 / 60 / 30 / 10 / 5 / 3 / 2 / 1 秒；到点继续。
  - 整场结束：「比赛结束，A 队获胜」。
- 设置页「语音播报」开关（默认开）。
- 微信小游戏里通过 `wx.createInnerAudioContext` 播放 `audio/<key>.m4a`；重新执行 `game_studio_export_wechat` 后需要把 `voice/clips/*.m4a` 再拷进 `wx-minigame/audio/`（目前导出器只自动搬 bgm）。

## 文件

- `game.js`：全部规则和画布 UI（顶部是注入的 `VOICE_CLIPS` base64 片段）。
- `dist/index.html`：构建产物（由 game_studio_build 生成）。
- `voice/`：`clips/*.m4a`、`manifest.json`、`voice-data.js`；`tools/gen_voice_clips.py` 重新生成，`tools/embed_voice_clips.py` 把 `voice-data.js` 注回 `game.js`。
- `test/`：`rules-check`（66）、`orientation-check`（18）、`wechat-check`（21）、`feature-check`（82）——四项全用 Playwright 的无头 Chrome 跑。
- `wx-minigame/`：导出的微信小游戏（含 `audio/`）；`badminton-score-minigame.zip` 是同内容的压缩包。

## 重新构建

```sh
cd ../... # 本目录
# 改完 game.js 后（在 DSH 里）调用 game_studio_build(path="badminton-score")
# 重新同步 Capacitor：把 dist/index.html 的 CSP 放宽（style-src/script-src 加 'self'，connect-src 设 'self'）
# 写到 ../badminton-app/www/index.html 和 android/ios 的 public/index.html，再 gradlew assembleDebug
# 测试（NODE 用 DSH 自带的 Electron 作为 node）：
ELECTRON_RUN_AS_NODE=1 "/Applications/DeepSeek Harness.app/Contents/MacOS/DeepSeek Harness" test/feature-check.mjs
```

## 已发布

- 网页版：<https://kk22414467-dot.github.io/dsh-games/badminton-score/>
- 仓库：<https://github.com/kk22414467-dot/dsh-games>
- 安卓 APK（v1.0.0 Release，debug 签名）：<https://github.com/kk22414467-dot/dsh-games/releases/latest/download/badminton-score-android.apk>
