# 源码

这个目录是「羽毛球计分」v1.0.0 的源码快照。

- [badminton-score/](./badminton-score/) —— 核心：`game.js`（规则 + Canvas UI + 语音）、`test/`（Playwright 测试）、`tools/`（语音素材生成）、`voice/`、`wx-minigame/`（导出的微信小游戏）。
- [badminton-app/](./badminton-app/) —— Capacitor 9 安卓/iOS 外壳工程，`www/index.html` 是网页版入口。iOS 工程里原本指向 `node_modules/@capacitor/ios` 的 SPM 符号链接在这个源码快照里省略了；要直接打开 Xcode 工程请用 [下载区的工程 zip](../downloads/badminton-app-project.zip)（里面带 node_modules）。

更详细的说明、规则出处、语音机制和测试方法都写在顶层 [README.md](../README.md) 和 [badminton-score/README.md](./badminton-score/README.md) 里。

## 快速上手

打开 `badminton-score/dist/index.html` 就是完整网页版（单文件、离线可用，语音切片已经内嵌）。

## 测试

测试脚本用 Playwright 的无头 Chrome；脚本里从 `$HOME/.dsh/profiles/desktop/node_modules/playwright-core` 引入 playwright-core，换环境时把这一行改成自己的 playwright-core 路径即可：

```sh
NODE=/Applications/DeepSeek\ Harness.app/Contents/MacOS/DeepSeek\ Harness
ELECTRON_RUN_AS_NODE=1 "$NODE" badminton-score/test/rules-check.mjs
ELECTRON_RUN_AS_NODE=1 "$NODE" badminton-score/test/orientation-check.mjs
ELECTRON_RUN_AS_NODE=1 "$NODE" badminton-score/test/wechat-check.mjs
ELECTRON_RUN_AS_NODE=1 "$NODE" badminton-score/test/feature-check.mjs
```

## 重新生成语音素材

```sh
cd badminton-score
python3 tools/gen_voice_clips.py     # macOS say -v Tingting → voice/clips/*.m4a + voice-data.js
python3 tools/embed_voice_clips.py   # 把 VOICE_CLIPS 注回 game.js
```
