// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== ĐỌC FILE BẢNG BẤT KỲ (phần tính, không có giao diện) · tên dùng riêng: KT.tep =====
   KT.tep.doc(tên, dữ liệu, { matKhau }) → Promise<[{ name, rows, gop }]>
   Nhận theo nội dung file, không theo đuôi: Excel mới (.xlsx), Excel cũ (.xls), trang web lưu đuôi .xls, XML Excel 2003, CSV, chữ, PDF có chữ.
   Ô ngày trả về chữ dd/mm/yyyy. gop: các vùng ô gộp [dòng 1, cột 1, dòng 2, cột 2].
   Lỗi có e.matKhau = 1 (thiếu mật khẩu) hoặc 2 (sai mật khẩu). */
(function (G) {
  'use strict';
  const KT = G.KT,
    xc = KT.xc,
    TEP = (KT.tep = {});
  const loi = (t, them) => Object.assign(new Error(t), them);
  const hai = (u, i) => u[i] | (u[i + 1] << 8),
    bon = (u, i) => (u[i] | (u[i + 1] << 8) | (u[i + 2] << 16) | (u[i + 3] << 24)) >>> 0;

  /* ================= 1. CHỮ, CSV ================= */
  TEP.chu = u => {
    if (u[0] === 0xff && u[1] === 0xfe) return new TextDecoder('utf-16le').decode(u);
    if (u[0] === 0xfe && u[1] === 0xff) return new TextDecoder('utf-16be').decode(u);
    if (u.length > 8 && u[1] === 0 && u[3] === 0 && u[5] === 0) return new TextDecoder('utf-16le').decode(u);
    try {
      return new TextDecoder('utf-8', { fatal: true }).decode(u);
    } catch (e) {
      return new TextDecoder('windows-1258').decode(u).normalize('NFC');
    }
  };
  /** chữ có dấu tách cột → các dòng. Ô có dấu nháy được xuống dòng bên trong */
  TEP.tach = txt => {
    const s = String(txt)
      .replace(/^\uFEFF/, '')
      .replace(/^sep=(.)\r?\n/i, '')
      .replace(/\r\n?/g, '\n');
    const dau = ls => {
      const m = ['\t', ';', '|', ','].map(d => {
        const n = ls.map(l => l.replace(/"[^"]*"/g, '').split(d).length - 1);
        return [d, n.filter(x => x >= 2).length, n.reduce((a, b) => a + b, 0)];
      });
      return (m.find(x => x[1] >= Math.max(1, ls.length * 0.3)) || m.sort((a, b) => b[1] - a[1])[0])[0];
    };
    const d = dau(
        s
          .split('\n')
          .filter(l => l.trim())
          .slice(0, 80),
      ),
      rows = [];
    let r = [],
      c = '',
      q = false;
    for (let i = 0; i < s.length; i++) {
      const x = s[i];
      if (q) {
        if (x !== '"') c += x;
        else if (s[i + 1] === '"') {
          c += '"';
          i++;
        } else q = false;
      } else if (x === '"' && !c.trim()) {
        q = true;
        c = '';
      } else if (x === d) {
        r.push(c);
        c = '';
      } else if (x === '\n') {
        r.push(c);
        rows.push(r);
        r = [];
        c = '';
      } else c += x;
    }
    if (c || r.length) rows.push(r.concat(c));
    return rows;
  };

  /* ================= 2. TRANG WEB, XML ================= */
  const oChu = o => {
    o.querySelectorAll('br,p,div').forEach(b => b.append(' '));
    return o.textContent.replace(/[\s\u00a0]+/g, ' ').trim();
  };
  /** mọi bảng trong trang xếp nối nhau thành một trang tính */
  TEP.html = txt => {
    const doc = new DOMParser().parseFromString(txt, 'text/html'),
      rows = [],
      gop = [];
    doc.querySelectorAll('script,style,title').forEach(x => x.remove());
    // chữ nằm ngoài bảng (tên ngân hàng, số tài khoản) xếp lên đầu
    const ngoai = doc.body.cloneNode(true);
    ngoai.querySelectorAll('table').forEach(x => x.remove());
    ngoai.querySelectorAll('br,p,div,h1,h2,h3,h4').forEach(x => x.append('\n'));
    ngoai.textContent
      .split('\n')
      .map(x => x.replace(/[\s\u00a0]+/g, ' ').trim())
      .filter(Boolean)
      .slice(0, 40)
      .forEach(x => rows.push([x.slice(0, 300)]));
    [...doc.querySelectorAll('table')]
      .filter(t => !t.querySelector('table'))
      .forEach(t => {
        const dau = rows.length;
        [...t.rows].forEach((tr, i) => {
          const r = (rows[dau + i] = rows[dau + i] || []);
          let c = 0;
          [...tr.cells].forEach(o => {
            while (r[c] !== undefined) c++;
            const cs = Math.min(o.colSpan || 1, 60),
              rs = Math.min(o.rowSpan || 1, t.rows.length - i);
            for (let y = 0; y < rs; y++)
              for (let x = 0; x < cs; x++) (rows[dau + i + y] = rows[dau + i + y] || [])[c + x] = x || y ? null : oChu(o);
            if (cs > 1 || rs > 1) gop.push([dau + i, c, dau + i + rs - 1, c + cs - 1]);
            c += cs;
          });
        });
        rows.push([]);
      });
    return [{ name: 'Trang 1', rows: Array.from(rows, r => Array.from(r || [], x => (x === undefined ? null : x))), gop }];
  };
  TEP.xml2003 = txt => {
    const doc = new DOMParser().parseFromString(txt, 'text/xml'),
      at = (e, k) => e.getAttribute('ss:' + k) || e.getAttribute(k),
      con = (e, t) => [...e.children].filter(x => x.localName === t);
    return [...doc.getElementsByTagName('*')]
      .filter(x => x.localName === 'Worksheet')
      .map(w => {
        const rows = [],
          gop = [];
        con(w, 'Table').forEach(t => {
          let i = 0;
          con(t, 'Row').forEach(tr => {
            if (at(tr, 'Index')) i = +at(tr, 'Index') - 1;
            const r = (rows[i] = []);
            let c = 0;
            con(tr, 'Cell').forEach(o => {
              if (at(o, 'Index')) c = +at(o, 'Index') - 1;
              const d = con(o, 'Data')[0],
                v = d ? d.textContent.trim() : null,
                k = d ? at(d, 'Type') : '',
                n = +(at(o, 'MergeAcross') || 0);
              const m = k === 'DateTime' && /^(\d{4})-(\d\d)-(\d\d)(?:T(\d\d:\d\d:\d\d))?/.exec(v);
              r[c] = m ? m[3] + '/' + m[2] + '/' + m[1] + (m[4] && m[4] !== '00:00:00' ? ' ' + m[4] : '') : k === 'Number' ? +v : v;
              if (n) gop.push([i, c, i + +(at(o, 'MergeDown') || 0), c + n]);
              c += n + 1;
            });
            i++;
          });
        });
        return { name: at(w, 'Name') || 'Trang', rows: Array.from(rows, r => Array.from(r || [], x => (x === undefined ? null : x))), gop };
      });
  };

  /* ================= 3. EXCEL CŨ (.xls, BIFF8 và BIFF5) ================= */
  /** các luồng trong file OLE: Map(tên → dữ liệu) */
  const ole = u => {
    const S = 1 << hai(u, 30),
      s = 1 << hai(u, 32),
      cat = i => u.subarray((i + 1) * S, (i + 2) * S),
      HET = 0xfffffffa,
      dif = [];
    for (let i = 0; i < 109; i++) dif.push(bon(u, 76 + i * 4));
    for (let x = bon(u, 68), n = 0; x < HET && n < 1e4; n++) {
      const b = cat(x);
      for (let i = 0; i < S / 4 - 1; i++) dif.push(bon(b, i * 4));
      x = bon(b, S - 4);
    }
    const fat = [];
    dif
      .filter(x => x < HET)
      .forEach(x => {
        const b = cat(x);
        for (let i = 0; i + 3 < b.length; i += 4) fat.push(bon(b, i));
      });
    const chuoi = (x, f, lay, dai) => {
      const a = [];
      for (let n = 0; x < HET && n <= f.length; n++) {
        a.push(lay(x));
        x = f[x] === undefined ? HET : f[x];
      }
      const o = new Uint8Array(a.reduce((t, b) => t + b.length, 0));
      a.reduce((p, b) => (o.set(b, p), p + b.length), 0);
      return dai == null ? o : o.subarray(0, dai);
    };
    const dir = chuoi(bon(u, 48), fat, cat),
      ra = new Map();
    let mini = null,
      mf = null;
    for (let p = 0; p + 128 <= dir.length; p += 128) {
      const n = hai(dir, p + 64),
        k = dir[p + 66],
        x = bon(dir, p + 116),
        dai = bon(dir, p + 120);
      if (!n || (k !== 2 && k !== 5)) continue;
      if (k === 5) {
        mini = chuoi(x, fat, cat, dai);
        const f = chuoi(bon(u, 60), fat, cat);
        mf = Array.from({ length: f.length >> 2 }, (_, i) => bon(f, i * 4));
        continue;
      }
      const ten = new TextDecoder('utf-16le').decode(dir.subarray(p, p + n - 2));
      ra.set(ten, dai < bon(u, 56) && mini ? chuoi(x, mf, i => mini.subarray(i * s, (i + 1) * s), dai) : chuoi(x, fat, cat, dai));
    }
    return ra;
  };
  TEP.xls = u => {
    const L = ole(u);
    if (L.has('EncryptedPackage')) throw loi('file Excel có mật khẩu mở. Mở bằng Excel, bỏ mật khẩu rồi lưu lại');
    const b = L.get('Workbook') || L.get('Book');
    if (!b) throw loi('không phải bảng tính Excel');
    const dv = new DataView(b.buffer, b.byteOffset, b.byteLength),
      rec = [];
    for (let p = 0; p + 4 <= b.length;) {
      const n = hai(b, p + 2);
      rec.push([hai(b, p), p + 4, n, p]);
      p += 4 + n;
    }
    const b8 = hai(b, 4) >= 0x600,
      ma = new TextDecoder('windows-1258');
    /* chuỗi có thể cắt ngang sang bản ghi CONTINUE; mỗi đoạn nối lại có một byte cho biết 1 hay 2 byte mỗi chữ */
    const docSST = i => {
      const doan = [[rec[i][1], rec[i][1] + rec[i][2]]];
      while (rec[i + 1] && rec[i + 1][0] === 0x3c) doan.push([rec[++i][1], rec[i][1] + rec[i][2]]);
      let d = 0,
        p = doan[0][0] + 8;
      const qua = () => {
          while (p >= doan[d][1] && doan[d + 1]) p = doan[++d][0] + (p - doan[d - 1][1]);
        },
        ss = [],
        n = bon(b, doan[0][0] + 4);
      for (let k = 0; k < n; k++) {
        qua();
        if (p >= doan[d][1]) break;
        const dai = hai(b, p);
        let co = b[p + 2],
          t = '',
          con = dai;
        p += 3;
        const giau = co & 8 ? hai(b, p) : 0;
        if (co & 8) p += 2;
        const ngu = co & 4 ? bon(b, p) : 0;
        if (co & 4) p += 4;
        while (con > 0) {
          if (p >= doan[d][1]) {
            if (!doan[d + 1]) break;
            p = doan[++d][0];
            co = b[p++];
          }
          const r = co & 1 ? 2 : 1,
            m = Math.min(con, Math.floor((doan[d][1] - p) / r));
          if (m <= 0) {
            p = doan[d][1];
            continue;
          }
          for (let j = 0; j < m; j++, p += r) t += String.fromCharCode(r === 2 ? hai(b, p) : b[p]);
          con -= m;
        }
        p += giau * 4 + ngu;
        ss.push(t.normalize('NFC'));
      }
      return ss;
    };
    const chuoi = (p, rong) => {
      const n = rong === 1 ? b[p] : hai(b, p),
        q = p + rong;
      if (!b8) return ma.decode(b.subarray(q, q + n)).normalize('NFC');
      return new TextDecoder('utf-16le')
        .decode(b[q] & 1 ? b.subarray(q + 1, q + 1 + n * 2) : Uint8Array.from([...b.subarray(q + 1, q + 1 + n)].flatMap(x => [x, 0])))
        .normalize('NFC');
    };
    const rk = v => {
      let x;
      if (v & 2) x = (v | 0) >> 2;
      else {
        const t = new DataView(new ArrayBuffer(8));
        t.setUint32(4, v & 0xfffffffc, true);
        x = t.getFloat64(0, true);
      }
      return v & 1 ? x / 100 : x;
    };
    let ss = [],
      tu1904 = false;
    const fmt = {},
      xf = [],
      trang = new Map();
    for (let i = 0; i < rec.length; i++) {
      const [k, p] = rec[i];
      if (k === 0x2f) throw loi('file Excel có mật khẩu mở. Mở bằng Excel, bỏ mật khẩu rồi lưu lại');
      else if (k === 0xfc) ss = docSST(i);
      else if (k === 0x22) tu1904 = !!b[p];
      else if (k === 0x41e) fmt[hai(b, p)] = chuoi(p + 2, b8 ? 2 : 1);
      else if (k === 0xe0) xf.push(hai(b, p + 2));
      else if (k === 0x85 && !b[p + 5]) trang.set(bon(b, p), chuoi(p + 6, 1));
      else if (k === 0x0a) break;
    }
    const ngay = xf.map(x => xc.laDangNgay(x, fmt[x])),
      so = (v, x) => (ngay[x] ? xc.chuNgay(v, tu1904) : v),
      ra = [];
    for (const [goc, name] of trang) {
      const rows = [],
        gop = [],
        dat = (r, c, v) => ((rows[r] = rows[r] || [])[c] = v);
      let cho = null;
      for (let i = rec.findIndex(x => x[3] === goc) + 1; i > 0 && i < rec.length && rec[i][0] !== 0x0a; i++) {
        const [k, p, n] = rec[i],
          r = hai(b, p),
          c = hai(b, p + 2),
          x = hai(b, p + 4);
        if (k === 0x203) dat(r, c, so(dv.getFloat64(p + 6, true), x));
        else if (k === 0x27e) dat(r, c, so(rk(bon(b, p + 6)), x));
        else if (k === 0xbd)
          for (let j = 0; 4 + j * 6 + 6 <= n - 2; j++) dat(r, c + j, so(rk(bon(b, p + 6 + j * 6)), hai(b, p + 4 + j * 6)));
        else if (k === 0xfd) dat(r, c, ss[bon(b, p + 6)] || '');
        else if (k === 0x204 || k === 0xd6) dat(r, c, chuoi(p + 6, 2));
        else if (k === 6) {
          if (hai(b, p + 12) !== 0xffff) dat(r, c, so(dv.getFloat64(p + 6, true), x));
          else if (!b[p + 6]) cho = [r, c];
        } else if (k === 0x207 && cho) {
          dat(cho[0], cho[1], chuoi(p, 2));
          cho = null;
        } else if (k === 0xe5)
          for (let j = 0; j < r; j++)
            gop.push([hai(b, p + 2 + j * 8), hai(b, p + 6 + j * 8), hai(b, p + 4 + j * 8), hai(b, p + 8 + j * 8)]);
      }
      ra.push({ name, rows: Array.from(rows, r => Array.from(r || [], v => (v === undefined ? null : v))), gop });
    }
    return ra;
  };

  /* ================= 4. NHẬN LOẠI FILE ================= */
  const dongDu = s => s.rows.filter(r => r && r.some(x => x != null && String(x).trim())).length;
  TEP.doc = async (name, buf, opt) => {
    const u = buf instanceof Uint8Array ? buf : new Uint8Array(buf),
      dau = String.fromCharCode(...u.subarray(0, 8));
    let ra;
    if (!u.length) throw loi('file rỗng');
    if (dau.startsWith('PK\x03\x04')) ra = await xc.readXlsx(u, { ngay: true });
    else if (dau.startsWith('\xd0\xcf\x11\xe0')) ra = TEP.xls(u);
    else if (new TextDecoder('latin1').decode(u.subarray(0, 1024)).includes('%PDF-')) ra = await KT.pdf.doc(u, opt || {});
    else if (/^(\x89PNG|\xff\xd8\xff|GIF8|BM|II\*|MM\0)/.test(dau) || /ftyp/.test(dau))
      throw loi('đây là ảnh. Phần mềm chưa đọc chữ trong ảnh, hãy tải file Excel hoặc PDF gốc từ ngân hàng');
    else {
      let t = TEP.chu(u);
      const m = /<meta[^>]+charset=["']?([\w-]+)/i.exec(t.slice(0, 3000));
      if (m && !/utf-?8/i.test(m[1]) && !/^utf-16/i.test(m[1]))
        try {
          t = new TextDecoder(m[1]).decode(u);
        } catch (e) {}
      const x = t.slice(0, 5000);
      if (/<Workbook\b|urn:schemas-microsoft-com:office:spreadsheet"/.test(x) && /<\?xml|<Workbook/.test(x)) ra = TEP.xml2003(t);
      else if (/<(table|html|body|!doctype html)\b/i.test(x)) ra = TEP.html(t);
      else ra = [{ name: name || 'Bảng', rows: null, gop: [], chu: t }];
    }
    ra.forEach(s => {
      if (s.chu != null) s.rows = TEP.tach(KT.imp.textStatement(s.chu) || s.chu);
    });
    ra = ra.filter(dongDu);
    if (!ra.length) throw loi('file không có dữ liệu');
    return ra;
  };
  TEP.dongDu = dongDu;
  /** trang tính → chữ tách cột bằng tab, để dùng chung với phần dán bảng */
  TEP.tsv = s => s.rows.map(r => (r || []).map(c => (c == null ? '' : String(c).replace(/[\t\r\n]+/g, ' '))).join('\t')).join('\n');
  TEP.DUOI = '.xlsx,.xls,.xlsm,.csv,.txt,.tsv,.pdf,.htm,.html,.xml';
})(typeof globalThis !== 'undefined' ? globalThis : window);
