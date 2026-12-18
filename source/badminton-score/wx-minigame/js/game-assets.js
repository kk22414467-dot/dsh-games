/* Auto-generated WeChat WASubContext sandbox bridge — edit root game.js instead */
var __wxRoot = (typeof GameGlobal !== "undefined") ? GameGlobal : ((typeof globalThis !== "undefined") ? globalThis : this);
var window = __wxRoot.window || __wxRoot;
var self = __wxRoot.self || window;
var document = __wxRoot.document;
var navigator = __wxRoot.navigator;
var performance = __wxRoot.performance;
var localStorage = __wxRoot.__wxStorage;
try { if (!localStorage) localStorage = __wxRoot.localStorage; } catch (_e) {}
var Image = __wxRoot.Image;
var AudioContext = __wxRoot.AudioContext || window.AudioContext;
var webkitAudioContext = __wxRoot.webkitAudioContext || window.webkitAudioContext || AudioContext;
var HTMLCanvasElement = __wxRoot.HTMLCanvasElement;
var FinalizationRegistry = __wxRoot.FinalizationRegistry;
var CustomEvent = __wxRoot.CustomEvent;
var requestAnimationFrame = function (cb) { return (__wxRoot.requestAnimationFrame || window.requestAnimationFrame).call(window, cb); };
var cancelAnimationFrame = function (id) { return (__wxRoot.cancelAnimationFrame || window.cancelAnimationFrame).call(window, id); };

window.GAME = Object.assign(window.GAME || {}, {
  "title": "羽毛球计分",
  "rules": {
    "duration": 60,
    "hearts": 3,
    "heroSpeed": 320,
    "enemySpeed": 120,
    "enemySpeedGrowth": 3,
    "enemySpawnEvery": 4,
    "maxEnemies": 8,
    "maxPickups": 5,
    "heroSize": 76,
    "enemySize": 68,
    "pickupSize": 44,
    "shield": {
      "enabled": false,
      "every": 3,
      "seconds": 4
    }
  },
  "slots": {
    "background": {
      "tile": false,
      "custom": true
    }
  },
  "assets": {
    "background": "images/background.png"
  }
});
__wxRoot.GAME = window.GAME;
