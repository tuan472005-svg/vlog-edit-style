/* Phượng Khuyết Ký — bộ vẽ: trang phục, nhân vật, bối cảnh, bản đồ Tử Cấm Thành */
window.DC = (() => {
const r1 = n => Math.round(n*10)/10;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ---------- Trang phục theo chức vị ---------- */
const PHUC = {
  thaihau:{ao:'#c79a2a',vien:'#4b2470',dau:'lon',hoa:['#f3d36b','#7b3fa0','#ffffff'],hg:1,nu:1,giay:1,gia:1,theu:1},
  hoanghau:{ao:'#8c1a1a',vien:'#e1b443',dau:'phuong',hoa:['#f0c24b','#ffffff','#e05050'],hg:1,nu:1,giay:1,theu:1},
  vuongqp:{ao:'#1d3a86',vien:'#cfd6e0',dau:'lon',hoa:['#dfe6ee','#5b8fd6','#ffffff'],tua:'#cfd6e0',hg:1,nu:1,giay:1,theu:1},
  trieuqp:{ao:'#c4361c',vien:'#f6f0e4',long:1,dau:'lon',hoa:['#e2573a','#2fb5a5','#f4c542'],tua:'#e2573a',hg:1,nu:1,giay:1,theu:1},
  lanphi:{ao:'#2c877b',vien:'#eef4f0',dau:'vua',hoa:['#ffffff','#bfe3da'],hg:1,nu:1,giay:1},
  daotan:{ao:'#e6a4b4',vien:'#f7eddd',dau:'vua',hoa:['#f6d1db','#ffffff','#d77a92'],nu:1,giay:1},
  luutan:{ao:'#9f9ab2',vien:'#e6e3ea',dau:'nho',hoa:['#e6e3ea'],nu:1,giay:1},
  tieuvan:{ao:'#86bfc6',vien:'#f3f6f3',dau:'nho',hoa:['#ffffff','#a9d6dc'],nu:1,giay:1},
  mecham:{ao:'#c3b0d8',vien:'#f4f0f7',dau:'nho',hoa:['#ffffff','#d9c8ea'],nu:1,giay:1},
  camsat:{ao:'#e5835f',vien:'#f8e2c0',dau:'vua',hoa:['#3fa37a','#f8e2c0','#f05a5a'],nu:1,giay:1},
  nhuthuy:{ao:'#d6caae',vien:'#f5f0e4',dau:'nho',hoa:['#f5f0e4'],nu:1,giay:1},
  minhnguyet:{ao:'#b49bd0',vien:'#f3eef8',dau:'nho',hoa:['#ffffff','#e3c9f2'],nu:1,giay:1},
  maquynhan:{ao:'#bfb76a',vien:'#f5f2dc',dau:'nho',hoa:['#f5f2dc','#e9c46a'],nu:1,giay:1},
  phitan:{ao:'#a7b8a0',vien:'#f2f4ef',dau:'nho',hoa:['#ffffff'],nu:1,giay:1},
  cungnu:{ao:'#4c7688',vien:'#d6e2e6',dau:'cungnu',hoa:['#e86f6f'],nu:1},
  cungnu2:{ao:'#5d8a6c',vien:'#dfeadf',dau:'cungnu',hoa:['#f2d36b'],nu:1},
  cungnu3:{ao:'#7a6a94',vien:'#e6e0ee',dau:'cungnu',hoa:['#f29bb0'],nu:1},
  thamle:{ao:'#4a3833',vien:'#b8996a',dau:'cungnu',hoa:['#b8996a'],nu:1},
  manhi:{ao:'#8a4b2f',vien:'#e9d2a8',dau:'cungnu',hoa:['#2fb5a5'],nu:1},
  mama:{ao:'#4b3a5a',vien:'#c8b48a',dau:'cungnu',hoa:['#c8b48a'],nu:1,gia:1},
  thaigiam:{ao:'#2b3450',vien:'#6c789c',dau:'mu'},
  tongquan:{ao:'#3a2c4f',vien:'#b9a46a',dau:'mu'},
  thaiy:{ao:'#26303a',vien:'#8a9aa8',dau:'mu',bo:1},
  quanlai:{ao:'#1f2a3a',vien:'#9a8a5a',dau:'mu',bo:1},
  hoangthuong:{ao:'#e2b322',vien:'#1d3a86',dau:'longmu',theu:1}
};

/* ---------- Tư thế (góc tay: 0 buông, 90 đưa ra trước, 180 giơ lên) ---------- */
const GOC = {d:0,lean:0,ng:0,rot:0,b1:10,b2:35,f1:-10,f2:-35};
const TT = {
  dung:{}, 'dung-thang':{lean:-3,ng:-5}, 'cui-dau':{d:3,lean:9,ng:9},
  ngoi:{d:30,b1:24,b2:22,f1:-24,f2:-22}, quy:{d:58,lean:4,ng:7},
  'phuc-than':{d:14,lean:5,ng:7,b1:30,b2:50,f1:14,f2:34},
  'khau-dau':{d:58,lean:62,ng:12,b1:72,b2:12,f1:62,f2:18},
  'dang-tra':{d:6,lean:9,ng:7,b1:62,b2:28,f1:70,f2:20,prop:'tra'},
  'nhan-tra':{b1:24,b2:22,f1:-5,f2:150,prop:'tra'},
  'hat-tra':{keys:[{f1:-5,f2:150,prop:'tra'},{f1:118,f2:8,prop:'do'}]},
  tat:{lean:6,keys:[{f1:168,f2:18},{f1:84,f2:6}]},
  'bi-tat':{lean:-14,ng:-16,f1:-155,f2:45},
  'chi-tay':{f1:96,f2:0,ng:-3},
  'phay-khan':{f1:128,f2:32,prop:'khan'}, 'cam-khan':{f1:-5,f2:-60,prop:'khan'},
  'cham-tram':{f1:-165,f2:20,ng:-4},
  'quay-lung':{mat:1,b1:4,b2:4,f1:-4,f2:-4},
  nga:{rot:-78,f1:120,f2:20,b1:-40,b2:10},
  'che-mat':{lean:6,ng:10,b1:158,b2:-38,f1:-158,f2:38},
  'tuyen-chi':{ng:-3,b1:20,b2:70,f1:-20,f2:-70,prop:'chi'},
  'dang-vat':{d:6,lean:9,ng:7,b1:62,b2:28,f1:70,f2:20,prop:'hop'},
  'om-bung':{lean:10,ng:8,b1:40,b2:30,f1:-40,f2:-30},
  'lui-lai':{lean:-8,ng:-8,f1:60,f2:40}
};
const DS_TT = Object.keys(TT);
const DS_BC = ['binh','lanh','cuoi','gian','so','khoc','kinh','khinh'];

/* ---------- Vị trí trên sân khấu (viewBox 400×460) ---------- */
const SLOT = {
  'chu-toa':[200,256,.74], 'canh-toa':[258,258,.7],
  'trai-1':[100,322,.9], 'phai-1':[300,322,.9], 'trai-2':[46,350,.92], 'phai-2':[354,350,.92],
  'giua-1':[132,398,.92], 'giua-2':[176,400,.92], 'giua-3':[220,400,.92], 'giua-4':[264,400,.92], 'giua-5':[308,398,.92],
  'truoc-trai':[64,452,1.04], 'truoc-giua':[200,454,1.04], 'truoc-phai':[336,452,1.04],
  'ngoai-trai':[-70,452,1.04], 'ngoai-phai':[470,452,1.04]
};
const DS_VT = [...Object.keys(SLOT), 'theo'];

const MAC = {x:200,y:400,s:1,huong:1,op:1,tt:'dung',bc:'binh',ngoi:0,quy:0,theo:0,...GOC,prop:'',mat:0};
const SO = ['x','y','s','d','lean','ng','rot','b1','b2','f1','f2','op'];

function tuThe(tt){
  const P = TT[tt] || {};
  const c = P.keys ? {...P, ...P.keys[P.keys.length-1]} : P;
  const r = {...GOC};
  for (const k in GOC) if (c[k] != null) r[k] = c[k];
  r.prop = c.prop || ''; r.mat = c.mat || 0;
  return r;
}
function khung(tt){
  const P = TT[tt] || {};
  if (!P.keys) return null;
  return P.keys.slice(0,-1).map(kf => {
    const r = {...GOC};
    for (const k in GOC){ if (P[k] != null) r[k] = P[k]; if (kf[k] != null) r[k] = kf[k]; }
    r.prop = kf.prop || P.prop || '';
    return r;
  });
}
const dNen = st => st.quy ? 58 : st.ngoi ? 30 : 0;
function apDung(st, doi){
  doi = doi || {};
  const n = {...st, ...doi};
  if (doi.vt && SLOT[doi.vt]){ const [x,y,s] = SLOT[doi.vt]; n.x = x; n.y = y; n.s = s; n.theo = 0; }
  if (doi.vt === 'theo') n.theo = 1;
  if (doi.an != null) n.op = doi.an ? 0 : 1;
  if (!TT[n.tt]) n.tt = 'dung';
  if (n.huong !== -1) n.huong = 1;
  const tt = (n.ngoi && n.tt === 'dung') ? 'ngoi' : n.tt;
  Object.assign(n, tuThe(tt));
  n.d = Math.max(n.d, dNen(n));
  return n;
}
function xepTheo(s, NV){
  const dem = {};
  for (const id in s){
    const st = s[id]; if (!st.theo) continue;
    const chu = (NV[id] || {}).chu, m = chu && s[chu];
    if (!m || m.theo){ st.op = 0; continue; }
    const k = dem[chu] = (dem[chu] || 0) + 1;
    const ra = m.x <= 200 ? -1 : 1;
    const dx = (k % 2 ? 1 : -1) * ra * 26 * Math.ceil(k/2);
    st.x = Math.max(16, Math.min(384, m.x + dx));
    if (m.x < 0 || m.x > 400) st.x = m.x + dx;
    st.y = m.y - 14; st.s = m.s * .92; st.huong = m.huong;
    if (st.an == null || !st.an) st.op = m.op;
  }
  return s;
}
function trangThai(c, i, NV){
  const s = {};
  for (const id in (c.vai || {})) s[id] = apDung({...MAC, theo: (c.vai[id].vt ? 0 : ((NV[id]||{}).chu ? 1 : 0))}, c.vai[id]);
  xepTheo(s, NV);
  for (let j = 0; j <= i; j++){
    const doi = ((c.buoc || [])[j] || {}).doi || {};
    for (const id in doi){
      const moi = !s[id], d = doi[id] || {};
      s[id] = apDung(s[id] || {...MAC, op:(d.vt && d.vt !== 'theo') || d.an === 0 ? 1 : 0, theo:(NV[id]||{}).chu ? 1 : 0}, d);
      if (moi && d.vt && d.vt !== 'theo' && d.an == null) s[id].op = 1;
    }
    xepTheo(s, NV);
  }
  return s;
}

/* ---------- Vẽ nhân vật ---------- */
const MUC = '#2a1a17';
function hoa(x,y,r,c){
  return [0,72,144,216,288].map(a => `<circle cx="${r1(x+r*Math.cos(a*Math.PI/180))}" cy="${r1(y+r*Math.sin(a*Math.PI/180))}" r="${r1(r*.7)}" fill="${c}"/>`).join('')
    + `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(r*.45)}" fill="#f6d76b"/>`;
}
function mu(p,k,sil){
  const t = p.dau;
  if (t === 'mu' || t === 'longmu'){
    let m = `<path d="M-13 -12Q0 -34 13 -12Z" fill="${sil?k.ao:'#1b1b22'}"/><ellipse cy="-12" rx="17" ry="4.5" fill="${sil?k.ao:'#111'}"/>`;
    if (!sil) m += `<path d="M-11 -15Q0 -31 11 -15" stroke="#b3261e" stroke-width="4" fill="none"/><circle cy="-30" r="${t==='longmu'?4:2.6}" fill="${t==='longmu'?'#e8c24a':'#7a5a3a'}"/>`;
    return m;
  }
  const W = {lon:66,phuong:70,vua:54,nho:44,cungnu:30}[t] || 44;
  const top = t === 'cungnu' ? -27 : -36, bot = t === 'cungnu' ? -19 : -21;
  let m = `<path d="M-9 ${bot}H9L11 -11H-11Z" fill="${k.toc}"/><path d="M${-W/2} ${top}H${W/2}L${W/2-3} ${bot}H${-W/2+3}Z" fill="${sil?k.ao:'#1c1a30'}"/>`;
  if (sil) return m + (t === 'phuong' ? `<path d="M-12 ${top+2}Q0 ${top-18} 12 ${top+2}Z" fill="${k.ao}"/>` : '');
  m += `<path d="M${-W/2} ${top}H${W/2}" stroke="#3a3660" stroke-width="1.5"/>`;
  const n = t === 'cungnu' ? 1 : t === 'nho' ? 2 : t === 'vua' ? 3 : 4;
  const cs = p.hoa || ['#fff'], rr = (t === 'lon' || t === 'phuong') ? 3.4 : 2.8;
  for (let i = 0; i < n; i++) m += hoa(n === 1 ? 0 : -W/2 + 8 + i*(W-16)/(n-1), (top+bot)/2, rr, cs[i % cs.length]);
  if (t === 'phuong') m += `<path d="M-12 ${top+2}Q-4 ${top-18} 0 ${top-6}Q4 ${top-18} 12 ${top+2}Q0 ${top-4} -12 ${top+2}Z" fill="#e8c24a" stroke="#9a6a14" stroke-width=".8"/><circle cy="${top-9}" r="2.2" fill="#c0392b"/>`;
  if (p.tua) m += `<path d="M${W/2-4} ${bot}V${bot+34}M${W/2-8} ${bot}V${bot+30}" stroke="${p.tua}" stroke-width="1.6"/><circle cx="${W/2-4}" cy="${bot+35}" r="2" fill="${p.tua}"/><circle cx="${W/2-8}" cy="${bot+31}" r="2" fill="${p.tua}"/>`;
  return m;
}
function mat(bc,p){
  const ox = 2, L = -4+ox, R = 6+ox, y = -1, lip = p.nu ? '#b0303a' : '#8a5048';
  const st = `stroke="${MUC}" stroke-width="1.3" fill="none" stroke-linecap="round"`;
  const E = {
    mo: x => `<path d="M${x-3} ${y}Q${x} ${y-2.4} ${x+3} ${y}" ${st}/><circle cx="${x}" cy="${y+.2}" r="1.15" fill="${MUC}"/>`,
    lim: x => `<path d="M${x-3} ${y-.3}H${x+3}" ${st}/><path d="M${x-1.6} ${y+.3}Q${x} ${y+1.6} ${x+1.6} ${y+.3}Z" fill="${MUC}"/>`,
    tron: x => `<circle cx="${x}" cy="${y}" r="2.1" fill="#fff" stroke="${MUC}" stroke-width=".9"/><circle cx="${x}" cy="${y}" r="1" fill="${MUC}"/>`,
    nham: x => `<path d="M${x-3} ${y-.6}Q${x} ${y+1.8} ${x+3} ${y-.6}" ${st}/>`,
    liec: x => `<path d="M${x-3} ${y-.3}H${x+3}" ${st}/><path d="M${x+.2} ${y+.3}Q${x+1.5} ${y+1.6} ${x+2.8} ${y+.3}Z" fill="${MUC}"/>`
  };
  const may = (o,i,o2,i2) => `<path d="M${L-3.5} ${y+o}L${L+3.5} ${y+i}M${R-3.5} ${y+(i2??i)}L${R+3.5} ${y+(o2??o)}" ${st}/>`;
  const mieng = d => `<path d="${d}" stroke="${lip}" stroke-width="1.5" fill="none" stroke-linecap="round"/>`;
  const Q = {
    binh:['mo', may(-5.3,-5.6), mieng(`M${ox-2.4} 10Q${ox} 11.3 ${ox+2.4} 10`)],
    lanh:['lim', may(-5,-5), mieng(`M${ox-2.4} 10.4H${ox+2.4}`)],
    cuoi:['lim', may(-5.3,-5.6), mieng(`M${ox-3} 10.2Q${ox} 11.6 ${ox+3} 9`)],
    gian:['lim', may(-6.8,-4.2), mieng(`M${ox-3} 11.2Q${ox} 9.2 ${ox+3} 11.2`)],
    so:['tron', may(-4.8,-7), `<ellipse cx="${ox}" cy="10.5" rx="1.6" ry="1.3" fill="${lip}"/>`],
    khoc:['nham', may(-4.8,-7), mieng(`M${ox-3} 11.2Q${ox} 9.2 ${ox+3} 11.2`) + `<path d="M${L+1} ${y+3}q-1.4 3 0 4.4q1.4-1.4 0-4.4ZM${R+1} ${y+3}q-1.4 3 0 4.4q1.4-1.4 0-4.4Z" fill="#9ec9ea"/>`],
    kinh:['tron', may(-7.5,-7.8), `<ellipse cx="${ox}" cy="10.4" rx="2" ry="2.6" fill="${lip}"/>`],
    khinh:['liec', may(-5.3,-5.5,-7.6,-6.2), mieng(`M${ox-2.4} 10.5H${ox+.8}Q${ox+2.6} 10.2 ${ox+3.4} 8.8`)]
  };
  const q = Q[bc] || Q.binh;
  let h = E[q[0]](L) + E[q[0]](R) + q[1] + q[2] + `<path d="M${ox+.5} 3Q${ox+1.8} 5.5 ${ox} 6" stroke="#c89a84" stroke-width="1" fill="none"/>`;
  if (p.nu) h += `<ellipse cx="${L-1}" cy="5" rx="3" ry="1.4" fill="#e48f8f" opacity=".35"/><ellipse cx="${R+.5}" cy="5" rx="3" ry="1.4" fill="#e48f8f" opacity=".35"/>`;
  if (p.gia) h += `<path d="M${L-2.5} ${y+3}Q${L} ${y+4.2} ${L+2.5} ${y+3}M${R-2.5} ${y+3}Q${R} ${y+4.2} ${R+2.5} ${y+3}" stroke="#b88a74" stroke-width=".8" fill="none"/>`;
  return h;
}
function dao(prop,a){
  const w = c => `<g transform="translate(0 31) rotate(${r1(a)})">${c}</g>`;
  if (prop === 'tra') return w(`<ellipse cy="-4" rx="9" ry="2.2" fill="#ece6d8"/><path d="M-6 -12H6L4.4 -5H-4.4Z" fill="#f6f3ec" stroke="#3a62a8" stroke-width=".8"/><path d="M-6.6 -12.5Q0 -17 6.6 -12.5Z" fill="#f6f3ec" stroke="#3a62a8" stroke-width=".8"/><circle cy="-16.2" r="1.3" fill="#3a62a8"/>`);
  if (prop === 'do') return w(`<g transform="rotate(-70)"><path d="M-6 -12H6L4.4 -5H-4.4Z" fill="#f6f3ec" stroke="#3a62a8" stroke-width=".8"/></g><path d="M6 -6q14 -6 26 6" stroke="#b07a3a" stroke-width="2.2" fill="none" stroke-dasharray="3 3" opacity=".85"/>`);
  if (prop === 'khan') return w(`<path d="M-1 2Q8 12 3 26L-6 24Q-1 13 -7 3Z" fill="#f5f0e2" stroke="#d6c9a8" stroke-width=".6"/>`);
  if (prop === 'hop') return w(`<rect x="-10" y="-14" width="20" height="12" rx="2" fill="#7a1f17" stroke="#d4a24c"/><path d="M-10 -9H10" stroke="#d4a24c"/>`);
  return '';
}
function tay(x,y,a1,a2,k,p,prop,sil){
  let f = `<path d="M-5.5 0H5.5L6.5 24H-6.5Z" fill="${k.ao}"/><path d="M-7 21H7L7.6 27.5H-7.6Z" fill="${k.vien}"/><circle cy="31" r="4.4" fill="${k.da}"/>`;
  if (p.hg && !sil) f += `<path d="M-1.6 33L-2.4 42M1.4 33.5L1.6 42.5" stroke="#d9b24a" stroke-width="1.5" stroke-linecap="round"/>`;
  if (prop && !sil) f += dao(prop, a1+a2);
  return `<g transform="translate(${x} ${r1(y)}) rotate(${r1(-a1)})"><path d="M-6 -3H6L5.8 30H-5.8Z" fill="${k.ao}"/><g transform="translate(0 28) rotate(${r1(-a2)})">${f}</g></g>`;
}
function dau(st,p,k,sil,hY){
  let h = '';
  if (p.nu && p.dau !== 'cungnu') h += `<path d="M-6 10Q-22 16 -16 30Q-6 30 -4 16Z" fill="${k.toc}"/>`;
  h += `<ellipse rx="13.5" ry="16.5" fill="${k.da}"/>`;
  if (st.mat) h += `<ellipse cy="-2" rx="14.5" ry="17" fill="${k.toc}"/>`;
  else {
    h += `<path d="M-14 -1Q-16 -19 0 -18.5Q16 -19 14 -1Q11 -10 1 -11.5Q-10 -11 -14 -1Z" fill="${k.toc}"/>`;
    if (!sil) h += mat(st.bc, p);
    if (p.nu && !sil) h += `<circle cx="-13" cy="6" r="1.3" fill="#f3efe6"/><circle cx="-13" cy="9.6" r="1.3" fill="#f3efe6"/>`;
  }
  return `<g transform="translate(0 ${r1(hY)}) rotate(${r1(st.ng)})">${h}${mu(p,k,sil)}</g>`;
}
function nguoi(nv, st, sil, noi){
  const p = PHUC[st.phuc || (nv && nv.phuc)] || PHUC.cungnu;
  const k = sil ? {ao:'#0b0606',vien:'#0b0606',da:'#0b0606',toc:'#0b0606'} : {ao:p.ao,vien:p.vien,da:'#f2d7c0',toc:'#171112'};
  const d = st.d, wY = -95+d, shY = -150+d, nkY = -160+d, hY = -178+d;
  const hw = 29 + d*.35, xAt = y => 19 + (hw-19)*(y-wY)/(-wY);
  let o = `<ellipse cy="2" rx="${r1(hw+6)}" ry="6" fill="#000" opacity="${sil?.5:.3}"/>`;
  if (noi) o += `<ellipse cy="2" rx="${r1(hw+24)}" ry="12" fill="url(#sang)"/>`;
  if (d < 20 && !st.ngoi){
    if (p.giay && !sil) o += [-9,9].map(x => `<path d="M${x-5} -1H${x+5}L${x+2} 8H${x-2}Z" fill="${k.vien}"/>`).join('');
    else o += `<rect x="-14" y="-1" width="28" height="4" fill="#111"/>`;
  }
  o += `<path d="M-19 ${r1(wY)}H19L${r1(hw)} 0H${r1(-hw)}Z" fill="${k.ao}"/><path d="M${r1(-xAt(-9))} -9H${r1(xAt(-9))}L${r1(hw)} 0H${r1(-hw)}Z" fill="${k.vien}"/>`;
  if (p.long && !sil) o += `<path d="M${r1(-hw-1)} -4H${r1(hw+1)}" stroke="#fffaf0" stroke-width="7" stroke-linecap="round"/>`;
  if (p.theu && !sil) o += [[-10,.45],[11,.3],[-3,.16]].map(([x,f]) => `<circle cx="${x}" cy="${r1(wY*f)}" r="3.2" fill="none" stroke="${k.vien}" stroke-width="1.2" opacity=".7"/>`).join('');
  let u = `<path d="M-8 ${r1(nkY+2)}H8L21 ${r1(shY+5)}L19 ${r1(wY+2)}H-19L-21 ${r1(shY+5)}Z" fill="${k.ao}"/><path d="M0 ${r1(nkY+6)}Q15 ${r1(nkY+11)} 19 ${r1(shY+30)}" stroke="${k.vien}" stroke-width="3" fill="none"/>`;
  if (p.long && !sil) u += `<path d="M-10 ${r1(nkY+4)}H10" stroke="#fffaf0" stroke-width="6" stroke-linecap="round"/>`;
  if (p.bo && !sil) u += `<rect x="-10" y="${r1(shY+14)}" width="20" height="20" fill="${k.vien}" opacity=".8"/>`;
  u += `<rect x="-5" y="${r1(nkY-6)}" width="10" height="10" fill="${k.da}"/><path d="M-9 ${r1(nkY+1)}H9L10 ${r1(nkY+6)}H-10Z" fill="${k.vien}"/>`;
  u += dau(st,p,k,sil,hY) + tay(-19, shY+6, st.b1, st.b2, k, p, '', sil) + tay(19, shY+6, st.f1, st.f2, k, p, st.prop, sil);
  if (st.prop === 'chi' && !sil) u += `<rect x="-22" y="${r1(shY+20)}" width="44" height="15" rx="2" fill="#e8c24a" stroke="#8a5a12"/><path d="M-24 ${r1(shY+19)}V${r1(shY+36)}M24 ${r1(shY+19)}V${r1(shY+36)}" stroke="#6b3d10" stroke-width="3"/>`;
  o += `<g transform="rotate(${r1(st.lean)} 0 ${r1(wY)})">${u}</g>`;
  return `<g transform="translate(${r1(st.x)} ${r1(st.y)}) rotate(${r1(st.rot||0)}) scale(${r1(st.s*st.huong*100)/100} ${r1(st.s*100)/100})" opacity="${r1(st.op*100)/100}">${o}</g>`;
}
function nhanTen(ten, st, noi){
  const y = Math.max(16, st.y + (-232 + st.d)*st.s), w = ten.length*7.2 + 16;
  return `<g transform="translate(${r1(Math.max(w/2+2, Math.min(398-w/2, st.x)))} ${r1(y)})"><rect x="${r1(-w/2)}" y="-13" width="${r1(w)}" height="20" rx="10" fill="${noi?'#d4a24c':'#140b0ad0'}"/><text y="2" text-anchor="middle" font-size="13" font-family="Noto Serif,serif" fill="${noi?'#1a0d0b':'#f3e7d3'}">${esc(ten)}</text></g>`;
}

/* ---------- Bối cảnh ---------- */
const THEME = {
  'khon-ninh':{tuong:'#4a1010',nhan:'#c9962e',cot:'#8e1f1a',san:'#3b3330'},
  'vinh-tho':{tuong:'#14254a',nhan:'#c3cad6',cot:'#7a1f1f',san:'#2e3038'},
  'tu-ninh':{tuong:'#33204a',nhan:'#d4a84a',cot:'#8e1f1a',san:'#3a3236'},
  'dien-hy':{tuong:'#1c3f3a',nhan:'#d8e6df',cot:'#7d211b',san:'#2f3533'},
  'duc-khon':{tuong:'#5a1d0e',nhan:'#e8c27a',cot:'#8e1f1a',san:'#3b302b'},
  'tru-tu':{tuong:'#4d2a33',nhan:'#f0d3d9',cot:'#8a2a26',san:'#3a3032'},
  'chung-tuy':{tuong:'#2f2d36',nhan:'#b9b4c6',cot:'#7a2420',san:'#33313a'},
  'ham-phuc':{tuong:'#3a2e22',nhan:'#cdb58a',cot:'#7d211b',san:'#35302a'},
  'canh-duong':{tuong:'#3c3a1c',nhan:'#e3d48a',cot:'#7d211b',san:'#35332a'},
  'duong-tam':{tuong:'#3d2a0e',nhan:'#e3b521',cot:'#8e1f1a',san:'#3a3328'},
  'can-thanh':{tuong:'#3d2a0e',nhan:'#e3b521',cot:'#8e1f1a',san:'#3a3328'}
};
function dien(t){
  let s = `<rect width="400" height="460" fill="${t.tuong}"/><rect width="400" height="58" fill="#0d0707" opacity=".55"/>`;
  for (let i = 0; i < 10; i++) s += `<rect x="${i*40+6}" y="12" width="28" height="28" fill="none" stroke="${t.nhan}" stroke-opacity=".5"/><circle cx="${i*40+20}" cy="26" r="6" fill="${t.nhan}" opacity=".35"/>`;
  for (const x of [22,300]) s += `<rect x="${x}" y="78" width="78" height="150" fill="#f6e2b8" opacity=".12"/><rect x="${x}" y="78" width="78" height="150" fill="url(#luoi)"/><rect x="${x}" y="78" width="78" height="150" fill="none" stroke="${t.nhan}" stroke-width="3" stroke-opacity=".6"/>`;
  s += `<rect x="118" y="70" width="164" height="170" fill="${t.nhan}" opacity=".9"/><rect x="126" y="78" width="148" height="154" fill="none" stroke="#2a1410" stroke-width="2" opacity=".5"/><path d="M175 78V232M225 78V232" stroke="#2a1410" stroke-width="2" opacity=".45"/><circle cx="200" cy="140" r="30" fill="none" stroke="#2a1410" stroke-opacity=".45" stroke-width="3"/><circle cx="200" cy="140" r="16" fill="#2a1410" opacity=".18"/>`;
  s += `<rect x="104" y="58" width="12" height="190" fill="${t.cot}"/><rect x="284" y="58" width="12" height="190" fill="${t.cot}"/><path d="M0 246H400V460H0Z" fill="${t.san}"/>`;
  for (const y of [262,284,312,348,394,450]) s += `<path d="M0 ${y}H400" stroke="#000" stroke-opacity=".28"/>`;
  for (let x = -400; x <= 800; x += 60) s += `<path d="M${200+(x-200)*.45} 246L${x} 460" stroke="#000" stroke-opacity=".22"/>`;
  s += `<path d="M170 246H230L292 460H108Z" fill="#7d1a1a" opacity=".85"/><path d="M176 246L120 460M224 246L280 460" stroke="${t.nhan}" stroke-width="2" opacity=".7"/><path d="M112 238H288L300 256H100Z" fill="#1a0c09" opacity=".55"/>`;
  for (const x of [0,378]) s += `<rect x="${x}" width="22" height="460" fill="${t.cot}"/><rect x="${x}" y="60" width="22" height="7" fill="${t.nhan}" opacity=".75"/><rect x="${x}" y="400" width="22" height="7" fill="${t.nhan}" opacity=".75"/>`;
  return s;
}
function mai(x1,x2,y,h){ /* mái ngói lưu ly vàng hai tầng */
  const w = x2-x1, c = (x1+x2)/2;
  return `<path d="M${x1-14} ${y}Q${c} ${y-10} ${x2+14} ${y}L${x2-10} ${y-h}H${x1+10}Z" fill="#d8a93a"/>`
    + Array.from({length:Math.floor(w/9)}, (_,i) => `<path d="M${x1+6+i*9} ${y-2}L${x1+12+i*9} ${y-h+2}" stroke="#a87a1e" stroke-width="1.2" opacity=".7"/>`).join('')
    + `<path d="M${x1-14} ${y}Q${c} ${y-10} ${x2+14} ${y}" stroke="#7a5414" stroke-width="2" fill="none"/>`
    + `<path d="M${x1+6} ${y-h}H${x2-6}" stroke="#7a5414" stroke-width="4"/><path d="M${x1+2} ${y-h-4}l-8 -6M${x2-2} ${y-h-4}l8 -6" stroke="#7a5414" stroke-width="3"/>`;
}
function san(t){
  let s = `<rect width="400" height="460" fill="url(#troi-sang)"/>`;
  s += mai(60,340,170,46) + `<rect x="74" y="168" width="252" height="10" fill="#2a6a5a"/>` + mai(100,300,124,30);
  s += `<rect x="70" y="176" width="260" height="78" fill="#9c2a1e"/>`;
  for (let x = 78; x <= 318; x += 30) s += `<rect x="${x}" y="176" width="7" height="78" fill="#7a1f17"/>`;
  for (let x = 88; x < 318; x += 30) s += `<rect x="${x}" y="186" width="18" height="60" fill="url(#luoi)" opacity=".8"/>`;
  s += `<rect x="40" y="254" width="320" height="10" fill="#ece7dc"/><path d="M28 264H372L392 300H8Z" fill="#e2dccd"/>`;
  for (let x = 44; x <= 356; x += 16) s += `<rect x="${x}" y="244" width="4" height="12" fill="#f4f0e6"/>`;
  s += `<path d="M168 254H232L246 300H154Z" fill="#cfc7b4"/>`;
  for (let y = 262; y < 300; y += 7) s += `<path d="M${168-(y-254)*.3} ${y}H${232+(y-254)*.3}" stroke="#a9a08a" stroke-width="1"/>`;
  s += `<path d="M0 300H400V460H0Z" fill="#b9ae99"/>`;
  for (const y of [318,342,374,414]) s += `<path d="M0 ${y}H400" stroke="#8c8270" stroke-opacity=".5"/>`;
  for (let x = -300; x <= 700; x += 50) s += `<path d="M${200+(x-200)*.5} 300L${x} 460" stroke="#8c8270" stroke-opacity=".4"/>`;
  s += `<path d="M175 300H225L250 460H150Z" fill="#cdc3ad"/>`;
  for (const x of [56,344]) s += `<ellipse cx="${x}" cy="322" rx="20" ry="5" fill="#3a2e1a"/><path d="M${x-20} 322Q${x} 352 ${x+20} 322Z" fill="#5a4a2a"/><rect x="${x-2}" y="306" width="4" height="12" fill="#5a4a2a"/>`;
  s += `<rect width="12" height="460" fill="#9c2a1e"/><rect x="388" width="12" height="460" fill="#9c2a1e"/>`;
  return s;
}
function cungdao(){
  return `<rect width="400" height="460" fill="url(#troi-sang)"/>` + mai(120,280,150,22)
    + `<path d="M0 30L168 170V292L0 460Z" fill="#9c2a1e"/><path d="M400 30L232 170V292L400 460Z" fill="#8f2519"/>`
    + `<path d="M0 22L168 164V172L0 40Z" fill="#d8a93a"/><path d="M400 22L232 164V172L400 40Z" fill="#c99a2e"/>`
    + `<path d="M168 292H232L400 460H0Z" fill="#7a746b"/>`
    + [310,335,370,420].map(y => `<path d="M${168-(y-292)} ${y}H${232+(y-292)}" stroke="#000" stroke-opacity=".18"/>`).join('')
    + `<rect x="180" y="214" width="40" height="78" fill="#6b1a12"/><rect x="176" y="206" width="48" height="10" fill="#d8a93a"/><circle cx="196" cy="256" r="2" fill="#e8c24a"/><circle cx="204" cy="256" r="2" fill="#e8c24a"/>`
    + `<rect x="60" y="190" width="4" height="40" fill="#3a1a0e"/><rect x="52" y="230" width="20" height="26" rx="6" fill="#e2572a"/><circle cx="62" cy="243" r="30" fill="url(#lua)" opacity=".55"/>`;
}
function vuon(){
  return `<rect width="400" height="460" fill="url(#troi-sang)"/>` + mai(0,170,148,18)
    + `<rect y="150" width="400" height="60" fill="#8e2a20"/><rect y="140" width="400" height="12" fill="#d8a93a"/>`
    + `<path d="M0 210H400V460H0Z" fill="#a39a86"/><path d="M150 460Q190 330 230 210H250Q230 330 260 460Z" fill="#cfc5ae"/>`
    + `<path d="M20 260Q30 190 80 200Q110 170 130 230Q140 270 110 280H30Z" fill="#6b6c70"/><path d="M40 250Q60 215 90 228" stroke="#4a4b50" stroke-width="3" fill="none"/>`
    + `<path d="M276 162L320 128L364 162Z" fill="#d8a93a"/><path d="M276 162L320 128L364 162" stroke="#7a5414" stroke-width="2" fill="none"/><rect x="290" y="160" width="60" height="70" fill="none" stroke="#9c2a1e" stroke-width="5"/><path d="M286 230H354" stroke="#9c2a1e" stroke-width="6"/>`
    + `<path d="M335 460Q330 330 360 250Q350 230 380 210" stroke="#3a2418" stroke-width="9" fill="none"/>`
    + [[360,250],[372,228],[384,212],[350,280],[340,305],[392,240]].map(([x,y]) => hoa(x,y,4,'#f2c6cf')).join('');
}
function tam(t){
  return `<rect width="400" height="460" fill="${t.tuong}"/><rect x="40" y="70" width="110" height="130" fill="#0d1430" opacity=".9"/><circle cx="110" cy="110" r="18" fill="#f3e9c8"/><rect x="40" y="70" width="110" height="130" fill="url(#luoi)"/>`
    + `<path d="M0 250H400V460H0Z" fill="${t.san}"/><rect x="230" y="80" width="160" height="220" fill="#3a1a0e"/><rect x="240" y="96" width="140" height="190" fill="${t.nhan}" opacity=".55"/><path d="M240 96Q275 200 252 286M380 96Q345 200 368 286" stroke="${t.nhan}" stroke-width="10" fill="none" opacity=".8"/>`
    + `<rect x="60" y="250" width="50" height="40" fill="#3a1a0e"/><rect x="78" y="228" width="14" height="22" rx="4" fill="#f3d36b"/><circle cx="85" cy="232" r="34" fill="url(#lua)" opacity=".5"/>`;
}
function anhSang(thoi){
  if (thoi === 'dem') return `<rect width="400" height="460" fill="#0a1030" opacity=".48"/><circle cx="40" cy="150" r="60" fill="url(#lua)" opacity=".5"/><circle cx="360" cy="150" r="60" fill="url(#lua)" opacity=".5"/>`;
  if (thoi === 'chieu') return `<rect width="400" height="460" fill="#e0782a" opacity=".12"/>`;
  if (thoi === 'trua') return `<rect width="400" height="460" fill="#fff6dc" opacity=".05"/>`;
  return `<rect width="400" height="460" fill="#ffd9a0" opacity=".06"/>`;
}
function veNen(n){
  n = n || {};
  const t = THEME[n.cung] || THEME['khon-ninh'];
  const f = {dien:() => dien(t), san:() => san(t), cungdao, vuon, tam:() => tam(t)}[n.loai] || (() => dien(t));
  let s = f();
  if (n.thoi === 'dem') s = s.replace(/url\(#troi-sang\)/g, 'url(#troi-dem)');
  if (n.thoi === 'chieu') s = s.replace(/url\(#troi-sang\)/g, 'url(#troi-chieu)');
  return s + anhSang(n.thoi);
}
function vat(loai, x, y, s){
  const tf = `translate(${r1(x)} ${r1(y)}) scale(${s||1})`;
  if (loai === 'phuong-toa') return `<g transform="${tf}"><path d="M-72 0H72L64 -14H-64Z" fill="#3a1a12" stroke="#d4a24c"/><path d="M-48 -150Q0 -174 48 -150L50 -50H-50Z" fill="#7a1f17" stroke="#d4a24c" stroke-width="3"/><path d="M-38 -140Q0 -160 38 -140L40 -62H-40Z" fill="none" stroke="#d4a24c" stroke-opacity=".6"/><circle cy="-110" r="14" fill="none" stroke="#d4a24c" stroke-width="2"/><rect x="-62" y="-92" width="10" height="50" fill="#7a1f17" stroke="#d4a24c"/><rect x="52" y="-92" width="10" height="50" fill="#7a1f17" stroke="#d4a24c"/><rect x="-56" y="-58" width="112" height="16" rx="3" fill="#c79a2a"/><rect x="-50" y="-42" width="100" height="28" fill="#5a1610"/></g>`;
  if (loai === 'ghe') return `<g transform="${tf}"><rect x="-24" y="-118" width="48" height="76" rx="4" fill="#4a2414" stroke="#2a120a"/><rect x="-18" y="-110" width="36" height="58" fill="#8a2a1f" opacity=".85"/><rect x="-30" y="-48" width="60" height="9" fill="#5a2c18"/><rect x="-28" y="-40" width="5" height="40" fill="#3a1a0e"/><rect x="23" y="-40" width="5" height="40" fill="#3a1a0e"/><rect x="-30" y="-12" width="60" height="4" fill="#3a1a0e"/></g>`;
  if (loai === 'ban') return `<g transform="${tf}"><rect x="-26" y="-40" width="52" height="7" fill="#5a2c18"/><rect x="-22" y="-33" width="4" height="33" fill="#3a1a0e"/><rect x="18" y="-33" width="4" height="33" fill="#3a1a0e"/><path d="M-6 -50H6L4.4 -43H-4.4Z" fill="#f6f3ec" stroke="#3a62a8" stroke-width=".8"/></g>`;
  if (loai === 'chau-than') return `<g transform="${tf}"><circle cy="-34" r="44" fill="url(#lua)" opacity=".5"/><rect x="-16" y="-22" width="4" height="22" fill="#5a4318"/><rect x="12" y="-22" width="4" height="22" fill="#5a4318"/><path d="M-22 -32Q0 -8 22 -32Z" fill="#7a5a22"/><ellipse cy="-32" rx="22" ry="6" fill="#9a7a32"/><ellipse cy="-33" rx="17" ry="4" fill="#e2572a"/><circle cx="-5" cy="-34" r="2" fill="#ffd36b"/><circle cx="6" cy="-33" r="1.6" fill="#ffd36b"/></g>`;
  if (loai === 'den') return `<g transform="${tf}"><circle cy="-30" r="36" fill="url(#lua)" opacity=".6"/><rect x="-2" y="-60" width="4" height="14" fill="#3a1a0e"/><rect x="-10" y="-46" width="20" height="26" rx="6" fill="#e2572a"/></g>`;
  return '';
}
function noiThat(c){
  let s = '';
  if ((c.nen || {}).loai === 'dien'){
    const [x,y,sc] = SLOT['chu-toa'];
    s += vat('phuong-toa', x, y, sc);
    for (const k of ['trai-1','phai-1','trai-2','phai-2']){ const [a,b,t] = SLOT[k]; s += vat('ghe', a, b, t*1.02); }
  }
  for (const v of (c.vat || [])){
    const p = SLOT[v.vt] || SLOT['giua-3'];
    const dx = v.loai === 'chau-than' ? 42 : v.loai === 'ban' ? 36 : 0;
    s += vat(v.loai, p[0] + dx, p[1] - 4, p[2] * .85);
  }
  return s;
}

/* ---------- Bản đồ Tử Cấm Thành (viewBox 400×700) ---------- */
function dongChu(ten, w){
  if (ten.length*7 <= w - 4) return [ten];
  const t = ten.split(' ');
  if (t.length < 2) return [ten];
  if (w <= 56 && t.length <= 2) return t;
  const h = Math.ceil(t.length/2);
  return [t.slice(0,h).join(' '), t.slice(h).join(' ')];
}
function banDo(C, hd, noiBan, chon){
  let s = `<rect width="400" height="700" fill="#3c5a66"/><rect x="8" y="18" width="384" height="666" fill="#8e2a20"/><rect x="14" y="24" width="372" height="654" fill="#d9ceb4"/>`;
  s += `<rect x="176" y="58" width="48" height="600" fill="#ebe3cf"/>`;
  s += `<rect x="24" y="76" width="130" height="150" fill="#cdbf9f"/><rect x="250" y="76" width="126" height="150" fill="#cdbf9f"/>`;
  s += `<path d="M14 372H386" stroke="#8e2a20" stroke-width="5"/><text x="378" y="366" text-anchor="end" font-size="13" fill="#5a2a1e" font-family="Noto Serif,serif">↑ Hậu cung</text><text x="378" y="390" text-anchor="end" font-size="13" fill="#5a2a1e" font-family="Noto Serif,serif">↓ Tiền triều</text>`;
  for (const k in C){
    const c = C[k], x = c.x - c.w/2, y = c.y - c.h/2;
    const fill = c.loai === 'vuon' ? '#5f7d55' : c.loai === 'mon' ? '#6b1a12' : '#a3322a';
    const sel = k === chon;
    s += `<g class="cung" data-k="${k}" tabindex="0" role="button" aria-label="${esc(c.ten)}">`;
    s += `<rect x="${x}" y="${y}" width="${c.w}" height="${c.h}" rx="3" fill="${fill}" stroke="${sel ? '#ffe08a' : '#5a1a12'}" stroke-width="${sel ? 3 : 1.5}"/>`;
    if (c.loai !== 'vuon') s += `<rect x="${x}" y="${y}" width="${c.w}" height="7" fill="#d8a93a"/>`;
    const ls = dongChu(c.ten, c.w), lh = 14, y0 = c.y + 5 - (ls.length-1)*lh/2;
    s += ls.map((l,i) => `<text x="${c.x}" y="${y0 + i*lh}" text-anchor="middle" font-size="13" fill="#fbf3e2" font-family="Noto Serif,serif">${esc(l)}</text>`).join('');
    if (hd[k]) s += `<circle class="nhay" cx="${x + c.w - 4}" cy="${y + 4}" r="7" fill="#ffd36b" stroke="#5a1a12" stroke-width="1.5"/>`;
    if (k === noiBan) s += `<circle cx="${x + 6}" cy="${y + 6}" r="8" fill="#c0392b" stroke="#fbf3e2" stroke-width="2"/>`;
    s += `</g>`;
  }
  return s;
}

return {PHUC, TT, DS_TT, DS_BC, SLOT, DS_VT, MAC, SO, apDung, trangThai, khung, dNen, nguoi, nhanTen, veNen, noiThat, banDo, esc, THEME};
})();
