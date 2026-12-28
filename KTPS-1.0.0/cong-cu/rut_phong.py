#!/usr/bin/env python3
# © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
"""Rút gọn phông Tinos (SIL Open Font License 1.1) còn chữ Việt, số, dấu câu để nhúng vào bản in PDF.
Chỉ chạy khi đổi phông hoặc thêm ký tự: python3 rut_phong.py <thư mục chứa Tinos-*.ttf>   (cần: pip install fonttools)
Kết quả: src/phong-chu/tinos.json, mỗi kiểu chữ một khối nén zlib mã hóa base64"""

import base64, io, json, pathlib, sys, zlib
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.pens.ttGlyphPen import TTGlyphPen

G = pathlib.Path(__file__).resolve().parent.parent
VAO = pathlib.Path(sys.argv[1])
KY = (
    set(range(0x20, 0x7F))
    | set(range(0xA0, 0x100))
    | {0x102, 0x103, 0x110, 0x111, 0x128, 0x129, 0x168, 0x169, 0x1A0, 0x1A1, 0x1AF, 0x1B0}
    | set(range(0x1EA0, 0x1EFA))
    | {ord(c) for c in '–—‘’“”„•…‰′″€₫№™←↑→↓−∑√≈≠≤≥●○◦▪'}
)


def ve(f, ten, ma, nets):
    """thêm ký hiệu phông không có: ô vuông, ô đã đánh dấu, dấu kiểm"""
    b = TTGlyphPen(None)
    for n in nets:
        b.moveTo(n[0])
        [b.lineTo(p) for p in n[1:]]
        b.closePath()
    f['glyf'][ten] = b.glyph()
    f['hmtx'][ten] = (1536, 100)
    for t in f['cmap'].tables:
        if t.isUnicode():
            t.cmap[ma] = ten


O = [[(180, 0), (180, 1200), (1380, 1200), (1380, 0)], [(270, 90), (1290, 90), (1290, 1110), (270, 1110)]]
V = [(400, 620), (520, 700), (690, 430), (1110, 1010), (1220, 930), (700, 230)]
ra = {}
for ten, tep in (('r', 'Regular'), ('b', 'Bold'), ('i', 'Italic'), ('bi', 'BoldItalic')):
    f = TTFont(VAO / f'Tinos-{tep}.ttf')
    o = subset.Options()
    o.hinting = False
    o.layout_features = []
    o.name_IDs = [1, 2, 6]
    o.notdef_outline = True
    o.drop_tables += ['GSUB', 'GPOS', 'GDEF', 'DSIG', 'STAT', 'meta', 'gasp']
    s = subset.Subsetter(o)
    s.populate(unicodes=KY)
    s.subset(f)
    thu = f.getGlyphOrder()
    f.setGlyphOrder(thu + ['oTrong', 'oChon', 'dauKiem'])
    ve(f, 'oTrong', 0x2610, O)
    ve(f, 'oChon', 0x2611, O + [V])
    ve(f, 'dauKiem', 0x2713, [V])
    f['maxp'].numGlyphs = len(f.getGlyphOrder())
    for t in f['cmap'].tables:
        if t.isUnicode():
            t.cmap[0x2714] = 'dauKiem'
            t.cmap[0x2612] = 'oChon'
    b = io.BytesIO()
    f.save(b)
    d = b.getvalue()
    ra[ten] = [len(d), base64.b64encode(zlib.compress(d, 9)).decode()]
    print(
        tep,
        len(f.getGlyphOrder()),
        'ký tự',
        len(d),
        'byte, nén',
        len(ra[ten][1]),
        f['head'].unitsPerEm,
        f['hhea'].ascent,
        f['hhea'].descent,
        f['hhea'].lineGap,
        f['OS/2'].sTypoAscender,
        f['OS/2'].usWinAscent,
        f['OS/2'].usWinDescent,
    )
(G / 'src/phong-chu/tinos.json').write_text(json.dumps(ra))
print((G / 'src/phong-chu/tinos.json').stat().st_size, 'byte')
