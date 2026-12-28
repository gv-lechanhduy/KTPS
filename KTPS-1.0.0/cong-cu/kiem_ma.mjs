// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Tìm xung đột giữa các phần trong src/. Chạy: npm install, rồi npm run kiem-ma
   1. Hàm bị phần sau định nghĩa lại mà không chạy tiếp bản trước. Muốn bổ sung hàm của phần khác thì dùng KT.lop(...).boc(...)
   2. Biến chưa khai báo, khai mà không dùng, khóa trùng, nhánh không tới được
   3. Khai báo CSS bị dòng sau cùng bộ chọn ghi đè
   4. Nút bấm (data-a) hoặc ô nhập (data-c, data-i) trỏ tới việc không tồn tại */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import * as acorn from 'acorn';
import * as walk from 'acorn-walk';
import { ESLint } from 'eslint';
import globals from 'globals';
const SRC = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src'),
  FILES = fs
    .readdirSync(SRC)
    .filter(f => /^\d.*\.js$/.test(f))
    .sort((a, b) => parseInt(a) - parseInt(b)),
  doc = f => fs.readFileSync(path.join(SRC, f), 'utf8'),
  LOI = [];
/* cố ý: bản lưu cục bộ và bản lưu chung cùng tên; hai màn khai tên trước, vẽ ở phần 78 */
const CO_Y = /^KT\.(initStore|saveNow|scheduleSave)$|routes\.(ps|mauct)\.fn$/;

/* ---- 1. định nghĩa lại ---- */
const DEF = new Map(),
  them = (p, x) => {
    if (!DEF.has(p)) DEF.set(p, []);
    DEF.get(p).push(x);
  };
for (const f of FILES) {
  const ast = acorn.parse(doc(f), { ecmaVersion: 'latest', locations: true }),
    bi = { G: '', KT: 'KT', UI: 'KT.ui' },
    doc1 = [];
  const ten = n => {
    if (n.type === 'Identifier') return n.name in bi ? bi[n.name] : null;
    if (n.type === 'MemberExpression') {
      const o = ten(n.object),
        p = n.computed ? (n.property.type === 'Literal' ? n.property.value : null) : n.property.name;
      return o === null || p == null ? null : (o ? o + '.' : '') + p;
    }
    return n.type === 'AssignmentExpression' || n.type === 'LogicalExpression' ? ten(n.left) : null;
  };
  walk.simple(ast, {
    VariableDeclarator(n) {
      if (n.id.type === 'Identifier' && n.init && /^(Member|Assignment)Expression$/.test(n.init.type) && /^[A-Z]{1,4}$/.test(n.id.name)) {
        const p = ten(n.init);
        if (p) bi[n.id.name] = p;
      }
    },
  });
  walk.ancestor(ast, {
    MemberExpression(n, _, a) {
      const p = ten(n),
        cha = a[a.length - 2];
      if (p && !(cha && cha.type === 'AssignmentExpression' && cha.left === n)) doc1.push([p, n.start]);
    },
  });
  walk.ancestor(ast, {
    AssignmentExpression(n, _, a) {
      const p = n.operator === '=' && n.left.type === 'MemberExpression' && ten(n.left),
        ham = /Function/.test(n.right.type) || (n.right.type === 'CallExpression' && /^KT\.(lop|nho)$/.test(ten(n.right.callee) || ''));
      if (p && ham && a.filter(q => /Function/.test(q.type)).length <= 1)
        them(p, { f, d: n.loc.start.line, goi: doc1.some(r => r[0] === p && r[1] < n.start && r[1] > n.start - 900) });
    },
    CallExpression(n) {
      if (ten(n.callee) === 'KT.ui.route' && n.arguments[0].type === 'Literal')
        them('KT.ui.routes.' + n.arguments[0].value + '.fn', { f, d: n.loc.start.line });
    },
  });
}
for (const [p, L] of DEF)
  if (!CO_Y.test(p) && L.slice(1).some(x => !x.goi))
    LOI.push('Định nghĩa lại, bỏ mất bản trước: ' + p + ' ở ' + L.map(x => x.f + ':' + x.d).join(', '));

/* ---- 2. biến, khóa, nhánh ---- */
const es = new ESLint({
  cwd: SRC,
  overrideConfigFile: true,
  overrideConfig: [
    {
      files: ['**/*.js'],
      languageOptions: { ecmaVersion: 'latest', sourceType: 'script', globals: globals.browser },
      rules: Object.assign(
        Object.fromEntries(
          [
            'no-undef',
            'no-dupe-keys',
            'no-dupe-else-if',
            'no-unreachable',
            'no-duplicate-case',
            'no-self-assign',
            'no-func-assign',
            'no-const-assign',
          ].map(r => [r, 'error']),
        ),
        { 'no-unused-vars': ['error', { args: 'none', caughtErrors: 'none' }] },
      ),
    },
  ],
});
for (const r of await es.lintFiles(FILES.map(f => path.join(SRC, f))))
  r.messages.forEach(m => LOI.push(path.basename(r.filePath) + ':' + m.line + ' ' + m.message));

/* ---- 3. CSS ---- */
{
  const t = doc('kieu.css').replace(/\/\*[^]*?\*\//g, ''),
    D = new Map();
  let n = 0;
  const quet = (s, ngu) => {
    let i = 0;
    while (true) {
      const j = s.indexOf('{', i);
      if (j < 0) return;
      const chon = s.slice(i, j).trim();
      let k = j + 1,
        sau = 1;
      while (sau) {
        sau += s[k] === '{' ? 1 : s[k] === '}' ? -1 : 0;
        k++;
      }
      const than = s.slice(j + 1, k - 1);
      i = k;
      if (/^@(media|supports)/.test(chon)) {
        quet(than, chon);
        continue;
      }
      if (chon[0] === '@') continue;
      n++;
      chon.split(/,(?![^(]*\))/).forEach(c =>
        than.split(/;(?![^(]*\))/).forEach(q => {
          const h = q.indexOf(':');
          if (h < 0) return;
          const key = [ngu, c.trim().replace(/\s+/g, ' '), q.slice(0, h).trim()].join(' | '),
            v = q.slice(h + 1),
            cu = D.get(key);
          if (cu && cu.n !== n && !(/!important/.test(cu.v) && !/!important/.test(v)) && !cu.nhom)
            LOI.push('CSS ghi đè: ' + key + ' (' + cu.v.trim() + ' → ' + v.trim() + ')');
          D.set(key, { n, v, nhom: chon.includes(',') });
        }),
      );
    }
  };
  quet(t, '');
}

/* ---- 4. nút, ô nhập trỏ tới việc không có ---- */
{
  const al = FILES.map(doc).join('\n'),
    co = { act: new Set(), chg: new Set() };
  for (const m of al.matchAll(/UI\.(act|chg)\.(\w+)\s*=/g)) co[m[1]].add(m[2]);
  for (const m of al.matchAll(/UI\.(act|chg)\[['"](\w+)['"]/g)) co[m[1]].add(m[2]);
  if (/UI\.act\['mo35' \+ k\]/.test(al)) ['nv', 'tndn', 'von', 'khoa', 'dc'].forEach(k => co.act.add('mo35' + k));
  for (const f of FILES)
    for (const m of doc(f).matchAll(/data-(a|c|i)="(\w+)"/g)) {
      const k = m[1] === 'a' ? 'act' : 'chg';
      if (!co[k].has(m[2]) && !(m[1] === 'i' && /^\d+$/.test(m[2])))
        LOI.push(f + ': data-' + m[1] + '="' + m[2] + '" không có việc tương ứng');
    }
}

console.log(
  LOI.length ? LOI.join('\n') + '\n' + LOI.length + ' chỗ cần sửa' : 'Không có xung đột: ' + FILES.length + ' phần, ' + DEF.size + ' hàm',
);
process.exit(LOI.length ? 1 : 0);
