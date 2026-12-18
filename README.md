# 羽毛球计分

**三局两胜 21 / 15 分制、单局 31 分制的中文语音计分板** —— 网页版、安卓 APK、微信小游戏包。

- **在线玩**：<https://kk22414467-dot.github.io/dsh-games/badminton-score/>
- **安卓 APK**：<https://github.com/kk22414467-dot/dsh-games/releases/latest/download/badminton-score-android.apk>（v1.0.0，6.0 MB，Android 8.0+）
- **微信小游戏包**：[downloads/badminton-score-minigame.zip](./downloads/badminton-score-minigame.zip)
- **安卓 + iOS 工程**：[downloads/badminton-app-project.zip](./downloads/badminton-app-project.zip)
- **源码**：[source/](./source/)（网页/微信版在 `source/badminton-score/`，Capacitor 工程在 `source/badminton-app/`）

![主计分界面](screenshots/main.png)
![历史记录：一场一条](screenshots/history.png)

## 功能

- **三种计分制**（设置页一键切换）
  - 21 分制：三局两胜，先到 21 分且领先 2 分；29 平后先到 30 分胜；11 分后 60 秒局中休息。
  - 15 分制：三局两胜，先到 15 分且领先 2 分；20 平后先到 21 分胜；8 分后 60 秒局中休息。
  - 31 分制：单局定胜负，先到 31 分胜；30 平后先到 31 分胜；16 分后 60 秒局中休息。
- **中文语音播报**：每局局点、局中休息、休息剩余 30 / 10 / 5 / 3 / 2 / 1 秒、休息结束、局间休息、整场结束。设置里可开关。
- **历史记录**：一场一条，一条里包含本场每局比分（例如 `A 队 2:1 B 队 · 21:19 17:21 21:18`）。点击记录可改名，留空恢复默认。
- **计分操作**：A/B +1、撤销、长按「结束本局」0.8 秒；三局两胜打满 2 胜整场结束，按钮变「新开一场」。竖屏、横屏都适配。

![设置与语音开关](screenshots/settings.png)
![历史记录改名](screenshots/history-edit.png)

## 规则口径（2026-12-18 查证）

- **BWF 3×15**（2027-01-04 起标准，三局两胜）：每局 15 分，14 平后需领先 2 分，20 平后先到 21 分胜；领先方到 8 分时 60 秒局中休息；第三局 8 分换边；局间休息 120 秒；胜方下局先发球。
  依据：[BWF — Key Changes Under the 3×15 Scoring System](https://bwfbadminton.com/news-single/2026/04/26/key-changes-under-the-3x15-scoring-system)、[BWF AGM 2026 Follow Up](https://corporate.bwfbadminton.com/news-single/2026/05/08/members-forum-2026-bwf-agm-2026-follow-up-agm-decisions-agm-voting-record)。
- **21 分制**：现行标准（至 2027-01-04），BWF 保留为备选赛制。
- **31 分单局**：`BWF 官方正文没有把它列为正式赛制`。它常见于业余、地方赛（林丹杯、香港学界等，[香港康文署规程](https://www.lcsd.gov.hk/en/ssp/form/pdf/easysport/badminton_notes_to_participants_en.pdf)）。所以这里只作为可选的业余赛制，不当 BWF 官方赛制宣传。

## 语音怎么工作

- 浏览器有中文 `speechSynthesis` 就优先用它（自定义队名也能读）；没有时播放内嵌的 Tingting 录音片段（53 段，AAC 24kbps，由 macOS `say -v Tingting` 合成）。
- 安卓 WebView 和微信小游戏走录音片段；微信小游戏用 `wx.createInnerAudioContext` 播 `audio/*.m4a`。
- 细节和重新生成方法见 [source/badminton-score/README.md](./source/badminton-score/README.md)。

## 安卓安装

- APK：`badminton-score-android.apk`，6,034,582 字节。
- 包名 `com.dsh.badmintonscore`，应用名「羽毛球计分」，最低 Android 8.0（API 26）。
- 这是 **debug 签名**测试包，侧载时需允许「安装未知应用」；上架应用商店需要用 release keystore 重新签名。
- SHA-256：`41e26f92a00447e9360a8dc1078f3efe33d577936b8be65694095910b5695990`
- iOS 工程包含在工程 zip 中，**没有编译过**（需要装有 Xcode 的 Mac）。

## 目录

```
index.html                 站点首页
badminton-score/           网页版（index.html + cover.jpg + APK）
screenshots/               界面截图
downloads/                 微信小游戏包、Capacitor 工程 zip
source/badminton-score/    网页/微信源码（game.js、test、tools、voice、wx-minigame）
source/badminton-app/      Capacitor 安卓/iOS 工程源码
games.json                 站点游戏清单
.dsh-game-studio.json      DSH Game Studio 发布标记
```

## 开发与测试

网页/微信源码在 `source/badminton-score/`：

- `game.js`：全部规则、画布 UI、语音；`voice/` 是语音素材和生成脚本；`test/` 是 Playwright 测试（共 187 项断言）。
- 重新构建用 DSH 的 Game Studio（`game_studio_build`），测试命令见源码 README。
- 语音素材重新生成：`python3 tools/gen_voice_clips.py` → `python3 tools/embed_voice_clips.py`。

## 隐私

纯本机计分：不联网（网页版无外链请求）、不收集/上传数据；历史记录只在本次打开期间存在，刷新或重开 App 就清空（没有做本地持久化）。

## 已知限制

- 安卓包是 debug 签名；iOS 未编译；微信小游戏用的是 `touristappid`，正式发布需要换自己的 AppID。
- 31 分制不是 BWF 官方赛制（见上）。
- 许可证：[MIT License](./LICENSE) © 2026 kk22414467-dot。

---

## 许可证

本项目采用 [MIT License](./LICENSE) 开源：可以自由使用、修改、分发和商用，保留版权与许可声明即可。

更新记录见 [CHANGELOG.md](./CHANGELOG.md)。
