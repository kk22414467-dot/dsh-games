/* 模拟微信小游戏环境：验证安全区、wx 键盘改队名、横屏按钮位置与重力感应转屏。 */
import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectDir = path.resolve(__dirname, '..');
const require = createRequire(import.meta.url);
const pw = require(path.join(process.env.HOME || '', '.dsh/profiles/desktop/node_modules/playwright-core'));
const { chromium } = pw;

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const url = pathToFileURL(path.join(projectDir, 'dist/index.html')).href;

let passed = 0;
function eq(label, actual, expected) {
  assert.deepEqual(actual, expected, label + ' (got ' + JSON.stringify(actual) + ', want ' + JSON.stringify(expected) + ')');
  passed++;
}
function ok(label, cond, extra) {
  assert.ok(cond, label + (extra ? ' :: ' + JSON.stringify(extra) : ''));
  passed++;
}

function initScript({ safeArea }) {
  window.__wxSafeArea = safeArea;
  const kb = { showCalls: 0, hideCalls: 0, opts: null, inputCb: null, confirmCb: null, completeCb: null };
  const mock = { kb, orientations: [], accelerometerCb: null, accStarted: false };
  window.__mock = mock;
  window.wx = {
    getWindowInfo: function () {
      return {
        windowWidth: window.innerWidth,
        windowHeight: window.innerHeight,
        screenWidth: window.innerWidth,
        screenHeight: window.innerHeight,
        pixelRatio: 2,
        statusBarHeight: safeArea.top,
        safeArea: {
          top: safeArea.top,
          bottom: safeArea.bottom,
          left: safeArea.left,
          right: safeArea.right,
          width: safeArea.width,
          height: safeArea.height
        }
      };
    },
    getSystemInfoSync: function () { return this.getWindowInfo(); },
    getMenuButtonBoundingClientRect: function () { return Object.assign({}, safeArea.capsule); },
    showKeyboard: function (opts) { kb.showCalls += 1; kb.opts = opts || {}; },
    hideKeyboard: function () { kb.hideCalls += 1; },
    onKeyboardInput: function (cb) { kb.inputCb = cb; },
    offKeyboardInput: function (cb) { if (kb.inputCb === cb) kb.inputCb = null; },
    onKeyboardConfirm: function (cb) { kb.confirmCb = cb; },
    offKeyboardConfirm: function (cb) { if (kb.confirmCb === cb) kb.confirmCb = null; },
    onKeyboardComplete: function (cb) { kb.completeCb = cb; },
    offKeyboardComplete: function (cb) { if (kb.completeCb === cb) kb.completeCb = null; },
    startAccelerometer: function () { mock.accStarted = true; },
    onAccelerometerChange: function (cb) { mock.accelerometerCb = cb; },
    setDeviceOrientation: function (opts) {
      mock.orientations.push(opts.value);
      if (opts.success) opts.success({});
    }
  };
}

async function makePage(viewport, safeArea) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 2, hasTouch: true });
  await context.addInitScript(initScript, { safeArea });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message || e)));
  await page.goto(url);
  await page.waitForFunction(() => typeof window.__badminton === 'object');
  await page.evaluate(() => window.__badminton.setSpeechEngine('none'));
  return { context, page, errors };
}

const state = (page) => page.evaluate(() => window.__badminton.getState());

/* ---------- 竖屏：内容避开微信胶囊；用 wx 键盘改队名 ---------- */
{
  const { context, page, errors } = await makePage(
    { width: 390, height: 844 },
    {
      top: 51, bottom: 810, left: 0, right: 390, width: 390, height: 725,
      capsule: { top: 51, bottom: 83, left: 291, right: 378, width: 87, height: 32 },
      topHudY: 91
    }
  );
  let s = await state(page);
  eq('微信竖屏识别', s.orientation, 'portrait');

  await page.mouse.click(48, 121); // 设置按钮：91 + 30
  s = await state(page);
  eq('胶囊下方进入设置', s.ui, 'settings');
  eq('微信环境不创建 HTML 输入框', await page.evaluate(() => document.querySelectorAll('input').length), 0);
  await page.screenshot({ path: path.join(projectDir, '.studio/responsive/wechat-portrait-settings.png') });

  await page.mouse.click(195, 447); // A 队名框：91 + 330 + 26
  let kb = await page.evaluate(() => window.__mock.kb);
  eq('点击队名弹出微信键盘', kb.showCalls, 1);
  eq('键盘默认值', kb.opts.defaultValue, 'A 队');
  await page.evaluate(() => window.__mock.kb.inputCb({ value: '张三' }));
  s = await state(page);
  eq('键盘输入写入队名', s.teams[0], '张三');
  await page.evaluate(() => window.__mock.kb.confirmCb({ value: '张三' }));
  kb = await page.evaluate(() => window.__mock.kb);
  ok('确认后收起键盘', kb.hideCalls >= 1, kb);
  ok('确认后注销键盘监听', kb.inputCb === null && kb.confirmCb === null, kb);

  await page.mouse.click(48, 121); // 返回
  s = await state(page);
  eq('返回主界面', s.ui, 'main');

  await page.mouse.click(102, 658); // A +1：按钮在底部
  s = await state(page);
  eq('微信竖屏点击 A +1', [s.a, s.b], [1, 0]);
  await page.screenshot({ path: path.join(projectDir, '.studio/responsive/wechat-portrait-main.png') });

  // 重力感应切横屏再切回竖屏
  await page.evaluate(() => {
    const cb = window.__mock.accelerometerCb;
    for (let i = 0; i < 5; i++) cb({ x: 0.9, y: 0.1, z: 0.1 });
  });
  await page.waitForTimeout(100);
  let ori = await page.evaluate(() => window.__mock.orientations);
  eq('重力感应请求切横屏', ori, ['landscape']);
  await page.waitForTimeout(1300);
  await page.evaluate(() => {
    const cb = window.__mock.accelerometerCb;
    for (let i = 0; i < 5; i++) cb({ x: 0.1, y: 0.9, z: 0.1 });
  });
  await page.waitForTimeout(100);
  ori = await page.evaluate(() => window.__mock.orientations);
  eq('重力感应请求切回竖屏', ori, ['landscape', 'portrait']);
  eq('无脚本错误', errors, []);
  await context.close();
}

/* ---------- 横屏：历史按钮挪到左上避开胶囊；键盘改队名；四个按钮一排 ---------- */
{
  const { context, page, errors } = await makePage(
    { width: 844, height: 390 },
    {
      top: 12, bottom: 369, left: 0, right: 844, width: 844, height: 357,
      capsule: { top: 12, bottom: 44, left: 745, right: 832, width: 87, height: 32 },
      topHudY: 52
    }
  );
  let s = await state(page);
  eq('微信横屏识别', s.orientation, 'landscape');

  await page.mouse.click(110, 36); // 历史按钮在左上（设置右侧）
  s = await state(page);
  eq('横屏历史按钮避开胶囊后仍可点', s.ui, 'history');
  await page.mouse.click(44, 36); // 返回
  s = await state(page);
  eq('横屏返回主界面', s.ui, 'main');

  await page.mouse.click(113, 318); // 横屏 A +1
  s = await state(page);
  eq('微信横屏点击 A +1', [s.a, s.b], [1, 0]);
  await page.screenshot({ path: path.join(projectDir, '.studio/responsive/wechat-landscape-main.png') });

  await page.mouse.click(44, 36); // 设置
  await page.mouse.click(95, 283); // A 队名框
  let kb = await page.evaluate(() => window.__mock.kb);
  eq('横屏点击队名弹出微信键盘', kb.showCalls, 1);
  await page.evaluate(() => window.__mock.kb.inputCb({ value: '李四' }));
  s = await state(page);
  eq('横屏键盘输入写入队名', s.teams[0], '李四');
  await page.evaluate(() => window.__mock.kb.completeCb({ value: '李四' }));
  await page.screenshot({ path: path.join(projectDir, '.studio/responsive/wechat-landscape-settings.png') });
  eq('微信环境不创建 HTML 输入框（横屏）', await page.evaluate(() => document.querySelectorAll('input').length), 0);
  eq('无脚本错误（横屏）', errors, []);
  await context.close();
}

console.log('PASS ' + passed + ' assertions');
await browser.close();
