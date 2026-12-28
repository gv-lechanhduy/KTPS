#!/usr/bin/env python3
# © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
"""Ghép các phần trong src/ thành một file KeToanPS.html chạy không cần mạng.
python3 dong_goi.py         bản giao KeToanPS.html, đã nén khoảng trắng và tên biến bằng esbuild (cần Node.js)
python3 dong_goi.py --doc   bản đọc được KeToanPS.doc.html, giữ lời chú, để gỡ lỗi"""

import json, pathlib, re, subprocess, sys

G = pathlib.Path(__file__).resolve().parent
SRC = G / 'src'
QUYEN = '// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0'


def nen(ma, loai):
    r = subprocess.run(
        ['npx', '--yes', 'esbuild', f'--loader={loai}', '--minify', '--charset=utf8', '--legal-comments=none'],
        input=ma,
        capture_output=True,
        text=True,
    )
    if r.returncode:
        sys.exit(r.stderr)
    if r.stderr.strip():
        print(r.stderr)  # esbuild báo khóa trùng, nhánh thừa
    return r.stdout.replace('</script', '<\\/script')


def ghep(gon=True):
    ma = '\n'.join(f.read_text(encoding='utf-8') for f in sorted(SRC.glob('[0-9]*.js'), key=lambda f: int(f.name.split('-')[0])))
    kieu = (SRC / 'kieu.css').read_text(encoding='utf-8')
    khung = (SRC / 'khung.html').read_text(encoding='utf-8')
    if gon:
        ma, kieu, khung = QUYEN + '\n' + nen(ma, 'js'), nen(kieu, 'css'), re.sub(r'<body>\s*<!--.*?-->', '<body>', khung, flags=re.S)
    ma = re.sub(r'''['"]\{\{PHONG\}\}['"]''', lambda _: (SRC / 'phong-chu/tinos.json').read_text(), ma)  # phông nhúng cho bản in PDF
    ban = json.loads((G / 'package.json').read_text(encoding='utf-8'))['version']
    return khung.replace('{{KIEU}}', kieu.strip('\n')).replace('{{MA}}', ma.strip('\n')).replace('{{PHIEN_BAN}}', ban)


if __name__ == '__main__':
    doc = '--doc' in sys.argv
    ra = G / ('KeToanPS.doc.html' if doc else 'KeToanPS.html')
    ra.write_text(ghep(not doc), encoding='utf-8')
    print(ra.name, f'{ra.stat().st_size:,} byte')
