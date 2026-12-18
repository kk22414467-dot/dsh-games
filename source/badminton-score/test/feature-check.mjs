/* 新功能验证：15 / 31 分制、局点与休息语音、历史一场一条与改名。 */
import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectDir = path.resolve(__dirname, '..');
const require = createRequire(import.meta.url);
const pw = require(path.join(process.env.HOME || '', '.dsh/profiles/desktop/node_modules/playwright-core'));
const { chromium } = pw;
const url = pathToFileURL(path.join(projectDir, 'dist/index.html')).href;

const browser = await chromium.launch({ channel: 'chrome', headless: true });
let passed = 0;
function ok(label, cond, extra) {
  assert.ok(cond, label + (extra !== undefined ? ' :: ' + JSON.stringify(extra) : ''));
  passed++;
}
function eq(label, actual, expected) {
  assert.deepEqual(actual, expected, label + ' (got ' + JSON.stringify(actual) + ', want ' + JSON.stringify(expected) + ')');
  passed++;
}

async function makePage(viewport = { width: 390, height: 844 }) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: 2, hasTouch: true });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message || e)));
  await page.goto(url);
  await page.waitForFunction(() => typeof window.__badminton === 'object');
  await page.evaluate(() => { window.__badminton.setSpeechEngine('none'); window.__speechLog = []; });
  page.errors = errors;
  return page;
}

const page = await makePage();
const dispatch = (a) => page.evaluate((x) => window.__badminton.dispatch(x), a);
const getState = () => page.evaluate(() => window.__badminton.getState());
const reset = () => page.evaluate(() => window.__badminton.reset());
async function points(side, n) {
  return page.evaluate(({ side, n }) => {
    for (let i = 0; i < n; i++) {
      const s = window.__badminton.dispatch({ type: 'point', side });
      if (s.speech) window.__speechLog.push(s.speech);
    }
    return window.__badminton.getState();
  }, { side, n });
}
async function alternating(pairs) {
  return page.evaluate((pairs) => {
    for (let i = 0; i < pairs; i++) {
      let s = window.__badminton.dispatch({ type: 'point', side: 0 });
      if (s.speech) window.__speechLog.push(s.speech);
      s = window.__badminton.dispatch({ type: 'point', side: 1 });
      if (s.speech) window.__speechLog.push(s.speech);
    }
    return window.__badminton.getState();
  }, pairs);
}
const clearLog = () => page.evaluate(() => { window.__speechLog = []; });

/* ---------- 1. 31 分制：16 分间歇、30 平、31 分封顶、单局定胜负 ---------- */
let s = await reset();
s = await dispatch({ type: 'setMode', value: '31' });
eq('切到 31 分制', s.mode, '31');
s = await points(0, 16);
eq('31 分制 16 分触发局中休息', [s.a, s.interval, s.notice, s.break && s.break.kind, s.break && s.break.duration], [16, true, '局中休息', 'interval', 60]);
eq('31 分制休息播报', s.speech, '局中休息，六十秒');
eq('31 分制 16 分未结束', [s.games[0], s.game, s.matchOver], [0, 1, null]);

s = await reset();
await dispatch({ type: 'setMode', value: '31' });
await clearLog();
s = await alternating(29);
eq('31 分制 29 平', [s.a, s.b], [29, 29]);
eq('31 分制 29 平还没到局点', s.speech, null);
eq('31 分制 29 平未结束', [s.games[0], s.games[1], s.matchOver], [0, 0, null]);
s = await dispatch({ type: 'point', side: 0 });
eq('30-29 时 A 队局点', s.speech, '三十比二十九，A 队局点');
eq('30-29 未结束', [s.a, s.b, s.matchOver, s.games[0]], [30, 29, null, 0]);
s = await dispatch({ type: 'point', side: 1 });
eq('31 分制 30 平，双方局点', [s.a, s.b, s.speech], [30, 30, '三十平，双方局点']);
s = await dispatch({ type: 'point', side: 0 });
eq('31-30 单局定胜负', [s.a, s.b, s.games[0], s.games[1], s.matchOver], [31, 30, 1, 0, 0]);
eq('31 分制整场结束播报', s.speech, '比赛结束，A 队获胜');
eq('整场结束提示', s.notice, '比赛结束 · A 队 获胜');
eq('一场一条历史（31 分制）', [s.history.length, s.history[0].games.length, s.history[0].games[0].a, s.history[0].games[0].b, s.history[0].aWins, s.history[0].bWins, s.history[0].mode], [1, 1, 31, 30, 1, 0, '31']);
s = await dispatch({ type: 'point', side: 0 });
eq('整场结束后不再加分', s.a, 31);
s = await dispatch({ type: 'undo' });
eq('撤销最后一分回到 30-30', [s.a, s.b, s.matchOver, s.history.length, s.matchGames.length], [30, 30, null, 0, 0]);
s = await dispatch({ type: 'point', side: 0 });
eq('再得 1 分重新赢下比赛', [s.matchOver, s.history.length], [0, 1]);
s = await dispatch({ type: 'newMatch' });
eq('新开一场：清零本场、保留历史', [s.a, s.b, s.games[0], s.games[1], s.game, s.matchOver, s.history.length], [0, 0, 0, 0, 1, null, 1]);
eq('新开一场沿用 31 分制', s.mode, '31');

/* ---------- 2. 15 分制：14 平后需领先 2 分、20 平后 21 分封顶 ---------- */
s = await reset();
await dispatch({ type: 'setMode', value: '15' });
s = await alternating(13);
eq('15 分制 13 平', [s.a, s.b], [13, 13]);
s = await dispatch({ type: 'point', side: 0 });
eq('15 分制 14-13 是 A 队局点', s.speech, '十四比十三，A 队局点');
s = await dispatch({ type: 'point', side: 1 });
eq('15 分制 14 平不是局点', s.speech, null);
s = await dispatch({ type: 'point', side: 0 });
eq('15 分制 15-14 仍是 A 队局点', s.speech, '十五比十四，A 队局点');
eq('15-14 未结束', s.games, [0, 0]);
s = await dispatch({ type: 'point', side: 0 });
eq('15 分制 16-14 胜出第 1 局', [s.games[0], s.matchGames[0].a, s.matchGames[0].b], [1, 16, 14]);

s = await reset();
await dispatch({ type: 'setMode', value: '15' });
s = await alternating(20);
eq('15 分制 20 平', [s.a, s.b], [20, 20]);
eq('15 分制 20 平是双方局点', s.speech, '二十平，双方局点');
s = await dispatch({ type: 'point', side: 0 });
eq('15 分制 20 平后 21 分胜', [s.games[0], s.matchGames[0].a, s.matchGames[0].b], [1, 21, 20]);

/* ---------- 3. 21 分制：局点只在新出现时播报，不重复刷屏 ---------- */
s = await reset();
s = await alternating(20);
eq('21 分制 20 平无局点', s.speech, null);
s = await dispatch({ type: 'point', side: 0 });
eq('21 分制 21-20 A 队局点', s.speech, '二十一比二十，A 队局点');
s = await dispatch({ type: 'point', side: 1 });
eq('21 分制 21 平局点消失', s.speech, null);
s = await alternating(8);
eq('21 分制 29 平双方局点', s.speech, '二十九平，双方局点');
s = await dispatch({ type: 'point', side: 0 });
eq('21 分制 30-29 结束第 1 局', [s.games[0], s.game, s.a, s.b], [1, 2, 0, 0]);
eq('局间休息 120 秒播报', s.speech, '第一局结束，A 队获胜，局间休息一百二十秒');
eq('局间休息倒计时状态', [s.break && s.break.kind, s.break && s.break.duration], ['between', 120]);
eq('第 1 局比分记在场内', [s.matchGames[0].a, s.matchGames[0].b, s.history.length], [30, 29, 0]);

/* ---------- 4. 历史：一场一条（多局比分都在里面）、可改名、可清空恢复默认 ---------- */
await reset();
await dispatch({ type: 'setMode', value: '15' });
await points(0, 15);
await points(1, 15);
s = await points(0, 15);
eq('三局两胜打到 2:1', [s.games[0], s.games[1], s.matchOver], [2, 1, 0]);
eq('一场比赛只记一条历史', s.history.length, 1);
eq('一条含三局比分', JSON.stringify(s.history[0].games), JSON.stringify([{ a: 15, b: 0, winner: 0 }, { a: 0, b: 15, winner: 1 }, { a: 15, b: 0, winner: 0 }]));
eq('一场的胜负与场分', [s.history[0].aWins, s.history[0].bWins, s.history[0].winner, s.history[0].no], [2, 1, 0, 1]);

s = await dispatch({ type: 'renameHistory', index: 0, name: '  周末   双打  ' });
eq('改名：压缩空白并去掉首尾', s.history[0].name, '周末 双打');
s = await dispatch({ type: 'renameHistory', index: 0, name: 'x'.repeat(60) });
eq('改名：最多 20 字', s.history[0].name.length, 20);

await page.evaluate(() => { window.__badminton.dispatch({ type: 'renameHistory', index: 0, name: '周五双打决赛' }); });
await page.keyboard.press('h');
await page.waitForTimeout(120);
s = await getState();
eq('进入历史页', s.ui, 'history');
// 点第一条记录（竖屏第一张卡：x 16..374, y 92..178）
await page.mouse.click(195, 135);
await page.waitForTimeout(120);
s = await getState();
eq('点击历史记录进入改名弹窗', s.histEditing, 0);
const histInput = page.locator('input[aria-label="对局名称"]');
ok('改名输入框可见', await histInput.isVisible());
eq('改名输入框带出原名称', await histInput.inputValue(), '周五双打决赛');
await histInput.fill('决赛 · 张三李四');
await histInput.press('Enter');
await page.waitForTimeout(80);
s = await getState();
eq('按回车保存名称', s.history[0].name, '决赛 · 张三李四');
eq('保存后关闭弹窗', s.histEditing, -1);
// 再点开，清空并回车 => 恢复默认名称
await page.mouse.click(195, 135);
await page.waitForTimeout(80);
await histInput.fill('   ');
await histInput.press('Enter');
await page.waitForTimeout(80);
s = await getState();
eq('留空恢复默认名称', s.history[0].name, '');
// 再点开，Esc 取消
await page.mouse.click(195, 135);
await page.waitForTimeout(80);
await histInput.fill('不该保存');
await histInput.press('Escape');
await page.waitForTimeout(80);
s = await getState();
eq('Esc 取消不改名', [s.history[0].name, s.histEditing], ['', -1]);
// 再点开，用「保存」按钮保存
await page.mouse.click(195, 135);
await page.waitForTimeout(80);
await histInput.fill('按钮保存');
await page.mouse.click(268, 486); // 弹窗「保存」按钮中心
await page.waitForTimeout(80);
s = await getState();
eq('点保存按钮也保存名称', [s.history[0].name, s.histEditing], ['按钮保存', -1]);
await page.keyboard.press('Escape');
s = await getState();
eq('关闭历史页回主界面', s.ui, 'main');

/* ---------- 5. 设置页：模式切换按钮与语音开关可点 ---------- */
await reset();
await page.mouse.click(48, 30); // 设置
s = await getState();
eq('进入设置', s.ui, 'settings');
await page.mouse.click(317, 134); // 31 分制按钮中心
s = await getState();
eq('点击 31 分制按钮', s.mode, '31');
await page.mouse.click(195, 134); // 15 分制按钮中心
s = await getState();
eq('点击 15 分制按钮', s.mode, '15');
await page.mouse.click(73, 134); // 21 分制按钮中心
s = await getState();
eq('点击 21 分制按钮', s.mode, '21');
await page.mouse.click(195, 242); // 语音播报开关
s = await getState();
eq('点语音开关可以关', s.voice, false);
await page.mouse.click(195, 242);
s = await getState();
eq('再点语音开关可以开', s.voice, true);
const boxA = await page.locator('input[aria-label="A 队名"]').boundingBox();
const boxB = await page.locator('input[aria-label="B 队名"]').boundingBox();
ok('新排版下 A 队名输入框仍在屏内', !!(boxA && boxA.y >= 0 && boxA.y + boxA.height <= 844.5), boxA);
ok('新排版下 B 队名输入框仍在屏内', !!(boxB && boxB.y >= 0 && boxB.y + boxB.height <= 844.5), boxB);
await page.screenshot({ path: path.join(projectDir, '.studio/responsive', 'new-settings-portrait.png') });
await page.keyboard.press('Escape');

/* ---------- 6. 假时钟：局中休息倒计时按 30/10/5/3/2/1 秒播报 ---------- */
const page2 = await makePage();
const d2 = (a) => page2.evaluate((x) => window.__badminton.dispatch(x), a);
const s2 = () => page2.evaluate(() => window.__badminton.getState());
await page2.evaluate(() => { window.__fakeNow = 1700000000000; Date.now = () => window.__fakeNow; });
await page2.evaluate(() => window.__badminton.reset());
for (let i = 0; i < 11; i++) await d2({ type: 'point', side: 0 });
s = await s2();
eq('11 分间歇开始', [s.break && s.break.kind, s.break && s.break.duration, s.speech], ['interval', 60, '局中休息，六十秒']);
eq('倒计时从 60 秒起算', s.break.endsAt - 1700000000000, 60000);
async function tickTo(dt) {
  return page2.evaluate((dt) => {
    window.__fakeNow = 1700000000000 + dt;
    return window.__badminton.dispatch({ type: 'tick' });
  }, dt);
}
s = await tickTo(30000);
eq('剩余 30 秒播报', s.speech, '休息还剩三十秒');
s = await tickTo(50000);
eq('剩余 10 秒播报', s.speech, '休息还剩十秒');
s = await tickTo(55000);
eq('剩余 5 秒播报', s.speech, '休息还剩五秒');
s = await tickTo(57000);
eq('剩余 3 秒只报数字', s.speech, '三');
s = await tickTo(58000);
eq('剩余 2 秒只报数字', s.speech, '二');
s = await tickTo(59000);
eq('剩余 1 秒只报数字', s.speech, '一');
s = await tickTo(60000);
eq('休息时间到', [s.break, s.notice, s.speech], [null, '休息结束，继续比赛', '休息时间到，继续比赛']);
s = await d2({ type: 'point', side: 0 });
eq('休息结束后可以继续计分', [s.a, s.b], [12, 0]);

// 局间休息 120 秒：90 秒节点也播报
await page2.evaluate(() => window.__badminton.reset());
for (let i = 0; i < 21; i++) await d2({ type: 'point', side: 0 });
s = await s2();
eq('第 1 局结束进入 120 秒局间休息', [s.break && s.break.kind, s.break && s.break.duration, s.speech], ['between', 120, '第一局结束，A 队获胜，局间休息一百二十秒']);
s = await page2.evaluate(() => { window.__fakeNow = 1700000000000 + 90000; return window.__badminton.dispatch({ type: 'tick' }); });
eq('局间休息剩余 90 秒播报', s.speech, '休息还剩九十秒');
s = await page2.evaluate(() => { window.__fakeNow = 1700000000000 + 180000; return window.__badminton.dispatch({ type: 'tick' }); });
eq('局间休息到点', [s.break, s.notice], [null, '休息结束，继续比赛']);

/* ---------- 7. 语音开关 & 录音片段兜底 ---------- */
const page3 = await makePage();
await page3.evaluate(() => {
  window.__played = [];
  function FakeAudio(src) { this.src = src; this.onended = null; this.onerror = null; }
  FakeAudio.prototype.play = function () {
    window.__played.push(this.src);
    const self = this;
    setTimeout(function () { if (self.onended) self.onended(); }, 0);
    return Promise.resolve();
  };
  FakeAudio.prototype.pause = function () {};
  window.Audio = FakeAudio;
  window.__badminton.setSpeechEngine('clips');
  window.__badminton.reset();
});
const d3 = (a) => page3.evaluate((x) => window.__badminton.dispatch(x), a);
for (let i = 0; i < 19; i++) { await d3({ type: 'point', side: 0 }); await d3({ type: 'point', side: 1 }); }
await page3.evaluate(() => { window.__played = []; }); // 清掉 11 分时「局中休息」那段
s = await d3({ type: 'point', side: 0 }); // 20-19 局点
await page3.waitForTimeout(80);
eq('局点语音文案', s.speech, '二十比十九，A 队局点');
let played = await page3.evaluate(() => window.__played);
const expectClips = await page3.evaluate(() => ['n20', 'bi', 'n19', 'teamA', 'judian'].map((k) => window.VOICE_CLIPS[k]));
eq('无中文语音时改用内嵌片段', played.length, 5);
ok('片段顺序对应「二十比十九 A 队局点」', JSON.stringify(played) === JSON.stringify(expectClips), played.map((x) => x.length));
ok('内嵌语音片段共 53 段', await page3.evaluate(() => Object.keys(window.VOICE_CLIPS).length) === 53);

await page3.evaluate(() => { window.__played = []; window.__badminton.reset(); });
await d3({ type: 'setVoice', value: false });
for (let i = 0; i < 19; i++) { await d3({ type: 'point', side: 0 }); await d3({ type: 'point', side: 1 }); }
s = await d3({ type: 'point', side: 0 });
await page3.waitForTimeout(60);
played = await page3.evaluate(() => window.__played);
eq('关闭语音后不播放', played.length, 0);
eq('关闭语音仍保留屏幕文案', s.speech, '二十比十九，A 队局点');

ok('主页面无脚本错误', page.errors.length === 0, page.errors);
ok('倒计时页面无脚本错误', page2.errors.length === 0, page2.errors);
ok('语音页面无脚本错误', page3.errors.length === 0, page3.errors);

console.log('PASS ' + passed + ' assertions');
await browser.close();
