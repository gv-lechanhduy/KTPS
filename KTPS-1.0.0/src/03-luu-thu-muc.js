// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== LƯU TỰ ĐỘNG VÀO THƯ MỤC TRÊN MÁY (File System Access API) =====
   Không đụng DOM. Mọi thay đổi dữ liệu → KT.saveNow → KT.fsAfterSave → ghi tệp trong thư mục đã chọn.
   Thư mục có thể nằm trong Google Drive for desktop, OneDrive, Dropbox… để đồng bộ lên mạng.
   Tệp dữ liệu: KeToanPS.json (bọc: rev, savedAt, device, state hoặc dữ liệu đã mã hóa).
   Tệp khóa: .dang-mo.json (báo máy/trình duyệt khác biết đang mở). Bản dự phòng ngày: SaoLuu/. */
(function (G) {
  'use strict';
  const KT = G.KT;
  const FN = 'KeToanPS.json',
    LOCK = '.dang-mo.json',
    BK = 'SaoLuu',
    KEEP = 14;
  const LOCK_TTL = 90000,
    LOCK_EVERY = 30000,
    POLL_EVERY = 8000,
    DEBOUNCE = 1500;
  /** status: off | choose | need-permission | need-pass | locked | newer | ok | error */
  const fs = (KT.fs = {
    status: 'off',
    msg: '',
    dir: null,
    name: '',
    rev: 0,
    mtime: 0,
    last: '',
    enc: false,
    pass: '',
    pending: null,
    device: '',
    session: Math.random().toString(36).slice(2, 10),
    bkDay: '',
    n: 0,
  });
  fs.framed = () => {
    try {
      return G.self !== G.top;
    } catch (e) {
      return true;
    }
  };
  fs.supported = () => typeof G.showDirectoryPicker === 'function';
  let tSave = null,
    tLock = null,
    tPoll = null,
    busy = false,
    skip = false;
  const listeners = [];
  fs.on = f => listeners.push(f);
  const set = (status, msg, pending) => {
    fs.status = status;
    fs.msg = msg || '';
    fs.pending = pending || null;
    listeners.forEach(f => {
      try {
        f();
      } catch (e) {
        console.error(e);
      }
    });
  };

  /* ---------- lưu mô tả thư mục và số phiên bản trong IndexedDB (cùng CSDL của ứng dụng) ---------- */
  const DBN = 'ketoan-ps';
  const kv = (mode, fn) =>
    new Promise((res, rej) => {
      try {
        const rq = indexedDB.open(DBN, 1);
        rq.onupgradeneeded = () => rq.result.createObjectStore('kv');
        rq.onerror = () => rej(rq.error);
        rq.onsuccess = () => {
          const db = rq.result;
          let tx, out;
          try {
            tx = db.transaction('kv', mode);
            const r = fn(tx.objectStore('kv'));
            if (r)
              r.onsuccess = () => {
                out = r.result;
              };
          } catch (e) {
            db.close();
            return rej(e);
          }
          tx.oncomplete = () => {
            db.close();
            res(out);
          };
          tx.onerror = () => {
            db.close();
            rej(tx.error);
          };
        };
      } catch (e) {
        rej(e);
      }
    });
  const kvGet = k => kv('readonly', os => os.get(k)).catch(() => undefined);
  const kvPut = (k, v) => kv('readwrite', os => os.put(v, k)).catch(() => {});
  const kvDel = k => kv('readwrite', os => os.delete(k)).catch(() => {});
  const saveMeta = () => kvPut('fs:meta', { rev: fs.rev, device: fs.device, enc: fs.enc, bkDay: fs.bkDay });

  /* ---------- mã hóa bằng mật khẩu (AES-GCM, khóa dẫn xuất PBKDF2) ---------- */
  const b64 = u8 => {
    let s = '';
    for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
    return btoa(s);
  };
  const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const keyOf = async (pass, salt) => {
    const m = await G.crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']);
    return G.crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt, iterations: 250000, hash: 'SHA-256' },
      m,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt'],
    );
  };
  fs.encrypt = async (text, pass) => {
    const salt = G.crypto.getRandomValues(new Uint8Array(16)),
      iv = G.crypto.getRandomValues(new Uint8Array(12));
    const ct = new Uint8Array(
      await G.crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await keyOf(pass, salt), new TextEncoder().encode(text)),
    );
    return { enc: { s: b64(salt), iv: b64(iv) }, data: b64(ct) };
  };
  fs.decrypt = async (env, pass) => {
    try {
      const pt = await G.crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: unb64(env.enc.iv) },
        await keyOf(pass, unb64(env.enc.s)),
        unb64(env.data),
      );
      return new TextDecoder().decode(pt);
    } catch (e) {
      const er = new Error('Sai mật khẩu hoặc tệp bị hỏng');
      er.code = 'WRONGPASS';
      throw er;
    }
  };

  /* ---------- đọc / ghi tệp ---------- */
  const readEnv = async dir => {
    let fh;
    try {
      fh = await dir.getFileHandle(FN);
    } catch (e) {
      if (e && e.name === 'NotFoundError') return null;
      throw e;
    }
    const file = await fh.getFile();
    const env = JSON.parse(await file.text());
    env._mtime = file.lastModified;
    return env;
  };
  const meta = env =>
    env
      ? {
          rev: env.rev || 0,
          savedAt: env.savedAt || '',
          device: env.device || '',
          enc: !!env.enc,
          company: env.company || '',
          n: env.n || 0,
        }
      : null;
  const writeText = async (dir, name, text) => {
    const fh = await dir.getFileHandle(name, { create: true });
    const w = await fh.createWritable();
    await w.write(text);
    await w.close();
    return (await fh.getFile()).lastModified;
  };
  const pack = async raw => {
    const head = {
      kind: 'ketoan-folder',
      v: 1,
      app: 'KeToanPS',
      rev: fs.rev + 1,
      savedAt: new Date().toISOString(),
      device: fs.device,
      company: (KT.S.company || {}).name || (KT.S.company || {}).ten || '',
      n: (KT.S.journal || []).length,
    };
    if (fs.enc) {
      if (!fs.pass) {
        const e = new Error('Chưa nhập mật khẩu');
        e.code = 'NEEDPASS';
        throw e;
      }
      delete head.company;
      delete head.n;
      return { rev: head.rev, text: JSON.stringify(Object.assign(head, await fs.encrypt(raw, fs.pass))) };
    }
    return { rev: head.rev, text: JSON.stringify(head).slice(0, -1) + ',"state":' + raw + '}' };
  };
  const unpack = async env => {
    if (env.enc) {
      if (!fs.pass) {
        const e = new Error('Cần mật khẩu');
        e.code = 'NEEDPASS';
        throw e;
      }
      return JSON.parse(await fs.decrypt(env, fs.pass));
    }
    if (!env.state || !env.state.journal) throw new Error('Tệp trong thư mục không đúng định dạng');
    return env.state;
  };

  /* ---------- khóa phiên ---------- */
  const lockRead = async dir => {
    try {
      const fh = await dir.getFileHandle(LOCK);
      return JSON.parse(await (await fh.getFile()).text());
    } catch (e) {
      return null;
    }
  };
  const lockWrite = async () => {
    try {
      await writeText(fs.dir, LOCK, JSON.stringify({ id: fs.session, device: fs.device, at: Date.now() }));
    } catch (e) {}
  };
  const lockOther = async () => {
    const l = await lockRead(fs.dir);
    return l && l.id !== fs.session && Date.now() - l.at < LOCK_TTL ? l : null;
  };

  /* ---------- bản dự phòng theo ngày (giữ KEEP ngày gần nhất) ---------- */
  const backupDay = async text => {
    const day = new Date().toISOString().slice(0, 10);
    if (fs.bkDay === day && fs.n % 20) return;
    try {
      const d = await fs.dir.getDirectoryHandle(BK, { create: true });
      await writeText(d, 'KeToanPS-' + day + '.json', text);
      fs.bkDay = day;
      const names = [];
      for await (const [nm] of d.entries()) if (/\d{4}-\d\d-\d\d\.json$/.test(nm)) names.push(nm);
      names.sort();
      for (const nm of names.slice(0, -KEEP)) {
        try {
          await d.removeEntry(nm);
        } catch (e) {}
      }
    } catch (e) {
      /* dự phòng lỗi thì thôi, không chặn việc lưu chính */
    }
  };

  /* ---------- ghi dữ liệu hiện tại ra thư mục ---------- */
  const denied = e => e && (e.name === 'NotAllowedError' || e.name === 'SecurityError');
  fs.save = async force => {
    if (!fs.dir || busy) return false;
    if (fs.status !== 'ok' && !force) return false;
    busy = true;
    try {
      if (!force) {
        // người khác đã ghi vào tệp từ lần ghi cuối của mình?
        let cur = null;
        try {
          cur = await (await fs.dir.getFileHandle(FN)).getFile();
        } catch (e) {
          if (!e || e.name !== 'NotFoundError') throw e;
        }
        if (cur && fs.mtime && cur.lastModified !== fs.mtime) {
          const env = await readEnv(fs.dir);
          set('newer', 'Tệp trong thư mục đã được máy khác cập nhật.', meta(env));
          return false;
        }
      }
      const { rev, text } = await pack(KT.exportJSON());
      fs.mtime = await writeText(fs.dir, FN, text);
      fs.rev = rev;
      fs.n++;
      fs.last = new Date().toLocaleTimeString('vi-VN');
      await saveMeta();
      await backupDay(text);
      await saveMeta();
      if (fs.status !== 'ok') set('ok');
      return true;
    } catch (e) {
      if (e && e.code === 'NEEDPASS') set('need-pass', 'Nhập mật khẩu để tiếp tục ghi vào thư mục.');
      else if (denied(e)) set('need-permission', 'Trình duyệt chưa cho ghi vào thư mục.');
      else set('error', (e && e.message) || String(e));
      return false;
    } finally {
      busy = false;
    }
  };
  /** gọi từ KT.saveNow sau khi đã lưu cục bộ */
  KT.fsAfterSave = () => {
    if (fs.status !== 'ok') return;
    if (skip) {
      skip = false;
      return;
    }
    clearTimeout(tSave);
    tSave = setTimeout(() => fs.save(false), DEBOUNCE);
  };
  fs.flush = async () => {
    clearTimeout(tSave);
    return fs.save(false);
  };

  /* ---------- vòng lặp nền: giữ khóa, phát hiện thay đổi từ nơi khác ---------- */
  const startLoops = () => {
    stopLoops();
    tLock = setInterval(() => {
      if (fs.status === 'ok') lockWrite();
    }, LOCK_EVERY);
    tPoll = setInterval(async () => {
      if (fs.status !== 'ok' || busy || !fs.dir) return;
      try {
        const f = await (await fs.dir.getFileHandle(FN)).getFile();
        if (fs.mtime && f.lastModified !== fs.mtime) {
          const env = await readEnv(fs.dir);
          set('newer', 'Có bản dữ liệu mới hơn trong thư mục (máy hoặc trình duyệt khác vừa lưu).', meta(env));
        }
      } catch (e) {
        if (denied(e)) set('need-permission', 'Trình duyệt chưa cho đọc thư mục.');
      }
    }, POLL_EVERY);
  };
  const stopLoops = () => {
    clearInterval(tLock);
    clearInterval(tPoll);
    tLock = tPoll = null;
  };
  const initDevice = async () => {
    if (fs.device) return;
    const m = (await kvGet('fs:meta')) || {};
    fs.device = m.device || 'M' + Math.random().toString(36).slice(2, 8);
    fs.rev = m.rev || 0;
    fs.enc = !!m.enc;
    fs.bkDay = m.bkDay || '';
    if (!m.device) await saveMeta();
  };

  /* ---------- chọn thư mục / nối lại / ngừng ---------- */
  const afterAccess = async () => {
    const other = await lockOther();
    if (other)
      return set('locked', 'Thư mục này đang được mở ở máy hoặc trình duyệt khác (thiết bị ' + other.device + ').', {
        device: other.device,
        at: other.at,
      });
    await enter();
  };
  /** đã được phép dùng thư mục: so sánh với tệp có sẵn */
  const enter = async () => {
    const env = await readEnv(fs.dir);
    const m = meta(env);
    if (!env) {
      fs.mtime = 0;
      await lockWrite();
      set('ok');
      startLoops();
      await fs.save(true);
      return;
    }
    fs.mtime = env._mtime;
    if (fs.enc && !fs.pass && !env.enc) fs.enc = false;
    if (env.enc && !fs.enc) {
      fs.enc = true;
    }
    if (fs.enc && !fs.pass) return set('need-pass', 'Thư mục dùng mã hóa: nhập mật khẩu để tiếp tục.', m);
    if (m.rev > fs.rev) return set('newer', 'Trong thư mục có bản dữ liệu mới hơn bản đang mở.', m);
    await lockWrite();
    set('ok');
    startLoops();
    if (m.rev < fs.rev || !m.rev) await fs.save(true);
  };
  fs.choose = async () => {
    if (!fs.supported()) throw new Error('Trình duyệt này không hỗ trợ lưu vào thư mục. Hãy dùng Chrome hoặc Edge.');
    if (fs.framed())
      throw new Error(
        'Đang mở trong khung xem trước nên trình duyệt chặn chọn thư mục. Hãy tải file KeToanPS.html về máy và mở trực tiếp bằng Chrome hoặc Edge (nhấp đúp file).',
      );
    await initDevice();
    const h = await G.showDirectoryPicker({ mode: 'readwrite', id: 'ketoan' });
    fs.dir = h;
    fs.name = h.name;
    await kvPut('fs:dir', h);
    const env = await readEnv(h).catch(() => null);
    if (env) {
      fs.mtime = env._mtime;
      set('choose', 'Thư mục đã có dữ liệu kế toán.', meta(env));
      return;
    } // người dùng quyết: dùng dữ liệu thư mục hay ghi đè
    fs.rev = 0;
    await afterAccess();
  };
  /** sau 'choose' hoặc 'newer': lấy dữ liệu trong thư mục thay cho dữ liệu đang mở */
  fs.useFolder = async () => {
    const env = await readEnv(fs.dir);
    if (!env) throw new Error('Không thấy tệp dữ liệu trong thư mục');
    if (env.enc && !fs.pass) {
      fs.enc = true;
      return set('need-pass', 'Thư mục dùng mã hóa: nhập mật khẩu rồi tải lại.', meta(env));
    }
    const st = await unpack(env);
    KT.setState(st);
    skip = true;
    KT.scheduleSave();
    fs.rev = env.rev || 0;
    fs.mtime = env._mtime;
    fs.enc = !!env.enc;
    await saveMeta();
    await lockWrite();
    set('ok');
    startLoops();
  };
  /** giữ dữ liệu đang mở, ghi đè lên thư mục */
  fs.overwrite = async () => {
    const env = await readEnv(fs.dir).catch(() => null);
    if (env) fs.rev = Math.max(fs.rev, env.rev || 0);
    await lockWrite();
    set('ok');
    startLoops();
    await fs.save(true);
  };
  fs.takeOver = async () => {
    await enter();
  };
  fs.resume = async () => {
    if (!fs.supported()) return;
    await initDevice();
    const h = await kvGet('fs:dir');
    if (!h) return;
    fs.dir = h;
    fs.name = h.name;
    let perm = 'prompt';
    try {
      perm = await h.queryPermission({ mode: 'readwrite' });
    } catch (e) {}
    if (perm !== 'granted') return set('need-permission', 'Bấm “Cho phép” để tiếp tục lưu vào thư mục “' + h.name + '”.');
    try {
      await afterAccess();
    } catch (e) {
      set('error', (e && e.message) || String(e));
    }
  };
  fs.grant = async () => {
    if (!fs.dir) return;
    try {
      const p = await fs.dir.requestPermission({ mode: 'readwrite' });
      if (p !== 'granted') return set('need-permission', 'Chưa được cho phép.');
      await afterAccess();
    } catch (e) {
      set('error', (e && e.message) || String(e));
    }
  };
  fs.retry = async () => {
    if (fs.status === 'error') {
      set('ok');
      startLoops();
      return fs.save(true);
    }
  };
  fs.stop = async () => {
    stopLoops();
    clearTimeout(tSave);
    if (fs.dir && fs.status === 'ok') {
      try {
        await fs.dir.removeEntry(LOCK);
      } catch (e) {}
    }
    fs.dir = null;
    fs.name = '';
    fs.pass = '';
    fs.enc = false;
    await kvDel('fs:dir');
    await saveMeta();
    set('off');
  };
  /** đặt (hoặc bỏ, khi pass rỗng) mật khẩu mã hóa tệp trong thư mục */
  fs.setPassword = async pass => {
    if (!fs.dir) return;
    fs.pass = pass || '';
    fs.enc = !!pass;
    await saveMeta();
    if (fs.status === 'need-pass') {
      try {
        const env = await readEnv(fs.dir);
        if (env && env.enc) await fs.decrypt(env, fs.pass);
      } catch (e) {
        fs.pass = '';
        return set('need-pass', e.message);
      }
      return afterAccess();
    }
    return fs.save(true);
  };
  fs.enterPassword = async pass => {
    fs.pass = pass;
    try {
      const env = await readEnv(fs.dir);
      if (env && env.enc) await fs.decrypt(env, pass);
    } catch (e) {
      fs.pass = '';
      set('need-pass', e.message || 'Sai mật khẩu', fs.pending);
      return false;
    }
    fs.enc = true;
    await saveMeta();
    if (fs.pending && fs.pending.rev > fs.rev) {
      set('newer', 'Trong thư mục có bản dữ liệu mới hơn bản đang mở.', fs.pending);
      return true;
    }
    await afterAccess();
    return true;
  };
  G.addEventListener('beforeunload', () => {
    try {
      clearTimeout(tSave);
      if (fs.status === 'ok') fs.save(false);
    } catch (e) {}
  });
})(window);
