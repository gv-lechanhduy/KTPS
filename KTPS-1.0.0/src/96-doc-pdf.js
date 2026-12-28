// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== ĐỌC BẢNG TRONG PDF CÓ CHỮ (phần tính, không có giao diện) · tên dùng riêng: KT.pdf =====
   KT.pdf.doc(dữ liệu, { matKhau }) → Promise<[{ name, rows, gop }]>   một trang tính gồm mọi trang giấy nối nhau
   Cột lấy theo đường kẻ dọc; bảng không kẻ thì theo tiêu đề và khoảng trắng chạy dọc. Ô xuống dòng được gộp về một dòng.
   Chỉ đọc file người dùng đưa vào, giải mã bằng mật khẩu người dùng gõ. PDF quét (ảnh) thì báo không đọc được. */
(function (G) {
  'use strict';
  const KT = G.KT,
    PDF = (KT.pdf = {});
  const loi = (t, them) => Object.assign(new Error(t), them);
  const nhi = u => {
      let s = '';
      for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192));
      return s;
    },
    bytes = s => Uint8Array.from(s, c => c.charCodeAt(0) & 255),
    noi = (...a) => {
      const o = new Uint8Array(a.reduce((t, x) => t + x.length, 0));
      a.reduce((p, x) => (o.set(x, p), p + x.length), 0);
      return o;
    };

  /* ================= 1. ĐỌC ĐỐI TƯỢNG ================= */
  class Ten {
    constructor(t) {
      this.t = t;
    }
  }
  class Tro {
    constructor(n) {
      this.n = n;
    }
  }
  class Lenh {
    constructor(t) {
      this.t = t;
    }
  }
  const TRANG = /[\0\t\n\f\r ]/,
    NGAT = /[\0\t\n\f\r ()<>[\]{}/%]/;
  /** đọc lần lượt các giá trị trong chuỗi nhị phân; hết thì trả undefined */
  class Doc {
    constructor(s, p) {
      this.s = s;
      this.p = p || 0;
    }
    bo() {
      const s = this.s;
      for (;;) {
        while (this.p < s.length && TRANG.test(s[this.p])) this.p++;
        if (s[this.p] !== '%') return;
        while (this.p < s.length && s[this.p] !== '\n' && s[this.p] !== '\r') this.p++;
      }
    }
    tu() {
      const a = this.p;
      while (this.p < this.s.length && !NGAT.test(this.s[this.p])) this.p++;
      return this.s.slice(a, this.p);
    }
    doc(tro) {
      this.bo();
      const s = this.s,
        c = s[this.p];
      if (c === undefined) return undefined;
      if (c === '/') {
        this.p++;
        return new Ten(this.tu().replace(/#([0-9a-f]{2})/gi, (m, h) => String.fromCharCode(parseInt(h, 16))));
      }
      if (c === '(') return this.chu();
      if (c === '<') {
        if (s[this.p + 1] === '<') {
          this.p += 2;
          const d = {};
          for (;;) {
            this.bo();
            if (this.p >= s.length) return d;
            if (s.startsWith('>>', this.p)) {
              this.p += 2;
              return d;
            }
            const k = this.doc(tro);
            if (!(k instanceof Ten)) {
              if (k === undefined) return d;
              continue;
            }
            d[k.t] = this.doc(tro);
          }
        }
        const e = s.indexOf('>', this.p);
        let h = s.slice(this.p + 1, e < 0 ? s.length : e).replace(/[^0-9a-f]/gi, '');
        this.p = e < 0 ? s.length : e + 1;
        if (h.length % 2) h += '0';
        return h.replace(/../g, x => String.fromCharCode(parseInt(x, 16)));
      }
      if (c === '[') {
        this.p++;
        const a = [];
        for (;;) {
          this.bo();
          if (this.p >= s.length) return a;
          if (s[this.p] === ']') {
            this.p++;
            return a;
          }
          a.push(this.doc(tro));
        }
      }
      if (c === '{' || c === '}' || c === ']' || c === '>' || c === ')') {
        this.p++;
        return new Lenh(c);
      }
      if (tro) {
        const m = /^(\d+)\s+(\d+)\s+R(?![A-Za-z])/.exec(s.slice(this.p, this.p + 24));
        if (m) {
          this.p += m[0].length;
          return new Tro(+m[1]);
        }
      }
      const t = this.tu();
      if (/^[+-]?(\d+\.?\d*|\.\d+)$/.test(t)) return +t;
      if (/^[+-]*[\d.]+-?[\d.]*$/.test(t)) return parseFloat(t.replace(/^[+-]*-/, '-')) || 0;
      return t === 'true' ? true : t === 'false' ? false : t === 'null' ? null : new Lenh(t);
    }
    chu() {
      const s = this.s;
      let o = '',
        sau = 1;
      this.p++;
      while (this.p < s.length) {
        const c = s[this.p++];
        if (c === '\\') {
          const e = s[this.p++],
            m = /^[0-7]{1,3}/.exec(s.slice(this.p - 1, this.p + 2));
          if (m) {
            this.p += m[0].length - 1;
            o += String.fromCharCode(parseInt(m[0], 8) & 255);
          } else if (e === '\r') {
            if (s[this.p] === '\n') this.p++;
          } else if (e !== '\n') o += { n: '\n', r: '\r', t: '\t', b: '\b', f: '\f' }[e] || e;
        } else if (c === '(') {
          sau++;
          o += c;
        } else if (c === ')') {
          if (!--sau) break;
          o += c;
        } else o += c;
      }
      return o;
    }
  }

  /* ================= 2. GIẢI NÉN, GIẢI MÃ ================= */
  const bung = async (u, kieu) => {
    const ds = new DecompressionStream(kieu),
      w = ds.writable.getWriter(),
      a = [];
    w.write(u).catch(() => {});
    w.close().catch(() => {});
    const r = ds.readable.getReader();
    try {
      for (;;) {
        const { done, value } = await r.read();
        if (done) break;
        a.push(value);
      }
    } catch (e) {} // dữ liệu thừa ở cuối: giữ phần đã giải nén
    return noi(...a);
  };
  const a85 = u => {
    const s = nhi(u).replace(/\s/g, '').replace(/^<~/, '').split('~>')[0].replace(/z/g, '!!!!!'),
      o = [];
    for (let i = 0; i < s.length; i += 5) {
      const k = s.slice(i, i + 5),
        n = [...k.padEnd(5, 'u')].reduce((t, c) => t * 85 + c.charCodeAt(0) - 33, 0);
      for (let j = 0; j < k.length - 1; j++) o.push(Math.floor(n / 256 ** (3 - j)) & 255);
    }
    return Uint8Array.from(o);
  };
  const lzw = u => {
    const o = [];
    let b = 0,
      n = 0,
      w = 9,
      bang = [],
      cu = null;
    const lai = () => {
      bang = Array.from({ length: 258 }, (_, i) => [i]);
      w = 9;
      cu = null;
    };
    lai();
    for (const x of u) {
      b = (b << 8) | x;
      n += 8;
      if (n < w) continue;
      const m = (b >> (n - w)) & ((1 << w) - 1);
      n -= w;
      b &= (1 << n) - 1;
      if (m === 257) break;
      if (m === 256) {
        lai();
        continue;
      }
      const e = bang[m] || (cu ? cu.concat(cu[0]) : []);
      o.push(...e);
      if (cu) bang.push(cu.concat(e[0]));
      cu = e;
      w = bang.length + 1 >= 2048 ? 12 : bang.length + 1 >= 1024 ? 11 : bang.length + 1 >= 512 ? 10 : 9;
    }
    return Uint8Array.from(o);
  };
  const doanTruoc = (u, p) => {
    if (!p || !(p.Predictor > 1)) return u;
    const bpp = Math.max(1, ((p.Colors || 1) * (p.BitsPerComponent || 8)) >> 3),
      w = Math.ceil(((p.Columns || 1) * (p.Colors || 1) * (p.BitsPerComponent || 8)) / 8);
    if (p.Predictor < 10) return u;
    const h = Math.floor(u.length / (w + 1)),
      o = new Uint8Array(w * h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const k = u[y * (w + 1)],
          a = x >= bpp ? o[y * w + x - bpp] : 0,
          b = y ? o[(y - 1) * w + x] : 0,
          c = y && x >= bpp ? o[(y - 1) * w + x - bpp] : 0,
          q = a + b - c,
          pa = Math.abs(q - a),
          pb = Math.abs(q - b),
          pc = Math.abs(q - c);
        o[y * w + x] =
          u[y * (w + 1) + 1 + x] +
          (k === 1 ? a : k === 2 ? b : k === 3 ? (a + b) >> 1 : k === 4 ? (pa <= pb && pa <= pc ? a : pb <= pc ? b : c) : 0);
      }
    return o;
  };
  const md5 = m => {
    const K = Array.from({ length: 64 }, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) | 0),
      R = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21],
      n = ((m.length + 8) >> 6) + 1,
      u = new Uint8Array(n * 64),
      dv = new DataView(u.buffer);
    u.set(m);
    u[m.length] = 128;
    dv.setUint32(n * 64 - 8, m.length * 8, true);
    let h = [0x67452301, 0xefcdab89 | 0, 0x98badcfe | 0, 0x10325476];
    for (let k = 0; k < n; k++) {
      let [a, b, c, d] = h;
      for (let i = 0; i < 64; i++) {
        const v = i >> 4,
          f = v === 0 ? (b & c) | (~b & d) : v === 1 ? (d & b) | (~d & c) : v === 2 ? b ^ c ^ d : c ^ (b | ~d),
          g = v === 0 ? i : v === 1 ? (5 * i + 1) % 16 : v === 2 ? (3 * i + 5) % 16 : (7 * i) % 16,
          t = (a + f + K[i] + dv.getInt32(k * 64 + g * 4, true)) | 0,
          r = R[v * 4 + (i % 4)];
        [a, d, c, b] = [d, c, b, (b + ((t << r) | (t >>> (32 - r)))) | 0];
      }
      h = [(h[0] + a) | 0, (h[1] + b) | 0, (h[2] + c) | 0, (h[3] + d) | 0];
    }
    const o = new DataView(new ArrayBuffer(16));
    h.forEach((x, i) => o.setInt32(i * 4, x, true));
    return new Uint8Array(o.buffer);
  };
  const rc4 = (k, u) => {
    const s = Array.from({ length: 256 }, (_, i) => i),
      o = new Uint8Array(u.length);
    for (let i = 0, j = 0; i < 256; i++) {
      j = (j + s[i] + k[i % k.length]) & 255;
      [s[i], s[j]] = [s[j], s[i]];
    }
    for (let n = 0, i = 0, j = 0; n < u.length; n++) {
      i = (i + 1) & 255;
      j = (j + s[i]) & 255;
      [s[i], s[j]] = [s[j], s[i]];
      o[n] = u[n] ^ s[(s[i] + s[j]) & 255];
    }
    return o;
  };
  const khoaAes = (k, viec) => crypto.subtle.importKey('raw', k, 'AES-CBC', false, [viec]),
    maAes = async (k, iv, u) => new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-CBC', iv }, await khoaAes(k, 'encrypt'), u)),
    giaiAes = async (k, iv, u) => new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-CBC', iv }, await khoaAes(k, 'decrypt'), u));
  /** giải AES không có phần đệm: nối thêm một khối đệm hợp lệ rồi giải */
  const giaiThang = async (k, iv, u) =>
    giaiAes(k, iv, noi(u, (await maAes(k, u.subarray(u.length - 16), new Uint8Array(16).fill(16))).subarray(0, 16)));
  const bam = async (n, u) => new Uint8Array(await crypto.subtle.digest('SHA-' + n, u));
  const bam6 = async (mk, muoi, R) => {
    let K = await bam(256, noi(mk, muoi));
    if (R < 6) return K;
    for (let i = 0; ; i++) {
      const m = noi(mk, K),
        e = (await maAes(K.slice(0, 16), K.slice(16, 32), noi(...Array(64).fill(m)))).subarray(0, m.length * 64);
      K = await bam([256, 384, 512][e.subarray(0, 16).reduce((a, x) => a + x, 0) % 3], e);
      if (i >= 63 && e[e.length - 1] <= i - 31) return K.slice(0, 32);
    }
  };
  const DEM = bytes(
    '\x28\xBF\x4E\x5E\x4E\x75\x8A\x41\x64\x00\x4E\x56\xFF\xFA\x01\x08\x2E\x2E\x00\xB6\xD0\x68\x3E\x80\x2F\x0C\xA9\xFE\x64\x53\x69\x7A',
  );
  /** trả hàm giải mã luồng (dữ liệu, số đối tượng) */
  const moKhoa = async (E, id, mk) => {
    const V = E.V || 0,
      R = E.R || 2,
      O = bytes(E.O || ''),
      U = bytes(E.U || ''),
      cf = V >= 4 ? ((E.CF || {})[(E.StmF || {}).t] || {}).CFM : null,
      aes = cf && /^AESV/.test(cf.t);
    if (V >= 4 && !cf) return async u => u;
    let khoa = null;
    if (V >= 5) {
      const p = new TextEncoder().encode(mk).subarray(0, 127),
        h = await bam6(p, U.subarray(32, 40), R);
      if (h.every((x, i) => x === U[i]))
        khoa = await giaiThang(await bam6(p, U.subarray(40, 48), R), new Uint8Array(16), bytes(E.UE).subarray(0, 32));
    } else {
      const n = R === 2 ? 5 : (E.Length || 40) / 8 > 16 ? 16 : V === 4 ? 16 : (E.Length || 40) / 8,
        P = E.P | 0,
        dem = noi(bytes(mk), DEM).subarray(0, 32);
      let k = md5(
        noi(
          dem,
          O.subarray(0, 32),
          Uint8Array.of(P & 255, (P >> 8) & 255, (P >> 16) & 255, P >>> 24),
          id,
          R >= 4 && E.EncryptMetadata === false ? Uint8Array.of(255, 255, 255, 255) : new Uint8Array(0),
        ),
      );
      if (R >= 3) for (let i = 0; i < 50; i++) k = md5(k.subarray(0, n));
      k = k.slice(0, n);
      let t = R === 2 ? rc4(k, DEM) : md5(noi(DEM, id));
      if (R >= 3)
        for (let i = 0; i < 20; i++)
          t = rc4(
            k.map(x => x ^ i),
            t,
          );
      if (t.subarray(0, 16).every((x, i) => x === U[i])) khoa = k;
    }
    if (!khoa) throw loi(mk ? 'mật khẩu chưa đúng' : 'file PDF có mật khẩu', { matKhau: mk ? 2 : 1 });
    return async (u, so) => {
      const k =
        V >= 5
          ? khoa
          : md5(noi(khoa, Uint8Array.of(so & 255, (so >> 8) & 255, (so >> 16) & 255, 0, 0), aes ? bytes('sAlT') : new Uint8Array(0))).slice(
              0,
              Math.min(16, khoa.length + 5),
            );
      if (!aes) return rc4(k, u);
      const c = u.subarray(16, u.length - (u.length % 16));
      return c.length ? giaiAes(k, u.slice(0, 16), c).catch(() => giaiThang(k, u.slice(0, 16), c)) : c;
    };
  };

  /** mở file: { lay(x): giá trị thật của tham chiếu, luong(x): dữ liệu đã giải nén, goc } */
  const mo = async (u, mk) => {
    const s = nhi(u),
      O = new Map(),
      re = /(\d+)\s+(\d+)\s+obj\b/g;
    let goc = null;
    for (let m; (m = re.exec(s));) {
      const d = new Doc(s, re.lastIndex),
        v = d.doc(true),
        o = { v, n: +m[1] };
      d.bo();
      if (s.startsWith('stream', d.p) && v && typeof v === 'object') {
        o.a = d.p + 6 + (s[d.p + 6] === '\r' ? 1 : 0);
        if (s[o.a] === '\n') o.a++;
        const L = v.Length;
        let e = typeof L === 'number' ? o.a + L : -1;
        if (e < 0 || !/^\s{0,3}endstream/.test(s.slice(e, e + 12))) e = s.indexOf('endstream', o.a);
        o.b = e < 0 ? s.length : e;
        re.lastIndex = o.b;
        if (v.Type && v.Type.t === 'XRef' && v.Root) goc = Object.assign(goc || {}, v);
      } else re.lastIndex = Math.max(re.lastIndex, d.p);
      O.set(o.n, o);
    }
    for (let i = s.indexOf('trailer'); i >= 0; i = s.indexOf('trailer', i + 7)) {
      const t = new Doc(s, i + 7).doc(true);
      if (t && t.Root) goc = Object.assign(goc || {}, t);
    }
    const lay = x => {
      for (let i = 0; x instanceof Tro && i < 20; i++) x = (O.get(x.n) || {}).v;
      return x;
    };
    const sauHet = x => {
      x = lay(x);
      if (Array.isArray(x)) return x.map(sauHet);
      if (x && x.constructor === Object) return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, sauHet(v)]));
      return x;
    };
    let giai = null;
    if (goc && goc.Encrypt) {
      const id = lay(goc.ID);
      giai = await moKhoa(sauHet(goc.Encrypt), bytes((id && lay(id[0])) || ''), mk || '');
    }
    const luong = async x => {
      const o = x instanceof Tro ? O.get(x.n) : x;
      if (!o || o.a == null) return new Uint8Array(0);
      if (o.ra) return o.ra;
      let d = u.subarray(
        o.a,
        typeof lay(o.v.Length) === 'number' && lay(o.v.Length) <= u.length - o.a && Math.abs(o.a + lay(o.v.Length) - o.b) < 4
          ? o.a + lay(o.v.Length)
          : o.b,
      );
      if (giai && !(o.v.Type && o.v.Type.t === 'XRef')) d = await giai(d, o.n);
      const F = [].concat(lay(o.v.Filter) || []).map(lay),
        P = [].concat(lay(o.v.DecodeParms || o.v.DP) || []).map(sauHet);
      for (const [i, f] of F.entries()) {
        const t = f && f.t;
        if (/^(FlateDecode|Fl)$/.test(t)) d = doanTruoc(await bung(d, 'deflate'), P[i]);
        else if (/^(LZWDecode|LZW)$/.test(t)) d = doanTruoc(lzw(d), P[i]);
        else if (/^(ASCII85Decode|A85)$/.test(t)) d = a85(d);
        else if (/^(ASCIIHexDecode|AHx)$/.test(t)) d = bytes(new Doc('<' + nhi(d).split('>')[0] + '>').doc());
        else return (o.ra = new Uint8Array(0));
      }
      return (o.ra = d);
    };
    for (const o of [...O.values()]) {
      if (!(o.v && o.v.Type && o.v.Type.t === 'ObjStm')) continue;
      const t = nhi(await luong(o)),
        d = new Doc(t),
        n = lay(o.v.N),
        f = lay(o.v.First),
        cap = [];
      for (let i = 0; i < n; i++) cap.push([d.doc(), d.doc()]);
      cap.forEach(([k, p]) => {
        if (typeof k === 'number' && !O.has(k)) O.set(k, { n: k, v: new Doc(t, f + p).doc(true) });
      });
    }
    if (!goc || !lay(goc.Root)) {
      const c = [...O.values()].find(o => o.v && o.v.Type && o.v.Type.t === 'Catalog');
      if (!c) throw loi('file PDF hỏng hoặc không có trang nào');
      goc = { Root: new Tro(c.n) };
    }
    return { lay, luong, goc };
  };

  /* ================= 3. PHÔNG CHỮ ================= */
  const chuMa = h => {
    let s = '';
    for (let i = 0; i + 1 < h.length; i += 2) s += String.fromCharCode((h.charCodeAt(i) << 8) | h.charCodeAt(i + 1));
    return h.length === 1 ? h : s;
  };
  const soMa = h => [...h].reduce((n, c) => n * 256 + c.charCodeAt(0), 0);
  /** bảng mã → chữ của phông: { m: Map(mã → chữ), dai: các độ dài mã } */
  const docCMap = t => {
    const m = new Map(),
      dai = new Set(),
      d = new Doc(t);
    let a = [];
    for (let v; (v = d.doc()) !== undefined;) {
      if (!(v instanceof Lenh)) {
        a.push(v);
        continue;
      }
      if (v.t === 'endcodespacerange') a.forEach(x => typeof x === 'string' && dai.add(x.length));
      else if (v.t === 'endbfchar')
        for (let i = 0; i + 1 < a.length; i += 2) typeof a[i + 1] === 'string' && m.set(soMa(a[i]), chuMa(a[i + 1]));
      else if (v.t === 'endbfrange')
        for (let i = 0; i + 2 < a.length; i += 3) {
          const lo = soMa(a[i]),
            hi = Math.min(soMa(a[i + 1]), lo + 65535),
            x = a[i + 2];
          for (let k = lo; k <= hi; k++)
            if (Array.isArray(x)) x[k - lo] != null && m.set(k, chuMa(x[k - lo]));
            else {
              const c = chuMa(x);
              m.set(k, c.slice(0, -1) + String.fromCharCode(c.charCodeAt(c.length - 1) + k - lo));
            }
        }
      a = [];
    }
    return { m, dai };
  };
  const TENCHU = Object.fromEntries(
    "space= exclam=! quotedbl=\" numbersign=# dollar=$ percent=% ampersand=& quotesingle=' parenleft=( parenright=) asterisk=* plus=+ comma=, hyphen=- minus=- period=. slash=/ zero=0 one=1 two=2 three=3 four=4 five=5 six=6 seven=7 eight=8 nine=9 colon=: semicolon=; less=< greater=> question=? at=@ bracketleft=[ bracketright=] underscore=_ bar=| endash=- emdash=- quoteright=' quoteleft='"
      .split(' ')
      .map(x => [x.slice(0, x.indexOf('=')), x.slice(x.indexOf('=') + 1) || ' ']),
  );
  let but = null;
  const doRong = (c, ten) => {
    but = but || document.createElement('canvas').getContext('2d');
    but.font =
      '1000px ' +
      (/courier|mono/i.test(ten)
        ? 'Courier New, monospace'
        : /times|roman|serif/i.test(ten)
          ? 'Times New Roman, serif'
          : 'Arial, sans-serif');
    return but.measureText(c).width;
  };
  /** phông → { doi(chuỗi mã): [{ c: chữ, w: bề rộng theo cỡ 1, sp: có phải dấu cách một byte }] } */
  const lamPhong = async (F, T) => {
    const f = T.lay(F) || {},
      ten = (T.lay(f.BaseFont) || {}).t || '',
      cm = f.ToUnicode ? docCMap(nhi(await T.luong(f.ToUnicode))) : null,
      kep = (T.lay(f.Subtype) || {}).t === 'Type0',
      W = new Map();
    if (kep) {
      const h = T.lay((T.lay(f.DescendantFonts) || [])[0]) || {},
        w = T.lay(h.W) || [],
        dw = T.lay(h.DW) == null ? 1000 : T.lay(h.DW),
        enc = T.lay(f.Encoding);
      for (let i = 0; i < w.length;) {
        const a = T.lay(w[i]),
          b = T.lay(w[i + 1]);
        if (Array.isArray(b)) {
          b.forEach((x, k) => W.set(a + k, T.lay(x)));
          i += 2;
        } else {
          for (let k = a; k <= b; k++) W.set(k, T.lay(w[i + 2]));
          i += 3;
        }
      }
      const n = cm && !(enc instanceof Ten) && cm.dai.size === 1 ? [...cm.dai][0] : 2;
      return {
        doi: s => {
          const o = [];
          for (let i = 0; i + n <= s.length; i += n) {
            const k = soMa(s.slice(i, i + n));
            o.push({ c: cm ? cm.m.get(k) || '' : '', w: (W.has(k) ? W.get(k) : dw) / 1000, sp: n === 1 && k === 32, mu: !cm });
          }
          return o;
        },
      };
    }
    const dau = T.lay(f.FirstChar) || 0,
      ws = (T.lay(f.Widths) || []).map(T.lay),
      E = T.lay(f.Encoding),
      khac = {},
      tl = (T.lay(f.Subtype) || {}).t === 'Type3' ? Math.abs((T.lay(f.FontMatrix) || [0.001])[0]) : 0.001,
      win = new TextDecoder('windows-1252');
    if (E && !(E instanceof Ten)) {
      let k = 0;
      (T.lay(E.Differences) || []).forEach(x => {
        x = T.lay(x);
        if (typeof x === 'number') k = x;
        else khac[k++] = x.t;
      });
    }
    const chu = k => {
      const c = cm && cm.m.get(k);
      if (c != null) return c;
      const n = khac[k];
      if (!n) return win.decode(Uint8Array.of(k));
      const u = /^uni([0-9A-F]{4})/i.exec(n);
      return u ? String.fromCharCode(parseInt(u[1], 16)) : TENCHU[n] || (n.length === 1 ? n : '');
    };
    const nho = new Map();
    return {
      doi: s =>
        [...s].map(x => {
          const k = x.charCodeAt(0);
          if (!nho.has(k)) {
            const c = chu(k);
            nho.set(k, { c, w: ws[k - dau] != null ? ws[k - dau] * tl : doRong(c || 'a', ten) / 1000, sp: k === 32 });
          }
          return nho.get(k);
        }),
    };
  };

  /* ================= 4. CHẠY NỘI DUNG TRANG ================= */
  const nhan = (a, b) => [
    a[0] * b[0] + a[1] * b[2],
    a[0] * b[1] + a[1] * b[3],
    a[2] * b[0] + a[3] * b[2],
    a[2] * b[1] + a[3] * b[3],
    a[4] * b[0] + a[5] * b[2] + b[4],
    a[4] * b[1] + a[5] * b[3] + b[5],
  ];
  /** một trang → { chu: [{ x0, x1, y, h, c }], doc: [[x, y0, y1]], ngang: [[y, x0, x1]] }, gốc tọa độ ở góc trên trái */
  const chayTrang = async (tr, T, nhoPhong) => {
    const hop = tr.hop,
      W = hop[2] - hop[0],
      H = hop[3] - hop[1],
      quay = ((tr.quay % 360) + 360) % 360,
      goc =
        quay === 90
          ? [0, 1, 1, 0, -hop[1], -hop[0]]
          : quay === 180
            ? [-1, 0, 0, 1, hop[2], -hop[1]]
            : quay === 270
              ? [0, -1, -1, 0, hop[3], hop[2]]
              : [1, 0, 0, -1, -hop[0], hop[3]],
      R = { chu: [], doc: [], ngang: [], mu: 0, w: quay % 180 ? H : W, h: quay % 180 ? W : H };
    const ke = (x0, y0, x1, y1) => {
      if (Math.abs(x1 - x0) < 1.6 && Math.abs(y1 - y0) > 4) R.doc.push([(x0 + x1) / 2, Math.min(y0, y1), Math.max(y0, y1)]);
      else if (Math.abs(y1 - y0) < 1.6 && Math.abs(x1 - x0) > 6) R.ngang.push([(y0 + y1) / 2, Math.min(x0, x1), Math.max(x0, x1)]);
    };
    const chay = async (s, res, ctm0, sau) => {
      const d = new Doc(s),
        ngan = [],
        phong = T.lay(res && res.Font) || {},
        xo = T.lay(res && res.XObject) || {};
      let ctm = ctm0,
        a = [],
        g = { tc: 0, tw: 0, tz: 1, tl: 0, ts: 0, cs: 0, f: null },
        tm = [1, 0, 0, 1, 0, 0],
        tlm = tm,
        duong = [],
        diem = [0, 0],
        dau = [0, 0];
      const vi = (x, y) => [x * ctm[0] + y * ctm[2] + ctm[4], x * ctm[1] + y * ctm[3] + ctm[5]];
      const ve = net => {
        duong.forEach(q => {
          const [x0, y0] = vi(q[1], q[2]),
            [x1, y1] = vi(q[3], q[4]);
          if (q[0] === 'l') net && ke(x0, y0, x1, y1);
          else if (Math.min(Math.abs(x1 - x0), Math.abs(y1 - y0)) < 1.6) ke(x0, y0, x1, y1);
          else if (net) {
            ke(x0, y0, x0, y1);
            ke(x1, y0, x1, y1);
            ke(x0, y0, x1, y0);
            ke(x0, y1, x1, y1);
          }
        });
        duong = [];
      };
      const viet = t => {
        if (!g.f || typeof t !== 'string') return;
        for (const k of g.f.doi(t)) {
          const m = nhan([g.cs * g.tz, 0, 0, g.cs, 0, g.ts], nhan(tm, ctm)),
            w = k.w * g.cs + g.tc + (k.sp ? g.tw : 0),
            ngangChu = Math.abs(m[1]) < Math.abs(m[0]) * 0.2 && m[0] > 0;
          if (k.mu) R.mu++;
          if (ngangChu && k.c) R.chu.push({ x0: m[4], x1: m[4] + k.w * m[0], y: m[5], h: Math.abs(m[3]), c: k.c });
          tm = nhan([1, 0, 0, 1, w * g.tz, 0], tm);
        }
      };
      const dong = (x, y) => (tm = tlm = nhan([1, 0, 0, 1, x, y], tlm));
      for (let v; (v = d.doc()) !== undefined;) {
        if (!(v instanceof Lenh)) {
          a.push(v);
          if (a.length > 400) a.shift();
          continue;
        }
        switch (v.t) {
          case 'q':
            ngan.push([ctm, Object.assign({}, g)]);
            break;
          case 'Q':
            if (ngan.length) [ctm, g] = ngan.pop();
            break;
          case 'cm':
            ctm = nhan(a.slice(-6), ctm);
            break;
          case 'BT':
            tm = tlm = [1, 0, 0, 1, 0, 0];
            break;
          case 'Tf': {
            const k = (a[a.length - 2] || {}).t,
              q = phong[k];
            g.cs = a[a.length - 1] || 0;
            if (q) {
              const kh = q instanceof Tro ? q.n : q;
              if (!nhoPhong.has(kh)) nhoPhong.set(kh, await lamPhong(q, T));
              g.f = nhoPhong.get(kh);
            }
            break;
          }
          case 'Tc':
            g.tc = a[0] || 0;
            break;
          case 'Tw':
            g.tw = a[0] || 0;
            break;
          case 'Tz':
            g.tz = (a[0] || 100) / 100;
            break;
          case 'TL':
            g.tl = a[0] || 0;
            break;
          case 'Ts':
            g.ts = a[0] || 0;
            break;
          case 'Td':
            dong(a[0] || 0, a[1] || 0);
            break;
          case 'TD':
            g.tl = -(a[1] || 0);
            dong(a[0] || 0, a[1] || 0);
            break;
          case 'Tm':
            tm = tlm = a.slice(-6);
            break;
          case 'T*':
            dong(0, -g.tl);
            break;
          case 'Tj':
            viet(a[a.length - 1]);
            break;
          case "'":
            dong(0, -g.tl);
            viet(a[a.length - 1]);
            break;
          case '"':
            g.tw = a[0];
            g.tc = a[1];
            dong(0, -g.tl);
            viet(a[2]);
            break;
          case 'TJ':
            (Array.isArray(a[a.length - 1]) ? a[a.length - 1] : []).forEach(x => {
              if (typeof x === 'number') tm = nhan([1, 0, 0, 1, (-x / 1000) * g.cs * g.tz, 0], tm);
              else viet(x);
            });
            break;
          case 'm':
            diem = dau = [a[0], a[1]];
            break;
          case 'l':
            duong.push(['l', diem[0], diem[1], a[0], a[1]]);
            diem = [a[0], a[1]];
            break;
          case 'h':
            duong.push(['l', diem[0], diem[1], dau[0], dau[1]]);
            diem = dau;
            break;
          case 're':
            duong.push(['r', a[0], a[1], a[0] + a[2], a[1] + a[3]]);
            break;
          case 'S':
          case 's':
          case 'B':
          case 'B*':
          case 'b':
          case 'b*':
            ve(true);
            break;
          case 'f':
          case 'F':
          case 'f*':
            ve(false);
            break;
          case 'n':
            duong = [];
            break;
          case 'Do': {
            const x = xo[(a[a.length - 1] || {}).t],
              o = T.lay(x);
            if (o && (T.lay(o.Subtype) || {}).t === 'Form' && sau < 6)
              await chay(
                nhi(await T.luong(x)),
                T.lay(o.Resources) || res,
                nhan((T.lay(o.Matrix) || [1, 0, 0, 1, 0, 0]).map(T.lay), ctm),
                sau + 1,
              );
            break;
          }
          case 'BI': {
            const e = s.indexOf('EI', d.p);
            d.p = e < 0 ? s.length : e + 2;
            break;
          }
        }
        a = [];
      }
    };
    const nd = [].concat(T.lay(tr.v.Contents) instanceof Array ? T.lay(tr.v.Contents) : tr.v.Contents || []),
      phan = [];
    for (const x of nd) phan.push(nhi(await T.luong(x)));
    await chay(phan.join('\n'), tr.res, goc, 0);
    return R;
  };

  /* ================= 5. CHỮ → DÒNG → BẢNG ================= */
  /** gom ký tự thành từ rồi thành dòng: [{ y, h, tu: [{ x0, x1, t }] }] */
  const gomDong = chu => {
    const ds = chu.slice().sort((p, q) => p.y - q.y),
      dong = [];
    ds.forEach(k => {
      let l = null;
      for (let i = dong.length - 1; i >= 0 && i >= dong.length - 6; i--)
        if (Math.abs(dong[i].y - k.y) <= Math.max(1.2, Math.min(k.h, dong[i].h) * 0.35)) {
          l = dong[i];
          break;
        }
      if (!l) dong.push((l = { y: k.y, h: k.h || 1, a: [] }));
      l.a.push(k);
    });
    return dong
      .map(l => {
        const a = l.a.sort((p, q) => p.x0 - q.x0),
          tu = [];
        a.forEach((k, i) => {
          const t = tu[tu.length - 1];
          if (!k.c.trim()) {
            if (t) t.het = 1;
            return;
          }
          // chữ đậm giả: in hai lần gần như chồng nhau
          if (i && a[i - 1].c === k.c && Math.abs(a[i - 1].x0 - k.x0) < 0.12 * k.h) return;
          if (t && !t.het && k.x0 - t.x1 < 0.16 * k.h) {
            t.t += k.c;
            t.x1 = Math.max(t.x1, k.x1);
          } else tu.push({ x0: k.x0, x1: k.x1, t: k.c, h: k.h });
        });
        return { y: l.y, h: l.h, tu: tu.map(t => ({ x0: t.x0, x1: t.x1, t: t.t.normalize('NFC'), h: t.h })) };
      })
      .filter(l => l.tu.length)
      .sort((p, q) => p.y - q.y);
  };
  /** nối từ thành cụm: cách nhau dưới một dấu cách rộng và không có đường kẻ dọc xen giữa */
  const cum = (l, doc) => {
    const o = [];
    l.tu.forEach(t => {
      const c = o[o.length - 1];
      if (c && t.x0 - c.x1 < 0.75 * t.h && !doc.some(d => d[0] > c.x1 - 1 && d[0] < t.x0 + 1 && d[1] <= l.y && d[2] >= l.y - l.h * 0.7)) {
        c.t += ' ' + t.t;
        c.x1 = t.x1;
      } else o.push({ x0: t.x0, x1: t.x1, t: t.t });
    });
    return o;
  };
  const gomSo = (a, sai) => {
    const o = [];
    a.slice()
      .sort((p, q) => p - q)
      .forEach(x => {
        const c = o[o.length - 1];
        if (c && x - c[c.length - 1] <= sai) c.push(x);
        else o.push([x]);
      });
    return o.map(c => c.reduce((s, x) => s + x, 0) / c.length);
  };
  const coNgay = t =>
      /(^|\s)(\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}|\d{4}[/.-]\d{1,2}[/.-]\d{1,2}|\d{1,2}[- ][A-Za-z]{3}[- ]\d{2,4})(\s|$)/.test(t),
    coTien = t => /^\(?[+-]?\d{1,3}([.,]\d{3})+([.,]\d{1,2})?\)?-?$|^[+-]?\d+[.,]\d{2}$/.test(t);
  /** bảng kẻ khung: trả các dòng ô, hoặc null khi trang không có khung */
  const theoKhung = (P, dong) => {
    const D = P.doc.filter(d => d[2] - d[1] > 5),
      X = gomSo(
        D.map(d => d[0]),
        2.5,
      ).filter(x => D.filter(d => Math.abs(d[0] - x) < 3).reduce((s, d) => s + d[2] - d[1], 0) > 14);
    if (X.length < 4) return null;
    const tren = Math.min(...D.map(d => d[1])),
      duoi = Math.max(...D.map(d => d[2])),
      Y = gomSo(
        P.ngang.filter(n => n[0] >= tren - 3 && n[0] <= duoi + 3 && n[2] - n[1] > 12).map(n => n[0]),
        2.5,
      ),
      rows = [],
      trong = l => l.y > tren && l.y - l.h * 0.3 < duoi;
    if (dong.filter(trong).length < 2) return null;
    const hang = new Map();
    dong.forEach(l => {
      if (!trong(l)) {
        rows.push({ y: l.y, o: cum(l, []).map(c => c.t), ngoai: 1 });
        return;
      }
      const g = l.y - l.h * 0.35,
        i = Y.filter(y => y < g).length,
        k = Y.length > 1 ? i : 'd' + l.y;
      let r = hang.get(k);
      if (!r) {
        hang.set(k, (r = { y: l.y, o: Array(X.length + 1).fill('') }));
        rows.push(r);
      }
      cum(l, D).forEach(c => {
        const m = (c.x0 + c.x1) / 2,
          j = X.filter(x => x < m).length;
        r.o[j] += (r.o[j] ? ' ' : '') + c.t;
      });
    });
    return { rows: rows.sort((p, q) => p.y - q.y), X };
  };
  /** dựng bảng khi không có khung: cột theo tiêu đề và khoảng trắng dọc */
  const theoKhoang = (P, dong, nho) => {
    const C = dong.map(l => cum(l, P.doc)),
      vai = c => KT.sk.vai(c.t),
      iH = C.findIndex(l => {
        const v = l.map(vai).filter(x => x && x !== 'bo');
        return new Set(v).size >= 3 && v.some(x => /^(in|out|amt)$/.test(x));
      });
    let cot = nho.cot;
    if (iH >= 0) {
      let j = iH;
      while (
        j + 1 < C.length &&
        j - iH < 2 &&
        !dong[j + 1].tu.some(t => coNgay(t.t) || coTien(t.t)) &&
        dong[j + 1].y - dong[j].y < dong[j].h * 2.2 &&
        C[j + 1].length > 1
      )
        j++;
      nho.cuoi = j;
      const than = dong.slice(j + 1).filter(l => l.tu.some(t => coNgay(t.t) || coTien(t.t))),
        het = than.length ? than[than.length - 1].y : 0,
        vung = dong.slice(j + 1).filter(l => l.y <= het + 1),
        w = Math.ceil(P.w) + 2,
        phu = new Uint16Array(w);
      // tiêu đề nhiều dòng: gộp các cụm chồng nhau theo chiều dọc
      const td = [];
      C.slice(iH, j + 1).forEach(l =>
        l.forEach(c => {
          const t = td.find(x => x.x0 < c.x1 && x.x1 > c.x0);
          if (t) {
            t.x0 = Math.min(t.x0, c.x0);
            t.x1 = Math.max(t.x1, c.x1);
          } else td.push({ x0: c.x0, x1: c.x1 });
        }),
      );
      vung.forEach(l => {
        const c = new Set();
        l.tu.forEach(t => {
          for (let x = Math.max(0, Math.floor(t.x0)); x <= Math.min(w - 1, Math.ceil(t.x1)); x++) c.add(x);
        });
        c.forEach(x => phu[x]++);
      });
      const nguong = Math.floor(vung.length * 0.02),
        dai = [];
      for (let x = 0, a = -1; x <= w; x++) {
        const co = x < w && phu[x] > nguong;
        if (co && a < 0) a = x;
        if (!co && a >= 0) {
          const c = dai[dai.length - 1];
          if (c && a - c[1] < 2) c[1] = x;
          else dai.push([a, x]);
          a = -1;
        }
      }
      // mỗi dải chữ thuộc tiêu đề chồng lên nó nhiều nhất, không có thì tiêu đề gần nhất
      td.sort((p, q) => p.x0 - q.x0);
      const nhom = td.map(t => ({ a: t.x0, b: t.x1 }));
      dai.forEach(([a, b]) => {
        const ch = td.map((t, i) => [Math.min(b, t.x1) - Math.max(a, t.x0), i]).sort((p, q) => q[0] - p[0]);
        const i = ch[0][1];
        nhom[i].a = Math.min(nhom[i].a, a);
        nhom[i].b = Math.max(nhom[i].b, b);
      });
      cot = nho.cot = nhom.length ? nhom : null;
    }
    if (!cot) return { rows: C.map((l, i) => ({ y: dong[i].y, o: l.map(c => c.t), ngoai: 1 })) };
    const dat = c => {
      let k = 0,
        tot = -1e9;
      cot.forEach((n, i) => {
        const d = Math.min(c.x1, n.b) - Math.max(c.x0, n.a);
        if (d > tot) {
          tot = d;
          k = i;
        }
      });
      return k;
    };
    const dau = iH < 0 ? -1 : iH;
    return {
      rows: C.map((l, i) => {
        if (i < dau) return { y: dong[i].y, o: l.map(c => c.t), ngoai: 1 };
        const o = Array(cot.length).fill('');
        (iH >= 0 && i <= nho.cuoi ? l : dong[i].tu).forEach(c => {
          const k = dat(c);
          o[k] += (o[k] ? ' ' : '') + c.t;
        });
        return { y: dong[i].y, h: dong[i].h, o, td: iH >= 0 && i <= nho.cuoi };
      }),
    };
  };
  /** gộp các dòng chữ của cùng một giao dịch (ô nội dung xuống dòng, có khi canh giữa) vào dòng có ngày và số tiền */
  const gopDong = (rows, nho) => {
    const neo = r => !r.ngoai && !r.td && r.o.some(coNgay) && r.o.some(x => x.split(' ').some(coTien)),
      ra = [];
    const them = (r, x, truoc) =>
      x.o.forEach((t, i) => {
        if (t) r.o[i] = truoc ? t + (r.o[i] ? ' ' + r.o[i] : '') : (r.o[i] ? r.o[i] + ' ' : '') + t;
      });
    const N = rows.map((r, i) => (neo(r) ? i : -1)).filter(i => i >= 0);
    if (!N.length) return rows;
    const la = r =>
      !r.ngoai &&
      !r.td &&
      !r.o.some(coNgay) &&
      !r.o.some(x => x.split(' ').some(coTien)) &&
      !/^(tổng|cộng|số dư|total|trang|page)/i.test(r.o.filter(Boolean)[0] || '');
    // dòng chữ đứng trên giao dịch đầu tiên của bảng: ô nội dung canh giữa theo chiều dọc
    if (nho.giua == null) nho.giua = N[0] > 0 && la(rows[N[0] - 1]) && rows[N[0]].y - rows[N[0] - 1].y < (rows[N[0]].h || 9) * 2.2;
    const thuoc = new Map();
    for (let k = -1; k < N.length; k++) {
      const a = k < 0 ? -1 : N[k],
        b = k + 1 < N.length ? N[k + 1] : rows.length,
        g = [];
      for (let i = a + 1; i < b; i++) if (la(rows[i])) g.push(i);
      if (!g.length) continue;
      if (!nho.giua) {
        g.forEach(i => a >= 0 && thuoc.set(i, a));
        continue;
      }
      // khoảng hở lớn nhất ngăn hai giao dịch
      const ys = [a].concat(g, b < rows.length ? b : []).filter(i => i >= 0),
        ho = ys.slice(1).map((i, q) => [rows[i].y - rows[ys[q]].y, i]),
        max = ho.length ? ho.reduce((p, q) => (q[0] > p[0] + 0.6 ? q : p)) : null,
        min = Math.min(...ho.map(x => x[0]));
      g.forEach(i => {
        if (a < 0) thuoc.set(i, b);
        else if (b >= rows.length) thuoc.set(i, a);
        else if (max && max[0] > min * 1.15) thuoc.set(i, i < max[1] ? a : b);
        else thuoc.set(i, rows[i].y - rows[a].y <= rows[b].y - rows[i].y ? a : b);
      });
    }
    rows.forEach((r, i) => {
      if (!thuoc.has(i)) {
        // các dòng đứng trên thuộc về dòng này: gắn từ dưới lên
        for (let j = i - 1; j >= 0 && (thuoc.get(j) === i || thuoc.has(j)); j--) if (thuoc.get(j) === i) them(r, rows[j], true);
        ra.push(r);
      } else if (thuoc.get(i) < i) them(rows[thuoc.get(i)], r);
    });
    return ra;
  };
  PDF.doc = async (u, opt) => {
    const T = await mo(u, opt.matKhau),
      trang = [];
    const di = (x, ke, sau) => {
      const v = T.lay(x);
      if (!v || sau > 40) return;
      const k = Object.assign({}, ke);
      ['Resources', 'MediaBox', 'CropBox', 'Rotate'].forEach(t => v[t] !== undefined && (k[t] = v[t]));
      if (v.Kids) (T.lay(v.Kids) || []).forEach(y => di(y, k, sau + 1));
      else {
        const h = (T.lay(k.CropBox) || T.lay(k.MediaBox) || [0, 0, 595, 842]).map(T.lay);
        trang.push({
          v,
          res: T.lay(k.Resources) || {},
          hop: [Math.min(h[0], h[2]), Math.min(h[1], h[3]), Math.max(h[0], h[2]), Math.max(h[1], h[3])],
          quay: T.lay(k.Rotate) || 0,
        });
      }
    };
    di((T.lay(T.goc.Root) || {}).Pages, {}, 0);
    if (!trang.length) throw loi('file PDF không có trang nào');
    const nhoPhong = new Map(),
      nho = { cot: null },
      rows = [];
    let n = 0,
      mu = 0;
    for (const tr of trang) {
      const P = await chayTrang(tr, T, nhoPhong);
      n += P.chu.length;
      mu += P.mu;
      const dong = gomDong(P.chu.filter(c => c.x1 > -5 && c.x0 < P.w + 5 && c.y > -5 && c.y < P.h + 5)),
        k = theoKhung(P, dong);
      let r = (k || theoKhoang(P, dong, nho)).rows;
      // khung chỉ kẻ dọc, không kẻ ngang giữa các giao dịch: vẫn phải gộp dòng
      r = gopDong(r, nho);
      rows.push(...r.map(x => x.o));
    }
    if (n < 20)
      throw loi(
        mu > 20
          ? 'chữ trong PDF này bị mã hóa phông, không lấy ra được. Hãy tải bản Excel'
          : 'PDF này là ảnh quét, không có chữ để đọc. Hãy tải bản Excel hoặc PDF gốc từ ngân hàng',
      );
    return [{ name: 'PDF ' + trang.length + ' trang', rows, gop: [] }];
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
