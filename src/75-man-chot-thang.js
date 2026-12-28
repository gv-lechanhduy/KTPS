// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== MÀN CHỐT THÁNG: một việc, sáu bước · tên dùng riêng có đuôi 34 =====
   Người dùng cần: chốt xong tháng này mà không thiếu, không sai, không sót thuế phí. Mỗi bước nói còn gì phải làm và có nút làm ngay. */
(function (G) {
  'use strict';
  const KT = G.KT,
    UI = KT.ui,
    D = KT.d,
    E = KT.esc,
    S = () => KT.S,
    f = KT.f,
    num = KT.num;
  const thangNay = () => UI.P().to.slice(0, 7),
    mm = m => m.slice(5) + '/' + m.slice(0, 4),
    pill = (t, c) => '<span class="pill ' + (c || '') + '">' + E(t) + '</span>',
    nut = (t, a, cls) => '<button class="btn sm' + (cls ? ' ' + cls : '') + '" ' + a + '>' + E(t) + '</button>';
  const da = k => 'data-a="' + k + '"',
    F = n => f(n) || '0';

  /* ---- lỗi và thiếu của một tháng, gom theo mã ---- */
  const TU_LO = /^(T0[3-6]|K03|R0[89]|C01)$/; // bước 4 tự ghi hoặc màn khóa sổ tự báo
  const thangCua = i => {
    if (i.kcm) return i.kcm;
    const d = D.parse(i.date);
    if (d) return d.slice(0, 7);
    const m = /(?:tháng |Tháng )(\d{1,2})\/(\d{4})/.exec(i.msg || '');
    return m ? m[2] + '-' + m[1].padStart(2, '0') : '';
  };
  const loiThang = ym => {
    const rv = S().reviewed || {},
      L = KT.compute()
        .issues.concat(KT.audit())
        .filter(i => {
          if (TU_LO.test(i.code) || (i.sev !== 'err' && rv[UI.rvKey(i)])) return false;
          const t = thangCua(i);
          return t ? t === ym : i.sev === 'err';
        });
    const gom = ds => {
      const m = new Map();
      ds.forEach(i => {
        const k = i.code + i.sev;
        (m.get(k) || m.set(k, { k, code: i.code, sev: i.sev, ds: [] }).get(k)).ds.push(i);
      });
      return [...m.values()].sort(
        (a, b) => ({ err: 0, warn: 1, info: 2 })[a.sev] - { err: 0, warn: 1, info: 2 }[b.sev] || b.ds.length - a.ds.length,
      );
    };
    const thieu = i => i.group === 'Thiếu bút toán' || /^(T\d|W35|D35)/.test(i.code);
    return { thieu: gom(L.filter(thieu)), sai: gom(L.filter(i => !thieu(i))) };
  };
  /** đề xuất sửa được ngay một lần cho nhiều dòng: chỉ đổi tài khoản, gán đối tượng, và đã điền đủ mọi ô.
    Đề xuất phải chọn cách xử lý hoặc nhập số tiền, số tháng, số hóa đơn thì hiện ô để người dùng xem từng dòng */
  const deXuat = i => {
    const p = KT.fix.propose(i);
    if (!p || !p.apply || !(/^D\|/.test(p.key) || (p.fields || []).every(x => x.list === 'fx-acc'))) return null;
    const v = (UI.fx && UI.fx.vals[p.key]) || {};
    return (p.fields || []).every(x =>
      String((v[x.k] !== undefined ? v[x.k] : x.value) == null ? '' : v[x.k] !== undefined ? v[x.k] : x.value).trim(),
    )
      ? p
      : null;
  };
  const nang = g => g.reduce((n, x) => n + (x.sev === 'info' ? 0 : x.ds.length), 0);
  const nhom = (g, tab) => {
    const mo = UI.sub.nh34 === tab + g.k,
      dau = g.ds[0],
      px = g.ds.map(deXuat).filter(Boolean),
      con = g.ds.length - 1;
    const o = i => (px.length ? '' : KT.fix.html(i)),
      dong = i =>
        '<li>' +
        E(i.msg) +
        (i.ct ? ' <span class="faint small">' + E(i.ct) + '</span>' : '') +
        (i.id ? ' <button class="lk" data-a="chkgo" data-id="' + E(i.id) + '" data-ct="' + E(i.ct || '') + '">Mở dòng</button>' : '') +
        UI.vet(i) +
        o(i) +
        '</li>';
    return (
      '<div class="l34">' +
      pill(g.sev === 'err' ? 'Lỗi' : g.sev === 'warn' ? 'Cần xem' : 'Gợi ý', g.sev === 'err' ? 'bad' : g.sev === 'warn' ? 'warn' : 'info') +
      '<div><b>' +
      E(dau.msg) +
      '</b>' +
      (dau.fix ? '<p>' + E(dau.fix) + '</p>' : '') +
      UI.vet(dau) +
      (px[0] ? '<p class="ok34">Đề xuất: ' + E(px[0].desc) + '</p>' : o(dau)) +
      (con
        ? '<button class="lk" data-a="c34nh" data-k="' +
          E(tab + g.k) +
          '">' +
          (mo ? 'Thu gọn' : 'Còn ' + con + ' chỗ cùng loại') +
          '</button>' +
          (mo
            ? '<ul>' +
              g.ds.slice(1, 31).map(dong).join('') +
              (con > 30 ? '<li class="muted">và ' + (con - 30) + ' chỗ nữa, xem ở Kiểm tra dữ liệu</li>' : '') +
              '</ul>'
            : '')
        : '') +
      '</div><div class="n34">' +
      (px.length
        ? nut(
            px.length > 1 ? 'Sửa ' + px.length + ' chỗ' : 'Sửa theo đề xuất',
            da('c34sua') + ' data-c="' + g.code + '" data-s="' + g.sev + '"',
            'pri',
          )
        : '') +
      (dau.id
        ? nut('Mở dòng', da('chkgo') + ' data-id="' + E(dau.id) + '" data-ct="' + E(dau.ct || '') + '"')
        : dau.go
          ? nut('Mở màn hình', da('go') + ' data-id="' + E(dau.go) + '"')
          : '') +
      (g.sev === 'err' ? '' : nut('Đã xem, đúng rồi', da('c34dung') + ' data-c="' + g.code + '" data-s="' + g.sev + '"')) +
      '</div></div>'
    );
  };

  /* ---- sáu bước ---- */
  /* chạy thử trước vì việc đó làm mới mọi bộ nhớ đệm */
  const tinhBuoc = ym => {
    const a = D.bom(ym),
      b = D.eom(ym),
      th = KT.thuChot(ym),
      L = loiThang(ym),
      nv = KT.nghiaVu(ym),
      dh = KT.dauHieu(ym),
      lk = S().lockedUntil || '',
      khoa = lk >= b;
    nv.rows.forEach(r => {
      const s = th.nv.rows.find(x => x.k === r.k);
      if (r.tt !== 'du' && s && s.tt === 'du') r.tt = 'tu';
      if (s) r.con = s.con;
    });
    th.nv.rows.forEach(s => {
      if (!nv.rows.some(r => r.k === s.k)) nv.rows.push(Object.assign({}, s, { so: 0, tt: 'tu' }));
    });
    const lech = nv.rows.filter(r => r.tt === 'thieu' || r.tt === 'thua'),
      g = KT.gt.tom(a, b),
      tu = KT.rep.dangKy(a, b).rows.filter(x => x.auto && x.kem),
      thieuG = g.ds.reduce((s, x) => s + x.thieu.length, 0),
      thieuTu = tu.reduce((s, x) => s + x.kem.filter(k => k.r && !k.ok).length, 0),
      n1 = nang(L.thieu),
      n2 = nang(L.sai),
      e = (n, t) => (n ? n + ' ' + t : '');
    const chot = (S().closes || {})['M:' + ym];
    return {
      ym,
      b,
      L,
      th,
      nv,
      dh,
      lech,
      g,
      tu,
      khoa,
      chot,
      B: [
        { k: 'thieu', t: 'Bút toán còn thiếu', xong: !n1, tt: e(n1, 'chỗ thiếu') || 'Không thấy thiếu' },
        { k: 'sai', t: 'Bút toán ghi sai', xong: !n2, tt: e(n2, 'chỗ cần sửa') || 'Không thấy sai' },
        {
          k: 'thue',
          t: 'Thuế, phí phải nộp',
          xong: !lech.length && !dh.length,
          tt:
            [e(lech.length, 'khoản lệch'), e(dh.length, 'khoản cần bạn xác nhận')].filter(Boolean).join(', ') ||
            (nv.rows.some(r => r.tt === 'tu') ? 'Sẽ tự trích ở bước 4' : 'Khớp sổ'),
        },
        {
          k: 'but',
          t: 'Lương, khấu hao, trích thuế, kết chuyển',
          xong: !th.but.length,
          tt: e(th.but.length, 'bút toán chờ ghi') || 'Đã ghi đủ',
        },
        {
          k: 'giay',
          t: 'Giấy tờ kèm theo',
          xong: !(thieuG + thieuTu),
          tt: e(thieuG + thieuTu, 'giấy còn thiếu') || 'Đủ',
          nhe: 1,
          thieuG,
          thieuTu,
        },
        { k: 'khoa', t: 'Chốt và khóa sổ', xong: khoa, tt: khoa ? 'Đã khóa đến ' + D.fmt(lk) : chot ? 'Đã chốt, chưa khóa' : 'Chưa khóa' },
      ],
    };
  };

  let nhoB = {};
  KT.buocChot = ym => {
    if (nhoB.v !== KT.version || nhoB.ym !== ym || nhoB.S !== S()) {
      const r = tinhBuoc(ym);
      nhoB = { v: KT.version, ym, S: S(), r };
    }
    return nhoB.r;
  };

  const THAN = {
    thieu: x =>
      x.L.thieu.length ? x.L.thieu.map(g => nhom(g, 't')).join('') : '<p class="muted">Không thấy bút toán nào thiếu trong tháng này.</p>',
    sai: x =>
      x.L.sai.length ? x.L.sai.map(g => nhom(g, 's')).join('') : '<p class="muted">Không thấy bút toán nào ghi sai trong tháng này.</p>',
    thue: x => {
      const TT = {
        du: ['Khớp', 'ok'],
        ro: ['Đã ghi sổ', ''],
        tu: ['Tự trích ở bước 4', 'info'],
        thieu: ['Sổ ghi thiếu', 'bad'],
        thua: ['Sổ ghi thừa', 'warn'],
      };
      if (x.nv.hkd)
        return '<p>Hộ kinh doanh tính thuế theo doanh thu ở màn riêng.</p>' + nut('Mở thuế hộ kinh doanh', da('go') + ' data-id="thuehk"');
      const bang = x.nv.rows.length
        ? '<div class="tw"><table class="t t34"><thead><tr><th>Khoản</th><th class="r">Phải tính</th><th class="r">Sổ đã ghi</th><th class="r">Còn phải nộp hết tháng</th><th>Hạn nộp</th><th>Tình trạng</th></tr></thead><tbody>' +
          x.nv.rows
            .map(
              r =>
                '<tr><td><button class="lk" data-a="go" data-id="' +
                r.go +
                '">' +
                E(r.t) +
                '</button><div class="muted small">' +
                E(r.ky) +
                ' · TK ' +
                E(r.tk) +
                (r.vi ? '<br>' + E(r.vi) : '') +
                '</div></td><td class="r">' +
                (r.tinh == null ? '' : F(r.tinh)) +
                '</td><td class="r">' +
                F(r.so) +
                '</td><td class="r' +
                (r.con < -1 ? ' neg' : '') +
                '">' +
                (r.con < -1 ? 'Nộp thừa ' + F(-r.con) : F(r.con)) +
                '</td><td class="nw">' +
                D.fmt(r.han) +
                '</td><td>' +
                pill(TT[r.tt][0], TT[r.tt][1]) +
                (/thi|thua/.test(r.tt) ? '<div class="small">Lệch ' + F(Math.abs(r.lech)) + '</div>' : '') +
                '</td></tr>',
            )
            .join('') +
          '</tbody></table></div>'
        : '<p class="muted">Tháng này chưa phát sinh khoản nào tính được từ sổ và bảng lương.</p>';
      const lech = x.lech.length
        ? '<p class="small">Sổ ghi khác số tính được: xem lại dòng nhập tay của khoản đó, hoặc sửa bảng lương, hóa đơn cho đúng thực tế. ' +
          nut('Xem bút toán', da('go') + ' data-id="tudong"') +
          '</p>'
        : '';
      const nghi = x.dh.length
        ? '<h3>Có thể thiếu, cần bạn xác nhận</h3>' +
          x.dh
            .map(
              (d, i) =>
                '<div class="l34">' +
                pill('Xác nhận', 'warn') +
                '<div><b>' +
                E(d.t) +
                (d.st ? ': ' + F(d.st) : '') +
                '</b><p>' +
                E(d.vi) +
                '</p>' +
                (d.ghiChu ? '<p class="muted small">' + E(d.ghiChu) + '</p>' : '') +
                (d.han ? '<p class="small">Hạn nộp ' + D.fmt(d.han) + '</p>' : '') +
                '</div><div class="n34">' +
                (d.lines
                  ? nut('Có, ghi sổ', da('c34ghi') + ' data-n="' + i + '"', 'pri')
                  : nut(d.nut || 'Mở màn hình', da('go') + ' data-id="' + d.go + '"', 'pri')) +
                nut('Không phát sinh', da('c34bo') + ' data-k="' + E(d.k) + '"') +
                '</div></div>',
            )
            .join('')
        : '';
      const c = KT.chamNop34(),
        tc = c.reduce((s, q) => s + q.tien, 0),
        cham =
          tc >= 1000
            ? '<div class="notice warn small"><b>Đang quá hạn nộp ' +
              c.length +
              ' khoản</b>, tiền chậm nộp ước đến hôm nay ' +
              F(tc) +
              ' (0,03% một ngày): ' +
              c
                .slice(0, 3)
                .map(q => E(q.t) + ' ' + F(q.no) + ', trễ ' + q.ngay + ' ngày')
                .join('; ') +
              (c.length > 3 ? '…' : '') +
              '. Đã nộp rồi thì ghi chứng từ nộp tiền. Khi có thông báo của cơ quan thuế, ghi Nợ 811 / Có 3339, khoản này không được trừ khi tính thuế TNDN. ' +
              nut('Ghi tiền nộp thuế', da('vm') + ' data-m="t:nop_thue" data-v="ghi"') +
              '</div>'
            : '';
      const bo = Object.keys((S().soql || {}).bo34 || {}).length;
      return (
        bang +
        lech +
        (x.nv.chua.length ? '<p class="muted small">Chưa đến kỳ: ' + x.nv.chua.map(E).join('. ') + '.</p>' : '') +
        nghi +
        cham +
        (bo
          ? '<p class="small muted">Đã xác nhận không phát sinh ' + bo + ' khoản. <button class="lk" data-a="c34lai">Hỏi lại</button></p>'
          : '')
      );
    },
    but: x => {
      const ky = KT.auto.kyKC(x.ym),
        h =
          ky.to > D.eom(x.ym)
            ? '<p class="notice small">Kết chuyển 911 của ' +
              ky.ten +
              ' ghi một lần vào ' +
              D.fmt(ky.to) +
              '. Tháng ' +
              mm(x.ym) +
              ' chỉ cần ghi lương, khấu hao, thuế.</p>'
            : '';
      return (
        h +
        (x.th.but.length
          ? '<p class="small">Bấm ghi thì phần mềm ghi các bút toán dưới đây, tính từ số liệu đang có. Sửa sổ sau đó thì chúng tự tính lại.</p><div class="tw cao34"><table class="t"><thead><tr><th>Ngày</th><th>Nội dung</th><th>Nợ</th><th>Có</th><th class="r">Số tiền</th></tr></thead><tbody>' +
            x.th.but
              .map(
                g =>
                  '<tr class="nh34"><td colspan="4"><b>' +
                  E(g.lab.charAt(0).toUpperCase() + g.lab.slice(1)) +
                  '</b></td><td class="r"><b>' +
                  F(g.lines.reduce((s, l) => s + num(l.st), 0)) +
                  '</b></td></tr>' +
                  g.lines
                    .slice(0, 12)
                    .map(
                      l =>
                        '<tr><td class="nw">' +
                        D.fmt(D.parse(l.ng)) +
                        '</td><td>' +
                        E(l.dg) +
                        '</td><td>' +
                        E(l.no) +
                        '</td><td>' +
                        E(l.co) +
                        '</td><td class="r nw">' +
                        F(num(l.st)) +
                        '</td></tr>',
                    )
                    .join('') +
                  (g.lines.length > 12
                    ? '<tr><td></td><td colspan="4" class="muted">và ' + (g.lines.length - 12) + ' dòng nữa</td></tr>'
                    : ''),
              )
              .join('') +
            '</tbody></table></div><div class="row">' +
            '<button class="btn pri" data-a="c34but">Ghi ' +
            x.th.but.length +
            ' bút toán</button>' +
            nut('Làm từng bút toán', da('go') + ' data-id="tudong"') +
            '</div>'
          : '<p class="muted">Lương, khấu hao, phân bổ, giá thành, thuế' +
            (h ? '' : ' và kết chuyển') +
            ' đến hết tháng ' +
            mm(x.ym) +
            ' đã ghi đủ.</p>' +
            nut('Xem lại từng bút toán', da('go') + ' data-id="tudong"')) +
        UI.chonKC()
      );
    },
    giay: x => {
      const m = new Map();
      x.g.ds.forEach(r => r.thieu.forEach(k => m.set(k.t, (m.get(k.t) || 0) + 1)));
      const L = [...m].sort((p, q) => q[1] - p[1]);
      return (
        (L.length
          ? '<h3>Của chứng từ trong tháng</h3><ul class="g34">' +
            L.slice(0, 8)
              .map(([t, n]) => {
                const w = KT.nguon(t);
                return '<li>' + KT.nvPill(t) + E(t) + ' <b>' + n + '</b> <span class="muted small">' + E(w.noi) + '</span></li>';
              })
              .join('') +
            (L.length > 8 ? '<li class="muted">và ' + (L.length - 8) + ' loại nữa</li>' : '') +
            '</ul>' +
            nut('Làm giấy tờ còn thiếu', da('c34giay'), 'pri')
          : '<p class="muted">Chứng từ trong tháng đã đủ giấy bắt buộc.</p>') +
        (x.tu.length
          ? '<h3>Của bút toán phần mềm tự lập</h3>' +
            x.tu
              .map(
                r =>
                  '<div class="v34"><b>' +
                  E(r.key) +
                  '</b> <span class="muted small">' +
                  E(r.dg) +
                  '</span>' +
                  r.kem
                    .map(k => UI.giay30(k, { d: r.id, ok: k.ok, chk: 'data-c="c34kem" data-d="' + E(r.id) + '" data-t="' + E(k.t) + '"' }))
                    .join('') +
                  '</div>',
              )
              .join('') +
            UI.chan30()
          : '')
      );
    },
    khoa: x => {
      const sau = coSo().find(m => !daKhoa(m)),
        con = x.B.filter(b => !b.xong && b.k !== 'khoa');
      return (
        (x.khoa
          ? '<p>Sổ đã khóa đến ' + D.fmt(S().lockedUntil) + '. Muốn sửa thì mở khóa ở Công ty và hệ thống.</p>'
          : con.length
            ? '<div class="notice warn small">Còn việc chưa xong: ' +
              con.map(b => E(b.t.toLowerCase()) + ' (' + E(b.tt.toLowerCase()) + ')').join('; ') +
              '. Vẫn chốt được, nhưng nên làm xong trước.</div>'
            : '<div class="notice ok small">Tháng này đã đủ điều kiện khóa.</div>') +
        '<div class="row"><button class="btn' +
        (x.khoa ? '' : ' pri') +
        '" data-a="cpgo" data-k="M:' +
        x.ym +
        '">' +
        (x.chot ? 'Chốt lại tháng ' : 'Chốt tháng ') +
        mm(x.ym) +
        '</button>' +
        (x.khoa && sau ? nut('Sang tháng ' + mm(sau), da('c34th') + ' data-m="' + sau + '"', 'pri') : '') +
        nut('Chốt quý, đóng sổ năm', da('go') + ' data-id="khoaso"') +
        '</div>'
      );
    },
  };

  /* các tháng có sổ, đã khóa hay chưa */
  const coSo = () => {
    const L = KT.compute(),
      out = [];
    if (L.first) for (let m = L.first.slice(0, 7); m <= L.last.slice(0, 7); m = D.addMonths(m, 1)) out.push(m);
    return out;
  };
  const daKhoa = m => (S().lockedUntil || '') >= D.eom(m),
    sang = m => {
      UI.per = Object.assign({}, UI.per, { k: 'month', y: +m.slice(0, 4), m: +m.slice(5), q: Math.ceil(+m.slice(5) / 3) });
    };
  /** vào việc Chốt tháng khi đang xem cả năm hoặc tháng trống: mở tháng đầu tiên chưa khóa */
  UI.thangChot = () => {
    const ds = coSo();
    if (UI.per.k === 'month' && ds.includes(thangNay()) && !daKhoa(thangNay())) return;
    const m = ds.find(x => !daKhoa(x));
    if (m) sang(m);
  };
  UI.act.c34th = el => {
    sang(el.dataset.m);
    UI.render();
  };
  const dayThang = ym => {
    const ds = coSo().filter(m => m.slice(0, 4) === ym.slice(0, 4));
    return ds.length < 2
      ? ''
      : '<div class="th34" role="group" aria-label="Tháng">' +
          ds
            .map(
              m =>
                '<button data-a="c34th" data-m="' +
                m +
                '"' +
                (m === ym ? ' class="on" aria-current="true"' : '') +
                '>' +
                (daKhoa(m) ? '✓ ' : '') +
                'T' +
                +m.slice(5) +
                '</button>',
            )
            .join('') +
          '<span class="muted small">✓ đã khóa</span></div>';
  };

  let dang = null;
  UI.route('chot34', 'Chốt tháng', 'Sổ sách & báo cáo', true, () => {
    const ym = thangNay(),
      x = (dang = KT.buocChot(ym)),
      co = S().journal.some(l => !l.tag && st(l.ng).slice(0, 7) === ym);
    const n = x.B.filter(b => b.xong).length,
      mo = UI.sub.b34 && UI.sub.b34.ym === ym ? UI.sub.b34.k : (x.B.find(b => !b.xong) || x.B[5]).k;
    return (
      KT.fix.goiY() +
      '<div class="ph ph34"><div><h1>Chốt tháng ' +
      mm(ym) +
      '</h1><div class="sub">' +
      (co
        ? 'Xong ' + n + '/6 bước. Làm lần lượt từ trên xuống, xong thì khóa sổ.'
        : 'Tháng này chưa có chứng từ nào. Chọn tháng khác ở thanh trên nếu cần.') +
      '</div></div></div>' +
      dayThang(ym) +
      '<ol class="b34">' +
      x.B.map(
        (b, i) =>
          '<li class="' +
          (b.xong ? 'xong' : '') +
          (b.k === mo ? ' mo' : '') +
          '"><button class="d34" data-a="c34mo" data-k="' +
          b.k +
          '" aria-expanded="' +
          (b.k === mo) +
          '"><i>' +
          (b.xong ? '✓' : i + 1) +
          '</i><b>' +
          E(b.t) +
          '</b><span class="' +
          (b.xong ? 'ok' : b.nhe ? '' : 'can') +
          '">' +
          E(b.tt) +
          '</span></button>' +
          (b.k === mo ? '<div class="t34n">' + THAN[b.k](x) + '</div>' : '') +
          '</li>',
      ).join('') +
      '</ol>' +
      '<p class="lk25"><button data-a="go" data-id="chk">Kiểm tra dữ liệu cả sổ</button><button data-a="go" data-id="doichieu">Đối chiếu các sổ</button><button data-a="go" data-id="tudong">Bút toán tự động</button><button data-a="go" data-id="lich">Lịch khai, nộp</button><button data-a="go" data-id="khoaso">Khóa sổ, chuyển số dư</button></p>'
    );
  });
  const st = v => D.parse(v) || '';

  UI.act.c34mo = el => {
    const k = el.dataset.k,
      ym = thangNay(),
      m = UI.sub.b34;
    UI.sub.b34 = m && m.ym === ym && m.k === k ? { ym, k: '' } : { ym, k };
    UI.render();
  };
  UI.act.c34nh = el => {
    UI.sub.nh34 = UI.sub.nh34 === el.dataset.k ? '' : el.dataset.k;
    UI.render();
  };
  const cung = el => {
    const L = loiThang(thangNay());
    return L.thieu
      .concat(L.sai)
      .filter(g => g.code === el.dataset.c && g.sev === el.dataset.s)
      .flatMap(g => g.ds);
  };
  UI.act.c34dung = el => {
    const ds = cung(el),
      t = new Date().toISOString();
    KT.snapshot();
    const rv = (S().reviewed = S().reviewed || {});
    ds.forEach(i => {
      rv[UI.rvKey(i)] = t;
    });
    KT.logAct('Đánh dấu ' + ds.length + ' chỗ đã xem, đúng: ' + el.dataset.c, ds.length);
    KT.touch(true);
    UI.render();
    UI.toast('Đã đánh dấu ' + ds.length + ' chỗ là đúng');
  };
  UI.act.c34giay = () => {
    (UI.sub.ky31 = UI.sub.ky31 || {}).giayto26 = true;
    UI.go('giayto26');
    UI.act.gttab({ dataset: { k: 'thieu' } });
  };
  UI.act.c34sua = el => {
    const ks = [
      ...new Set(
        cung(el)
          .map(i => {
            const p = deXuat(i);
            if (p) KT.fix._reg.set(p.key, p);
            return p && p.key;
          })
          .filter(Boolean),
      ),
    ];
    if (!ks.length) {
      UI.toast('Không còn đề xuất nào');
      return;
    }
    KT.fix.run(ks);
  };
  UI.act.c34bo = el => {
    KT.snapshot();
    const o = (S().soql = S().soql || {});
    (o.bo34 = o.bo34 || {})[el.dataset.k] = D.today();
    KT.touch(true);
    UI.render();
    UI.toast('Đã ghi nhận không phát sinh');
  };
  UI.act.c34lai = () => {
    KT.snapshot();
    delete S().soql.bo34;
    KT.touch(true);
    UI.render();
  };
  UI.act.c34but = () => {
    const ym = thangNay();
    let d = [];
    KT.motBuoc(() => {
      d = KT.autoRunAll(ym);
    }, true);
    KT.logAct('Ghi bút toán cuối kỳ đến tháng ' + mm(ym), d.length, true);
    UI.render();
    UI.toast('Đã ghi ' + d.length + ' bút toán');
    if (UI.uocAsk) UI.uocAsk();
  };
  UI.chg.c34kem = el => {
    KT.snapshot();
    KT.gt.co(el.dataset.d, el.dataset.t, el.checked);
    KT.touch(true);
    UI.render();
  };

  /* ---- ghi một khoản thuế, phí đã xác nhận ---- */
  let ghi = null;
  UI.act.c34ghi = el => {
    const d = dang && dang.dh[+el.dataset.n];
    if (!d) return;
    ghi = { d, lines: d.lines.map(l => Object.assign({}, l)) };
    const o = (k, i, v, w, x) =>
      '<input data-g34="' + k + '" data-n="' + i + '" value="' + E(v == null ? '' : v) + '" style="width:' + w + '"' + (x || '') + '>';
    UI.modal(
      d.t,
      '<p>' +
        E(d.vi) +
        '</p>' +
        (d.ghiChu ? '<p class="muted small">' + E(d.ghiChu) + '</p>' : '') +
        '<div class="tw"><table class="t"><thead><tr><th>Ngày</th><th>Diễn giải</th><th>Nợ</th><th>Có</th><th class="r">Số tiền</th></tr></thead><tbody>' +
        ghi.lines
          .map(
            (l, i) =>
              '<tr><td>' +
              o('ng', i, D.fmt(D.parse(l.ng)), '100px') +
              '</td><td>' +
              o('dg', i, l.dg, '100%') +
              '</td><td>' +
              o('no', i, l.no, '70px') +
              '</td><td>' +
              o('co', i, l.co, '70px') +
              '</td><td class="r">' +
              o('st', i, l.st === '' ? '' : f(l.st), '120px', ' inputmode="decimal" placeholder="Số tiền" style="text-align:right"') +
              '</td></tr>',
          )
          .join('') +
        '</tbody></table></div>' +
        '<p class="small"><b>Giấy tờ cần có:</b> ' +
        giayGhi(d)
          .map(t => KT.nvPill(t) + E(t))
          .join('; ') +
        '. Ghi xong thì soạn hoặc ghi nhận ở bước Giấy tờ kèm theo.</p>',
      '<button class="btn" data-a="close">Hủy</button><button class="btn pri" data-a="c34luu">Ghi sổ</button>',
      true,
    );
  };
  const giayGhi = d => {
    const k = d.k.split('|')[0];
    return k === 'nt'
      ? ['Bảng tính thuế nhà thầu', 'Tờ khai thuế nhà thầu', 'Giấy nộp tiền vào ngân sách nhà nước']
      : k === 'pctt'
        ? ['Thông báo đóng quỹ phòng chống thiên tai', 'Giấy nộp tiền, phiếu thu của quỹ']
        : k === 'nhapkhau'
          ? ['Tờ khai hải quan', 'Giấy nộp tiền vào ngân sách nhà nước']
          : k === 'lai'
            ? ['Bảng tính thuế TNCN', 'Hợp đồng vay']
            : ['Thông báo nộp tiền của cơ quan thuế', 'Giấy nộp tiền vào ngân sách nhà nước'];
  };
  UI.act.c34luu = () => {
    const ls = ghi.lines;
    document.querySelectorAll('[data-g34]').forEach(i => {
      ls[+i.dataset.n][i.dataset.g34] = i.value.trim();
    });
    for (const l of ls) {
      l.ng = D.parse(l.ng);
      l.st = KT.rnd(num(l.st));
      if (!l.ng) return UI.toast('Ngày ghi dạng 31/12/2026');
      if (!(l.st > 0)) return UI.toast('Chưa có số tiền');
      if (!KT.acc.has(l.no) || !KT.acc.has(l.co))
        return UI.toast('Tài khoản ' + (KT.acc.has(l.no) ? l.co : l.no) + ' chưa có trong hệ thống');
      if (S().lockedUntil && l.ng <= S().lockedUntil) return UI.toast('Ngày này thuộc kỳ đã khóa sổ');
    }
    const goc = ls[0].n34 && S().journal.find(l => l.id === ls[0].n34);
    let ct = (goc && goc.ct) || '';
    if (!ct) {
      const y = ls[0].ng.slice(2, 4),
        n = S().journal.reduce((m, l) => {
          const q = new RegExp('^TP' + y + '-(\\d+)$').exec(l.ct || '');
          return q ? Math.max(m, +q[1]) : m;
        }, 0);
      ct = 'TP' + y + '-' + String(n + 1).padStart(3, '0');
    }
    KT.snapshot();
    ls.forEach(l => S().journal.push(Object.assign(l, { ct, id: KT.newId(), mod: D.today(), nth: 'Thuế, phí xác nhận khi chốt tháng' })));
    const vd = (S().vdoc = S().vdoc || {}),
      id = KT.vdk(ct, ls[0].ng),
      o = (vd[id] = vd[id] || {});
    if (!goc) Object.assign(o, { mau: 1, kem: giayGhi(ghi.d).map(t => ({ t, r: true, ok: false })) });
    else {
      o.kem = o.kem || [];
      giayGhi(ghi.d).forEach(t => {
        if (!o.kem.some(k => k.t === t)) o.kem.push({ t, r: true, ok: false, them: 1 });
      });
    }
    KT.logAct('Ghi ' + ghi.d.t, ls.length, true);
    KT.touch(true);
    UI.closeModal();
    UI.render();
    UI.toast('Đã ghi ' + ct);
  };
})(window);
