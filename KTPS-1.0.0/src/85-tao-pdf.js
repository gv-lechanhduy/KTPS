// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== TẠO FILE PDF =====
   Vẽ lại các trang đã dàn (KT.dan.trang) thành PDF chữ thật, tìm và sao chép được, không cần mạng, không qua hộp thoại in.
   Chữ dùng phông Tinos nhúng sẵn (SIL Open Font License 1.1, xem src/phong-chu/OFL.txt), kích thước chữ trùng Times New Roman. */
(function (G) {
  'use strict';
  const KT = G.KT,
    PHONG = '{{PHONG}}',
    MM = 96 / 25.4,
    PT = 72 / 96;
  const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)),
    luong = async (u, S) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new S('deflate'))).arrayBuffer());
  /** đọc bảng mã ký tự và bề rộng chữ của phông TrueType */
  const docPhong = u => {
    const d = new DataView(u.buffer, u.byteOffset, u.byteLength),
      B = {};
    for (let i = 0, n = d.getUint16(4); i < n; i++) {
      const o = 12 + i * 16;
      B[String.fromCharCode(u[o], u[o + 1], u[o + 2], u[o + 3])] = d.getUint32(o + 8);
    }
    const nh = d.getUint16(B.hhea + 34),
      W = g => d.getUint16(B.hmtx + 4 * Math.min(g, nh - 1)),
      M = new Map(),
      c = B.cmap;
    let f = 0;
    for (let i = 0, n = d.getUint16(c + 2); i < n; i++) {
      const o = c + d.getUint32(c + 4 + i * 8 + 4);
      if (d.getUint16(o) === 4) f = o;
    }
    const sg = d.getUint16(f + 6) / 2;
    for (let i = 0; i < sg; i++) {
      const e = d.getUint16(f + 14 + i * 2),
        s = d.getUint16(f + 16 + sg * 2 + i * 2),
        dl = d.getInt16(f + 16 + sg * 4 + i * 2),
        p = f + 16 + sg * 6 + i * 2,
        ro = d.getUint16(p);
      for (let k = s; k <= e && k < 65535; k++) {
        const g = ro ? d.getUint16(p + ro + (k - s) * 2) : k;
        if (g) M.set(k, ro ? (g + dl) & 65535 : (g + dl) & 65535);
      }
    }
    return { M, W, n: d.getUint16(B.maxp + 4) };
  };
  let doi = null;
  const F = {};
  /** nạp phông một lần; dùng cả để hiện trên máy không có Times New Roman (điện thoại) */
  KT.dan.phong = () =>
    doi ||
    (doi = (async () => {
      for (const k of Object.keys(PHONG)) {
        const nen = b64(PHONG[k][1]),
          u = await luong(nen, DecompressionStream);
        F[k] = Object.assign(docPhong(u), { nen, u, dai: u.length });
        if (G.FontFace) {
          const f = new FontFace('KTSerif', u.buffer, { weight: /b/.test(k) ? '700' : '400', style: /i/.test(k) ? 'italic' : 'normal' });
          document.fonts.add(await f.load());
        }
      }
      return F;
    })());
  /** đưa phông nhúng vào một cửa sổ in, cho máy không có Times New Roman */
  KT.dan.ganPhong = async w => {
    try {
      const f = await KT.dan.phong();
      for (const k of Object.keys(f))
        if (w.FontFace) {
          const x = new w.FontFace('KTSerif', f[k].u.buffer.slice(0), {
            weight: /b/.test(k) ? '700' : '400',
            style: /i/.test(k) ? 'italic' : 'normal',
          });
          w.document.fonts.add(await x.load());
        }
    } catch (e) {}
  };
  if (typeof DecompressionStream !== 'undefined') setTimeout(() => KT.dan.phong().catch(console.error), 300);

  const r2 = x => String(Math.round(x * 100) / 100),
    hx = n => n.toString(16).padStart(4, '0');
  const mauSac = c => {
    const m = /rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?\)/.exec(c);
    return !m || m[4] === '0' ? null : [m[1], m[2], m[3]].map(x => r2(x / 255)).join(' ');
  };
  /** lệnh vẽ của một trang; dung: nhận kiểu chữ và mã ký tự đã dùng */
  const veTrang = (t, dung) => {
    const R = t.getBoundingClientRect(),
      H = R.height,
      L = [],
      net = new Set(),
      X = x => r2((x - R.left) * PT),
      Y = y => r2((H - (y - R.top)) * PT);
    const vach = (x1, y1, x2, y2, w, m, k) => {
      const s = [X(x1), Y(y1), 'm', X(x2), Y(y2), 'l'].join(' ');
      if (net.has(s)) return;
      net.add(s);
      L.push(
        (k === 'dotted' ? '[' + r2(w * PT) + ' ' + r2(2 * w * PT) + '] 0 d ' : k === 'dashed' ? '[3 2] 0 d ' : '[] 0 d ') +
          r2(w * PT) +
          ' w ' +
          m +
          ' RG ' +
          s +
          ' S',
      );
    };
    t.querySelectorAll('*').forEach(e => {
      const c = getComputedStyle(e),
        q = e.getBoundingClientRect();
      if (!q.width && !q.height) return;
      const n = mauSac(c.backgroundColor);
      if (n && n !== '1 1 1') L.push(n + ' rg ' + [X(q.left), Y(q.bottom), r2(q.width * PT), r2(q.height * PT)].join(' ') + ' re f');
      const gop = c.borderCollapse === 'collapse' && /^(TD|TH)$/.test(e.nodeName),
        tl = q.width / (e.offsetWidth || q.width);
      [
        ['Top', q.left, q.top, q.right, q.top, 0, 1],
        ['Bottom', q.left, q.bottom, q.right, q.bottom, 0, -1],
        ['Left', q.left, q.top, q.left, q.bottom, 1, 0],
        ['Right', q.right, q.top, q.right, q.bottom, -1, 0],
      ].forEach(([k, a, b, x, y, dx, dy]) => {
        const s = c['border' + k + 'Style'],
          w = parseFloat(c['border' + k + 'Width']) * tl,
          m = mauSac(c['border' + k + 'Color']);
        if (s === 'none' || s === 'hidden' || !w || !m || (e.nodeName === 'TABLE' && c.borderCollapse === 'collapse')) return;
        const o = gop ? 0 : w / 2;
        vach(a + dx * o, b + dy * o, x + dx * o, y + dy * o, w, m, s);
      });
    });
    const w = document.createTreeWalker(t, 4),
      r = document.createRange();
    let cu = '';
    while (w.nextNode()) {
      const n = w.currentNode;
      if (!n.nodeValue.trim()) continue;
      const e = n.parentElement,
        c = getComputedStyle(e);
      if (c.visibility === 'hidden') continue;
      const tl = e.closest('.nd40') ? parseFloat((/scale\(([\d.]+)\)/.exec(e.closest('.nd40').style.transform) || [0, 1])[1]) : 1,
        co = parseFloat(c.fontSize) * tl,
        k = (c.fontWeight >= 600 ? 'b' : '') + (/italic|oblique/.test(c.fontStyle) ? 'i' : '') || 'r',
        f = F[k],
        m = mauSac(c.color) || '0 0 0';
      let gach = false;
      for (let p = e; p && p !== t; p = p.parentElement)
        if (/underline/.test(getComputedStyle(p).textDecorationLine)) {
          gach = true;
          break;
        }
      const v = n.nodeValue,
        re = /\S+/g;
      let g;
      const ghi = (a, b, q) => {
        let s = v.slice(a, b).normalize('NFC');
        if (c.textTransform === 'uppercase') s = s.toUpperCase();
        const day = q.top + (q.height - co * 1.107) / 2 + co * 0.891;
        let ma = '';
        for (const ch of s) {
          const u = ch.codePointAt(0),
            gl = f.M.get(u) || f.M.get(0x2610);
          dung[k] = dung[k] || new Map();
          dung[k].set(gl, u);
          ma += hx(gl);
        }
        if (/\s/.test(v[b] || '')) {
          const gl = f.M.get(32);
          dung[k] = dung[k] || new Map();
          dung[k].set(gl, 32);
          ma += hx(gl);
        }
        const kieu = m + ' rg /' + k + ' ' + r2(co * PT) + ' Tf';
        L.push('BT ' + (kieu === cu ? '' : kieu + ' ') + '1 0 0 1 ' + X(q.left) + ' ' + Y(day) + ' Tm <' + ma + '> Tj ET');
        cu = kieu;
      };
      while ((g = re.exec(v))) {
        r.setStart(n, g.index);
        r.setEnd(n, g.index + g[0].length);
        const q = r.getClientRects();
        if (!q.length) continue;
        if (q.length === 1) ghi(g.index, g.index + g[0].length, q[0]);
        else {
          let a = g.index,
            tr = null,
            dau = null;
          for (let i = a; i <= g.index + g[0].length; i++) {
            let z = null;
            if (i < g.index + g[0].length) {
              r.setStart(n, i);
              r.setEnd(n, i + 1);
              z = r.getClientRects()[0] || tr;
            }
            if (!z || (tr && Math.abs(z.top - tr.top) > 2)) {
              ghi(a, i, dau);
              a = i;
              dau = z;
            } else if (!dau) dau = z;
            tr = z || tr;
          }
        }
      }
      if (gach) {
        r.selectNodeContents(n);
        for (const q of r.getClientRects()) {
          const y = q.top + (q.height - co * 1.107) / 2 + co * 0.99;
          vach(q.left, y, q.right, y, co * 0.055, m, 'solid');
        }
      }
    }
    return L.join('\n');
  };
  /** các trang đã dàn → Blob PDF. bao(i, n): báo tiến độ */
  KT.dan.pdf = async (T, ten, bao) => {
    await KT.dan.phong();
    const h = document.createElement('div');
    h.style.cssText = 'position:absolute;left:-20000px;top:0;visibility:visible';
    document.body.append(h);
    const ND = [],
      dung = {},
      KT0 = [];
    try {
      for (let i = 0; i < T.length; i++) {
        h.innerHTML = '';
        h.append(T[i].cloneNode(true));
        const t = h.firstChild;
        t.style.fontFamily = "KTSerif,'Times New Roman',serif";
        KT0.push([parseFloat(t.style.width) * MM * PT, parseFloat(t.style.height) * MM * PT]);
        ND.push(veTrang(t, dung));
        if (i % 12 === 11) {
          if (bao) bao(i + 1, T.length);
          await new Promise(z => setTimeout(z));
        }
      }
    } finally {
      h.remove();
    }
    const en = new TextEncoder(),
      O = [],
      them = (d, l) => {
        O.push([d, l]);
        return O.length;
      },
      dat = (i, d) => {
        O[i - 1][0] = d;
      },
      nen = async s => {
        const u = typeof s === 'string' ? en.encode(s) : s;
        return typeof CompressionStream === 'undefined' ? ['', u] : ['/Filter/FlateDecode', await luong(u, CompressionStream)];
      },
      dong = async (s, k) => {
        const [f, u] = await nen(s);
        return them('<<' + (k || '') + f + '/Length ' + u.length + '>>', u);
      };
    const cat = them(''),
      cay = them(''),
      chu = {};
    for (const k of Object.keys(dung)) {
      const f = F[k],
        ps = { r: 'Tinos-Regular', b: 'Tinos-Bold', i: 'Tinos-Italic', bi: 'Tinos-BoldItalic' }[k],
        G1 = [...dung[k]].sort((a, b) => a[0] - b[0]),
        tep = them('<</Length1 ' + f.dai + '/Filter/FlateDecode/Length ' + f.nen.length + '>>', f.nen),
        mo = them(
          '<</Type/FontDescriptor/FontName/' +
            ps +
            '/Flags ' +
            (/i/.test(k) ? 98 : 34) +
            '/FontBBox[-400 -303 1200 1000]/ItalicAngle ' +
            (/i/.test(k) ? -15 : 0) +
            '/Ascent 891/Descent -216/CapHeight 662/StemV ' +
            (/b/.test(k) ? 140 : 80) +
            '/FontFile2 ' +
            tep +
            ' 0 R>>',
        );
      const con = them(
        '<</Type/Font/Subtype/CIDFontType2/BaseFont/' +
          ps +
          '/CIDSystemInfo<</Registry(Adobe)/Ordering(Identity)/Supplement 0>>/CIDToGIDMap/Identity/DW 500/W[' +
          G1.map(([g]) => g + '[' + Math.round((f.W(g) * 1000) / 2048) + ']').join('') +
          ']/FontDescriptor ' +
          mo +
          ' 0 R>>',
      );
      let bf = '';
      for (let i = 0; i < G1.length; i += 100) {
        const x = G1.slice(i, i + 100);
        bf += x.length + ' beginbfchar\n' + x.map(([g, u]) => '<' + hx(g) + '><' + hx(u) + '>').join('\n') + '\nendbfchar\n';
      }
      const uni = await dong(
        '/CIDInit /ProcSet findresource begin 12 dict begin begincmap /CMapType 2 def /CMapName /U def 1 begincodespacerange <0000><FFFF> endcodespacerange\n' +
          bf +
          'endcmap CMapName currentdict /CMap defineresource pop end end',
      );
      chu[k] = them(
        '<</Type/Font/Subtype/Type0/BaseFont/' + ps + '/Encoding/Identity-H/DescendantFonts[' + con + ' 0 R]/ToUnicode ' + uni + ' 0 R>>',
      );
    }
    const tai = them(
        '<</Font<<' +
          Object.keys(chu)
            .map(k => '/' + k + ' ' + chu[k] + ' 0 R')
            .join('') +
          '>>>>',
      ),
      TR = [];
    for (let i = 0; i < ND.length; i++) {
      const nd = await dong(ND[i]);
      TR.push(
        them(
          '<</Type/Page/Parent ' +
            cay +
            ' 0 R/MediaBox[0 0 ' +
            KT0[i].map(r2).join(' ') +
            ']/Resources ' +
            tai +
            ' 0 R/Contents ' +
            nd +
            ' 0 R>>',
        ),
      );
    }
    const u16 = s => '<FEFF' + [...String(s)].map(c => hx(c.charCodeAt(0))).join('') + '>',
      nay = new Date(),
      hai = x => String(x).padStart(2, '0'),
      tt = them(
        '<</Title' +
          u16(ten || 'Bản in') +
          '/Author' +
          u16((KT.S.company || {}).name || '') +
          '/Producer(KTPS)/CreationDate(D:' +
          nay.getFullYear() +
          hai(nay.getMonth() + 1) +
          hai(nay.getDate()) +
          hai(nay.getHours()) +
          hai(nay.getMinutes()) +
          hai(nay.getSeconds()) +
          ')>>',
      );
    dat(cat, '<</Type/Catalog/Pages ' + cay + ' 0 R/Lang(vi-VN)/ViewerPreferences<</DisplayDocTitle true/PrintScaling/None>>>>');
    dat(cay, '<</Type/Pages/Count ' + TR.length + '/Kids[' + TR.map(i => i + ' 0 R').join(' ') + ']>>');
    const phan = [en.encode('%PDF-1.7\n%âãÏÓ\n')],
      cho = [];
    let vt = phan[0].length;
    const day = u => {
      phan.push(u);
      vt += u.length;
    };
    O.forEach(([d, l], i) => {
      cho.push(vt);
      day(en.encode(i + 1 + ' 0 obj\n' + d + '\n'));
      if (l) {
        day(en.encode('stream\n'));
        day(l);
        day(en.encode('\nendstream\n'));
      }
      day(en.encode('endobj\n'));
    });
    const x = vt;
    day(
      en.encode(
        'xref\n0 ' +
          (O.length + 1) +
          '\n0000000000 65535 f \n' +
          cho.map(v => String(v).padStart(10, '0') + ' 00000 n \n').join('') +
          'trailer\n<</Size ' +
          (O.length + 1) +
          '/Root ' +
          cat +
          ' 0 R/Info ' +
          tt +
          ' 0 R>>\nstartxref\n' +
          x +
          '\n%%EOF',
      ),
    );
    return new Blob(phan, { type: 'application/pdf' });
  };
})(window);
