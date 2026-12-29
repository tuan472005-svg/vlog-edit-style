/* build_pydict.js — tạo apphsk/js/pydict.js: phiên âm chuẩn của từ HSK (từ nhiều chữ) ở chỗ pinyin-pro đọc khác
   (thanh nhẹ, 儿hoá…) + danh sách tính từ/phó từ HSK (để đọc 地 = de sau trạng ngữ).
   Chạy: node scripts/build_pydict.js <đường dẫn pinyin-pro/dist/index.js> */
'use strict';
const fs = require('fs'), path = require('path');
const {pinyin} = require(path.resolve(process.argv[2]));
const T = {a: 'āáǎà', e: 'ēéěè', i: 'īíǐì', o: 'ōóǒò', u: 'ūúǔù', 'ü': 'ǖǘǚǜ'};
const mark = (b, t) => {
  if (!t || t === 5) return b;
  for (const v of ['a', 'e']) if (b.includes(v)) return b.replace(v, T[v][t - 1]);
  if (b.includes('ou')) return b.replace('o', T.o[t - 1]);
  for (let i = b.length - 1; i >= 0; i--) if (T[b[i]]) return b.slice(0, i) + T[b[i]][t - 1] + b.slice(i + 1);
  return b;
};
const dir = path.join(__dirname, '..', 'apphsk', 'data');
const dict = {}, adj = new Set(); let skip = 0, same = 0;
for (let n = 1; n <= 5; n++) {
  const d = JSON.parse(fs.readFileSync(path.join(dir, `hsk${n}.json`), 'utf8'));
  for (const w of d.w) {
    const hz = w[1], pos = w[5] || '', num = String(w[6] || '').toLowerCase().replace(/v/g, 'ü').replace(/u:/g, 'ü');
    const chars = [...hz];
    if (/tính từ|phó từ/.test(pos) && chars.length >= 2) adj.add(hz);
    if (chars.length < 2 || !/^[\u4e00-\u9fff]+$/.test(hz)) continue;
    /* 'zhe4r' → zhè + r ; 'xie4xie' → xiè + xie */
    const syl = [];
    for (const tok of num.split(/[\s'’]+/).filter(Boolean)) {
      for (const m of tok.matchAll(/([a-zü]+?)([1-5])|([a-zü]+)$/g)) {
        if (m[3]) { syl.push(m[3]); continue; }
        syl.push(mark(m[1], Number(m[2])));
      }
    }
    if (syl.length !== chars.length) { skip++; continue; }
    const pp = pinyin(hz, {type: 'array'});
    if (pp.join(' ') === syl.join(' ')) { same++; continue; }
    if (!dict[hz]) dict[hz] = syl.join(' ');
  }
}
for (const [k, v] of [['长得', 'zhǎng de'], ['觉得', 'jué de'], ['记得', 'jì de'], ['认得', 'rèn de'], ['晓得', 'xiǎo de']]) dict[k] = v;
const out = `/* pydict.js — tạo bởi scripts/build_pydict.js từ danh sách từ HSK (CVDICT, CC BY-SA 4.0). Không sửa tay. */
'use strict';
const PYDICT = ${JSON.stringify(dict)};
const PYADJ = new Set(${JSON.stringify([...adj])});
`;
fs.writeFileSync(path.join(__dirname, '..', 'apphsk', 'js', 'pydict.js'), out);
console.log('dict', Object.keys(dict).length, 'same', same, 'skip', skip, 'adj', adj.size, 'bytes', out.length);
