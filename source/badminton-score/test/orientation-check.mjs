/* 竖屏/横屏旋转验证：旋转后状态保留、按钮命中正确、设置输入框不跑出屏幕。 */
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
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e.message || e)));
const url = pathToFileURL(path.join(projectDir, 'dist/index.html')).href;
await page.goto(url);
await page.waitForFunction(() => typeof window.__badminton === 'object');
await page.evaluate(() => window.__badminton.setSpeechEngine('none'));

let passed = 0;
function eq(label, actual, expected) {
  assert.deepEqual(actual, expected, label + ' (got ' + JSON.stringify(actual) + ', want ' + JSON.stringify(expected) + ')');
  passed++;
}
const getState = () => page.evaluate(() => window.__badminton.getState());

await page.evaluate(() => {
  window.__badminton.reset();
  window.__badminton.dispatch({ type: 'point', side: 0 });
  window.__badminton.dispatch({ type: 'point', side: 0 });
  window.__badminton.dispatch({ type: 'point', side: 1 });
});
let s = await getState();
eq('竖屏初始', [s.orientation, s.a, s.b], ['portrait', 2, 1]);
await page.screenshot({ path: path.join(projectDir, '.studio/responsive/rotate-1-portrait.png') });

await page.setViewportSize({ width: 844, height: 390 });
await page.waitForTimeout(300);
s = await getState();
eq('旋转到横屏', s.orientation, 'landscape');
eq('旋转后比分保留', [s.a, s.b], [2, 1]);
await page.screenshot({ path: path.join(projectDir, '.studio/responsive/rotate-2-landscape.png') });

// 横屏下点 A +1
await page.mouse.click(114, 334);
s = await getState();
eq('横屏识别 A +1 点击', [s.a, s.b], [3, 1]);

// 横屏设置页与输入框
await page.mouse.click(48, 26);
s = await getState();
eq('横屏进入设置', s.ui, 'settings');
const input = page.locator('input[aria-label="A 队名"]');
await input.fill('张三');
s = await getState();
eq('横屏设置输入队名', s.teams[0], '张三');
const box = await input.boundingBox();
eq('横屏输入框在屏幕内', !!(box && box.x >= 0 && box.y >= 0 && box.x + box.width <= 844.5 && box.y + box.height <= 390.5), true);
await page.screenshot({ path: path.join(projectDir, '.studio/responsive/rotate-3-landscape-settings.png') });
await page.mouse.click(48, 26);
s = await getState();
eq('横屏返回主界面', s.ui, 'main');

// 横屏历史页
await page.mouse.click(796, 26);
s = await getState();
eq('横屏进入历史', s.ui, 'history');
await page.screenshot({ path: path.join(projectDir, '.studio/responsive/rotate-4-landscape-history.png') });
await page.mouse.click(48, 26);

// 横屏长按结束本局
await page.mouse.move(730, 334);
await page.mouse.down();
await page.waitForTimeout(1000);
await page.mouse.up();
s = await getState();
eq('横屏长按结束', [s.games[0], s.game], [1, 2]);
eq('横屏第 1 局 3-1 暂存在本场', [s.matchGames[0].a, s.matchGames[0].b], [3, 1]);
eq('整场未结束时不入历史', s.history.length, 0);

// 把第 2 局打完（A 连得 21 分），凑成整场 2:0，历史里一场只记一条
await page.evaluate(() => {
  for (let i = 0; i < 21; i++) window.__badminton.dispatch({ type: 'point', side: 0 });
});
s = await getState();
eq('第 2 局 21-0，整场结束', [s.games[0], s.games[1], s.matchOver], [2, 0, 0]);
eq('一场比赛一条历史，含两局比分',
  [s.history.length, s.history[0].games.length, s.history[0].games[0].a, s.history[0].games[0].b, s.history[0].games[1].a, s.history[0].games[1].b],
  [1, 2, 3, 1, 21, 0]);

// 横屏历史页（有记录）
await page.mouse.click(796, 26);
s = await getState();
eq('横屏历史页有记录', s.history.length, 1);
await page.screenshot({ path: path.join(projectDir, '.studio/responsive/rotate-6-landscape-history-filled.png') });
await page.mouse.click(48, 26);

// 旋回竖屏
await page.setViewportSize({ width: 390, height: 844 });
await page.waitForTimeout(300);
s = await getState();
eq('转回竖屏', s.orientation, 'portrait');
eq('转回竖屏状态保留', [s.games[0], s.game, s.a, s.b], [2, 2, 21, 0]);
await page.screenshot({ path: path.join(projectDir, '.studio/responsive/rotate-5-portrait-back.png') });

eq('无脚本错误', errors, []);
console.log('PASS ' + passed + ' assertions');
await browser.close();
