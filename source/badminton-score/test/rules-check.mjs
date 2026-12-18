/* 羽毛球计分板规则验证：用无头 Chrome 打开构建产物，走按钮同一套 reduce。
 * 运行：node test/rules-check.mjs
 */
import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectDir = path.resolve(__dirname, '..');
const require = createRequire(import.meta.url);
const pw = require(path.join(process.env.HOME || '', '.dsh/profiles/desktop/node_modules/playwright-core'));
const { chromium } = pw;

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });

let passed = 0;
function ok(label, cond, extra) {
  assert.ok(cond, label + (extra ? ' :: ' + JSON.stringify(extra) : ''));
  passed++;
}
function eq(label, actual, expected) {
  assert.deepEqual(actual, expected, label + ' (got ' + JSON.stringify(actual) + ', want ' + JSON.stringify(expected) + ')');
  passed++;
}

const reset = () => page.evaluate(() => window.__badminton.reset());
const dispatch = (action) => page.evaluate((a) => window.__badminton.dispatch(a), action);
const getState = () => page.evaluate(() => window.__badminton.getState());

await page.goto(pathToFileURL(path.join(projectDir, 'dist/index.html')).href);
await page.waitForFunction(() => typeof window.__badminton === 'object');
await page.evaluate(() => window.__badminton.setSpeechEngine('none'));

/* 1. 初始状态与发球区奇偶 */
let s = await reset();
eq('初始模式 21', s.mode, '21');
eq('初始比分 0-0', [s.a, s.b], [0, 0]);
eq('初始大比分 0-0', s.games, [0, 0]);
eq('初始第 1 局', s.game, 1);
eq('初始发球方 A', s.server, 0);
eq('0 分右发球区', s.serveCourt, '右发球区');

/* 2. 21 分制 20 平 → 29-29 → 30 分封顶 */
s = await reset();
for (let i = 0; i < 20; i++) {
  await dispatch({ type: 'point', side: 0 });
  s = await dispatch({ type: 'point', side: 1 });
}
eq('20 平', [s.a, s.b], [20, 20]);
eq('20 平未结束', s.games, [0, 0]);
eq('20 平仍是第 1 局', s.game, 1);
eq('20 平已提示间歇', s.interval, true);

s = await dispatch({ type: 'point', side: 0 });
eq('21-20 未胜', [s.a, s.b, s.games[0], s.games[1]], [21, 20, 0, 0]);
s = await dispatch({ type: 'point', side: 1 });
eq('21-21 继续', [s.a, s.b, s.games[0], s.games[1]], [21, 21, 0, 0]);
for (let i = 0; i < 8; i++) {
  await dispatch({ type: 'point', side: 0 });
  s = await dispatch({ type: 'point', side: 1 });
}
eq('29 平未结束', [s.a, s.b, s.games[0], s.games[1], s.game], [29, 29, 0, 0, 1]);

s = await dispatch({ type: 'point', side: 0 });
eq('30-29 结束第 1 局', [s.a, s.b], [0, 0]);
eq('A 赢下第 1 局', s.games, [1, 0]);
eq('进入第 2 局', s.game, 2);
eq('A 下一局先发球', s.server, 0);
eq('整场还没结束，历史暂不记一条', s.history.length, 0);
eq('本场第 1 局比分 30-29', [s.matchGames[0].a, s.matchGames[0].b, s.matchGames[0].winner], [30, 29, 0]);
eq('新局间歇重置', s.interval, false);

/* 3. 撤销：撤销“拿下第 1 局”的那一分，局分/发球方/历史一起回退 */
s = await dispatch({ type: 'undo' });
eq('撤销后回到 29-29', [s.a, s.b], [29, 29]);
eq('撤销后大比分 0-0', s.games, [0, 0]);
eq('撤销后回到第 1 局', s.game, 1);
eq('撤销后本场小局清掉', [s.history.length, s.matchGames.length], [0, 0]);
eq('撤销后发球方回到 B', s.server, 1);
eq('B 29 分左发球区', s.serveCourt, '左发球区');

/* 4. 再赢一次，验证第 2 局开局与发球方 */
s = await dispatch({ type: 'point', side: 0 });
eq('重新拿下第 1 局', s.games, [1, 0]);
eq('第 2 局 A 先发球', [s.game, s.server], [2, 0]);
s = await dispatch({ type: 'point', side: 1 });
eq('第 2 局 B 得分后 B 发球', [s.a, s.b, s.server], [0, 1, 1]);
eq('B 1 分左发球区', s.serveCourt, '左发球区');

/* 5. 21 分制 11 分间歇 */
s = await reset();
for (let i = 0; i < 11; i++) s = await dispatch({ type: 'point', side: 0 });
eq('21 分制 A 到 11 分', [s.a, s.b], [11, 0]);
eq('11 分提示局中休息', [s.interval, s.notice], [true, '局中休息']);
eq('11 分未结束', s.games, [0, 0]);

/* 6. 15 分制：8 分间歇 */
s = await dispatch({ type: 'setMode', value: '15' });
eq('切到 15 分制重置本场', [s.mode, s.a, s.b, s.games, s.game, s.server], ['15', 0, 0, [0, 0], 1, 0]);
for (let i = 0; i < 8; i++) s = await dispatch({ type: 'point', side: 1 });
eq('15 分制 B 到 8 分', [s.a, s.b], [0, 8]);
eq('8 分提示局中休息', [s.interval, s.notice], [true, '局中休息']);

/* 7. 15 分制 15-14 不结束、15-13 结束 */
s = await reset();
await dispatch({ type: 'setMode', value: '15' });
for (let i = 0; i < 14; i++) {
  await dispatch({ type: 'point', side: 0 });
  s = await dispatch({ type: 'point', side: 1 });
}
s = await dispatch({ type: 'point', side: 0 });
eq('15 分制 15-14 未结束', [s.a, s.b, s.games[0], s.games[1]], [15, 14, 0, 0]);

s = await reset();
await dispatch({ type: 'setMode', value: '15' });
for (let i = 0; i < 13; i++) {
  await dispatch({ type: 'point', side: 0 });
  s = await dispatch({ type: 'point', side: 1 });
}
eq('13 平', [s.a, s.b], [13, 13]);
s = await dispatch({ type: 'point', side: 0 });
eq('14-13 未结束', s.games, [0, 0]);
s = await dispatch({ type: 'point', side: 0 });
eq('15-13 领先 2 分结束', s.games, [1, 0]);
eq('15 分制第 1 局 15-13', [s.matchGames[0].a, s.matchGames[0].b], [15, 13]);
eq('15 分制记录比分', s.mode, '15');

/* 8. 15 分制 20 平后先到 21 胜 */
s = await reset();
await dispatch({ type: 'setMode', value: '15' });
for (let i = 0; i < 20; i++) {
  await dispatch({ type: 'point', side: 0 });
  s = await dispatch({ type: 'point', side: 1 });
}
eq('15 分制 20 平未结束', [s.a, s.b, s.games[0], s.games[1]], [20, 20, 0, 0]);
s = await dispatch({ type: 'point', side: 0 });
eq('15 分制 20 平后 21 分胜', s.games, [1, 0]);
eq('15 分制 21-20 第 1 局', [s.matchGames[0].a, s.matchGames[0].b], [21, 20]);

/* 9. 撤销回退比分 / 发球方 */
s = await reset();
s = await dispatch({ type: 'point', side: 0 });
eq('A 1 分后 A 发球左区', [s.a, s.b, s.server, s.serveCourt], [1, 0, 0, '左发球区']);
s = await dispatch({ type: 'point', side: 1 });
eq('B 1 分后 B 发球左区', [s.a, s.b, s.server, s.serveCourt], [1, 1, 1, '左发球区']);
s = await dispatch({ type: 'undo' });
eq('撤销 B 那一分', [s.a, s.b, s.server], [1, 0, 0]);
s = await dispatch({ type: 'undo' });
eq('再撤销 A 那一分', [s.a, s.b, s.server, s.serveCourt], [0, 0, 0, '右发球区']);

/* 10. 手动结束当前小局 + 撤销回退 */
s = await reset();
await dispatch({ type: 'point', side: 0 });
await dispatch({ type: 'point', side: 0 });
await dispatch({ type: 'point', side: 1 });
s = await dispatch({ type: 'endGame' });
eq('手动结束 2-1', s.games, [1, 0]);
eq('手动结束后第 2 局', s.game, 2);
eq('手动结束第 1 局 2-1', [s.matchGames[0].a, s.matchGames[0].b], [2, 1]);
s = await dispatch({ type: 'undo' });
eq('撤销手动结束回到 2-1', [s.a, s.b, s.games[0], s.games[1], s.game, s.matchGames.length], [2, 1, 0, 0, 1, 0]);

s = await reset();
s = await dispatch({ type: 'endGame' });
eq('0-0 不能结束', s.history.length, 0);
eq('0-0 结束提示', s.notice, '比分相同，无法结束本局');

/* 11. 队名编辑 */
s = await reset();
s = await dispatch({ type: 'setTeam', side: 0, name: '  张三  ' });
s = await dispatch({ type: 'setTeam', side: 1, name: '李四' });
eq('队名可编辑', s.teams, ['张三', '李四']);

/* 12. 真实点击按钮、设置页、长按结束 */
s = await reset();
await page.mouse.click(102, 656); // A +1
s = await getState();
eq('点击 A +1', [s.a, s.b], [1, 0]);
await page.mouse.click(288, 656); // B +1
s = await getState();
eq('点击 B +1', [s.a, s.b], [1, 1]);
await page.mouse.click(102, 770); // 撤销
s = await getState();
eq('点击撤销', [s.a, s.b], [1, 0]);

await page.mouse.click(48, 30); // 设置
s = await getState();
eq('进入设置页', s.ui, 'settings');
await page.locator('input[aria-label="A 队名"]').fill('张三');
s = await getState();
eq('设置页输入 A 队名', s.teams[0], '张三');
await page.mouse.click(195, 134); // 15 分制
s = await getState();
eq('设置页切 15 分制', [s.mode, s.a, s.b], ['15', 0, 0]);
await page.mouse.click(48, 30); // 返回
s = await getState();
eq('返回主界面', s.ui, 'main');

await page.mouse.click(102, 656); // A +1
await page.mouse.click(102, 656); // A +1
s = await getState();
eq('长按前 2-0', [s.a, s.b], [2, 0]);
await page.mouse.move(288, 770); // 结束本局
await page.mouse.down();
await page.waitForTimeout(1000);
await page.mouse.up();
s = await getState();
eq('长按 0.8 秒结束本局', [s.games[0], s.games[1], s.game], [1, 0, 2]);
eq('长按结束记录 2-0', [s.matchGames[0].a, s.matchGames[0].b], [2, 0]);

console.log('PASS ' + passed + ' assertions');
await browser.close();
