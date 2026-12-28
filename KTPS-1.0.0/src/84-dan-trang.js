// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== DÀN TRANG IN =====
   Mọi bản xem trước, bản in, file HTML, file PDF đều đi qua KT.dan.trang nên giống hệt nhau từng trang:
     khổ giấy, lề, cỡ chữ theo loại giấy; bảng rộng tự xoay ngang; dòng bảng không bị cắt đôi, đầu bảng lặp lại ở trang sau;
     khối chữ ký thẳng hàng, luôn nguyên vẹn và đi cùng phần cuối của nội dung; số trang; sổ nhiều trang có dòng cộng chuyển trang.
   Loại giấy đọc từ lớp CSS ở khung ngoài của mẫu: in-phieu (phiếu nhỏ, chọn được A5), in-vb (quyết định, hợp đồng, biên bản), còn lại là sổ, báo cáo. */
(function (G) {
  'use strict';
  const KT = G.KT,
    MM = 96 / 25.4,
    chu = e => (e.textContent || '').replace(/\s+/g, ' ').trim();
  /* lề: trên, phải, dưới, trái (mm). Văn bản theo Phụ lục I Nghị định 30/2020/NĐ-CP: trên, dưới 20–25, trái 30–35, phải 15–20 */
  const LE = { vb: [20, 15, 20, 30], so: [14, 10, 14, 18], ngang: [18, 12, 12, 12], phieu: [12, 12, 12, 16], a5: [8, 9, 8, 11, 46] },
    KHO = { a4: [210, 297], a4n: [297, 210], a5: [148, 210], a5n: [210, 148] };
  const D = (KT.dan = { KHO });

  /* ================= 1. KIỂU CHỮ, KHUNG TRANG ================= */
  D.CSS = `.to40{--ink:#000;--ink2:#000;--ink3:#222;--accent:#000;--line:#999;--surface:#fff;--surface2:#fff;--warn:#000;--bad:#000;--ok:#000;position:relative;background:#fff;color:#000;overflow:hidden;font:14px/1.45 'Times New Roman',KTSerif,Tinos,'Liberation Serif',serif;text-align:left;letter-spacing:0;font-kerning:none;font-variant-ligatures:none}
.to40 *{box-sizing:content-box;font-family:inherit!important;font-kerning:none}.to40 h1,.to40 h2,.to40 h3,.to40 h4{margin:.6em 0;font-weight:700;color:inherit;text-wrap:wrap;letter-spacing:0;text-transform:none}.to40 .nd40{position:absolute;transform-origin:0 0}.to40 h1,.to40 h2,.to40 h3,.to40 h4{font-size:16px}.to40 table{font-size:inherit}.to40 th{text-align:center}
.to40 .so40{position:absolute;left:0;right:0;text-align:center;font-size:17.3px}.to40 .chan40{position:absolute;text-align:right;font-size:12px;font-style:italic}.to40 .cuoi40{text-align:center;font-style:normal;font-size:11.5px;border-top:1px solid #000;padding-top:3px}.to40 .cat40{position:absolute;left:0;right:0;border-top:1px dashed #888}
.to40 table.ky40{width:100%;table-layout:fixed;border-collapse:collapse;text-align:center;margin-top:14px}.to40 .ky40 td{padding:0 4px;vertical-align:top}.to40 .ky40 .kc40{height:var(--ky,70px)}
.to40 .lien40{position:absolute;top:4mm;right:9mm;font-size:11px;font-style:italic}.to40 .r40{text-align:right}.to40 .c40{text-align:center}.to40 .dam40 td{font-weight:700}.to40 .ind40 td:first-child{padding-left:14px}.to40 .row40{display:flex;gap:10px;justify-content:space-around}.to40[class*=k-a5] .in-phieu{line-height:1.36!important}.to40[class*=k-a5] .in-phieu td,.to40[class*=k-a5] .in-phieu th{padding:2px 5px!important}.to40[class*=k-a5] .in-phieu p{margin:6px 0}.to40[class*=k-a5] .ky40{margin-top:9px}.to40 .rep40{text-align:center;font-size:17px;font-weight:700;margin:8px 0}`;
  const hop = () => {
    let h = document.getElementById('do40');
    if (!h) {
      h = document.createElement('div');
      h.id = 'do40';
      h.setAttribute('aria-hidden', 'true');
      h.style.cssText = 'position:absolute;left:-20000px;top:0;width:0;height:0;overflow:hidden;visibility:hidden;contain:strict';
      document.body.append(h);
    }
    h.innerHTML = '';
    return h;
  };
  {
    const s = document.createElement('style');
    s.textContent = D.CSS;
    document.head.append(s);
  }

  /* ================= 2. CHỮ KÝ: thẳng hàng chức danh, dòng (Ký, họ tên), họ tên ================= */
  const NGAY = /(^|, )[Nn]gày\s*[\d.…]+\s*tháng\s*[\d.…]+\s*năm\s*[\d.…]+\s*$/;
  /** một ô ký → { ngay, chuc: [dòng], cach: '(Ký, họ tên)', ten } hoặc { khac: nội dung giữ nguyên } */
  const docO = o => {
    const d = [[]];
    o.childNodes.forEach(n => {
      if (n.nodeName === 'BR') d.push([]);
      else if (n.nodeName === 'DIV' || n.nodeName === 'P') {
        d.push([n], []);
      } else d[d.length - 1].push(n);
    });
    const L = d.map(a => {
        const s = document.createElement('span');
        a.forEach(n => s.append(n.cloneNode(true)));
        return { h: s.innerHTML.trim(), t: chu(s) };
      }),
      k = L.findIndex(x => /^\((ký|chữ ký)/i.test(x.t));
    if (k < 0) return { khac: o.innerHTML.trim() };
    const tr = L.slice(0, k).filter(x => x.t),
      ng = tr.filter(x => NGAY.test(x.t)),
      ch = tr.filter(x => !NGAY.test(x.t));
    return {
      ngay: ng.map(x => x.h).join('<br>'),
      chuc: ch.map(x => x.h),
      cach: L[k].h,
      ten: L.slice(k + 1)
        .filter(x => x.t)
        .map(x => x.h)
        .join('<br>'),
      rong: !ch.length,
    };
  };
  const chuKy = goc => {
    const khoi = new Set();
    goc.querySelectorAll('i,span').forEach(i => {
      if (!/^\((ký|chữ ký)/i.test(chu(i))) return;
      let o = i.parentElement;
      while (
        o &&
        o !== goc &&
        !(o.nodeName === 'TD' || /flex/.test(o.parentElement.style.display) || o.parentElement.classList.contains('row40'))
      )
        o = o.parentElement;
      if (!o || o === goc) return;
      khoi.add(o.nodeName === 'TD' ? o.closest('table') : o.parentElement);
    });
    khoi.forEach(k => {
      const tbl = k.nodeName === 'TABLE';
      if ((tbl && (k.rows.length > 1 || k.querySelector('table'))) || k.closest('.ky40')) {
        k.classList.add('giu40');
        return;
      }
      const O = [...(tbl ? k.rows[0].cells : k.children)].map(docO).filter(x => x.khac || !(x.rong && !x.ten));
      if (!O.length) return;
      const co = O.some(x => x.ngay),
        t = document.createElement('table');
      t.className = 'ky40';
      const dong = (f, cls, dau) =>
        '<tr>' +
        O.map(x =>
          x.khac !== undefined
            ? dau
              ? '<td rowspan="' + (co ? 5 : 4) + '">' + x.khac + '</td>'
              : ''
            : '<td' + (cls ? ' class="' + cls + '"' : '') + '>' + f(x) + '</td>',
        ).join('') +
        '</tr>';
      t.innerHTML =
        (co ? dong(x => x.ngay || '', '', 1) : '') +
        dong(x => x.chuc.join('<br>'), '', !co) +
        dong(x => x.cach) +
        dong(() => '', 'kc40') +
        dong(x => (/<b>/.test(x.ten) ? x.ten : '<b>' + x.ten + '</b>'));
      k.replaceWith(t);
    });
  };

  /* ================= 3. CHUẨN BỊ MỘT TỜ GIẤY ================= */
  const coNgat = s => /(page-break-(after|before)|break-(after|before))\s*:\s*(always|page)/.test(s || '');
  /** tách bản in ghép thành từng tờ: mỗi tờ bắt đầu ở trang mới */
  const tach = html => {
    const g = document.createElement('div');
    g.innerHTML = html;
    g.querySelectorAll('style,script,button,.noprint').forEach(e => e.remove());
    const ra = [];
    let dang = null;
    const them = n => {
      if (!dang) {
        dang = document.createElement('div');
        ra.push(dang);
      }
      dang.append(n);
    };
    const di = el => {
      [...el.childNodes].forEach(n => {
        if (n.nodeType !== 1) {
          if (chu(n)) them(n);
          return;
        }
        const st = n.getAttribute('style'),
          con = [...n.children].some(c => coNgat(c.getAttribute('style'))) && n.nodeName === 'DIV';
        if (/page-break-before|break-before/.test(st || '') && coNgat(st)) dang = null;
        if (con) {
          dang = null;
          di(n);
          dang = null;
          return;
        }
        if (!chu(n)) return;
        them(n);
        if (/page-break-after|break-after/.test(st || '') && coNgat(st)) dang = null;
      });
    };
    di(g);
    return ra;
  };
  const loaiTo = t =>
    t.querySelector('.in-phieu')
      ? 'phieu'
      : t.querySelector('.in-vb') ||
          (/CỘNG H[ÒO]À? XÃ HỘI/.test(chu(t).slice(0, 400)) &&
            /^(QUYẾT ĐỊNH|HỢP ĐỒNG|BIÊN BẢN|GIẤY ỦY QUYỀN|QUY CHẾ)/m.test([...t.querySelectorAll('h2')].map(chu).join('\n')))
        ? 'vb'
        : 'so';
  /** số, ngày, mã chứng từ không được gãy dòng giữa chừng */
  const MA = /^[(\-–]?[\d.,%/:–\-]{2,}[)]?$|^[A-ZĐ]{1,5}\d{2}[-/]\d{1,5}[A-Z]?$/;
  const bangKe = t => /border[^;]*(1px|solid)/.test(t.innerHTML.slice(0, 1500));
  /* lớp CSS của màn hình đổi sang lớp riêng của bản in, để giao diện phần mềm không lọt vào giấy và ngược lại */
  const LOP = { r: 'r40', num: 'r40', c: 'c40', sub: 'dam40', tot: 'dam40', grp: 'dam40', ind: 'ind40', row: 'row40', 'rep-h': 'rep40' },
    GIU = /^(in-\w+|\w+40|k[12c])$/;
  /** chữ rời nằm cạnh bảng trong cùng một khung: gói thành đoạn riêng để cắt trang được */
  const goiChu = to => {
    const KH = /^(DIV|P|TABLE|H[1-6]|UL|OL)$/;
    [to, ...to.querySelectorAll('div')].forEach(d => {
      if (/flex|grid/.test(d.style.display) || ![...d.children].some(c => KH.test(c.nodeName))) return;
      let lo = [];
      const xa = () => {
        if (lo.some(n => (n.textContent || '').trim())) {
          const w = document.createElement('div');
          lo[0].before(w);
          w.append(...lo);
        } else lo.forEach(n => n.remove());
        lo = [];
      };
      [...d.childNodes].forEach(n => {
        if (KH.test(n.nodeName)) xa();
        else lo.push(n);
      });
      xa();
    });
  };
  const sua = to => {
    goiChu(to);
    to.querySelectorAll('[class]').forEach(e => {
      const c = [...e.classList]
        .map(x => (GIU.test(x) ? x : LOP[x]))
        .filter(Boolean)
        .join(' ');
      if (c) e.className = c;
      else e.removeAttribute('class');
    });
    chuKy(to);
    to.querySelectorAll('table').forEach(t => {
      if (t.closest('.ky40') || !bangKe(t)) return;
      t.classList.add('bk40');
      for (const r of t.rows) for (const c of r.cells) if (MA.test(chu(c)) && c.children.length < 2) c.style.whiteSpace = 'nowrap';
    });
    const bo = e => {
      e.style.padding = '0';
      e.style.margin = '0';
      e.style.background = 'none';
      e.style.border = '0';
      if (e.children.length === 1 && e.firstElementChild.nodeName === 'DIV') bo(e.firstElementChild);
    };
    [...to.children].filter(e => e.nodeName === 'DIV').forEach(bo);
  };

  /* ================= 4. CẮT TRANG ================= */
  const KHOI = /^(DIV|P|TABLE|H[1-6]|UL|OL|SECTION|DETAILS)$/;
  /** các mẩu không cắt nhỏ hơn được: { el, duong: khung bao ngoài, bang, loai: 'dong' | 'khoi' | 'ky', tr, du: vị trí } */
  const mau = goc => {
    const R = [];
    const di = (el, duong) => {
      [...el.children].forEach(c => {
        if (c.nodeName === 'BR') return;
        const flex = /flex|grid/.test(getComputedStyle(c).display);
        if (c.nodeName === 'TABLE') {
          if (c.classList.contains('ky40')) {
            R.push({ el: c, duong, loai: 'ky' });
            return;
          }
          if (!c.classList.contains('bk40') || c.rows.length < 3) {
            R.push({ el: c, duong, loai: 'khoi' });
            return;
          }
          const all = [...c.rows];
          let h = c.tHead ? c.tHead.rows.length : 0;
          if (!h) while (h < all.length - 1 && [...all[h].cells].every(x => x.nodeName === 'TH')) h++;
          const dau = all.slice(0, h),
            than = all.slice(h);
          let n = 0;
          const b = { el: c, dau };
          while (n < than.length) {
            let k = 1;
            for (let i = 0; i < k && n + i < than.length; i++) {
              for (const x of than[n + i].cells) k = Math.max(k, i + x.rowSpan);
              if (i === k - 1 && than[n + k] && than[n + k].classList.contains('noi40')) k++;
            }
            R.push({ el: than[n], tr: than.slice(n, n + k), duong, bang: b, loai: 'dong' });
            n += k;
          }
          return;
        }
        const con =
          [...c.childNodes].some(n => n.nodeType === 3 && n.nodeValue.trim()) ||
          ![...c.children].every(x => KHOI.test(x.nodeName)) ||
          !c.children.length;
        if (c.classList.contains('giu40') || (flex && /\((ký|chữ ký)/i.test(chu(c)))) {
          R.push({ el: c, duong, loai: 'ky' });
          return;
        }
        if (con || flex) {
          if (chu(c) || c.children.length) R.push({ el: c, duong, loai: 'khoi' });
          return;
        }
        di(c, duong.concat(c));
      });
    };
    di(goc, [goc]);
    return R;
  };
  /** bề rộng từng cột của bảng, lấy từ mép các ô đã dàn */
  const cot = b => {
    const t = b.el,
      x0 = t.getBoundingClientRect().left,
      m = new Set(),
      n = [...t.rows].reduce(
        (a, r) =>
          Math.max(
            a,
            [...r.cells].reduce((s, c) => s + c.colSpan, 0),
          ),
        0,
      );
    [...t.rows].slice(0, 60).forEach(r =>
      [...r.cells].forEach(c => {
        const q = c.getBoundingClientRect();
        m.add(Math.round((q.left - x0) * 2) / 2);
        m.add(Math.round((q.right - x0) * 2) / 2);
      }),
    );
    const L = [...m].sort((a, z) => a - z).filter((v, i, a) => !i || v - a[i - 1] > 1.2);
    return L.length - 1 === n ? L.slice(1).map((v, i) => v - L[i]) : null;
  };
  /** cắt đoạn văn dài tại dòng cuối còn vừa; trả về phần còn lại, null nếu không cắt được */
  const catDoan = (el, day) => {
    if (el.querySelector('table')) return null;
    const w = document.createTreeWalker(el, 4),
      r = document.createRange(),
      NN = [];
    while (w.nextNode()) NN.push(w.currentNode);
    const duoi = (n, i) => {
      r.setStart(n, i);
      r.setEnd(n, Math.min(n.length, i + 1));
      const q = r.getClientRects();
      return q.length ? q[q.length - 1].bottom : -1;
    };
    for (const n of NN) {
      if (!n.length || duoi(n, n.length - 1) <= day) continue;
      let a = 0,
        b = n.length - 1;
      while (a < b) {
        const g = (a + b) >> 1;
        if (duoi(n, g) <= day) a = g + 1;
        else b = g;
      }
      while (a > 0 && !/\s/.test(n.nodeValue[a - 1])) a--;
      r.setStart(el, 0);
      r.setEnd(n, a);
      if (r.toString().trim().length < 40) return null;
      const dau = r.extractContents(),
        sau = el.cloneNode(false);
      while (el.firstChild) sau.append(el.firstChild);
      el.append(dau);
      sau.style.marginTop = '0';
      sau.style.textIndent = '0';
      return chu(sau) ? sau : null;
    }
    return null;
  };
  const so = t => {
    const m = /-?[\d.]+(,\d+)?/.exec(t);
    return m ? +m[0].replace(/\./g, '').replace(',', '.') || 0 : 0;
  };
  /** dòng cộng chuyển trang của sổ: cột cộng mang lớp k1, k2 */
  const dongCong = (b, cg, ten) => {
    const n = [...b.mau.cells],
      i = n.findIndex(c => /\bk[12]\b/.test(c.className)),
      tr = document.createElement('tr');
    tr.className = 'ct40';
    const dau = n.slice(0, i).reduce((s, c) => s + c.colSpan, 0),
      o = document.createElement('td');
    o.colSpan = dau;
    o.setAttribute('style', n[0].getAttribute('style'));
    o.style.textAlign = 'left';
    o.style.fontWeight = '700';
    o.style.fontStyle = 'italic';
    o.style.whiteSpace = '';
    o.textContent = ten;
    tr.append(o);
    n.slice(i).forEach(c => {
      const k = (/\b(k[12])\b/.exec(c.className) || [])[1],
        q = document.createElement('td');
      q.setAttribute('style', c.getAttribute('style') || '');
      q.style.fontWeight = '700';
      q.style.fontStyle = 'italic';
      q.textContent = k ? KT.f(cg[k]) || '0' : /\bkc\b/.test(c.className) ? b.kc || '' : '';
      tr.append(q);
    });
    return tr;
  };

  /** cắt nội dung đã dàn ở bề rộng w thành các trang cao h (đơn vị px trước khi phóng) */
  const catTrang = (goc, w, h) => {
    const M = mau(goc),
      P = [],
      bangs = new Map();
    M.forEach(m => {
      if (m.bang && !bangs.has(m.bang.el)) {
        const b = m.bang,
          d = b.dau;
        bangs.set(b.el, b);
        b.cot = cot(b);
        b.cao = d.length ? d[d.length - 1].getBoundingClientRect().bottom - d[0].getBoundingClientRect().top : 0;
        b.mau = [...b.el.rows].find(r => [...r.cells].some(c => /\bk[12]\b/.test(c.className)));
        b.cong = !!b.mau && b.el.rows.length > 12;
        b.cg = { k1: 0, k2: 0 };
        b.dongCao = b.cong ? 20 : 0;
      }
    });
    /* đo trước rồi giấu bản gốc: rút từng dòng khỏi một bảng hàng nghìn dòng đang hiện thì mỗi lần trình duyệt phải dàn lại cả bảng */
    M.forEach(m => {
      const a = (m.tr ? m.tr[0] : m.el).getBoundingClientRect(),
        z = m.tr ? m.tr[m.tr.length - 1].getBoundingClientRect() : a;
      m.h = z.bottom - a.top;
    });
    const an = document.createElement('div');
    goc.replaceWith(an);
    an.style.display = 'none';
    an.append(goc);
    let tr = null,
      uoc = 0;
    const hopTrang = document.createElement('div');
    an.after(hopTrang);
    const mo = () => {
      if (tr) tr.o.style.display = 'none';
      uoc = 0;
      const o = document.createElement('div');
      o.style.width = w + 'px';
      o.style.contain = 'layout style';
      tr = { o, cay: [], n: 0, dong: 0, bang: null };
      P.push(tr);
      hopTrang.append(o);
    };
    /* khung bao ngoài của mẩu trên trang đang ghép */
    const noi = m => {
      let i = 0;
      while (i < m.duong.length && tr.cay[i] && tr.cay[i].goc === m.duong[i]) i++;
      tr.cay.length = i;
      let cha = i ? tr.cay[i - 1].o : tr.o;
      for (; i < m.duong.length; i++) {
        const c = m.duong[i].cloneNode(false);
        if (m.duong[i].dataset.da40) c.style.marginTop = '0';
        m.duong[i].dataset.da40 = '1';
        cha.append(c);
        cha = c;
        tr.cay.push({ goc: m.duong[i], o: c });
      }
      if (!m.bang) {
        tr.bang = null;
        return cha;
      }
      if (tr.bang && tr.bang.b === m.bang) return tr.bang.than;
      const b = m.bang,
        t = b.el.cloneNode(false);
      if (b.cot) {
        t.style.tableLayout = 'fixed';
        t.style.width = b.cot.reduce((a, x) => a + x, 0) + 'px';
        const g = document.createElement('colgroup');
        b.cot.forEach(x => {
          const c = document.createElement('col');
          c.style.width = x + 'px';
          g.append(c);
        });
        t.append(g);
      }
      const hd = document.createElement('thead');
      b.dau.forEach(r => hd.append(r.cloneNode(true)));
      if (hd.rows.length) t.append(hd);
      const than = document.createElement('tbody');
      t.append(than);
      if (b.da) {
        t.style.marginTop = '0';
        if (b.cong) than.append(dongCong(b, b.cg, 'Số trang trước chuyển sang'));
      }
      b.da = true;
      cha.append(t);
      tr.bang = { b, than };
      return than;
    };
    const cao = () => tr.o.getBoundingClientRect().height,
      datMau = m => {
        const cha = noi(m);
        m.nut = m.tr ? m.tr : [m.el];
        m.nut.forEach(x => cha.append(x));
        tr.n++;
        if (m.tr && m.bang.cong)
          m.tr.forEach(r =>
            [...r.cells].forEach(c => {
              const k = /\b(k[12])\b/.exec(c.className);
              if (k && !r.classList.contains('tong40')) m.bang.cg[k[1]] += so(chu(c));
            }),
          );
      },
      boMau = m => {
        if (m.tr && m.bang.cong)
          m.tr.forEach(r =>
            [...r.cells].forEach(c => {
              const k = /\b(k[12])\b/.exec(c.className);
              if (k && !r.classList.contains('tong40')) m.bang.cg[k[1]] -= so(chu(c));
            }),
          );
        m.nut.forEach(x => x.remove());
        tr.n--;
      };
    const chot = () => {
      const b = tr.bang && tr.bang.b;
      if (!b || !b.cong || b.conDong <= 0) return;
      const d = [...tr.bang.than.querySelectorAll('.kc')].pop();
      if (d) b.kc = chu(d);
      tr.bang.than.append(dongCong(b, b.cg, 'Cộng chuyển sang trang sau'));
    };
    M.forEach(m => {
      if (m.bang) m.bang.conDong = (m.bang.conDong || 0) + 1;
    });
    mo();
    const tay = [],
      Q = M.slice();
    while (Q.length) {
      const m = Q.shift();
      datMau(m);
      if (m.bang) m.bang.conDong--;
      uoc += m.h || 0;
      if (uoc < h * 0.6 && m.h) {
        tay.push(m);
        continue;
      }
      const du = m.bang && m.bang.cong && m.bang.conDong > 0 ? 21 : 0;
      if (cao() + du <= h + 0.6) {
        tay.push(m);
        continue;
      }
      if (tr.n === 1) {
        if (m.loai === 'khoi' && m.el.nodeName !== 'TABLE') {
          const r = catDoan(m.el, tr.o.getBoundingClientRect().top + h);
          if (r) {
            Q.unshift({ el: r, duong: m.duong, loai: 'khoi' });
            tay.push(m);
          }
        }
        if (Q.length) {
          chot();
          mo();
          tay.length = 0;
        }
        continue;
      }
      /* đoạn văn dài: phần đầu ở lại trang này */
      if (m.loai === 'khoi' && /^(P|DIV)$/.test(m.el.nodeName) && m.el.getBoundingClientRect().height > 60) {
        const r = catDoan(m.el, tr.o.getBoundingClientRect().top + h - 2);
        if (r) {
          chot();
          mo();
          tay.length = 0;
          Q.unshift({ el: r, duong: m.duong, loai: 'khoi' });
          continue;
        }
      }
      boMau(m);
      if (m.bang) m.bang.conDong++;
      const keo = [m];
      /* chữ ký không đứng một mình: kéo theo phần cuối nội dung. Tiêu đề không nằm lẻ ở đáy trang */
      const lay = () => {
        const x = tay.pop();
        boMau(x);
        if (x.bang) x.bang.conDong++;
        keo.unshift(x);
      };
      if (m.loai === 'ky' || (m.loai === 'khoi' && Q.length && Q[0].loai === 'ky')) {
        let k = 0;
        while (tay.length > 1 && k < 4 && !(k && tay[tay.length - 1].loai === 'dong' && keo.filter(x => x.loai === 'dong').length > 1)) {
          lay();
          k++;
          if (keo[0].loai === 'khoi' && k > 1 && tay[tay.length - 1].loai !== 'dong') break;
        }
      }
      /* tiêu đề ngắn ngay trên bảng hoặc đoạn thì sang trang cùng nhau */
      const deTren = x =>
        /^H[1-6]$/.test(x.el.nodeName) || (keo[0].bang && !keo[0].bang.than0 && x.loai === 'khoi' && chu(x.el).length < 130);
      if (keo[0].bang && tay.some(x => x.bang === keo[0].bang)) keo[0].bang.than0 = 1;
      while (tay.length > 1 && deTren(tay[tay.length - 1])) lay();
      [...tr.o.querySelectorAll('table')].forEach(t => {
        if (t.tBodies[0] && !t.tBodies[0].rows.length && t.querySelector('colgroup')) t.remove();
      });
      chot();
      mo();
      tay.length = 0;
      Q.unshift(...keo);
    }
    return P.filter(p => p.n > 0 || chu(p.o)).map(p => {
      p.o.style.display = '';
      p.o.style.contain = '';
      return p.o;
    });
  };

  /* ================= 5. TỪNG TỜ → CÁC TRANG ================= */
  const khung = (kho, le, s, noi) => {
    const [W, H] = KHO[kho],
      t = document.createElement('div');
    t.className = 'to40 k-' + kho;
    t.style.cssText = 'width:' + W + 'mm;height:' + H + 'mm';
    const n = document.createElement('div');
    n.className = 'nd40';
    n.style.cssText =
      'left:' +
      le[3] +
      'mm;top:' +
      le[0] +
      'mm;width:' +
      ((W - le[1] - le[3]) * MM) / s +
      'px;--ky:' +
      (le[4] || 70) +
      'px;transform:scale(' +
      s +
      ')';
    n.append(noi);
    t.append(n);
    return t;
  };
  const thu = (to, h, kho, le, s, cat) => {
    const [W, H] = KHO[kho],
      w = ((W - le[1] - le[3]) * MM) / s,
      cao = ((H - le[0] - le[2]) * MM) / s,
      g = document.createElement('div');
    g.className = 'to40 k-' + kho;
    g.style.cssText = 'overflow:visible;width:' + w + 'px;--ky:' + (le[4] || 70) + 'px';
    const b = to.cloneNode(true);
    g.append(b);
    h.append(g);
    const r = {
      w,
      cao,
      tran: b.scrollWidth > w + 1.5 || [...b.querySelectorAll('table.bk40')].some(t => t.getBoundingClientRect().width > w + 1.5),
      that: b.getBoundingClientRect().height,
      chat: 0,
    };
    if (!cat) {
      b.querySelectorAll('table.bk40').forEach(t => {
        [...t.rows].slice(0, 40).forEach(x => {
          if (x.cells.length > 5)
            [...x.cells].forEach(c => {
              const n = chu(c).length;
              if (n > 18 && c.colSpan === 1 && c.getBoundingClientRect().width < Math.min(150, n * 3.2)) r.chat++;
            });
        });
      });
      g.remove();
      return r;
    }
    r.P = catTrang(b, w, cao);
    r.P.forEach(o => o.remove());
    g.remove();
    return r;
  };
  /** dàn một tờ. o: { phieu: 'a4' | 'a5n' | 'a5' | 'a5x2', kho: 'a4' | 'a4n' ép khổ cho sổ } */
  /* bản rút gọn để thử khổ giấy, cỡ chữ: bảng dài chỉ giữ 150 dòng đầu và 3 dòng cuối */
  const rutGon = to => {
    if (to.querySelectorAll('tr').length < 400) return to;
    const b = to.cloneNode(true);
    b.querySelectorAll('table.bk40').forEach(t => {
      [...t.rows].slice(150, -3).forEach(r => r.remove());
    });
    return b;
  };
  const danTo = (to, h, o) => {
    const goc = o.phieu === 'a5x2' ? to.cloneNode(true) : null; // các bước dưới sửa thẳng lên to
    const loai = loaiTo(to),
      cuoi = [...to.querySelectorAll('.cuoi40,.nhac40')]
        .filter(x => {
          if (x.classList.contains('nhac40')) {
            x.remove();
            return false;
          }
          return true;
        })
        .map(x => {
          x.remove();
          return x.textContent.trim();
        })
        .filter(Boolean)[0];
    sua(to);
    const nhe = rutGon(to);
    let kho = 'a4',
      le,
      s = 1;
    if (loai === 'phieu') {
      /* A5 ngang không vừa một trang mà A5 đứng vừa (hoặc ngược lại) thì xoay giấy */
      const K = { a5n: ['a5n', 'a5'], a5x2: ['a5n'], a5: ['a5', 'a5n'] }[o.phieu] || ['a4'],
        a4 = K[0] === 'a4',
        L = a4 ? [1.14, 1.06, 1, 0.94, 0.9, 0.86] : [1.04, 0.98, 0.92, 0.87, 0.82, 0.78, 0.74, 0.7];
      le = (a4 ? LE.phieu : LE.a5).slice();
      if (cuoi && !a4) le[2] += 4;
      const vua = k =>
        L.find(x => {
          const r = thu(to, h, k, le, x);
          return !r.tran && r.that <= r.cao;
        });
      kho = K.find(vua);
      if (!kho && !a4) {
        if (o.phieu !== 'a5x2') to.querySelectorAll('.phu40').forEach(x => x.remove());
        le[4] = 34;
        kho = K.find(vua);
        if (!kho) le[4] = 46;
      }
      if (!kho && o.phieu === 'a5x2') return danTo(goc, h, Object.assign({}, o, { phieu: 'a4' })); // dài hơn nửa tờ thì để trọn một trang A4
      kho = kho || K[0];
      s = vua(kho) || (a4 ? 1.06 : 0.88);
      if (!a4) {
        const r = thu(to, h, kho, le, s);
        le[4] += Math.min(26, Math.max(0, r.cao - r.that - 2));
      } // còn chỗ thì nới phần ký, đóng dấu
    } else if (loai === 'vb') {
      le = LE.vb;
      s = 17.3 / 14;
      const r = thu(to, h, kho, le, s);
      if (r.tran || r.chat > 3) {
        s = 1.06;
        const q = thu(to, h, kho, le, s);
        if (q.tran) {
          kho = 'a4n';
          le = LE.ngang;
        }
      }
    } else {
      le = LE.so;
      const r = thu(nhe, h, 'a4', le, 1);
      if (o.kho === 'a4n' || (o.kho !== 'a4' && (r.tran || r.chat > 5))) {
        kho = 'a4n';
        le = LE.ngang;
      }
    }
    if (to.querySelector('.bk40'))
      for (let i = 0; i < 9; i++) {
        const r = thu(nhe, h, kho, le, s);
        if (!r.tran) break;
        s *= 0.93;
      }
    let c = thu(to, h, kho, le, s, true);
    /* trang cuối chỉ có vài dòng và chữ ký: thu chữ lại tối đa 7% nếu nhờ vậy bớt được một trang */
    if (c.P.length > 1 && c.P.length < 7 && loai !== 'vb') {
      const cuoi = [...c.P[c.P.length - 1].querySelectorAll('tr')].length;
      if (cuoi < 14)
        for (const x of [0.965, 0.93]) {
          const q = thu(to, h, kho, le, s * x, true);
          if (q.P.length < c.P.length) {
            c = q;
            s *= x;
            break;
          }
        }
    }
    const T = c.P.map(n => khung(kho, le, s, n)),
      n = T.length,
      dem = String(n).padStart(2, '0');
    if (cuoi) {
      const c = document.createElement('div');
      c.className = 'chan40 cuoi40';
      c.style.cssText = 'left:' + le[3] + 'mm;right:' + le[1] + 'mm;bottom:' + (kho[1] === '5' ? 3 : 9) + 'mm';
      c.textContent = cuoi;
      T[0].append(c);
    }
    T.forEach((t, i) => {
      t.dataset.loai = loai;
      if (loai === 'vb') {
        if (i) t.insertAdjacentHTML('beforeend', '<div class="so40" style="top:9mm">' + (i + 1) + '</div>');
      } else if (n > 1 || (loai === 'so' && /Mẫu số S|Sổ này có/.test(t.textContent)))
        t.insertAdjacentHTML(
          'beforeend',
          '<div class="chan40" style="right:' +
            le[1] +
            'mm;bottom:' +
            (kho[1] === '5' ? 3 : 6) +
            'mm">Trang ' +
            (i + 1) +
            '/' +
            n +
            '</div>',
        );
      const w = document.createTreeWalker(t, 4);
      while (w.nextNode()) {
        const x = w.currentNode;
        if (/Sổ này có/.test(x.nodeValue))
          x.nodeValue = x.nodeValue.replace(
            /Sổ này có \S+ trang, đánh số từ trang 01 đến trang (\.\.\.|\d+)/,
            'Sổ này có ' + dem + ' trang, đánh số từ trang 01 đến trang ' + dem,
          );
      }
    });
    return T;
  };
  /** hai phiếu A5 nằm ngang trên một tờ A4 đứng, có đường cắt */
  const ghepDoi = T => {
    const R = [],
      P = T.filter(t => t.classList.contains('k-a5n'));
    if (T.length === 1 && P.length)
      T = [T[0], T[0].cloneNode(true)].map((t, i) => {
        // một phiếu thì in hai liên, ghi rõ liên nào giao, liên nào lưu
        t.insertAdjacentHTML('beforeend', '<div class="lien40">Liên ' + (i ? '2: công ty lưu' : '1: giao người nhận') + '</div>');
        return t;
      });
    let c = null;
    T.forEach(t => {
      if (!t.classList.contains('k-a5n')) {
        c = null;
        R.push(t);
        return;
      }
      if (!c) {
        c = document.createElement('div');
        c.className = 'to40 k-a4';
        c.dataset.loai = 'phieu';
        c.style.cssText = 'width:210mm;height:297mm';
        R.push(c);
        t.style.cssText += ';position:absolute;left:0;top:0';
        c.append(t);
        c.insertAdjacentHTML('beforeend', '<div class="cat40" style="top:148.5mm"></div>');
      } else {
        t.style.cssText += ';position:absolute;left:0;top:149mm';
        c.append(t);
        c = null;
      }
    });
    return R;
  };
  /** HTML của mẫu → mảng trang đã dàn */
  D.trang = (html, o) => {
    o = Object.assign({ phieu: ((KT.S || {}).company || {}).khoPhieu || 'a4' }, o);
    const h = hop();
    try {
      const T = tach(html).flatMap(t => danTo(t, h, o));
      return o.phieu === 'a5x2' ? ghepDoi(T) : T;
    } finally {
      h.innerHTML = '';
    }
  };
  /** bản in có phiếu nhỏ không, để hiện chọn A5 */
  D.coPhieu = html => /class="[^"]*\bin-phieu\b/.test(html);
  /** trang HTML độc lập để in hoặc tải về. Mỗi trang đúng một tờ giấy, trình duyệt không tự thêm lề */
  D.tai = (T, ten, nut) => {
    const K = [...new Set(T.map(t => (/k-(\w+)/.exec(t.className) || [])[1]))],
      mot = K.length === 1,
      kt = k => KHO[k][0] + 'mm ' + KHO[k][1] + 'mm';
    return (
      '<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>' +
      KT.esc(ten || 'Bản in') +
      '</title><style>' +
      D.CSS +
      (mot
        ? '@page{size:' + kt(K[0]) + ';margin:0}'
        : K.map(k => '@page ' + k + '{size:' + kt(k) + ';margin:0}.k-' + k + '{page:' + k + '}').join('') + '@page{margin:0}') +
      'html{-webkit-print-color-adjust:exact;print-color-adjust:exact}body{margin:0}body>.to40{break-after:page;break-inside:avoid}body>.to40:last-of-type{break-after:auto}@media screen{body{background:#8a8f98;padding:16px 0}body>.to40{margin:0 auto 16px;box-shadow:0 2px 10px rgba(0,0,0,.35)}.thanh{position:sticky;top:8px;z-index:9;text-align:center;margin-bottom:12px}.thanh button{font:600 15px Arial,sans-serif;padding:9px 18px;border:0;border-radius:8px;background:#22409a;color:#fff;cursor:pointer}}@media print{.thanh{display:none}}</style><body>' +
      (nut ? '<div class="thanh"><button onclick="print()">In hoặc lưu PDF</button></div>' : '') +
      T.map(t => t.outerHTML).join('') +
      '</body></html>'
    );
  };
})(window);
