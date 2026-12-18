#!/usr/bin/env python3
"""生成羽毛球计分板的中文语音片段。

用 macOS 自带的 `say -v Tingting` 合成，再用 afconvert 转成 22.05kHz 单声道 AAC。
产物：
  voice/clips/<key>.m4a   每个片段（微信小游戏用）
  voice/manifest.json      key / 文案 / 文件
  voice/voice-data.js      `var VOICE_CLIPS = {...}`（内嵌进网页版的 data URL）
重跑会覆盖以上文件，但不会改 game.js。
"""
import base64
import json
import os
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'voice')
CLIPS = os.path.join(OUT, 'clips')
VOICE = 'Tingting'
DIGITS = '零一二三四五六七八九'


def cn_num(n):
    if n < 0 or n > 999:
        raise ValueError(n)
    if n < 10:
        return DIGITS[n]
    if n < 20:
        return '十' + (DIGITS[n % 10] if n % 10 else '')
    if n < 100:
        t, r = divmod(n, 10)
        return DIGITS[t] + '十' + (DIGITS[r] if r else '')
    h, r = divmod(n, 100)
    if r == 0:
        return DIGITS[h] + '百'
    if r < 10:
        return DIGITS[h] + '百零' + DIGITS[r]
    return DIGITS[h] + '百' + cn_num(r)


WORDS = {
    'bi': '比',
    'ping': '平',
    'judian': '局点',
    'sfjd': '双方局点',
    'juzhong': '局中休息',
    'jujian': '局间休息',
    'xiuxi': '休息',
    'haisheng': '还剩',
    'miao': '秒',
    'shijian': '休息时间到',
    'jixu': '继续比赛',
    'di': '第',
    'ju': '局',
    'jieshu': '结束',
    'huo': '获胜',
    'bisai': '比赛结束',
    'teamA': 'A队',
    'teamB': 'B队',
}


def all_clips():
    clips = {}
    for n in list(range(0, 32)) + [60, 90, 120]:
        clips['n%d' % n] = cn_num(n)
    clips.update(WORDS)
    return clips


def main():
    os.makedirs(CLIPS, exist_ok=True)
    clips = all_clips()
    manifest = {}
    with tempfile.TemporaryDirectory() as td:
        aiff = os.path.join(td, 'clip.aiff')
        for key, text in clips.items():
            subprocess.run(['say', '-v', VOICE, '-o', aiff, text], check=True)
            out = os.path.join(CLIPS, key + '.m4a')
            subprocess.run(['afconvert', '-f', 'm4af', '-d', 'aac', '-b', '24000', aiff, out], check=True)
            manifest[key] = {'text': text, 'file': 'clips/' + key + '.m4a', 'bytes': os.path.getsize(out)}
    with open(os.path.join(OUT, 'manifest.json'), 'w', encoding='utf-8') as f:
        json.dump(manifest, f, ensure_ascii=False, indent=1)
        f.write('\n')

    b64 = {}
    for key in clips:
        with open(os.path.join(CLIPS, key + '.m4a'), 'rb') as f:
            b64[key] = 'data:audio/mp4;base64,' + base64.b64encode(f.read()).decode('ascii')
    js = ['/* 中文语音片段：macOS say (Tingting) 合成，AAC 24kbps 22.05kHz。由 tools/gen_voice_clips.py 生成 */',
          'var VOICE_CLIPS = ' + json.dumps(b64, ensure_ascii=False, separators=(',', ':')) + ';', '']
    with open(os.path.join(OUT, 'voice-data.js'), 'w', encoding='utf-8') as f:
        f.write('\n'.join(js))
    total = sum(m['bytes'] for m in manifest.values())
    print('generated %d clips, %.1f KB across files, voice-data.js %.1f KB' % (
        len(manifest), total / 1024, os.path.getsize(os.path.join(OUT, 'voice-data.js')) / 1024))


if __name__ == '__main__':
    sys.exit(main())
