#!/usr/bin/env python3
"""把 voice/voice-data.js 的 VOICE_CLIPS 注入 game.js 的 VOICE_DATA 标记块。"""
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GAME = os.path.join(ROOT, 'game.js')
DATA = os.path.join(ROOT, 'voice', 'voice-data.js')
BEGIN = '/* ===== VOICE_DATA_BEGIN ===== */'
END = '/* ===== VOICE_DATA_END ===== */'


def main():
    with open(GAME, encoding='utf-8') as f:
        s = f.read()
    with open(DATA, encoding='utf-8') as f:
        data = f.read()
    block = BEGIN + '\n' + data + END
    if BEGIN in s and END in s:
        i = s.index(BEGIN)
        j = s.index(END) + len(END)
        s = s[:i] + block + s[j:]
    else:
        s = block + '\n' + s
    with open(GAME, 'w', encoding='utf-8') as f:
        f.write(s)
    print('embedded VOICE_CLIPS into game.js (%d bytes)' % len(s.encode('utf-8')))


if __name__ == '__main__':
    main()
