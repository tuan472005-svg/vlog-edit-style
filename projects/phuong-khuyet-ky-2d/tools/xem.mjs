// Xem nhanh: node tools/xem.mjs hoso.mjs out.png  -> tờ nhân vật (mỗi người: đứng + 6 biểu cảm cận mặt)
import {Resvg} from '@resvg/resvg-js';
import fs from 'node:fs';
import {veNguoi, bieuCam} from '../engine/nguoi2d.js';
const HS = await import(process.argv[2]);
const out = process.argv[3] || 'out/to_nv.png';
const ds = Object.values(HS).filter((h) => h && h.mat);
const BC = (process.argv[4] || 'binh,hien,lanh,nhech,khoc,quyet').split(',');
const CW = 250, CH = 300, RH = 680;
const W = 420 + CW * 3 + 40, H = RH * ds.length;
let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="#efe7da"/>`;
ds.forEach((h, i) => {
  const y = i * RH;
  s += `<text x="20" y="${y + 40}" font-size="30" font-weight="bold" fill="#5a3a2a" font-family="sans-serif">${h.ten}</text>`;
  s += `<g transform="translate(210 ${y + 660}) scale(0.98)">${veNguoi(h, {bc: bieuCam('hien')})}</g>`;
  BC.forEach((b, j) => {
    const x = 420 + (j % 3) * CW, yy = y + 20 + Math.floor(j / 3) * (CH + 20);
    s += `<clipPath id="c${i}_${j}"><rect x="${x}" y="${yy}" width="${CW - 12}" height="${CH}" rx="14"/></clipPath>`;
    s += `<rect x="${x}" y="${yy}" width="${CW - 12}" height="${CH}" rx="14" fill="#e3d6c4"/>`;
    s += `<g clip-path="url(#c${i}_${j})"><g transform="translate(${x + (CW - 12) / 2} ${yy + 225}) scale(1.75)"><g transform="translate(0 478)">${veNguoi(h, {bc: bieuCam(b)})}</g></g></g>`;
    s += `<text x="${x + 12}" y="${yy + CH - 12}" font-size="20" fill="#5a4a3a" font-family="sans-serif">${b}</text>`;
  });
});
s += '</svg>';
const png = new Resvg(s, {fitTo: {mode: 'width', value: W}, font: {loadSystemFonts: true}}).render().asPng();
fs.writeFileSync(out, png); console.log(out);
