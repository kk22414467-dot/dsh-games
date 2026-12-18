# 羽毛球计分 · 手机 App（Capacitor）

同一个计分板网页，用 Capacitor 9 包成安卓和 iOS 原生壳。网页本体在 `www/index.html`，安卓和 iOS 都加载它。

## 本版（2026-12-18）

与 `../badminton-score/dist/index.html` 同步，新增：

- 中文语音播报：局点、局中休息、休息剩余时间（30/10/5/3/2/1 秒）、局间休息、整场结束；设置页可开关。安卓 WebView 走内嵌的 Tingting 录音片段。
- 计分制切换：21 分制、15 分制（BWF 2027-01-04 起标准）、31 分制（单局定胜负）。
- 历史记录一场一条（含本场每局比分），点击记录可改名，留空恢复默认名称。
- 三局两胜打满 2 胜即结束；长按按钮在整场结束后变为「新开一场」。

APK 和工程压缩包都已用这一版重打。

## 安卓

- 安装包：`badminton-score-android.apk`（本项目根目录）。
- 这是 **debug 签名**，可以直接传到安卓手机安装（需要允许“安装未知应用”）；上架应用商店需要用你自己的 release keystore 重新签名。
- 包名：`com.dsh.badmintonscore`，应用名：`羽毛球计分`，最低 Android 8.0（API 26）。
- 安卓工程在 `android/`。构建命令（JDK 21 + Android SDK 37）：
  ```sh
  cd android
  ./gradlew assembleDebug
  ```
  本机验证用的工具链在工程外的 `../.mobile-toolchain`（JDK 21、Android SDK、Gradle 缓存），不在本项目压缩包里，可以整个删掉。

## iOS

- 用 Xcode 打开 `ios/App/App.xcodeproj`（Capacitor 9 使用 Swift Package Manager，不需要 CocoaPods）。
- 在 Signing & Capabilities 里选自己的 Team；如果要装到真机，把 Bundle Identifier 改成你自己的唯一 ID（当前是 `com.dsh.badmintonscore`）。
- 这台 Mac 只有命令行工具、没有完整 Xcode，所以 **iOS 工程没有编译验证**；需要你在装有 Xcode 的 Mac 上打开运行。iOS 16+。
- 竖屏和两个横屏方向都已在 `Info.plist` 放行；状态栏设为浅色文字，配合深色球场背景。

## 更新网页内容

```sh
# 把新的游戏 HTML 覆盖到 www/index.html 后：
npx cap sync
```

如果修改了 `capacitor.config.json`（App ID、应用名、状态栏样式），也要先 `npx cap sync` 再重新编译。

## 目录

- `www/index.html`：游戏本体（来自 `../badminton-score/dist/index.html`，仅放宽了 CSP 以允许 Capacitor 注入本地脚本）。
- `android/`、`ios/`：原生工程。
- `resources/`、`scripts/`：应用图标和启动图的生成脚本。
- `node_modules/`：Capacitor 依赖，iOS 工程的 SPM 本地符号链接会用到它，别单独删。
