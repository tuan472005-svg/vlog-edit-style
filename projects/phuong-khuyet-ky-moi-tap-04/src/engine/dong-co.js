/* Phượng Khuyết Ký — bộ vẽ: trang phục, nhân vật, bối cảnh theo mùa và thời tiết, bản đồ ba vùng */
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
  phitan2:{ao:'#d98f8f',vien:'#fbefe8',dau:'nho',hoa:['#ffffff','#f2b8b8'],nu:1,giay:1},
  phitan3:{ao:'#7fa6c9',vien:'#eef3f8',dau:'nho',hoa:['#ffffff','#bcd4ea'],nu:1,giay:1},
  phitan4:{ao:'#e0b46e',vien:'#fbf3e2',dau:'nho',hoa:['#ffffff','#f4d9a2'],nu:1,giay:1},
  phitan5:{ao:'#6fae8e',vien:'#eef6f1',dau:'nho',hoa:['#ffffff','#b7dcc8'],nu:1,giay:1},
  phitan6:{ao:'#b98fb9',vien:'#f6eef6',dau:'nho',hoa:['#ffffff','#e2c4e2'],nu:1,giay:1},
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
  hoangthuong:{ao:'#e2b322',vien:'#1d3a86',dau:'longmu',theu:1},
  thivi:{ao:'#3a4a6a',vien:'#c9b26a',dau:'mu',bo:1},
  /* ngoài cung: tướng lĩnh, triều thần, ngoại tộc, mệnh phụ */
  tuongquan:{ao:'#6a1f1a',vien:'#c9a24a',dau:'giapmu',giap:'#9aa0a8',ky:1,rau:1},
  tuongquan2:{ao:'#1f3a5a',vien:'#b9a46a',dau:'giapmu',giap:'#8a8f96',ky:1},
  linh:{ao:'#6a5a3a',vien:'#a8945a',dau:'nonlinh',giap:'#7a7266',ky:1},
  quocsu:{ao:'#1a2438',vien:'#c9a24a',dau:'quanmu',bo:1,trieuChau:1,theu:1,gia:1,rau:1},
  daithan:{ao:'#24202e',vien:'#9a8a5a',dau:'quanmu',bo:1,trieuChau:1,rau:1},
  daithan2:{ao:'#2a2a3e',vien:'#a89a6a',dau:'quanmu',bo:1,dinh:'#2f86c8'},
  sugia:{ao:'#5a3a24',vien:'#d9c8a0',dau:'mulong',long:1,longMau:'#cdb48a',ky:1,rau:1},
  khahan:{ao:'#3a1a1a',vien:'#c9a24a',dau:'mulong',long:1,longMau:'#e0d0b0',ky:1,theu:1,rau:1},
  vuongtu:{ao:'#2a4a3a',vien:'#e0c890',dau:'mulong',long:1,longMau:'#efe4cc',ky:1},
  congchuangoai:{ao:'#a8322a',vien:'#f0d8a0',dau:'mulongnu',long:1,longMau:'#f2ead8',nu:1,ky:1,bim:1,hoa:['#2fb5a5','#f4c542']},
  phunhan:{ao:'#6a4a7a',vien:'#efe2d0',dau:'vua',hoa:['#f2d36b','#ffffff'],nu:1,giay:1,gia:1},
  phunhan2:{ao:'#3a6a6a',vien:'#eef0ea',dau:'nho',hoa:['#ffffff','#c8e0d8'],nu:1,giay:1},
  tieuthu:{ao:'#e8b4c4',vien:'#fff4ec',dau:'nho',hoa:['#ffffff','#f6c8d4'],nu:1,giay:1},
  nisu:{ao:'#8a8478',vien:'#a9a396',dau:'ni',nu:1},
  /* hoàng tự */
  aca1:{ao:'#3d6fa8',vien:'#e8c24a',dau:'mutre',tre:1,giay:1},
  aca2:{ao:'#b8402a',vien:'#f2d58a',dau:'mutre',tre:1,giay:1},
  aca3:{ao:'#5a8f6a',vien:'#f0e2b0',dau:'mutre',tre:1,giay:1},
  aca4:{ao:'#e2b84a',vien:'#c0392b',dau:'mutre',tre:1,giay:1},
  aca5:{ao:'#6a5aa8',vien:'#f0d890',dau:'mutre',tre:1,giay:1},
  congchua:{ao:'#e99ab0',vien:'#fff1e0',dau:'nho',hoa:['#ffffff','#f6c1d0'],nu:1,tre:1,giay:1},
  congchua2:{ao:'#f0b880',vien:'#fff6e8',dau:'nho',hoa:['#ffffff','#f8d8b0'],nu:1,tre:1,giay:1}
};

/* ---------- Trang phục theo phẩm cấp và theo dịp ----------
   Mỗi người giữ màu riêng; đồ trang sức và kiểu đầu tăng theo cấp.
   Dịp (ph): thuong · trieu (triều phục) · tam (tẩm y) · tang (tang phục) · toi (tháo trâm tạ tội)
             lanh (áo vải Lãnh cung) · choang (áo choàng lông) · ky (kỵ phục đi săn) · tho (áo thô Tân Giả Khố) */
const BAC = {hh:9,hqp:8,qp:7,phi:6,tan:5,qn:4,tt:3,du:2,qnt:1};
const TRIEU = {hh:'#f2c230',hqp:'#f2c230',qp:'#e0a526',phi:'#e0a526',tan:'#c9a45c',qn:'#c9a45c'};
const DS_PH = ['thuong','trieu','tam','tang','toi','lanh','choang','ky','tho'];
function toi(hex, f){ /* làm tối (f<1) hoặc sáng (f>1) một màu */
  const n = parseInt(String(hex).slice(1), 16); if (isNaN(n)) return hex;
  const c = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.max(0, Math.min(255, Math.round(f < 1 ? v*f : v + (255-v)*(f-1)))));
  return '#' + c.map(v => v.toString(16).padStart(2,'0')).join('');
}
function phucCua(nv, st){
  nv = nv || {}; st = st || {};
  const p = {...(PHUC[st.phuc || nv.phuc] || PHUC.cungnu)};
  const b = BAC[nv.pc] || 0;
  if (b && p.nu){
    p.hoa = [...(p.hoa || ['#ffffff'])];
    if (b <= 2) Object.assign(p, {dau:'nho', hoa:p.hoa.slice(0,1), hg:0, theu:0, tua:0, chau:0, diemThuy:0, phuongNho:0, tram:'#c9ced6'});
    else if (b === 3) Object.assign(p, {dau:'nho', hoa:p.hoa.slice(0,2), hg:0, theu:0, tua:0, chau:0, diemThuy:0, phuongNho:0, tram:'#c9ced6'});
    else if (b === 4) Object.assign(p, {dau:'vua', hg:1, hgMau:'#c9ced6', theu:0, tua:0, chau:0, diemThuy:1, phuongNho:0});
    else if (b === 5) Object.assign(p, {dau:'vua', hg:1, hgMau:'#d9b24a', theu:1, tua:p.tua || p.vien, chau:0, diemThuy:1, phuongNho:0});
    else if (b === 6) Object.assign(p, {dau:'lon', hg:1, hgMau:'#d9b24a', theu:1, tua:p.tua || p.vien, chau:1, diemThuy:1, phuongNho:0});
    else if (b === 7) Object.assign(p, {dau:'lon', hg:1, hgMau:'#e8c24a', theu:1, tua:p.tua || '#e8c24a', chau:1, diemThuy:1, phuongNho:1});
    else Object.assign(p, {dau:'phuong', hg:1, hgMau:'#e8c24a', theu:1, tua:p.tua || '#e8c24a', chau:1, diemThuy:1});
  }
  if (nv.thai) p.bung = 1;
  const ph = DS_PH.includes(st.ph) ? st.ph : DS_PH.includes(nv.dip) ? nv.dip : 'thuong';
  if (ph === 'trieu'){
    if (p.nu && !p.tre && (b >= 4 || nv.phuc === 'thaihau')) Object.assign(p, {ao: TRIEU[nv.pc] || '#f2c230', vien:'#2a3352', dau: b >= 4 || nv.phuc === 'thaihau' ? 'trieu' : p.dau, theu:1, trieuChau: b >= 5 || nv.phuc === 'thaihau' ? 1 : 0});
    else if (nv.phuc === 'hoangthuong') Object.assign(p, {ao:'#f2c230', vien:'#2a3352', dau:'trieuMu', trieuChau:1});
  } else if (ph === 'tam'){
    Object.assign(p, {ao: p.nu ? toi(p.ao, 1.72) : '#efe6cc', vien: p.nu ? toi(p.ao, 1.45) : '#d9cba4', dau: p.nu ? 'xoa' : 'khong', hg:0, theu:0, tua:0, chau:0, long:0, trieuChau:0});
  } else if (ph === 'tang'){
    Object.assign(p, {ao:'#efede6', vien:'#d9d5ca', hoa:['#ffffff'], hg:0, theu:0, tua:0, chau:0, diemThuy:0, phuongNho:0, long:0, trieuChau:0});
    if (p.nu && p.dau !== 'cungnu') p.dau = 'nho';
  } else if (ph === 'toi'){
    Object.assign(p, {dau: p.nu ? 'xoa' : p.dau, vien: toi(p.ao, .85), hg:0, theu:0, tua:0, chau:0, diemThuy:0, phuongNho:0, long:0});
  } else if (ph === 'lanh'){
    Object.assign(p, {ao:'#7d786c', vien:'#9a9486', dau: p.nu ? 'bui' : p.dau, hoa:[], hg:0, theu:0, tua:0, chau:0, diemThuy:0, phuongNho:0, long:0, giay:0});
  } else if (ph === 'tho'){
    Object.assign(p, {ao:'#8b8578', vien:'#a8a294', dau: p.nu ? 'cungnu' : p.dau, hoa:['#a8a294'], hg:0, theu:0, tua:0, chau:0, long:0});
  } else if (ph === 'choang'){
    p.choang = toi(p.ao, .62);
  } else if (ph === 'ky'){
    Object.assign(p, {ky:1, dau: p.nu || p.dau === 'longmu' ? 'kymu' : p.dau, tua:0, chau:0, theu:0});
  }
  return p;
}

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
  'lui-lai':{lean:-8,ng:-8,f1:60,f2:40},
  'bong-con':{lean:3,ng:6,b1:48,b2:78,f1:40,f2:96,prop:'be'},
  /* hỷ nộ ái ố */
  'khoc-lon':{b1:150,b2:-36,f1:-150,f2:36,keys:[{lean:6,ng:8},{lean:12,ng:16},{lean:8,ng:10},{lean:10,ng:14}]},
  'gao-khoc':{b1:30,b2:20,f1:-30,f2:-20,keys:[{lean:-4,ng:-10},{lean:-8,ng:-18},{lean:-6,ng:-14}]},
  'ngoi-khoc':{d:60,lean:16,ng:20,b1:150,b2:-36,f1:-150,f2:36},
  'dam-nguc':{lean:8,ng:12,b1:20,b2:30,keys:[{f1:34,f2:-96},{f1:10,f2:-124},{f1:34,f2:-96},{f1:10,f2:-124}]},
  'om-nguc':{lean:6,ng:8,f1:10,f2:-124},
  'om-dau':{lean:6,ng:14,b1:165,b2:-60,f1:-165,f2:60},
  'om-tran':{lean:4,ng:10,f1:150,f2:96},
  'an-va':{d:60,keys:[{lean:-8,b1:130,b2:30,f1:-60,f2:-20,ng:-14},{lean:4,b1:30,b2:10,f1:140,f2:30,ng:12},{lean:-8,b1:140,b2:20,f1:-50,f2:-10,ng:-12},{lean:4,b1:40,b2:20,f1:130,f2:20,ng:10},{lean:-6,b1:100,b2:40,f1:110,f2:40,ng:-8}]},
  'ngoi-bet':{d:60,lean:14,ng:18,b1:10,b2:6,f1:6,f2:6},
  run:{ng:8,b1:40,b2:80,f1:-40,f2:-80,keys:[{lean:-2},{lean:4},{lean:-2},{lean:4},{lean:2}]},
  'cuoi-lon':{b1:20,b2:20,f1:-10,f2:20,keys:[{lean:-6,ng:-10},{lean:-10,ng:-18},{lean:-6,ng:-10},{lean:-8,ng:-14}]},
  'che-mieng':{ng:6,f1:150,f2:120},
  'vo-tay':{ng:-4,keys:[{f1:34,f2:-96,b1:-34,b2:96},{f1:10,f2:-124,b1:-10,b2:124},{f1:34,f2:-96,b1:-34,b2:96},{f1:10,f2:-124,b1:-10,b2:124}]},
  'nhay-mung':{keys:[{d:-8,b1:150,b2:10,f1:150,f2:10},{d:0,b1:120,b2:20,f1:120,f2:20},{d:-8,b1:150,b2:10,f1:150,f2:10},{d:0,b1:60,b2:60,f1:10,f2:-124}]},
  'chong-nanh':{lean:-4,ng:-6,b1:-50,b2:83,f1:50,f2:-83},
  'khoanh-tay':{ng:-4,b1:30,b2:80,f1:-30,f2:-80},
  'dam-ban':{lean:10,ng:6,keys:[{f1:150,f2:10},{f1:70,f2:10}]},
  'phat-tay':{ng:-6,keys:[{f1:80,f2:60},{f1:60,f2:-50}]},
  'lac-dau':{keys:[{ng:-10},{ng:10},{ng:-8},{ng:0}]},
  'gat-dau':{keys:[{ng:12},{ng:0},{ng:12},{ng:4}]},
  ngam:{ng:-12,b1:20,b2:30,f1:-20,f2:-30},
  'nhin-troi':{ng:-18,b1:10,f1:-10},
  /* tình cảm */
  om:{lean:10,ng:10,f1:80,f2:70,b1:80,b2:70},
  'vuot-ve':{lean:8,ng:8,keys:[{f1:100,f2:30},{f1:118,f2:14},{f1:100,f2:30},{f1:110,f2:20}]},
  'nam-tay':{lean:6,ng:8,f1:55,f2:20,b1:40,b2:30},
  'dua-tay':{lean:10,ng:6,f1:80,f2:10,b1:60,b2:20},
  'chap-tay':{lean:6,ng:6,keys:[{f1:20,f2:-112,b1:-20,b2:112},{f1:10,f2:-124,b1:-10,b2:124},{f1:20,f2:-112,b1:-20,b2:112},{f1:10,f2:-124,b1:-10,b2:124}]},
  'quy-xin':{d:58,lean:6,ng:-6,keys:[{f1:20,f2:-112,b1:-20,b2:112},{f1:10,f2:-124,b1:-10,b2:124},{f1:20,f2:-112,b1:-20,b2:112},{f1:10,f2:-124,b1:-10,b2:124}]},
  'quy-om':{d:58,lean:20,ng:6,f1:70,f2:40,b1:70,b2:40},
  'quy-mot-goi':{d:30,lean:8,ng:4,f1:10,f2:-124,b1:-10,b2:124},
  'cui-lay':{d:4,lean:30,ng:20,b1:70,b2:30,f1:70,f2:30},
  'xoa-bung':{ng:8,b1:30,b2:40,keys:[{f1:-10,f2:20},{f1:-4,f2:10},{f1:-10,f2:20},{f1:-6,f2:14}]},
  'ru-con':{b1:48,b2:78,prop:'be',keys:[{f1:40,f2:96,lean:1,ng:4},{f1:46,f2:90,lean:5,ng:8},{f1:40,f2:96,lean:1,ng:4},{f1:43,f2:93,lean:3,ng:6}]},
  'om-meo':{ng:6,b1:48,b2:78,f1:40,f2:96,prop:'meo'},
  'cho-an':{lean:12,ng:10,f1:60,f2:40,b1:30,b2:40},
  'bat-mach':{lean:10,ng:12,f1:70,f2:-20,b1:40,b2:90},
  'thi-tham':{lean:16,ng:14,f1:100,f2:70},
  'doc-sach':{ng:10,b1:50,b2:60,f1:40,f2:80,prop:'sach'},
  'doc-thu':{ng:10,b1:50,b2:60,f1:40,f2:80,prop:'thu'},
  viet:{d:30,lean:10,ng:14,b1:24,b2:22,f1:60,f2:30,prop:'but'},
  mua:{keys:[{b1:150,b2:30,f1:-60,f2:-30,lean:-6},{b1:-40,b2:-20,f1:150,f2:30,lean:6},{b1:140,b2:20,f1:-40,f2:-20,lean:-5},{b1:160,b2:10,f1:120,f2:30,lean:-4}]},
  chay:{lean:16,ng:6,keys:[{b1:60,b2:60,f1:-50,f2:40},{b1:-50,b2:40,f1:60,f2:60},{b1:60,b2:60,f1:-50,f2:40},{b1:-40,b2:40,f1:50,f2:50}]},
  nap:{d:20,lean:16,ng:4,f1:40,f2:60,b1:40,b2:60},
  /* mưu kế, bạo lực */
  day:{keys:[{f1:60,f2:80,b1:60,b2:80,lean:2},{f1:95,f2:0,b1:95,b2:0,lean:14}]},
  'bi-day':{lean:-18,rot:-6,ng:-14,f1:110,f2:20,b1:-70,b2:0},
  giat:{lean:8,keys:[{f1:100,f2:0},{f1:40,f2:90}]},
  nem:{keys:[{f1:170,f2:30,lean:-6},{f1:80,f2:0,lean:10}]},
  ngat:{keys:[{lean:10,ng:18,rot:-15,f1:30,b1:30},{rot:-86,ng:16,b1:-10,b2:0,f1:175,f2:0}]},
  nam:{rot:-88,ng:-6,b1:0,b2:6,f1:0,f2:6},
  'uong-thuoc':{keys:[{f1:60,f2:60,ng:4,prop:'bat'},{f1:150,f2:120,ng:-12,prop:'bat'}]},
  'nang-chen':{ng:-3,f1:100,f2:60,prop:'chen'},
  'gio-dao':{lean:-4,ng:-6,f1:150,f2:20,b1:30,b2:40,prop:'dao'},
  'ke-dao':{ng:-6,f1:150,f2:141,prop:'dao'},
  'cam-kiem':{lean:-2,f1:120,f2:-20,b1:-30,b2:40,prop:'kiem'},
  'ban-cung':{f1:90,f2:0,b1:80,b2:100,prop:'cung'},
  'xe-thu':{ng:8,keys:[{f1:60,f2:60,b1:60,b2:60,prop:'giay'},{f1:80,f2:30,b1:30,b2:40}]},
  'dot-thu':{ng:8,f1:70,f2:40,prop:'thu-chay'},
  'bo-thuoc':{lean:10,ng:12,keys:[{f1:60,f2:50,prop:'goi-thuoc'},{f1:85,f2:-10,prop:'goi-thuoc'}]}
};
const DS_TT = Object.keys(TT);
const DS_BC = ['binh','lanh','cuoi','gian','so','khoc','kinh','khinh','buon','vui','thuong','nghi','dau','xauho','tuyetvong','dien','met','hiem','say'];

/* ---------- Vị trí trên sân khấu (viewBox 400×460) ---------- */
const SLOT = {
  'chu-toa':[200,256,.74], 'canh-toa':[258,258,.7],
  'trai-1':[100,322,.9], 'phai-1':[300,322,.9], 'trai-2':[46,350,.92], 'phai-2':[354,350,.92],
  'giua-1':[132,398,.92], 'giua-2':[176,400,.92], 'giua-3':[220,400,.92], 'giua-4':[264,400,.92], 'giua-5':[308,398,.92],
  'truoc-trai':[64,452,1.04], 'truoc-giua':[200,454,1.04], 'truoc-phai':[336,452,1.04],
  'ngoai-trai':[-70,452,1.04], 'ngoai-phai':[470,452,1.04]
};
const DS_VT = [...Object.keys(SLOT), 'theo'];

const MAC = {x:200,y:400,s:1,huong:1,op:1,tt:'dung',bc:'binh',ngoi:0,quy:0,theo:0,...GOC,prop:'',mat:0,cam:''};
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
  if (n.cam === 'bo' || !DS_CAM.includes(n.cam)) n.cam = '';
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

/* trâm phượng vàng cài trên tóc (Tập 4 "Cây trâm phượng"): thân trâm, chim phượng, hạt đỏ, ba tua ngọc rủ */
const TRAM_PHUONG = `<g transform="translate(17 -33) rotate(-28)"><circle cx="8" cy="-10" r="15" fill="#ffd86b" opacity=".32"/>`
  + `<path d="M-14 8L10 -8" stroke="#c9961e" stroke-width="2.6" stroke-linecap="round"/><path d="M-14 8L10 -8" stroke="#ffe08a" stroke-width="1" stroke-linecap="round"/>`
  + `<path d="M4 -8Q6 -20 14 -22Q22 -24 24 -18Q18 -18 16 -14Q24 -12 26 -4Q18 -8 14 -6Q10 -2 4 -8Z" fill="#f2c232" stroke="#8a5a0e" stroke-width=".9"/>`
  + `<path d="M14 -22Q10 -28 16 -30" stroke="#8a5a0e" stroke-width=".9" fill="none"/><circle cx="20" cy="-19" r="1.1" fill="#2a1a17"/><circle cx="10" cy="-12" r="2.4" fill="#d42a2a" stroke="#8a1a12" stroke-width=".5"/>`
  + [0,1,2].map(i => `<path d="M${18+i*4} -6V${4+i*3}" stroke="#e8c24a" stroke-width=".9"/><circle cx="${18+i*4}" cy="${5+i*3}" r="1.6" fill="${i === 1 ? '#d42a2a' : '#f6f1e4'}"/>`).join('')
  + `</g>`;
/* ---------- Vẽ nhân vật ---------- */
const MUC = '#2a1a17';
function hoa(x,y,r,c){
  return [0,72,144,216,288].map(a => `<circle cx="${r1(x+r*Math.cos(a*Math.PI/180))}" cy="${r1(y+r*Math.sin(a*Math.PI/180))}" r="${r1(r*.7)}" fill="${c}"/>`).join('')
    + `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(r*.45)}" fill="#f6d76b"/>`;
}
function mu(p,k,sil){
  const t = p.dau;
  if (t === 'khong' || t === 'xoa') return '';
  if (t === 'giapmu'){
    let m = `<path d="M-15 -8Q-16 -30 0 -31Q16 -30 15 -8Z" fill="${sil?k.ao:'#7a7e86'}"/>`;
    if (!sil) m += `<path d="M-15 -10H15" stroke="#c9a24a" stroke-width="2.4"/><path d="M-1.5 -31V-44H1.5V-31Z" fill="#c9a24a"/><path d="M0 -44Q-8 -38 -6 -30Q0 -36 6 -30Q8 -38 0 -44Z" fill="#c0392b"/><path d="M-15 -9Q-18 4 -14 12M15 -9Q18 4 14 12" stroke="#5a5e66" stroke-width="3.5" fill="none"/>`;
    return m;
  }
  if (t === 'nonlinh'){
    let m = `<path d="M-17 -9L0 -29L17 -9Z" fill="${sil?k.ao:'#3a2a1e'}"/>`;
    if (!sil) m += `<path d="M-17 -9H17" stroke="#6a4a2e" stroke-width="2"/><path d="M0 -29q-5 6 -3 12q3 -4 3 -12q0 8 3 12q2 -6 -3 -12Z" fill="#c0392b"/>`;
    return m;
  }
  if (t === 'quanmu'){
    let m = `<ellipse cy="-12" rx="18" ry="5" fill="${sil?k.ao:'#1b1410'}"/><path d="M-14 -13Q0 -33 14 -13Z" fill="${sil?k.ao:'#b3261e'}"/>`;
    if (!sil) m += `<circle cy="-31" r="3.2" fill="${p.dinh || '#c0392b'}"/><path d="M-2 -28Q-18 -24 -26 -10" stroke="#2a6a5a" stroke-width="3" fill="none"/><circle cx="-24" cy="-12" r="2.6" fill="#2f86c8" stroke="#e8c24a" stroke-width=".8"/>`;
    return m;
  }
  if (t === 'mulong' || t === 'mulongnu'){
    let m = `<path d="M-15 -10Q-14 -32 0 -33Q14 -32 15 -10Z" fill="${sil?k.ao:toi(p.ao,.72)}"/><path d="M-17 -12Q0 -18 17 -12V-5Q0 -11 -17 -5Z" fill="${sil?k.ao:(p.longMau||'#cdb48a')}"/>`;
    if (!sil) m += t === 'mulongnu' ? `<path d="M2 -33Q8 -50 18 -56" stroke="#e8c24a" stroke-width="2" fill="none"/><path d="M18 -56Q12 -46 4 -38" stroke="#c0392b" stroke-width="3" fill="none"/>` + hoa(-8,-22,2.4,(p.hoa||['#2fb5a5'])[0]) : `<circle cy="-34" r="3" fill="#c0392b"/><path d="M0 -34Q-10 -40 -16 -30" stroke="#e8c24a" stroke-width="1.4" fill="none"/>`;
    return m;
  }
  if (t === 'ni') return `<path d="M-14.5 -5Q-16 -22 0 -23Q16 -22 14.5 -5Q0 -11 -14.5 -5Z" fill="${sil?k.ao:'#6e6a60'}"/>`;
  if (t === 'mu' || t === 'longmu'){
    let m = `<path d="M-13 -12Q0 -34 13 -12Z" fill="${sil?k.ao:'#1b1b22'}"/><ellipse cy="-12" rx="17" ry="4.5" fill="${sil?k.ao:'#111'}"/>`;
    if (!sil) m += `<path d="M-11 -15Q0 -31 11 -15" stroke="#b3261e" stroke-width="4" fill="none"/><circle cy="-30" r="${t==='longmu'?4:2.6}" fill="${t==='longmu'?'#e8c24a':'#7a5a3a'}"/>`;
    return m;
  }
  if (t === 'trieuMu'){
    let m = `<ellipse cy="-13" rx="19" ry="5" fill="${sil?k.ao:'#1b1410'}"/><path d="M-15 -14Q0 -36 15 -14Z" fill="${sil?k.ao:'#b3261e'}"/>`;
    if (!sil) m += `<path d="M-12 -16Q0 -33 12 -16" stroke="#7a1410" stroke-width="1" fill="none"/><rect x="-2" y="-46" width="4" height="12" fill="#e8c24a"/><circle cy="-48" r="3.2" fill="#f6f1e4"/><circle cy="-40" r="2.4" fill="#e8c24a"/>`;
    return m;
  }
  if (t === 'trieu'){
    let m = `<path d="M-9 -21H9L11 -11H-11Z" fill="${k.toc}"/><ellipse cy="-15" rx="21" ry="6" fill="${sil?k.ao:'#1b1410'}"/><path d="M-17 -16Q0 -42 17 -16Z" fill="${sil?k.ao:'#b3261e'}"/>`;
    if (!sil) m += `<path d="M-6 -36H6L4 -44H-4Z" fill="#e8c24a"/><path d="M-9 -44Q0 -56 9 -44Z" fill="#e8c24a" stroke="#9a6a14" stroke-width=".7"/><circle cy="-52" r="2.6" fill="#f6f1e4"/><circle cx="-8" cy="-27" r="2" fill="#e8c24a"/><circle cx="8" cy="-27" r="2" fill="#e8c24a"/>`
      + [-15,15].map(x => `<path d="M${x} -14Q${r1(x*1.12)} -4 ${r1(x*1.06)} 6" stroke="#f6f1e4" stroke-width="1.8" stroke-dasharray="1.8 1.4" fill="none"/>`).join('');
    return m;
  }
  if (t === 'kymu'){
    let m = `<path d="M-13 -14Q0 -32 13 -14Z" fill="${k.ao}"/><ellipse cy="-14" rx="16" ry="5" fill="${sil?k.ao:'#6b4a2e'}"/>`;
    if (!sil) m += `<circle cy="-30" r="2.4" fill="#b3261e"/><path d="M-14 -13H14" stroke="#8a6a44" stroke-width="1.2"/>`;
    return m;
  }
  if (t === 'mutre'){
    let m = `<path d="M-13 -9Q0 -27 13 -9Z" fill="${sil?k.ao:'#1d1a22'}"/>`;
    if (!sil) m += `<circle cy="-25" r="2.8" fill="#c0392b"/><path d="M-13 -9H13" stroke="${k.vien}" stroke-width="1.8"/>`;
    return m;
  }
  if (t === 'bui'){
    let m = `<ellipse cy="-22" rx="9" ry="6" fill="${k.toc}"/>`;
    if (!sil) m += `<path d="M-14 -25L12 -20" stroke="#8a6a44" stroke-width="1.8"/>`;
    return m;
  }
  const W = {lon:66,phuong:70,vua:54,nho:44,cungnu:30}[t] || 44;
  const top = t === 'cungnu' ? -27 : -36, bot = t === 'cungnu' ? -19 : -21;
  let m = `<path d="M-9 ${bot}H9L11 -11H-11Z" fill="${k.toc}"/><path d="M${-W/2} ${top}H${W/2}L${W/2-3} ${bot}H${-W/2+3}Z" fill="${sil?k.ao:'#1c1a30'}"/>`;
  if (sil) return m + (t === 'phuong' ? `<path d="M-12 ${top+2}Q0 ${top-18} 12 ${top+2}Z" fill="${k.ao}"/>` : p.phuongNho ? `<path d="M-7 ${top+1}Q0 ${top-11} 7 ${top+1}Z" fill="${k.ao}"/>` : '');
  m += `<path d="M${-W/2} ${top}H${W/2}" stroke="#3a3660" stroke-width="1.5"/>`;
  const n = t === 'cungnu' ? 1 : t === 'nho' ? 2 : t === 'vua' ? 3 : 4;
  const cs = p.hoa && p.hoa.length ? p.hoa : [], rr = (t === 'lon' || t === 'phuong') ? 3.4 : 2.8;
  if (cs.length) for (let i = 0; i < n; i++) m += hoa(n === 1 ? 0 : -W/2 + 8 + i*(W-16)/(n-1), (top+bot)/2, rr, cs[i % cs.length]);
  if (p.diemThuy) for (let i = 0; i < n - 1; i++) m += `<rect x="${r1(-W/2 + 8 + (i+.5)*(W-16)/(n-1) - 2)}" y="${r1((top+bot)/2 - 2)}" width="4" height="4" transform="rotate(45 ${r1(-W/2 + 8 + (i+.5)*(W-16)/(n-1))} ${r1((top+bot)/2)})" fill="#2f86c8"/>`;
  if (p.tram) m += `<path d="M${-W/2-4} ${bot-2}L${-W/2+10} ${bot-6}" stroke="${p.tram}" stroke-width="1.8" stroke-linecap="round"/>`;
  if (t === 'phuong') m += `<path d="M-12 ${top+2}Q-4 ${top-18} 0 ${top-6}Q4 ${top-18} 12 ${top+2}Q0 ${top-4} -12 ${top+2}Z" fill="#e8c24a" stroke="#9a6a14" stroke-width=".8"/><circle cy="${top-9}" r="2.2" fill="#c0392b"/>`;
  else if (p.phuongNho) m += `<path d="M-7 ${top+1}Q-2 ${top-11} 0 ${top-4}Q2 ${top-11} 7 ${top+1}Q0 ${top-2} -7 ${top+1}Z" fill="#e8c24a" stroke="#9a6a14" stroke-width=".6"/>`;
  if (p.chau) m += [-W/2+3, W/2-3].map(x => `<path d="M${x} ${bot}V${bot+24}" stroke="#f6f1e4" stroke-width="2" stroke-dasharray="2 1.5"/>`).join('');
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
    liec: x => `<path d="M${x-3} ${y-.3}H${x+3}" ${st}/><path d="M${x+.2} ${y+.3}Q${x+1.5} ${y+1.6} ${x+2.8} ${y+.3}Z" fill="${MUC}"/>`,
    cong: x => `<path d="M${x-3} ${y+.8}Q${x} ${y-2.6} ${x+3} ${y+.8}" ${st}/>`,
    xiet: x => `<path d="M${x-3} ${y-1.8}L${x+1.4} ${y}L${x-3} ${y+1.8}" ${st}/>`,
    trong: x => `<circle cx="${x}" cy="${y}" r="2.2" fill="#fff" stroke="${MUC}" stroke-width=".9"/><circle cx="${x}" cy="${y+.4}" r=".55" fill="${MUC}"/><path d="M${x-2.6} ${y+3}Q${x} ${y+4.4} ${x+2.6} ${y+3}" stroke="#8a6a7a" stroke-width="1" fill="none" opacity=".7"/>`,
    dien: x => `<circle cx="${x}" cy="${y}" r="2.6" fill="#fff" stroke="${MUC}" stroke-width="1"/><circle cx="${x+.6}" cy="${y-.4}" r=".7" fill="${MUC}"/>`,
    xuong: x => `<path d="M${x-3} ${y+.2}Q${x} ${y+2} ${x+3} ${y+.2}" ${st}/><path d="M${x-2.4} ${y+1.4}l-.8 1.2M${x+2.4} ${y+1.4}l.8 1.2" stroke="${MUC}" stroke-width=".8"/>`,
    met: x => `<path d="M${x-3} ${y}H${x+3}" ${st}/><path d="M${x-2} ${y+.4}Q${x} ${y+1.4} ${x+2} ${y+.4}Z" fill="${MUC}"/><path d="M${x-2.8} ${y+2.8}Q${x} ${y+4.2} ${x+2.8} ${y+2.8}" stroke="#7a6a8a" stroke-width="1.1" fill="none" opacity=".6"/>`
  };
  const may = (o,i,o2,i2) => `<path d="M${L-3.5} ${y+o}L${L+3.5} ${y+i}M${R-3.5} ${y+(i2??i)}L${R+3.5} ${y+(o2??o)}" ${st}/>`;
  const mieng = d => `<path d="${d}" stroke="${lip}" stroke-width="1.5" fill="none" stroke-linecap="round"/>`;
  const le = `<path d="M${L+1} ${y+3}q-1.4 3 0 4.4q1.4-1.4 0-4.4ZM${R+1} ${y+3}q-1.4 3 0 4.4q1.4-1.4 0-4.4Z" fill="#9ec9ea"/>`;
  const vet = `<path d="M${L} ${y+2.5}V${y+10}M${R} ${y+2.5}V${y+10}" stroke="#9ec9ea" stroke-width="1.1" opacity=".8"/>`;
  const Q = {
    binh:['mo', may(-5.3,-5.6), mieng(`M${ox-2.4} 10Q${ox} 11.3 ${ox+2.4} 10`)],
    lanh:['lim', may(-5,-5), mieng(`M${ox-2.4} 10.4H${ox+2.4}`)],
    cuoi:['lim', may(-5.3,-5.6), mieng(`M${ox-3} 10.2Q${ox} 11.6 ${ox+3} 9`)],
    gian:['lim', may(-6.8,-4.2), mieng(`M${ox-3} 11.2Q${ox} 9.2 ${ox+3} 11.2`)],
    so:['tron', may(-4.8,-7), `<ellipse cx="${ox}" cy="10.5" rx="1.6" ry="1.3" fill="${lip}"/>`],
    khoc:['nham', may(-4.8,-7), mieng(`M${ox-3} 11.2Q${ox} 9.2 ${ox+3} 11.2`) + le],
    kinh:['tron', may(-7.5,-7.8), `<ellipse cx="${ox}" cy="10.4" rx="2" ry="2.6" fill="${lip}"/>`],
    khinh:['liec', may(-5.3,-5.5,-7.6,-6.2), mieng(`M${ox-2.4} 10.5H${ox+.8}Q${ox+2.6} 10.2 ${ox+3.4} 8.8`)],
    buon:['mo', may(-4.6,-6.8), mieng(`M${ox-2.6} 11Q${ox} 9.8 ${ox+2.6} 11`)],
    vui:['cong', may(-6,-6.2), `<path d="M${ox-3.4} 9Q${ox} 13.6 ${ox+3.4} 9Z" fill="${lip}"/><path d="M${ox-2.6} 9.4H${ox+2.6}" stroke="#fff" stroke-width="1"/>`],
    thuong:['xuong', may(-5,-6.2), mieng(`M${ox-2.4} 10Q${ox} 11.6 ${ox+2.4} 9.8`)],
    nghi:['liec', may(-5.2,-4.6,-8,-6.6), mieng(`M${ox-2.4} 10.8L${ox+2.6} 10`)],
    dau:['xiet', may(-4.6,-7.2), `<rect x="${ox-3.2}" y="9" width="6.4" height="2.8" rx="1" fill="#fff" stroke="${lip}" stroke-width="1.2"/>`],
    xauho:['xuong', may(-5.4,-6), mieng(`M${ox-1.8} 10.2Q${ox} 11.2 ${ox+1.8} 10.2`)],
    tuyetvong:['trong', may(-4.4,-7.4), `<ellipse cx="${ox}" cy="10.8" rx="1.8" ry="1.6" fill="#7a2a2a"/>` + vet],
    dien:['dien', may(-8,-4,-4,-8.4), `<path d="M${ox-4} 9Q${ox} 14.4 ${ox+4} 9Z" fill="#7a1a1a"/><path d="M${ox-3.4} 9.6H${ox+3.4}" stroke="#fff" stroke-width="1.3"/>`],
    met:['met', may(-4.8,-5.6), mieng(`M${ox-2} 10.6H${ox+2}`)],
    hiem:['liec', may(-4.4,-6.4), mieng(`M${ox-3} 10.4Q${ox} 11.2 ${ox+1.4} 10.2Q${ox+3} 9.6 ${ox+3.6} 8.2`)],
    say:['cong', may(-5.4,-5.8), mieng(`M${ox-3} 10Q${ox-1.5} 11.6 ${ox} 10.4Q${ox+1.5} 9.4 ${ox+3} 10.6`)]
  };
  const q = Q[bc] || Q.binh;
  let h = E[q[0]](L) + E[q[0]](R) + q[1] + q[2] + `<path d="M${ox+.5} 3Q${ox+1.8} 5.5 ${ox} 6" stroke="#c89a84" stroke-width="1" fill="none"/>`;
  const ma = bc === 'xauho' || bc === 'say' ? .75 : bc === 'thuong' || bc === 'vui' ? .45 : bc === 'met' || bc === 'tuyetvong' ? 0 : .35;
  if ((p.nu || ma > .5) && ma) h += `<ellipse cx="${L-1}" cy="5" rx="3" ry="1.4" fill="#e48f8f" opacity="${ma}"/><ellipse cx="${R+.5}" cy="5" rx="3" ry="1.4" fill="#e48f8f" opacity="${ma}"/>`;
  if (bc === 'met' || bc === 'tuyetvong') h += `<ellipse cx="${ox}" cy="2" rx="12" ry="14" fill="#c8d4dc" opacity=".22"/>`;
  if (bc === 'gian' || bc === 'dien') h += `<path d="M${R+5} ${y-8}l2 -2M${R+6} ${y-5}l3 -1" stroke="#c0392b" stroke-width="1" opacity=".7"/>`;
  if (p.gia) h += `<path d="M${L-2.5} ${y+3}Q${L} ${y+4.2} ${L+2.5} ${y+3}M${R-2.5} ${y+3}Q${R} ${y+4.2} ${R+2.5} ${y+3}" stroke="#b88a74" stroke-width=".8" fill="none"/>`;
  return h;
}
/* ---------- Đồ cầm tay (prop theo tư thế, hoặc cam= giữ bền qua các nhịp) ---------- */
const DS_CAM = ['tra','khan','hop','quat','quat-tron','thu','giay','but','dao','kiem','thuoc','goi-thuoc','bat','chen','ruou','la','canh','hoa','lua','o','sach','den-long','chuoi-hat','tram','ngoc','roi','thu-chay','guong','kim','chim','meo','lenh-bai','an','cung','be'];
function dao(prop,a){
  const w = c => `<g transform="translate(0 31) rotate(${r1(a)})">${c}</g>`;
  const XANH = CTX.mua === 'thu' ? '#d9822b' : CTX.mua === 'dong' ? '#7a8a5a' : '#4f8a3a';
  switch (prop){
    case 'tra': return w(`<ellipse cy="-4" rx="9" ry="2.2" fill="#ece6d8"/><path d="M-6 -12H6L4.4 -5H-4.4Z" fill="#f6f3ec" stroke="#3a62a8" stroke-width=".8"/><path d="M-6.6 -12.5Q0 -17 6.6 -12.5Z" fill="#f6f3ec" stroke="#3a62a8" stroke-width=".8"/><circle cy="-16.2" r="1.3" fill="#3a62a8"/>`);
    case 'do': return w(`<g transform="rotate(-70)"><path d="M-6 -12H6L4.4 -5H-4.4Z" fill="#f6f3ec" stroke="#3a62a8" stroke-width=".8"/></g><path d="M6 -6q14 -6 26 6" stroke="#b07a3a" stroke-width="2.2" fill="none" stroke-dasharray="3 3" opacity=".85"/>`);
    case 'khan': return w(`<path d="M-1 2Q8 12 3 26L-6 24Q-1 13 -7 3Z" fill="#f5f0e2" stroke="#d6c9a8" stroke-width=".6"/>`);
    case 'hop': return w(`<rect x="-10" y="-14" width="20" height="12" rx="2" fill="#7a1f17" stroke="#d4a24c"/><path d="M-10 -9H10" stroke="#d4a24c"/>`);
    case 'be': return w(`<ellipse cx="-4" cy="-6" rx="15" ry="8.5" fill="#c0392b" stroke="#e8c24a" stroke-width="1.2"/><path d="M-16 -8Q-4 -14 8 -8" stroke="#e8c24a" stroke-width="1" fill="none"/><circle cx="10" cy="-9" r="5.2" fill="#f2d7c0"/><path d="M6 -13Q10 -16 14 -12" stroke="#171112" stroke-width="1.8" fill="none"/>`);
    case 'quat': return w(`<path d="M0 0L-17 -19A25 25 0 0 1 17 -19Z" fill="#f3e2c0" stroke="#8a5a2a" stroke-width=".8"/>${[-12,-6,0,6,12].map(x => `<path d="M0 0L${x} -22" stroke="#8a5a2a" stroke-width=".5"/>`).join('')}<circle cx="-4" cy="-17" r="2.4" fill="#d9536a"/><circle cx="2" cy="-19" r="1.8" fill="#d9536a"/>`);
    case 'quat-tron': return w(`<path d="M0 3V-9" stroke="#6b3d10" stroke-width="2"/><circle cy="-19" r="11" fill="#f6efe2" stroke="#c9a24a" stroke-width="1.2"/>${hoa(-2,-20,2.6,'#e07a90')}<path d="M3 -15q4 -3 5 -8" stroke="#4f8a3a" stroke-width="1" fill="none"/>`);
    case 'thu': return w(`<g transform="rotate(-10)"><rect x="-7" y="-20" width="14" height="19" fill="#f1e6c8" stroke="#a08a5a" stroke-width=".7"/><path d="M-4 -16V-4M0 -16V-4M4 -16V-7" stroke="#2a1a17" stroke-width=".7" stroke-dasharray="1.4 .8"/><rect x="-2" y="-3" width="4" height="3" fill="#b3261e"/></g>`);
    case 'giay': return w(`<path d="M-12 -2Q-13 -16 -11 -30H13Q11 -16 12 -2Z" fill="#f4ecd6" stroke="#b8a678" stroke-width=".7"/>${[-7,-3,1,5,9].map(x => `<path d="M${x} -26V-6" stroke="#2a1a17" stroke-width=".7" stroke-dasharray="1.6 .9"/>`).join('')}`);
    case 'but': return w(`<path d="M-1 3L7 -22" stroke="#6b3d10" stroke-width="2.4" stroke-linecap="round"/><path d="M7 -22L8 -24" stroke="#e8c24a" stroke-width="2.6"/><path d="M-1 3L-3 9" stroke="#111" stroke-width="3" stroke-linecap="round"/>`);
    case 'dao': return w(`<path d="M0 0V-24" stroke="#dfe4ea" stroke-width="3.4" stroke-linecap="round"/><path d="M-1.6 -24L0 -30L1.6 -24Z" fill="#dfe4ea"/><path d="M1 -2V-22" stroke="#9aa4ae" stroke-width=".7"/><path d="M-5.5 1H5.5" stroke="#c9a24a" stroke-width="2.6"/><path d="M0 2V9" stroke="#5a2c18" stroke-width="3.2"/>`);
    case 'kiem': return w(`<path d="M0 0V-60" stroke="#e4e8ee" stroke-width="3.4"/><path d="M-1.7 -60L0 -66L1.7 -60Z" fill="#e4e8ee"/><path d="M-7 1H7" stroke="#c9a24a" stroke-width="3"/><path d="M0 2V12" stroke="#3a1a0e" stroke-width="3.4"/><path d="M0 12q-3 6 0 12" stroke="#c0392b" stroke-width="1.6" fill="none"/>`);
    case 'thuoc': return w(`<circle cy="-12" r="10" fill="#6af0a0" opacity=".14"/><path d="M-5 -3H5L6 -13Q6 -17 2.5 -17.5V-21H-2.5V-17.5Q-6 -17 -6 -13Z" fill="#244a34" stroke="#0f2a1a" stroke-width=".7"/><rect x="-3" y="-25" width="6" height="4.5" rx="1" fill="#8a2a1f"/><path d="M-3 -12h3" stroke="#9fe0b8" stroke-width="1" opacity=".7"/>`);
    case 'goi-thuoc': return w(`<path d="M-8 -9L0 -17L8 -9L0 -2Z" fill="#efe6cc" stroke="#a08a5a" stroke-width=".8"/><path d="M-8 -9L8 -9" stroke="#a08a5a" stroke-width=".6"/><circle cx="6" cy="-4" r="1" fill="#f6f6f0"/><circle cx="9" cy="-1" r=".8" fill="#f6f6f0"/>`);
    case 'bat': return w(`<path d="M-9.5 -12H9.5Q8.5 -2 0 -1.5Q-8.5 -2 -9.5 -12Z" fill="#f6f3ec" stroke="#3a62a8" stroke-width=".8"/><ellipse cy="-12" rx="9.5" ry="2.2" fill="#3a2212"/><path d="M-3 -16q-3 -5 1 -9M3 -16q-2 -5 1 -9" stroke="#eeeeee" stroke-width="1" fill="none" opacity=".75"/>`);
    case 'chen': return w(`<path d="M-5.5 -13H5.5L3 -5H-3Z" fill="#e8c24a" stroke="#8a5a12" stroke-width=".7"/><path d="M0 -5V-2M-3.5 -1.5H3.5" stroke="#8a5a12" stroke-width="1.3"/>`);
    case 'ruou': return w(`<path d="M-3 -26H3V-21Q9 -17 9 -9Q9 -2 0 -2Q-9 -2 -9 -9Q-9 -17 -3 -21Z" fill="#e9e4d6" stroke="#3a62a8" stroke-width=".8"/><rect x="-3.5" y="-29" width="7" height="3.5" fill="#b3261e"/><path d="M-6 -10Q0 -14 6 -10" stroke="#3a62a8" stroke-width=".8" fill="none"/>`);
    case 'la': return w(`<path d="M0 0Q-10 -12 0 -26Q10 -12 0 0Z" fill="${XANH}"/><path d="M0 1V-24" stroke="#2f4a22" stroke-width=".8"/>`);
    case 'canh': { const hm = CTX.mua === 'dong' ? '#f2b8c6' : CTX.mua === 'thu' ? '#e8a84a' : '#f5d0dc';
      return w(`<path d="M0 3Q4 -16 -3 -36M1 -14Q10 -20 15 -29M-2 -26Q-10 -30 -13 -38" stroke="#5a3a22" stroke-width="2" fill="none" stroke-linecap="round"/>${[[-3,-36],[15,-29],[-13,-38],[6,-20],[-6,-28]].map(([x,y]) => hoa(x,y,2.2,hm)).join('')}`); }
    case 'hoa': return w(`<path d="M0 3Q2 -10 0 -22" stroke="#3f6a2a" stroke-width="1.6" fill="none"/><path d="M0 -10q6 -2 8 -7q-6 0 -8 7Z" fill="#4f8a3a"/>${hoa(0,-25,3.6,'#e05a6a')}`);
    case 'lua': return w(`<path d="M-3 0Q-11 20 -5 44Q1 60 -7 76L4 76Q11 58 4 42Q-1 22 6 0Z" fill="#f8f6f0" stroke="#d9d4c8" stroke-width=".6"/><path d="M-1 6Q-6 24 -1 40" stroke="#e6e1d6" stroke-width=".8" fill="none"/>`);
    case 'o': return w(`<path d="M0 6V-42" stroke="#5a3a22" stroke-width="2"/><path d="M-30 -38Q0 -64 30 -38Q15 -42 0 -38Q-15 -42 -30 -38Z" fill="${CTX.troi === 'tuyet' ? '#8a2a1f' : '#c0392b'}"/><path d="M0 -58L-30 -38M0 -58L-15 -40M0 -58L15 -40M0 -58L30 -38" stroke="#7a1f17" stroke-width=".7"/>`);
    case 'sach': return w(`<rect x="-11" y="-15" width="22" height="15" fill="#2a4f8a" stroke="#1a2a4a"/><rect x="-8.5" y="-13.5" width="5.5" height="11.5" fill="#f1e6c8"/><path d="M-11 -12H11M-11 -4H11" stroke="#1a2a4a" stroke-width=".6"/>`);
    case 'den-long': return w(`<path d="M0 3V-16L14 -24" stroke="#5a3a22" stroke-width="1.6" fill="none"/><path d="M14 -24V-18" stroke="#3a1a0e" stroke-width="1"/><circle cx="14" cy="-10" r="14" fill="url(#lua)" opacity=".55"/><ellipse cx="14" cy="-10" rx="6.5" ry="8" fill="#d8402a"/><rect x="10.5" y="-19" width="7" height="2" fill="#e8c24a"/><rect x="10.5" y="-3" width="7" height="2" fill="#e8c24a"/>`);
    case 'chuoi-hat': return w(`<circle cy="10" r="9" fill="none" stroke="#7a3a1a" stroke-width="2.8" stroke-dasharray="2.4 1.1"/><path d="M0 19V26" stroke="#c0392b" stroke-width="2"/>`);
    case 'tram': return w(`<path d="M-2 4L7 -22" stroke="#e8c24a" stroke-width="1.7" stroke-linecap="round"/><circle cx="7.5" cy="-23" r="3" fill="#2f86c8"/>${hoa(7.5,-23,1.6,'#f4d36b')}`);
    case 'ngoc': return w(`<path d="M0 1V9" stroke="#c0392b" stroke-width="1.2"/><circle cy="14" r="5.4" fill="#5fb08a" stroke="#2f6a4a"/><circle cy="14" r="1.8" fill="#2f6a4a"/><path d="M-1 19.5V28M1 19.5V28" stroke="#c0392b" stroke-width="1"/>`);
    case 'roi': return w(`<g transform="rotate(12)"><rect x="-2.4" y="-44" width="4.8" height="50" rx="1.5" fill="#7a5a32" stroke="#4a3418" stroke-width=".6"/></g>`);
    case 'thu-chay': return w(`<circle cy="-20" r="14" fill="url(#lua)" opacity=".6"/><g transform="rotate(-10)"><rect x="-7" y="-14" width="14" height="13" fill="#f1e6c8" stroke="#a08a5a" stroke-width=".7"/><path d="M-7 -14L7 -14L5 -18L1 -15L-3 -19Z" fill="#2a1a12"/></g><path d="M0 -16q-7 -9 0 -18q2 6 6 2q2 9 -6 16Z" fill="#f08a2a"/><path d="M1 -17q-3 -5 0 -9q2 4 3 2q0 5 -3 7Z" fill="#ffd36b"/>`);
    case 'guong': return w(`<path d="M0 5V-6" stroke="#6b3d10" stroke-width="2.6"/><circle cy="-15" r="9" fill="#c9d6dc" stroke="#c9a24a" stroke-width="2"/><path d="M-4 -19q3 -3 6 -2" stroke="#fff" stroke-width="1.2" fill="none" opacity=".8"/>`);
    case 'kim': return w(`<circle cy="-12" r="11" fill="#f6efe2" stroke="#8a5a2a" stroke-width="1.8"/>${hoa(-1,-12,3,'#e05050')}<path d="M4 -10q3 -1 4 -5" stroke="#4f8a3a" stroke-width="1" fill="none"/><path d="M6 -22L12 -32" stroke="#c9ced6" stroke-width=".8"/>`);
    case 'chim': return w(`<ellipse cx="1" cy="-8" rx="7" ry="5" fill="#e8c24a"/><circle cx="7" cy="-12" r="3.6" fill="#e8c24a"/><path d="M10.4 -12.4l3.4 1l-3.4 1.2Z" fill="#e07a2a"/><path d="M-5 -8l-7 -3l1.5 5.5Z" fill="#b8902a"/><path d="M-2 -10q4 -4 7 0" stroke="#b8902a" stroke-width="1.2" fill="none"/><circle cx="8" cy="-12.8" r=".9" fill="#111"/>`);
    case 'meo': return w(`<ellipse cx="-3" cy="-7" rx="14" ry="8" fill="#ece2d2"/><path d="M-16 -8q-8 -2 -8 -10" stroke="#ece2d2" stroke-width="3.4" fill="none" stroke-linecap="round"/><circle cx="10" cy="-11" r="6.4" fill="#ece2d2"/><path d="M5.5 -15.5L6.5 -21L10 -16.5ZM11 -16.5L14.5 -21L15.5 -15Z" fill="#ece2d2"/><path d="M8 -11.5h1.4M12 -11.5h1.4" stroke="#2a1a17" stroke-width="1"/><path d="M-10 -10q4 -3 8 0M0 -11q3 -3 6 0" stroke="#c9a06a" stroke-width="1.4" fill="none"/>`);
    case 'lenh-bai': return w(`<rect x="-6.5" y="-25" width="13" height="23" rx="2.5" fill="#e8c24a" stroke="#8a5a12"/><path d="M-3 -19h6M-3 -14h6M-3 -9h6" stroke="#8a5a12" stroke-width=".9"/><path d="M0 -2V4" stroke="#c0392b" stroke-width="1.4"/>`);
    case 'an': return w(`<rect x="-7.5" y="-12" width="15" height="10" fill="#e8c24a" stroke="#8a5a12"/><path d="M-4 -12Q-4 -20 0 -20Q4 -20 4 -12" fill="#e8c24a" stroke="#8a5a12"/><path d="M-7.5 -2H7.5" stroke="#c0392b" stroke-width="2"/>`);
    case 'cung': return w(`<path d="M-2 -32Q16 0 -2 32" stroke="#6b3d10" stroke-width="2.6" fill="none"/><path d="M-2 -32V32" stroke="#e8e2d2" stroke-width=".7"/>`);
  }
  return '';
}
function tay(x,y,a1,a2,k,p,prop,sil){
  let f = `<path d="M-5.5 0H5.5L6.5 24H-6.5Z" fill="${k.ao}"/><path d="M-7 21H7L7.6 27.5H-7.6Z" fill="${k.vien}"/><circle cy="31" r="4.4" fill="${k.da}"/>`;
  if (p.hg && !sil) f += `<path d="M-1.6 33L-2.4 42M1.4 33.5L1.6 42.5" stroke="${p.hgMau || '#d9b24a'}" stroke-width="1.5" stroke-linecap="round"/>`;
  if (prop && !sil) f += dao(prop, a1+a2);
  const vai = p.giap && !sil ? `<path d="M-9.5 -6H9.5L8.5 11Q0 14 -8.5 11Z" fill="${p.giap}" stroke="#4a4e56" stroke-width="1"/><path d="M-8.5 2H8.5M-8.5 7H8.5" stroke="#4a4e56" stroke-width=".8"/>` : '';
  return `<g transform="translate(${x} ${r1(y)}) rotate(${r1(-a1)})"><path d="M-6 -3H6L5.8 30H-5.8Z" fill="${k.ao}"/>${vai}<g transform="translate(0 28) rotate(${r1(-a2)})">${f}</g></g>`;
}
function dau(st,p,k,sil,hY){
  let h = '';
  if (p.dau === 'xoa') h += `<path d="M-14 -6Q-22 30 -13 64L11 64Q17 30 14 -6Z" fill="${k.toc}"/>`;
  else if (p.nu && p.dau !== 'cungnu' && p.dau !== 'bui' && !p.tre) h += `<path d="M-6 10Q-22 16 -16 30Q-6 30 -4 16Z" fill="${k.toc}"/>`;
  if (p.bim) h += `<path d="M-11 6Q-17 30 -12 54M-6 10Q-10 32 -6 56" stroke="${k.toc}" stroke-width="4.6" fill="none" stroke-linecap="round"/>${sil ? '' : '<circle cx="-12" cy="55" r="2.4" fill="#c0392b"/><circle cx="-6" cy="57" r="2.4" fill="#2fb5a5"/>'}`;
  h += `<ellipse rx="13.5" ry="16.5" fill="${k.da}"/>`;
  if (st.mat) h += `<ellipse cy="-2" rx="14.5" ry="17" fill="${k.toc}"/>`;
  else {
    h += `<path d="M-14 -1Q-16 -19 0 -18.5Q16 -19 14 -1Q11 -10 1 -11.5Q-10 -11 -14 -1Z" fill="${k.toc}"/>`;
    if (!sil) h += mat(st.bc, p);
    if (p.rau && !sil) h += `<path d="M-2 8Q3 6 9 8" stroke="${p.gia ? '#cfc8bc' : '#1a1414'}" stroke-width="1.6" fill="none"/><path d="M-3 12Q3 ${p.gia ? 32 : 22} 9 12Q3 15 -3 12Z" fill="${p.gia ? '#d8d2c8' : '#1a1414'}"/>`;
    if (p.nu && !sil && p.dau !== 'xoa' && p.dau !== 'bui') h += `<circle cx="-13" cy="6" r="1.3" fill="#f3efe6"/><circle cx="-13" cy="9.6" r="1.3" fill="#f3efe6"/>`;
  }
  return `<g transform="translate(0 ${r1(hY)}) rotate(${r1(st.ng)})${p.tre ? ' scale(1.16)' : ''}">${h}${mu(p,k,sil)}${st.tram === 'phuong' && !sil ? TRAM_PHUONG : ''}</g>`;
}
/* tỉ lệ thân người theo tuổi (trẻ con nhỏ hơn) */
const tiLe = nv => nv && nv.tre ? Math.min(.86, .44 + .046*(nv.tuoiNay || 6)) : 1;
/* trẻ dưới 3 tuổi: nằm trong nôi */
function beNoi(nv, st, p, sil, noi){
  const den = '#0b0606';
  let o = `<ellipse cy="2" rx="32" ry="5" fill="#000" opacity=".3"/>`;
  if (noi) o += `<ellipse cy="2" rx="52" ry="12" fill="url(#sang)"/>`;
  o += `<path d="M-30 -26Q-30 0 0 0Q30 0 30 -26Z" fill="${sil?den:'#6b3a1e'}"/><path d="M-24 -2L-30 6M24 -2L30 6" stroke="${sil?den:'#4a2414'}" stroke-width="3"/>`;
  if (!sil) o += `<ellipse cy="-30" rx="22" ry="9" fill="${p.ao}"/><path d="M-20 -27Q0 -38 20 -27" stroke="${p.vien}" stroke-width="2" fill="none"/><circle cx="14" cy="-35" r="7.5" fill="#f2d7c0"/><path d="M8 -40Q14 -45 20 -39" stroke="#171112" stroke-width="2.2" fill="none"/>`
    + (st.bc === 'khoc' ? `<path d="M11 -32Q14 -35 17 -32" stroke="#b0303a" stroke-width="1.3" fill="none"/>` : `<path d="M11 -33Q14 -31 17 -33" stroke="#b0303a" stroke-width="1.1" fill="none"/>`)
    + `<path d="M-30 -26Q0 -16 30 -26" stroke="#e8c24a" stroke-width="2" fill="none"/>`;
  return `<g transform="translate(${r1(st.x)} ${r1(st.y)}) scale(${r1(st.s*st.huong*100)/100} ${r1(st.s*100)/100})" opacity="${r1(st.op*100)/100}">${o}</g>`;
}
function nguoi(nv, st, sil, noi){
  const p = phucCua(nv, st);
  if (nv && nv.tre && (nv.tuoiNay || 9) <= 2) return beNoi(nv, st, p, sil, noi);
  const ts = tiLe(nv);
  const k = sil ? {ao:'#0b0606',vien:'#0b0606',da:'#0b0606',toc:'#0b0606'} : {ao:p.ao,vien:p.vien,da:'#f2d7c0',toc:'#171112'};
  const d = st.d, wY = -95+d, shY = -150+d, nkY = -160+d, hY = -178+d;
  const hw = 29 + d*.35 + (p.bung ? 4 : 0), xAt = y => 19 + (hw-19)*(y-wY)/(-wY);
  let o = `<ellipse cy="2" rx="${r1(hw+6)}" ry="6" fill="#000" opacity="${sil?.5:.3}"/>`;
  if (noi) o += `<ellipse cy="2" rx="${r1(hw+24)}" ry="12" fill="url(#sang)"/>`;
  if (d < 20 && !st.ngoi){
    if (p.ky && !sil) o += [-9,9].map(x => `<path d="M${x-5} -16H${x+5}L${x+5} 6H${x-6}Z" fill="#2a1d18"/>`).join('');
    else if (p.giay && !sil) o += [-9,9].map(x => `<path d="M${x-5} -1H${x+5}L${x+2} 8H${x-2}Z" fill="${k.vien}"/>`).join('');
    else o += `<rect x="-14" y="-1" width="28" height="4" fill="#111"/>`;
  }
  o += `<path d="M-19 ${r1(wY)}H19L${r1(hw)} 0H${r1(-hw)}Z" fill="${k.ao}"/><path d="M${r1(-xAt(-9))} -9H${r1(xAt(-9))}L${r1(hw)} 0H${r1(-hw)}Z" fill="${k.vien}"/>`;
  if (p.giap && !sil) o += [.78,.56,.34].map(f => { const yy = wY*f; return `<path d="M${r1(-xAt(yy))} ${r1(yy)}H${r1(xAt(yy))}" stroke="${p.giap}" stroke-width="5" opacity=".85"/>`; }).join('');
  if (p.long && !sil) o += `<path d="M${r1(-hw-1)} -4H${r1(hw+1)}" stroke="${p.longMau || '#fffaf0'}" stroke-width="7" stroke-linecap="round"/>`;
  if (p.theu && !sil) o += [[-10,.45],[11,.3],[-3,.16]].map(([x,f]) => `<circle cx="${x}" cy="${r1(wY*f)}" r="3.2" fill="none" stroke="${k.vien}" stroke-width="1.2" opacity=".7"/>`).join('');
  if (p.choang && !sil) o += `<path d="M${r1(-hw+2)} -10H${r1(hw-2)}" stroke="#f4efe6" stroke-width="5" stroke-linecap="round" opacity=".9"/>`;
  let u = `<path d="M-8 ${r1(nkY+2)}H8L21 ${r1(shY+5)}L19 ${r1(wY+2)}H-19L-21 ${r1(shY+5)}Z" fill="${k.ao}"/><path d="M0 ${r1(nkY+6)}Q15 ${r1(nkY+11)} 19 ${r1(shY+30)}" stroke="${k.vien}" stroke-width="3" fill="none"/>`;
  if (p.bung) u += `<ellipse cx="2" cy="${r1(wY+6)}" rx="22" ry="19" fill="${k.ao}"/>${sil ? '' : `<ellipse cx="-4" cy="${r1(wY+1)}" rx="10" ry="8" fill="#fff" opacity=".16"/><path d="M-17 ${r1(wY+6)}Q2 ${r1(wY+28)} 21 ${r1(wY+6)}" stroke="${k.vien}" stroke-width="1.6" fill="none" opacity=".75"/>`}`;
  if (p.long && !sil) u += `<path d="M-10 ${r1(nkY+4)}H10" stroke="${p.longMau || '#fffaf0'}" stroke-width="6" stroke-linecap="round"/>`;
  if (p.giap && !sil) u += `<path d="M-18 ${r1(shY+10)}H18L18 ${r1(wY+3)}H-18Z" fill="${p.giap}" opacity=".92"/>` + [0,1,2,3,4,5].map(i => `<path d="M-18 ${r1(shY+17+i*8)}H18" stroke="#4a4e56" stroke-width="1" stroke-dasharray="4 2"/>`).join('') + `<circle cy="${r1(shY+24)}" r="6" fill="#c9a24a" stroke="#6a5a2a"/><path d="M-19 ${r1(wY+2)}H19" stroke="${k.vien}" stroke-width="4"/>`;
  if (p.bo && !sil) u += `<rect x="-10" y="${r1(shY+14)}" width="20" height="20" fill="${k.vien}" opacity=".8"/>${p.giap ? '' : `<circle cy="${r1(shY+24)}" r="5" fill="none" stroke="${p.ao}" stroke-width="1.4"/>`}`;
  if (p.choang){
    const c = sil ? k.ao : p.choang;
    u += `<path d="M-7 ${r1(nkY+4)}L-27 ${r1(shY+8)}L-32 ${r1(wY+60)}L-14 ${r1(wY+62)}L-5 ${r1(nkY+12)}Z" fill="${c}"/><path d="M7 ${r1(nkY+4)}L27 ${r1(shY+8)}L32 ${r1(wY+60)}L14 ${r1(wY+62)}L5 ${r1(nkY+12)}Z" fill="${c}"/>`;
    if (!sil) u += `<path d="M-32 ${r1(wY+60)}L-14 ${r1(wY+62)}M14 ${r1(wY+62)}L32 ${r1(wY+60)}" stroke="#f4efe6" stroke-width="4" stroke-linecap="round"/>`;
  }
  u += `<rect x="-5" y="${r1(nkY-6)}" width="10" height="10" fill="${k.da}"/><path d="M-9 ${r1(nkY+1)}H9L10 ${r1(nkY+6)}H-10Z" fill="${k.vien}"/>`;
  if (p.choang && !sil) u += `<ellipse cy="${r1(nkY+5)}" rx="14" ry="5.5" fill="#f4efe6"/>`;
  if (p.trieuChau && !sil) u += `<path d="M-8 ${r1(nkY+7)}Q-15 ${r1(shY+40)} 0 ${r1(shY+56)}Q15 ${r1(shY+40)} 8 ${r1(nkY+7)}" stroke="#9b5a2a" stroke-width="2.4" stroke-dasharray="2.2 1.4" fill="none"/><circle cy="${r1(shY+57)}" r="2.6" fill="#c0392b"/>`;
  u += dau(st,p,k,sil,hY) + tay(-19, shY+6, st.b1, st.b2, k, p, '', sil) + tay(19, shY+6, st.f1, st.f2, k, p, st.prop || st.cam || '', sil);
  if (st.prop === 'chi' && !sil) u += `<rect x="-22" y="${r1(shY+20)}" width="44" height="15" rx="2" fill="#e8c24a" stroke="#8a5a12"/><path d="M-24 ${r1(shY+19)}V${r1(shY+36)}M24 ${r1(shY+19)}V${r1(shY+36)}" stroke="#6b3d10" stroke-width="3"/>`;
  o += `<g transform="rotate(${r1(st.lean)} 0 ${r1(wY)})">${u}</g>`;
  const S = st.s*ts;
  return `<g transform="translate(${r1(st.x)} ${r1(st.y)}) rotate(${r1(st.rot||0)}) scale(${r1(S*st.huong*100)/100} ${r1(S*100)/100})" opacity="${r1(st.op*100)/100}">${o}</g>`;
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
  'can-thanh':{tuong:'#3d2a0e',nhan:'#e3b521',cot:'#8e1f1a',san:'#3a3328'},
  'thua-can':{tuong:'#3a1c2a',nhan:'#e0b0c0',cot:'#7d211b',san:'#35302f'},
  'vinh-hoa':{tuong:'#1f3a2a',nhan:'#cfe0b0',cot:'#7d211b',san:'#30352e'},
  'canh-nhan':{tuong:'#2a2a44',nhan:'#c8c0e0',cot:'#7a1f1f',san:'#312f38'},
  'thai-cuc':{tuong:'#40301a',nhan:'#e0c890',cot:'#7d211b',san:'#36312a'},
  'truong-xuan':{tuong:'#2c3a1a',nhan:'#d8e0a0',cot:'#7d211b',san:'#33352a'},
  'tho-khang':{tuong:'#3a2a3a',nhan:'#d6b8a0',cot:'#7d211b',san:'#363034'},
  'giao-thai':{tuong:'#3d2a0e',nhan:'#e3b521',cot:'#8e1f1a',san:'#3a3328'},
  'phung-tien':{tuong:'#22180e',nhan:'#c9a050',cot:'#6a1a14',san:'#2a2520'},
  'anh-hoa':{tuong:'#3a2418',nhan:'#d4a24c',cot:'#8e1f1a',san:'#4a3a2e'},
  'a-ca-so':{tuong:'#1e3040',nhan:'#b8d0e0',cot:'#7a1f1f',san:'#2e3238'},
  'thuong-thu-phong':{tuong:'#2e2418',nhan:'#d4b070',cot:'#7a1f1f',san:'#3a3226'},
  'vuong-phu':{tuong:'#1a2a40',nhan:'#c0c8d8',cot:'#6a1a1a',san:'#2e3036'},
  'tuong-quan-phu':{tuong:'#2a1e1a',nhan:'#b8a070',cot:'#5a1a14',san:'#33302c'},
  'su-quan':{tuong:'#3a2a1e',nhan:'#d0b080',cot:'#6a2a1a',san:'#3a332a'},
  'phu-dai-than':{tuong:'#1e2430',nhan:'#a8b0c0',cot:'#5a1a1a',san:'#2a2c32'},
  'chua':{tuong:'#4a3a1a',nhan:'#e0c070',cot:'#8a5a1a',san:'#3a3428'},
  'vmv':{tuong:'#4a3a2a',nhan:'#d8c8a0',cot:'#7a3a2a',san:'#4a4238'},
  'vmv-cuu-chau':{tuong:'#3a2e1e',nhan:'#e3c47a',cot:'#7d2a1b',san:'#40382e'},
  'vmv-chinh-dai':{tuong:'#3d2a0e',nhan:'#e3b521',cot:'#8e1f1a',san:'#3a3328'}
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
function mai(x1,x2,y,h){ return maiM(x1,x2,y,h,'#d8a93a','#a87a1e','#7a5414'); } /* mái ngói lưu ly vàng */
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
/* ---------- Mùa, thời tiết, cây cỏ ---------- */
let CTX = {mua:'dong', troi:''};
const rnd = i => { const x = Math.sin(i*127.1 + 311.7)*43758.5453; return x - Math.floor(x); };
const BANG = () => CTX.mua === 'dong';
const TUYET = () => CTX.troi === 'tuyet';
function coMau(){ return TUYET() ? '#e6ebee' : {xuan:'#8fb27a', ha:'#6f9e5c', thu:'#b9a061', dong:'#a7a593'}[CTX.mua] || '#8fb27a'; }
function nuocMau(){ return BANG() ? '#c9dbe4' : CTX.mua === 'thu' ? '#6a93a6' : '#6fa3b8'; }
/* cây theo mùa: tron (tán tròn), lieu (liễu rủ), thong (tùng) */
function cay(x, y, s, kieu){
  const m = CTX.mua, g = `translate(${r1(x)} ${r1(y)}) scale(${s})`;
  let o = `<path d="M-4 0L-3 -52Q-2 -62 0 -70L4 -52L5 0Z" fill="#4a2e1e"/><path d="M0 -40Q-16 -52 -26 -62M1 -48Q14 -58 24 -70M0 -58Q-6 -70 -4 -84" stroke="#4a2e1e" stroke-width="3" fill="none"/>`;
  if (kieu === 'thong'){
    const c = TUYET() ? '#e9eef0' : '#2f5a3e';
    o += [[-70,34],[-92,28],[-112,20]].map(([yy,w]) => `<path d="M${-w} ${yy+10}L0 ${yy-18}L${w} ${yy+10}Z" fill="${c}"/><path d="M${-w+6} ${yy+10}L0 ${yy-10}L${w-6} ${yy+10}Z" fill="#244a32" opacity="${TUYET() ? .5 : 0}"/>`).join('');
    return `<g transform="${g}">${o}</g>`;
  }
  if (kieu === 'lieu'){
    const c = {xuan:'#a9c86a', ha:'#5f9a4a', thu:'#c9b04a', dong:'#8a7a5a'}[m];
    o += Array.from({length:11}, (_,i) => { const a = -40 + i*8, L = 50 + rnd(i+x)*36; return `<path d="M${a*.5} -74Q${a} -60 ${a*1.15} ${-74+L}" stroke="${c}" stroke-width="${m === 'dong' ? 1 : 2.2}" fill="none" opacity=".9"/>`; }).join('');
    return `<g transform="${g}">${o}</g>`;
  }
  if (m === 'dong'){
    o += [[-24,-64],[22,-72],[-6,-86],[10,-60],[-14,-78],[26,-66]].map(([a,b],i) => `<circle cx="${a}" cy="${b}" r="${2.6 + rnd(i)*1.4}" fill="#c0392b"/>`).join('');
    if (TUYET()) o += `<path d="M-26 -63Q-18 -66 -12 -60M14 -64Q20 -70 25 -69" stroke="#fff" stroke-width="2.4" fill="none"/>`;
  } else {
    const c = {xuan:['#f4b8c8','#e98aa6','#f9d6df'], ha:['#4f8a4a','#6fa860','#3f7a3c'], thu:['#d9822b','#b5482a','#e3a33c']}[m];
    o += [[-18,-70,22],[16,-76,24],[0,-92,22],[-28,-56,16],[26,-58,16]].map(([a,b,r],i) => `<circle cx="${a}" cy="${b}" r="${r}" fill="${c[i%3]}"/>`).join('');
    if (m === 'xuan') o += [[-10,-80],[12,-66],[-24,-60],[20,-88]].map(([a,b]) => hoa(a,b,3,'#fff4f6')).join('');
  }
  return `<g transform="${g}">${o}</g>`;
}
function maiM(x1, x2, y, h, c1, c2, c3){ /* mái ngói, màu tùy chọn */
  const w = x2-x1, c = (x1+x2)/2;
  let s = `<path d="M${x1-14} ${y}Q${c} ${y-10} ${x2+14} ${y}L${x2-10} ${y-h}H${x1+10}Z" fill="${c1}"/>`
    + Array.from({length:Math.floor(w/9)}, (_,i) => `<path d="M${x1+6+i*9} ${y-2}L${x1+12+i*9} ${y-h+2}" stroke="${c2}" stroke-width="1.2" opacity=".7"/>`).join('')
    + `<path d="M${x1-14} ${y}Q${c} ${y-10} ${x2+14} ${y}" stroke="${c3}" stroke-width="2" fill="none"/>`
    + `<path d="M${x1+6} ${y-h}H${x2-6}" stroke="${c3}" stroke-width="4"/><path d="M${x1+2} ${y-h-4}l-8 -6M${x2-2} ${y-h-4}l8 -6" stroke="${c3}" stroke-width="3"/>`;
  if (TUYET()) s += `<path d="M${x1+8} ${y-h-1}H${x2-8}" stroke="#fff" stroke-width="3"/><path d="M${x1-12} ${y-1}Q${c} ${y-11} ${x2+12} ${y-1}" stroke="#fff" stroke-width="2.4" fill="none" opacity=".9"/>`;
  return s;
}
const maiX = (x1,x2,y,h) => maiM(x1,x2,y,h,'#5d6670','#454c55','#2e333a');   /* ngói xám (Viên Minh Viên, nhà phụ) */
function lanCan(y, x1, x2, buoc, mau){ /* lan can đá trắng */
  let s = `<rect x="${x1}" y="${y}" width="${x2-x1}" height="6" fill="${mau || '#ece7dc'}"/><rect x="${x1}" y="${y+18}" width="${x2-x1}" height="5" fill="${mau || '#e2dccd'}"/>`;
  for (let x = x1; x <= x2; x += buoc) s += `<rect x="${x-3}" y="${y-8}" width="6" height="30" fill="${mau || '#f4f0e6'}"/><circle cx="${x}" cy="${y-9}" r="3.4" fill="${mau || '#f4f0e6'}"/>`;
  return s;
}
function denLong(x, y, r){ return `<path d="M${x} ${y-r*2.2}V${y-r}" stroke="#3a1a0e" stroke-width="1.5"/><circle cx="${x}" cy="${y}" r="${r*2.4}" fill="url(#lua)" opacity=".55"/><ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r*1.2}" fill="#d8402a"/><rect x="${x-r*.5}" y="${y-r*1.35}" width="${r}" height="${r*.3}" fill="#e8c24a"/><rect x="${x-r*.5}" y="${y+r*1.05}" width="${r}" height="${r*.3}" fill="#e8c24a"/>`; }
const TROI = '<rect width="400" height="460" fill="url(#troi-sang)"/>';

/* ---------- Các bối cảnh mới ---------- */
function vuon(){
  let s = TROI + mai(0,170,148,18)
    + `<rect y="150" width="400" height="60" fill="#8e2a20"/><rect y="140" width="400" height="12" fill="#d8a93a"/>`
    + `<path d="M0 210H400V460H0Z" fill="${TUYET() ? '#dfe4e6' : '#a39a86'}"/><path d="M150 460Q190 330 230 210H250Q230 330 260 460Z" fill="${TUYET() ? '#eef1f2' : '#cfc5ae'}"/>`
    + `<path d="M20 260Q30 190 80 200Q110 170 130 230Q140 270 110 280H30Z" fill="#6b6c70"/><path d="M40 250Q60 215 90 228" stroke="#4a4b50" stroke-width="3" fill="none"/>`
    + `<path d="M276 162L320 128L364 162Z" fill="#d8a93a"/><path d="M276 162L320 128L364 162" stroke="#7a5414" stroke-width="2" fill="none"/><rect x="290" y="160" width="60" height="70" fill="none" stroke="#9c2a1e" stroke-width="5"/><path d="M286 230H354" stroke="#9c2a1e" stroke-width="6"/>`;
  if (TUYET()) s += `<path d="M24 256Q30 196 80 204Q108 178 128 230" stroke="#fff" stroke-width="5" fill="none"/>`;
  s += cay(372, 300, 1.25) + cay(28, 236, .7, CTX.mua === 'dong' ? 'thong' : '');
  if (CTX.mua === 'thu') s += [[60,320],[90,340],[310,330],[330,350],[280,345]].map(([x,y]) => hoa(x,y,4,'#e8b83a')).join('');
  if (CTX.mua === 'ha') s += [[60,320],[300,330],[330,352]].map(([x,y]) => hoa(x,y,4,'#e86a8a')).join('');
  return s;
}
function hanhlang(t){
  const V = [236,196], K = [1,.62,.45,.355,.29,.25,.22], L = K[K.length-1];
  const P = k => ({x: V[0]-200*k, top: V[1]-172*k, bot: V[1]+250*k, xr: V[0]+164*k});
  let s = TROI + `<path d="M0 214H300V320H0Z" fill="${coMau()}"/>` + cay(28,262,1.05) + cay(110,236,.7,'lieu') + cay(176,222,.5);
  const e = P(L);
  s += `<path d="M36 446L${r1(e.x)} ${r1(e.bot)}H${r1(e.xr)}L400 446V460H0V446Z" fill="${t.san}"/>`;
  for (const k of K.slice(1)){ const q = P(k); s += `<path d="M${r1(q.x)} ${r1(q.bot)}H${r1(q.xr)}" stroke="#000" stroke-opacity=".25"/>`; }
  s += `<path d="M400 0L${r1(e.xr)} ${r1(e.top)}V${r1(e.bot)}L400 460Z" fill="${t.tuong}"/>`;
  for (let i = 0; i < 5; i++){
    const a = P(K[i]*.8 + K[i+1]*.2), b = P(K[i+1]*.8 + K[i]*.2), h1 = (a.bot-a.top)*.22, h2 = (b.bot-b.top)*.22;
    s += `<path d="M${r1(a.xr)} ${r1(a.top+h1)}L${r1(b.xr)} ${r1(b.top+h2)}V${r1(b.bot-h2*1.6)}L${r1(a.xr)} ${r1(a.bot-h1*1.6)}Z" fill="url(#luoi)" stroke="${t.nhan}" stroke-opacity=".6" stroke-width="${r1(2*K[i])}"/>`;
  }
  s += `<path d="M0 0H400L${r1(e.xr)} ${r1(e.top)}H${r1(e.x)}L0 24Z" fill="#2a1712"/>`;
  for (const k of K){ const q = P(k), h = 11*k;
    s += `<path d="M${r1(q.x)} ${r1(q.top)}H${r1(q.xr)}V${r1(q.top+h)}H${r1(q.x)}Z" fill="#2f6f6a"/><rect x="${r1((q.x+q.xr)/2-30*k)}" y="${r1(q.top+1)}" width="${r1(60*k)}" height="${r1(h-2)}" fill="#1f4f8a"/><path d="M${r1(q.x)} ${r1(q.top+h)}H${r1(q.xr)}" stroke="#e8c24a" stroke-width="${r1(1.4*k)}"/>`;
  }
  s += `<path d="M0 22L${r1(e.x)} ${r1(e.top)}V${r1(e.top+10*L)}L0 40Z" fill="#2f6f6a"/><path d="M0 40L${r1(e.x)} ${r1(e.top+10*L)}" stroke="#e8c24a" stroke-width="1.5"/>`;
  for (let i = 0; i < K.length-1; i++){ const a = P(K[i]), b = P(K[i+1]);
    s += `<path d="M${r1(a.x)} ${r1(a.bot-34*K[i])}L${r1(b.x)} ${r1(b.bot-34*K[i+1])}V${r1(b.bot-26*K[i+1])}L${r1(a.x)} ${r1(a.bot-26*K[i])}Z" fill="#8e2a20"/><path d="M${r1(a.x)} ${r1(a.bot-26*K[i])}L${r1(b.x)} ${r1(b.bot-26*K[i+1])}" stroke="#5a1a12" stroke-width="${r1(3*K[i])}"/>`;
  }
  for (const k of K){ const q = P(k), w = 22*k; s += `<rect x="${r1(q.x-w/2)}" y="${r1(q.top)}" width="${r1(w)}" height="${r1(q.bot-q.top)}" fill="${t.cot}"/><rect x="${r1(q.x-w*.7)}" y="${r1(q.bot-6*k)}" width="${r1(w*1.4)}" height="${r1(6*k)}" fill="#a39a86"/>`; }
  for (const k of [K[1], K[3]]){ const q = P(k); s += denLong(r1((q.x+q.xr)/2), r1(q.top+30*k), r1(9*k)); }
  return s;
}
function truongnhai(){
  let s = TROI;
  s += `<path d="M0 60L176 186V236L0 430Z" fill="#9c2a1e"/><path d="M400 60L224 186V236L400 430Z" fill="#8f2519"/>`;
  s += `<path d="M0 44L176 180V188L0 64Z" fill="#d8a93a"/><path d="M400 44L224 180V188L400 64Z" fill="#c99a2e"/>`;
  if (TUYET()) s += `<path d="M0 42L176 178M400 42L224 178" stroke="#fff" stroke-width="4"/>`;
  s += maiM(180,220,190,10,'#d8a93a','#a87a1e','#7a5414') + `<rect x="181" y="190" width="38" height="46" fill="#6b1a12"/><circle cx="196" cy="214" r="1.5" fill="#e8c24a"/><circle cx="204" cy="214" r="1.5" fill="#e8c24a"/>`;
  s += `<path d="M0 430L176 236H224L400 430V460H0Z" fill="${TUYET() ? '#dfe4e6' : '#8a8378'}"/><path d="M188 236H212L262 460H138Z" fill="${TUYET() ? '#eef1f2' : '#a59d8e'}"/>`;
  for (const y of [252,276,310,356,420]) { const f = (y-236)/224; s += `<path d="M${r1(176-176*f)} ${y}H${r1(224+176*f)}" stroke="#000" stroke-opacity=".16"/>`; }
  for (const [x,y,r] of [[60,150,7],[118,176,4.5],[340,150,7],[282,176,4.5]]) s += denLong(x, y, r);
  return s;
}
function ho(){
  let s = TROI + `<path d="M0 156Q100 136 200 150T400 144V200H0Z" fill="${TUYET() ? '#dfe5e8' : '#7d9a6a'}"/>`;
  s += maiM(250,330,160,16,'#d8a93a','#a87a1e','#7a5414') + `<rect x="256" y="160" width="68" height="22" fill="#9c2a1e"/>`;
  s += cay(40,190,.55,'lieu') + cay(120,184,.45) + cay(370,186,.5,'lieu');
  s += `<rect y="182" width="400" height="140" fill="${nuocMau()}"/>`;
  if (BANG()) s += [[30,210,120,226],[160,240,260,232],[300,214,390,262],[60,280,190,300]].map(([a,b,c,d]) => `<path d="M${a} ${b}L${(a+c)/2} ${(b+d)/2+6}L${c} ${d}" stroke="#f4f8fa" stroke-width="1.5" fill="none"/>`).join('');
  else s += [200,226,252,280,306].map((y,i) => `<path d="M${20+i*30} ${y}h40M${220-i*10} ${y+6}h50" stroke="#ffffff" stroke-opacity=".35" stroke-width="1.5"/>`).join('');
  s += `<path d="M30 236Q80 196 130 236" stroke="#f0ece2" stroke-width="7" fill="none"/><path d="M30 236Q80 268 130 236" stroke="#f0ece2" stroke-width="2" fill="none" opacity=".35"/>`;
  s += `<rect x="292" y="232" width="4" height="40" fill="#5a3a22"/><rect x="342" y="232" width="4" height="40" fill="#5a3a22"/><rect x="286" y="226" width="66" height="8" fill="#9c2a1e"/>` + maiM(290,348,228,22,'#3f7a5a','#2c5a42','#1f3f2e');
  if (!BANG()){
    const sen = CTX.mua === 'ha' ? 14 : CTX.mua === 'xuan' ? 6 : 9;
    for (let i = 0; i < sen; i++){ const x = 20 + rnd(i)*360, y = 262 + rnd(i+40)*52; s += `<ellipse cx="${r1(x)}" cy="${r1(y)}" rx="11" ry="4" fill="${CTX.mua === 'thu' ? '#8a7a3a' : '#3f7a3c'}"/>`;
      if (CTX.mua === 'ha' && i % 3 === 0) s += `<path d="M${r1(x)} ${r1(y-2)}V${r1(y-14)}" stroke="#3f7a3c" stroke-width="1.5"/><path d="M${r1(x-5)} ${r1(y-14)}Q${r1(x)} ${r1(y-26)} ${r1(x+5)} ${r1(y-14)}Z" fill="#f08aa8"/>`; }
  }
  s += `<path d="M0 316H400V460H0Z" fill="${TUYET() ? '#e3e7e8' : '#b9ae99'}"/>` + lanCan(312, 10, 390, 38);
  for (const y of [350,390,440]) s += `<path d="M0 ${y}H400" stroke="#8c8270" stroke-opacity=".4"/>`;
  return s;
}
function cau(){
  let s = TROI + `<rect y="170" width="400" height="50" fill="#9c2a1e"/>` + maiM(-20,420,172,14,'#d8a93a','#a87a1e','#7a5414');
  s += maiM(110,290,128,30,'#d8a93a','#a87a1e','#7a5414') + `<rect x="114" y="128" width="172" height="80" fill="#a3322a"/>` + [150,200,250].map(x => `<rect x="${x-14}" y="160" width="28" height="48" rx="12" fill="#6b1a12"/>`).join('');
  s += `<path d="M0 214H400V236H0Z" fill="#cfc7b4"/><path d="M0 236Q200 222 400 236V272Q200 258 0 272Z" fill="${nuocMau()}"/>`;
  for (const x of [40,104,296,360]) s += `<path d="M${x-26} 246Q${x} 230 ${x+26} 246" stroke="#ece7dc" stroke-width="6" fill="none"/>`;
  s += `<path d="M160 236H240L380 460H20Z" fill="${TUYET() ? '#f1f3f4' : '#e8e4da'}"/><path d="M188 236H212L250 460H150Z" fill="${TUYET() ? '#ffffff' : '#d9d2c2'}"/>`;
  for (let i = 0; i < 8; i++){ const f = i/7, y = 236 + 224*f*f, l = 160 - 140*f*f, r = 240 + 140*f*f, h = 10 + 26*f*f;
    s += `<rect x="${r1(l-3-2*f)}" y="${r1(y-h)}" width="${r1(5+5*f)}" height="${r1(h)}" fill="#f4f0e6" stroke="#cfc7b4"/><rect x="${r1(r-2-2*f)}" y="${r1(y-h)}" width="${r1(5+5*f)}" height="${r1(h)}" fill="#f4f0e6" stroke="#cfc7b4"/>`; }
  s += `<path d="M160 228L20 428M240 228L380 428" stroke="#f4f0e6" stroke-width="5"/>`;
  return s;
}
function thuyen(){
  let s = TROI + `<path d="M0 170Q60 150 120 168T260 164T400 160V200H0Z" fill="${TUYET() ? '#e1e6e8' : '#7d9a6a'}"/>`;
  s += `<path d="M50 178Q90 120 140 178Z" fill="${TUYET() ? '#eef1f2' : '#6d8f5e'}"/><path d="M86 132H104L108 118Q95 96 82 118Z" fill="#f4f2ec"/><rect x="93" y="90" width="4" height="12" fill="#e8c24a"/><path d="M80 136H110L106 146H84Z" fill="#f4f2ec"/>`;
  s += cay(300,178,.5,'lieu') + cay(360,176,.45,'lieu');
  s += `<rect y="182" width="400" height="278" fill="${nuocMau()}"/>` + [210,240,280].map((y,i) => `<path d="M${30+i*60} ${y}h60M${250-i*40} ${y+12}h70" stroke="#fff" stroke-opacity=".35" stroke-width="1.5"/>`).join('');
  s += `<path d="M0 330H400L380 460H20Z" fill="#7a4a2a"/><path d="M0 330H400" stroke="#9c2a1e" stroke-width="10"/>`;
  for (let x = 30; x < 400; x += 40) s += `<path d="M${x} 336L${x-6} 460" stroke="#5a341c" stroke-opacity=".5"/>`;
  s += `<rect x="40" y="110" width="9" height="222" fill="#9c2a1e"/><rect x="351" y="110" width="9" height="222" fill="#9c2a1e"/>`;
  s += `<path d="M24 118Q200 84 376 118L360 102Q200 72 40 102Z" fill="#d8a93a"/><path d="M24 118Q200 84 376 118" stroke="#7a5414" stroke-width="3" fill="none"/>`;
  s += `<path d="M49 120Q80 160 60 220" stroke="#e86a6a" stroke-width="6" fill="none" opacity=".8"/><path d="M351 120Q320 160 340 220" stroke="#e86a6a" stroke-width="6" fill="none" opacity=".8"/>`;
  return s;
}
function lanhcung(){
  let s = TROI + `<rect width="400" height="460" fill="#8c8a84" opacity=".45"/>`;
  s += maiM(40,360,120,34,'#7d776a','#5d574c','#4a4438') + [90,160,250,310].map(x => `<path d="M${x} 96l12 -2l4 10l-14 2Z" fill="#b9b3a6"/>`).join('');
  s += `<rect x="50" y="120" width="300" height="130" fill="#6e4a40"/>` + [70,150,250].map(x => `<rect x="${x}" y="140" width="70" height="80" fill="url(#luoi)" opacity=".5"/><path d="M${x+8} 150L${x+40} 200M${x+70} 160L${x+44} 214" stroke="#2a1c18" stroke-width="5"/><rect x="${x+30}" y="170" width="26" height="30" fill="#1a1210"/>`).join('');
  s += `<rect x="170" y="104" width="60" height="18" fill="#3a2a22" transform="rotate(-6 200 113)"/>`;
  s += `<path d="M0 250H400V460H0Z" fill="${TUYET() ? '#d9dcdc' : '#8a8478'}"/>` + [[40,300,140,330],[200,280,260,360],[300,340,380,320],[90,400,170,430]].map(([a,b,c,d]) => `<path d="M${a} ${b}L${(a+c)/2} ${b+8}L${c} ${d}" stroke="#5d574c" stroke-width="1.5" fill="none"/>`).join('');
  s += Array.from({length:14}, (_,i) => { const x = 10 + rnd(i)*380, y = 262 + rnd(i+9)*190; return `<path d="M${r1(x)} ${r1(y)}l-3 -10M${r1(x)} ${r1(y)}l2 -12M${r1(x)} ${r1(y)}l5 -8" stroke="${CTX.mua === 'dong' ? '#8a7a5a' : '#6a7a3a'}" stroke-width="1.4"/>`; }).join('');
  s += `<path d="M370 460Q364 330 380 250M372 330L340 290M376 290L398 262" stroke="#3a2a1e" stroke-width="7" fill="none"/><path d="M0 0Q30 10 40 40M0 20Q20 24 28 50M10 0Q20 30 0 60" stroke="#d9d6cf" stroke-width=".8" fill="none" opacity=".6"/>`;
  return s;
}
function nguc(){
  let s = `<rect width="400" height="460" fill="#24201e"/>`;
  for (let y = 10; y < 260; y += 26) for (let x = (y/26 % 2) * 24; x < 400; x += 48) s += `<rect x="${x}" y="${y}" width="46" height="24" fill="#2e2926" stroke="#1a1716"/>`;
  s += `<path d="M0 258H400V460H0Z" fill="#3a332d"/>` + Array.from({length:30}, (_,i) => `<path d="M${r1(rnd(i)*400)} ${r1(270 + rnd(i+5)*180)}l${r1(8 + rnd(i+2)*10)} -3" stroke="#a8904a" stroke-width="1.2" opacity=".6"/>`).join('');
  s += `<rect x="250" y="60" width="150" height="250" fill="#141110"/>` + [262,286,310,334,358,382].map(x => `<rect x="${x}" y="54" width="9" height="262" fill="#4a3424"/>`).join('') + `<rect x="250" y="50" width="150" height="12" fill="#3a2a1e"/><rect x="250" y="150" width="150" height="8" fill="#3a2a1e"/>`;
  s += `<rect x="60" y="100" width="6" height="26" fill="#3a1a0e"/><path d="M54 100Q63 76 72 100Z" fill="#e2572a"/><circle cx="63" cy="96" r="60" fill="url(#lua)" opacity=".55"/>`;
  s += `<path d="M150 40Q156 80 150 110Q144 80 150 40Z" stroke="#6a6460" stroke-width="2" stroke-dasharray="4 3" fill="none"/><path d="M190 40V112" stroke="#6a6460" stroke-width="2" stroke-dasharray="4 3"/>`;
  s += `<rect x="90" y="290" width="110" height="12" fill="#5a3a22"/><rect x="96" y="302" width="8" height="34" fill="#4a2e1a"/><rect x="186" y="302" width="8" height="34" fill="#4a2e1a"/><path d="M220 330h24l-3 26h-18Z" fill="#4a3424"/>`;
  return s;
}
function giat(){
  let s = TROI + `<rect y="110" width="400" height="140" fill="#8a7d70"/>` + maiX(-10,410,112,14) + `<rect x="170" y="160" width="60" height="90" fill="#4a3a2e"/>`;
  s += `<path d="M0 250H400V460H0Z" fill="${TUYET() ? '#dcdfe0' : '#9a9488'}"/>`;
  s += `<path d="M20 150Q200 172 380 150" stroke="#5a4a3a" stroke-width="1.5" fill="none"/><path d="M20 196Q200 214 380 196" stroke="#5a4a3a" stroke-width="1.5" fill="none"/>`;
  s += [[40,154,'#c9c3b4'],[96,160,'#8aa0b4'],[150,163,'#d6cfa8'],[250,163,'#b89a9a'],[310,158,'#c9c3b4'],[60,200,'#a8b49a'],[130,206,'#c9c3b4'],[280,206,'#8aa0b4']].map(([x,y,c]) => `<path d="M${x} ${y}h36v${36 + (x % 3)*8}l-6 4h-24l-6 -4Z" fill="${c}"/>`).join('');
  s += [[80,350],[170,380],[300,340]].map(([x,y]) => `<ellipse cx="${x}" cy="${y-26}" rx="34" ry="9" fill="#6a4a2e"/><path d="M${x-34} ${y-26}L${x-28} ${y}H${x+28}L${x+34} ${y-26}Z" fill="#7a5a3a"/><ellipse cx="${x}" cy="${y-26}" rx="28" ry="6" fill="#a7c3cf"/><path d="M${x-31} ${y-12}H${x+31}" stroke="#3a2a1e" stroke-width="2"/>`).join('');
  s += [[60,430,40],[250,410,30],[360,440,26]].map(([x,y,r]) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="5" fill="#b9c6cc" opacity=".6"/>`).join('');
  return s;
}
function phatduong(t){
  let s = `<rect width="400" height="460" fill="#3a2418"/><rect width="400" height="50" fill="#1a0e09" opacity=".6"/>`;
  s += `<circle cx="200" cy="130" r="78" fill="#d4a24c" opacity=".22"/><circle cx="200" cy="130" r="58" fill="none" stroke="#d4a24c" stroke-width="3" opacity=".5"/>`;
  s += `<path d="M150 238Q146 170 176 150Q170 120 200 96Q230 120 224 150Q254 170 250 238Z" fill="#c79a2a"/><circle cx="200" cy="106" r="20" fill="#d9ad3c"/><path d="M188 96Q200 82 212 96" stroke="#8a6414" stroke-width="3" fill="none"/>`;
  s += `<path d="M140 238Q200 222 260 238L250 256H150Z" fill="#b5482a"/>` + [-40,-20,0,20,40].map(x => `<path d="M${200+x-10} 240Q${200+x} 226 ${200+x+10} 240Z" fill="#e0746a"/>`).join('');
  s += `<rect x="120" y="256" width="160" height="40" fill="#7a1f17"/><rect x="120" y="256" width="160" height="6" fill="#d4a24c"/>`;
  s += `<path d="M186 252h28l-4 -16h-20Z" fill="#8a6a3a"/><path d="M196 236q-8 -20 4 -36q10 -16 -2 -30M204 236q8 -18 -2 -34" stroke="#d9d4c8" stroke-width="1.4" fill="none" opacity=".6"/>`;
  s += [140,260].map(x => `<rect x="${x-3}" y="236" width="6" height="20" fill="#f3e9c8"/><circle cx="${x}" cy="232" r="22" fill="url(#lua)" opacity=".7"/><path d="M${x} 236q-3 -6 0 -10q3 4 0 10" fill="#ffd36b"/>`).join('');
  s += [[30,'#c0392b'],[70,'#d4a24c'],[330,'#d4a24c'],[370,'#c0392b']].map(([x,c]) => `<path d="M${x-12} 40H${x+12}V200L${x} 214L${x-12} 200Z" fill="${c}" opacity=".85"/>`).join('');
  s += `<rect x="96" y="40" width="14" height="250" fill="${t.cot}"/><rect x="290" y="40" width="14" height="250" fill="${t.cot}"/><path d="M0 290H400V460H0Z" fill="#4a3a2e"/>`;
  for (const y of [310,340,380,430]) s += `<path d="M0 ${y}H400" stroke="#000" stroke-opacity=".25"/>`;
  s += [[140,360],[260,360],[200,410]].map(([x,y]) => `<ellipse cx="${x}" cy="${y}" rx="26" ry="9" fill="#c79a2a"/><ellipse cx="${x}" cy="${y-3}" rx="20" ry="6" fill="#e0b84a"/>`).join('');
  return s;
}
function thuphong(t){
  let s = `<rect width="400" height="460" fill="#4a3a26"/><rect width="400" height="40" fill="#2a1c10" opacity=".7"/>`;
  s += `<rect x="120" y="54" width="160" height="40" fill="#1e1610" stroke="#d4a24c" stroke-width="3"/><path d="M140 74h20M170 66v16M186 70h14M210 66q8 8 0 16M232 74h24" stroke="#d4a24c" stroke-width="3"/>`;
  s += `<rect x="150" y="110" width="100" height="120" fill="#f6e2b8" opacity=".18"/><rect x="150" y="110" width="100" height="120" fill="url(#luoi)"/>`;
  for (const x0 of [10,290]){ s += `<rect x="${x0}" y="60" width="100" height="190" fill="#3a2414"/>`;
    for (let r = 0; r < 5; r++){ s += `<rect x="${x0}" y="${96+r*38}" width="100" height="5" fill="#2a1a0e"/>`;
      for (let b = 0; b < 9; b++) s += `<rect x="${x0+6+b*10}" y="${70+r*38}" width="8" height="26" fill="${['#8a2a1f','#2a4f6a','#c9b06a','#4a6a3a','#e8dcc0'][(r+b)%5]}" opacity=".9"/>`; } }
  s += `<rect x="120" y="120" width="26" height="100" fill="#efe6d0"/><path d="M124 190l8 -24l6 12l6 -20" stroke="#5a5a5a" stroke-width="2" fill="none"/>`;
  s += `<path d="M0 250H400V460H0Z" fill="#5a4632"/>` + [280,320,370,430].map(y => `<path d="M0 ${y}H400" stroke="#000" stroke-opacity=".22"/>`).join('');
  s += [[110,330],[290,330]].map(([x,y]) => `<rect x="${x-50}" y="${y-28}" width="100" height="10" fill="#3a2414"/><rect x="${x-44}" y="${y-18}" width="6" height="26" fill="#2a1a0e"/><rect x="${x+38}" y="${y-18}" width="6" height="26" fill="#2a1a0e"/><rect x="${x-30}" y="${y-36}" width="22" height="8" fill="#1a1410"/><rect x="${x+12}" y="${y-44}" width="8" height="16" fill="#6a4a2a"/><path d="M${x+14} ${y-44}v-14M${x+18} ${y-44}v-12" stroke="#2a1a0e" stroke-width="2"/>`).join('');
  return s;
}
function nuiXa(y, c, cao){ return `<path d="M0 ${y}L60 ${y-cao*.6}L120 ${y-cao*.2}L190 ${y-cao}L260 ${y-cao*.3}L330 ${y-cao*.8}L400 ${y-cao*.4}V${y+40}H0Z" fill="${c}"/>`; }
function leu(){
  let s = TROI + nuiXa(190, '#8fa3b8', 70) + nuiXa(214, '#7d93a6', 40);
  s += `<path d="M0 230H400V460H0Z" fill="${coMau()}"/>`;
  s += [[40,240,.5],[360,240,.5]].map(([x,y,k]) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-60 0V-50Q0 -110 60 -50V0Z" fill="#efe8d8"/><path d="M-60 -50Q0 -110 60 -50" stroke="#9c2a1e" stroke-width="4" fill="none"/><rect x="-14" y="-40" width="28" height="40" fill="#5a4a3a"/></g>`).join('');
  s += `<path d="M90 300V200Q200 90 310 200V300Z" fill="#e8b830"/><path d="M90 200Q200 90 310 200" stroke="#9c2a1e" stroke-width="7" fill="none"/><path d="M90 230H310" stroke="#9c2a1e" stroke-width="5"/><circle cx="200" cy="120" r="8" fill="#9c2a1e"/>`;
  s += `<path d="M170 300V238Q200 222 230 238V300Z" fill="#7a1f17"/><path d="M170 238L150 300M230 238L250 300" stroke="#e8b830" stroke-width="4"/>`;
  s += [[60,'#e8b830'],[130,'#c0392b'],[270,'#c0392b'],[340,'#e8b830']].map(([x,c]) => `<rect x="${x-2}" y="130" width="4" height="170" fill="#5a3a22"/><path d="M${x+2} 134L${x+44} 150L${x+2} 168Z" fill="${c}"/>`).join('');
  s += Array.from({length:12}, (_,i) => `<rect x="${i*36+4}" y="300" width="5" height="20" fill="#6a4a2e"/>`).join('') + `<path d="M0 306H400" stroke="#6a4a2e" stroke-width="3"/>`;
  return s;
}
function thaonguyen(){
  let s = TROI + nuiXa(180, '#9fb0c2', 80) + nuiXa(220, '#8aa07a', 60);
  s += `<path d="M0 240Q100 214 200 238T400 230V460H0Z" fill="${coMau()}"/><path d="M0 300Q120 270 240 300T400 292V460H0Z" fill="${CTX.mua === 'thu' ? '#c9ae5a' : coMau()}" opacity=".85"/>`;
  s += cay(50,250,.45) + cay(80,246,.35) + cay(330,244,.4);
  s += `<path d="M300 268l6 -14l4 6l14 -2l4 -10l3 12l-3 12l-4 10M308 278l-2 -10M316 278l1 -10" stroke="#5a3a22" stroke-width="3" fill="none"/>`;
  s += [[140,'#e8b830'],[170,'#c0392b'],[200,'#e8b830']].map(([x,c]) => `<rect x="${x}" y="196" width="2.5" height="60" fill="#3a2a1e"/><path d="M${x+2} 198L${x+22} 206L${x+2} 214Z" fill="${c}"/>`).join('');
  s += Array.from({length:40}, (_,i) => `<path d="M${r1(rnd(i)*400)} ${r1(320 + rnd(i+3)*130)}l-2 -10M${r1(rnd(i)*400)} ${r1(320 + rnd(i+3)*130)}l3 -9" stroke="${CTX.mua === 'thu' ? '#a8883a' : '#4f7a3a'}" stroke-width="1.4"/>`).join('');
  return s;
}
function dan(){
  let s = TROI;
  s += `<path d="M120 216H280L270 198H130Z" fill="#ece8de"/><path d="M136 198H264L256 182H144Z" fill="#f4f0e6"/>`;
  s += `<rect x="160" y="130" width="80" height="52" fill="#9c2a1e"/>` + [[150,250,130,22],[160,240,100,22],[172,228,72,22]].map(([a,b,y,h]) => `<path d="M${a-14} ${y}Q200 ${y-14} ${b+14} ${y}L${b-6} ${y-h}H${a+6}Z" fill="#2a4f8a"/><path d="M${a-14} ${y}Q200 ${y-14} ${b+14} ${y}" stroke="#e8c24a" stroke-width="2" fill="none"/>`).join('') + `<circle cx="200" cy="56" r="7" fill="#e8c24a"/>`;
  s += [[150,252],[170,262],[136,242]].map(([a,b]) => '').join('');
  s += `<ellipse cx="200" cy="420" rx="320" ry="150" fill="${TUYET() ? '#f1f3f4' : '#ece8de'}"/><ellipse cx="200" cy="420" rx="230" ry="104" fill="none" stroke="#cfc7b4" stroke-width="2"/><ellipse cx="200" cy="420" rx="140" ry="62" fill="none" stroke="#cfc7b4" stroke-width="2"/><ellipse cx="200" cy="420" rx="50" ry="22" fill="#e2dccd"/>`;
  for (let i = 0; i <= 18; i++){ const a = Math.PI + i*Math.PI/18, x = 200 + 300*Math.cos(a), y = 400 + 130*Math.sin(a); if (y < 300) s += `<rect x="${r1(x-3)}" y="${r1(y-22)}" width="6" height="24" fill="#f4f0e6" stroke="#cfc7b4"/>`; }
  s += `<path d="M-100 400Q200 140 500 400" stroke="#e2dccd" stroke-width="6" fill="none"/>`;
  return s;
}
function vmv(){
  let s = TROI + nuiXa(176, '#a9bfa0', 50) + nuiXa(196, '#8fae84', 30);
  s += `<rect y="196" width="400" height="120" fill="${nuocMau()}"/>`;
  s += `<path d="M10 214Q70 196 140 214Z" fill="${coMau()}"/>` + maiX(40,110,212,16) + `<rect x="46" y="212" width="58" height="18" fill="#8a3a2a"/>` + cay(130,214,.42,'lieu');
  s += `<path d="M250 220Q320 196 400 214V230H250Z" fill="${coMau()}"/>` + maiX(300,370,222,18) + `<rect x="306" y="222" width="58" height="16" fill="#7a5a3a"/>` + cay(270,224,.45,'lieu');
  s += `<path d="M150 262Q200 214 250 262" stroke="#ece7dc" stroke-width="7" fill="none"/><path d="M150 262Q200 310 250 262" stroke="#ece7dc" stroke-width="2" opacity=".4" fill="none"/>`;
  if (!BANG()) for (let i = 0; i < (CTX.mua === 'ha' ? 12 : 5); i++){ const x = 20 + rnd(i+7)*360, y = 276 + rnd(i+70)*34; s += `<ellipse cx="${r1(x)}" cy="${r1(y)}" rx="10" ry="3.6" fill="#3f7a3c"/>` + (CTX.mua === 'ha' && i % 2 ? `<circle cx="${r1(x)}" cy="${r1(y-6)}" r="3.4" fill="#f08aa8"/>` : ''); }
  s += `<path d="M0 312H400V460H0Z" fill="${TUYET() ? '#e3e7e8' : '#9a958a'}"/>`;
  for (let x = 0; x < 400; x += 22) s += `<path d="M${x} 312V460" stroke="#7d786c" stroke-opacity=".25"/>`;
  s += `<rect x="0" y="304" width="400" height="6" fill="#3f6a4a"/>` + Array.from({length:21}, (_,i) => `<rect x="${i*20}" y="292" width="4" height="18" fill="#3f6a4a"/>`).join('');
  s += cay(20,330,1.1,'lieu') + cay(385,340,1.2,'lieu');
  return s;
}
function nui(){
  let s = TROI;
  for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++){ const x = 10 + c*66 + (r%2)*30, y = 170 + r*30; s += `<rect x="${x}" y="${y}" width="54" height="16" fill="#9c2a1e"/>` + maiM(x+6, x+48, y+2, 8, '#d8a93a', '#a87a1e', '#7a5414'); }
  s += `<rect y="290" width="400" height="10" fill="#8e2a20"/>`;
  s += `<path d="M0 300Q200 286 400 300V460H0Z" fill="${TUYET() ? '#e6eaeb' : '#9a9384'}"/>` + lanCan(306, 20, 380, 45, '#c9bfa8');
  s += cay(30,340,1.2,'thong') + cay(372,350,1.3,'thong');
  s += `<rect x="0" y="0" width="16" height="300" fill="#9c2a1e"/><rect x="384" y="0" width="16" height="300" fill="#9c2a1e"/><path d="M-20 28Q200 6 420 28V0H-20Z" fill="#2f6f6a"/><path d="M-20 28Q200 6 420 28" stroke="#e8c24a" stroke-width="3" fill="none"/>`;
  return s;
}
function gieng(){
  let s = TROI + `<rect y="60" width="400" height="200" fill="#8a3a2e"/><path d="M0 60H400" stroke="#d8a93a" stroke-width="10"/>`;
  if (TUYET()) s += `<path d="M0 55H400" stroke="#fff" stroke-width="4"/>`;
  s += `<path d="M0 60L60 100V300L0 340Z" fill="#7a2f24"/><path d="M400 60L340 100V300L400 340Z" fill="#7a2f24"/>`;
  s += cay(90,262,1.1);
  s += `<path d="M0 256H400V460H0Z" fill="${TUYET() ? '#dfe3e4' : '#8a8274'}"/>` + Array.from({length:18}, (_,i) => `<rect x="${(i%6)*70 + (Math.floor(i/6)%2)*35}" y="${270 + Math.floor(i/6)*60}" width="64" height="54" fill="none" stroke="#6a6458" stroke-opacity=".4"/>`).join('');
  s += `<ellipse cx="270" cy="330" rx="56" ry="18" fill="#6e6a60"/><path d="M214 330V360Q270 384 326 360V330" fill="#7d786c"/><ellipse cx="270" cy="330" rx="44" ry="12" fill="#1a1a1a"/>`;
  s += `<rect x="226" y="240" width="6" height="92" fill="#5a3a22"/><rect x="308" y="240" width="6" height="92" fill="#5a3a22"/><rect x="220" y="236" width="100" height="8" fill="#5a3a22"/><circle cx="270" cy="250" r="8" fill="#4a2e1a"/><path d="M270 258V300" stroke="#8a7a5a" stroke-width="1.5"/><path d="M262 300h16l-2 14h-12Z" fill="#6a4a2a"/>`;
  return s;
}

/* ---------- Thời tiết và ánh sáng ---------- */
const NGOAI_TROI = ['san','cungdao','vuon','hanhlang','truongnhai','ho','cau','thuyen','lanhcung','giat','leu','thaonguyen','dan','vmv','nui','gieng','quandoanh','pho'];
function thoiTiet(loai){
  if (!NGOAI_TROI.includes(loai)) return '';
  let s = '';
  if (CTX.troi === 'tuyet') s += `<rect width="400" height="460" fill="#dce6f0" opacity=".12"/>` + Array.from({length:70}, (_,i) => `<circle cx="${r1(rnd(i)*400)}" cy="${r1(rnd(i+100)*460)}" r="${r1(1.1 + rnd(i+200)*1.8)}" fill="#ffffff" opacity="${r1(.6 + rnd(i+300)*.4)}"/>`).join('');
  else if (CTX.troi === 'mua') s += `<rect width="400" height="460" fill="#2a3440" opacity=".22"/>` + Array.from({length:80}, (_,i) => { const x = rnd(i)*420, y = rnd(i+50)*460; return `<path d="M${r1(x)} ${r1(y)}l-6 16" stroke="#d6e6f2" stroke-width="1.1" opacity=".55"/>`; }).join('');
  else if (CTX.troi === 'suong') s += [150,250,340].map((y,i) => `<rect y="${y}" width="400" height="${60+i*10}" fill="#f0f0ec" opacity=".22"/>`).join('');
  else if (CTX.troi === 'gio' && CTX.mua === 'thu') s += Array.from({length:18}, (_,i) => `<ellipse cx="${r1(rnd(i)*400)}" cy="${r1(rnd(i+40)*400)}" rx="4" ry="2" fill="${i%2 ? '#d9822b' : '#b5482a'}" transform="rotate(${r1(rnd(i+9)*180)} ${r1(rnd(i)*400)} ${r1(rnd(i+40)*400)})"/>`).join('');
  if (CTX.mua === 'dong' && CTX.troi !== 'tuyet') s += `<rect width="400" height="460" fill="#dfe8f5" opacity=".06"/>`;
  if (CTX.mua === 'thu') s += `<rect width="400" height="460" fill="#e8a050" opacity=".05"/>`;
  return s;
}
const DS_NEN = ['dien','san','cungdao','vuon','tam','hanhlang','truongnhai','ho','cau','thuyen','lanhcung','nguc','giat','phatduong','thuphong','leu','thaonguyen','dan','vmv','nui','gieng','quandoanh','pho'];
const DS_TROI = ['quang','tuyet','mua','suong','gio'];
function veNen(n){
  n = n || {};
  CTX = {mua: ['xuan','ha','thu','dong'].includes(n.mua) ? n.mua : 'dong', troi: DS_TROI.includes(n.troi) ? n.troi : ''};
  const t = THEME[n.cung] || (String(n.cung || '').startsWith('vmv') ? THEME.vmv : THEME['khon-ninh']);
  const f = {dien:() => dien(t), san:() => san(t), cungdao, vuon, tam:() => tam(t), hanhlang:() => hanhlang(t), truongnhai, ho, cau, thuyen, lanhcung, nguc, giat,
    phatduong:() => phatduong(t), thuphong:() => thuphong(t), leu, thaonguyen, dan, vmv, nui, gieng, quandoanh, pho}[n.loai] || (() => dien(t));
  let s = f();
  if (n.thoi === 'dem') s = s.replace(/url\(#troi-sang\)/g, 'url(#troi-dem)');
  if (n.thoi === 'chieu') s = s.replace(/url\(#troi-sang\)/g, 'url(#troi-chieu)');
  return s + thoiTiet(n.loai) + anhSang(n.thoi);
}
function vat(loai, x, y, s){
  const tf = `translate(${r1(x)} ${r1(y)}) scale(${s||1})`;
  if (loai === 'phuong-toa') return `<g transform="${tf}"><path d="M-72 0H72L64 -14H-64Z" fill="#3a1a12" stroke="#d4a24c"/><path d="M-48 -150Q0 -174 48 -150L50 -50H-50Z" fill="#7a1f17" stroke="#d4a24c" stroke-width="3"/><path d="M-38 -140Q0 -160 38 -140L40 -62H-40Z" fill="none" stroke="#d4a24c" stroke-opacity=".6"/><circle cy="-110" r="14" fill="none" stroke="#d4a24c" stroke-width="2"/><rect x="-62" y="-92" width="10" height="50" fill="#7a1f17" stroke="#d4a24c"/><rect x="52" y="-92" width="10" height="50" fill="#7a1f17" stroke="#d4a24c"/><rect x="-56" y="-58" width="112" height="16" rx="3" fill="#c79a2a"/><rect x="-50" y="-42" width="100" height="28" fill="#5a1610"/></g>`;
  if (loai === 'ghe') return `<g transform="${tf}"><rect x="-24" y="-118" width="48" height="76" rx="4" fill="#4a2414" stroke="#2a120a"/><rect x="-18" y="-110" width="36" height="58" fill="#8a2a1f" opacity=".85"/><rect x="-30" y="-48" width="60" height="9" fill="#5a2c18"/><rect x="-28" y="-40" width="5" height="40" fill="#3a1a0e"/><rect x="23" y="-40" width="5" height="40" fill="#3a1a0e"/><rect x="-30" y="-12" width="60" height="4" fill="#3a1a0e"/></g>`;
  if (loai === 'ban') return `<g transform="${tf}"><rect x="-26" y="-40" width="52" height="7" fill="#5a2c18"/><rect x="-22" y="-33" width="4" height="33" fill="#3a1a0e"/><rect x="18" y="-33" width="4" height="33" fill="#3a1a0e"/><path d="M-6 -50H6L4.4 -43H-4.4Z" fill="#f6f3ec" stroke="#3a62a8" stroke-width=".8"/></g>`;
  if (loai === 'chau-than') return `<g transform="${tf}"><circle cy="-34" r="44" fill="url(#lua)" opacity=".5"/><rect x="-16" y="-22" width="4" height="22" fill="#5a4318"/><rect x="12" y="-22" width="4" height="22" fill="#5a4318"/><path d="M-22 -32Q0 -8 22 -32Z" fill="#7a5a22"/><ellipse cy="-32" rx="22" ry="6" fill="#9a7a32"/><ellipse cy="-33" rx="17" ry="4" fill="#e2572a"/><circle cx="-5" cy="-34" r="2" fill="#ffd36b"/><circle cx="6" cy="-33" r="1.6" fill="#ffd36b"/></g>`;
  if (loai === 'den') return `<g transform="${tf}"><circle cy="-30" r="36" fill="url(#lua)" opacity=".6"/><rect x="-2" y="-60" width="4" height="14" fill="#3a1a0e"/><rect x="-10" y="-46" width="20" height="26" rx="6" fill="#e2572a"/></g>`;
  if (loai === 'gieng') return `<g transform="${tf}"><ellipse cy="-26" rx="30" ry="9" fill="#6e6a60"/><path d="M-30 -26V-6Q0 8 30 -6V-26" fill="#7d786c"/><ellipse cy="-26" rx="23" ry="6" fill="#141414"/><path d="M-30 -16Q0 -4 30 -16" stroke="#5d574c" fill="none"/></g>`;
  if (loai === 'noi') return `<g transform="${tf}"><path d="M-30 -30Q0 -14 30 -30L26 -8Q0 4 -26 -8Z" fill="#8a2a1f" stroke="#d4a24c" stroke-width="1.5"/><path d="M-30 -30Q0 -44 30 -30" stroke="#d4a24c" stroke-width="2" fill="none"/><path d="M-26 -8Q-36 0 -30 4M26 -8Q36 0 30 4" stroke="#5a2c18" stroke-width="3" fill="none"/><rect x="-22" y="-32" width="44" height="8" rx="4" fill="#f2c6cf"/></g>`;
  if (loai === 'ban-da') return `<g transform="${tf}"><ellipse cy="-32" rx="34" ry="9" fill="#d9d4c8"/><rect x="-6" y="-30" width="12" height="28" fill="#b9b3a6"/><ellipse cy="-2" rx="16" ry="4" fill="#a39d90"/>${[-44,44].map(dx => `<ellipse cx="${dx}" cy="-14" rx="10" ry="4" fill="#cfc9bc"/><rect x="${dx-7}" y="-14" width="14" height="14" fill="#b9b3a6"/>`).join('')}<path d="M-8 -42h16l-2 6h-12Z" fill="#f6f3ec" stroke="#3a62a8" stroke-width=".8"/></g>`;
  if (loai === 'lu-huong') return `<g transform="${tf}"><circle cy="-56" r="30" fill="url(#lua)" opacity=".25"/><path d="M-20 -40Q-24 -20 -14 -10H14Q24 -20 20 -40Z" fill="#6a5a3a"/><ellipse cy="-40" rx="22" ry="6" fill="#8a7a4a"/><path d="M-14 -10L-18 0M14 -10L18 0M0 -10V0" stroke="#4a3e28" stroke-width="3"/><path d="M-22 -36q-8 -4 -6 -10M22 -36q8 -4 6 -10" stroke="#8a7a4a" stroke-width="3" fill="none"/><path d="M-2 -44q-8 -16 4 -28q8 -10 -2 -22M4 -44q6 -12 -2 -24" stroke="#d9d4c8" stroke-width="1.4" fill="none" opacity=".6"/></g>`;
  if (loai === 'kieu') return `<g transform="${tf}"><path d="M-70 -40H70" stroke="#5a2c18" stroke-width="5"/><rect x="-30" y="-110" width="60" height="76" fill="#c79a2a" stroke="#7a5414" stroke-width="2"/><path d="M-38 -110Q0 -136 38 -110Z" fill="#9c2a1e"/><rect x="-16" y="-96" width="32" height="40" fill="#7a1f17"/><path d="M-16 -96Q0 -76 16 -96" stroke="#d4a24c" fill="none"/></g>`;
  if (VAT_MOI.includes(loai)) return `<g transform="${tf}">${['meo','cho','tho','ran','buom','ca','chim'].includes(loai) ? `<g transform="scale(${loai === 'chim' ? 1.15 : 1.5})">${vatMoi(loai)}</g>` : vatMoi(loai)}</g>`;
  if (loai === 'dan') return `<g transform="${tf}"><rect x="-30" y="-34" width="60" height="6" fill="#5a2c18"/><rect x="-26" y="-28" width="4" height="28" fill="#3a1a0e"/><rect x="22" y="-28" width="4" height="28" fill="#3a1a0e"/><path d="M-34 -36Q0 -46 34 -38L34 -34Q0 -42 -34 -32Z" fill="#8a5a2a"/>${[-24,-16,-8,0,8,16,24].map(dx => `<path d="M${dx} -42l2 6" stroke="#f3e9c8" stroke-width=".8"/>`).join('')}</g>`;
  return '';
}
/* ---------- Đồ vật nhỏ, con vật (VT|loai|vt) ---------- */
function ky(tren){ /* kỷ nhỏ, đồ đặt trên mặt kỷ */
  return `<rect x="-21" y="-34" width="42" height="6" fill="#5a2c18"/><rect x="-18" y="-28" width="4" height="28" fill="#3a1a0e"/><rect x="14" y="-28" width="4" height="28" fill="#3a1a0e"/><rect x="-18" y="-9" width="36" height="3" fill="#3a1a0e"/><g transform="translate(0 -34) scale(1.6)">${tren}</g>`;
}
const CHEN = (x, c) => `<path d="M${x-4} -8H${x+4}L${x+2.6} -2H${x-2.6}Z" fill="${c || '#f6f3ec'}" stroke="#3a62a8" stroke-width=".7"/>`;
function vatMoi(loai){
  const XANH = CTX.mua === 'thu' ? '#d9822b' : CTX.mua === 'dong' ? '#8a8a6a' : '#4f8a3a';
  const HOA = CTX.mua === 'dong' ? '#e8506a' : CTX.mua === 'thu' ? '#e8a84a' : CTX.mua === 'ha' ? '#f2a0c0' : '#f5c0d0';
  switch (loai){
    /* — đồ trên kỷ — */
    case 'binh-doc': return ky(`<circle cy="-13" r="15" fill="#6af0a0" opacity=".13"/><path d="M-6 0H6L7 -12Q7 -17 3 -18V-23H-3V-18Q-7 -17 -7 -12Z" fill="#244a34" stroke="#0f2a1a" stroke-width=".8"/><rect x="-3.6" y="-27" width="7.2" height="5" rx="1" fill="#8a2a1f"/>${CHEN(13)}`);
    case 'bat-thuoc': return ky(`<ellipse cy="-1" rx="12" ry="2.6" fill="#e9e4d6"/><path d="M-10 -11H10Q9 -2 0 -1.5Q-9 -2 -10 -11Z" fill="#f6f3ec" stroke="#3a62a8" stroke-width=".8"/><ellipse cy="-11" rx="10" ry="2.3" fill="#3a2212"/><path d="M-3 -16q-4 -6 1 -11q4 -5 0 -10M4 -16q-3 -5 1 -10" stroke="#eeeeee" stroke-width="1.1" fill="none" opacity=".7"/>`);
    case 'thu': return ky(`<g transform="rotate(-8)"><rect x="-10" y="-4" width="20" height="4" fill="#f1e6c8" stroke="#a08a5a" stroke-width=".6"/><rect x="-1.6" y="-5" width="3.2" height="5" fill="#b3261e"/></g><rect x="6" y="-10" width="8" height="10" rx="1" fill="#7a1f17" stroke="#d4a24c" stroke-width=".6"/>`);
    case 'sach': return ky(`<rect x="-14" y="-5" width="24" height="5" fill="#2a4f8a"/><rect x="-12" y="-10" width="22" height="5" fill="#7a3a2a"/><rect x="-13" y="-15" width="20" height="5" fill="#3a5a3a"/><path d="M10 -5V0M10 -10V-5" stroke="#f1e6c8" stroke-width="1"/>`);
    case 'dao': return ky(`<path d="M-14 -2H8" stroke="#dfe4ea" stroke-width="3" stroke-linecap="round"/><path d="M8 -3.5L13 -2L8 -.5Z" fill="#dfe4ea"/><path d="M-14 -5V1" stroke="#c9a24a" stroke-width="2.4"/><path d="M-21 -2H-15" stroke="#5a2c18" stroke-width="3.2"/>`);
    case 'ruou': return ky(`<path d="M-8 -26H-2V-22Q4 -18 4 -10Q4 0 -5 0Q-14 0 -14 -10Q-14 -18 -8 -22Z" fill="#e9e4d6" stroke="#3a62a8" stroke-width=".8"/><rect x="-8.5" y="-29" width="7" height="3.5" fill="#b3261e"/>${CHEN(9,'#e8c24a')}${CHEN(17,'#e8c24a')}`);
    case 'guong': return ky(`<path d="M-2 0V-14H2V0Z" fill="#6b3d10"/><circle cy="-26" r="13" fill="#c9d6dc" stroke="#c9a24a" stroke-width="2.4"/><path d="M-6 -31q4 -4 9 -3" stroke="#fff" stroke-width="1.4" fill="none" opacity=".8"/><rect x="8" y="-6" width="10" height="6" rx="1" fill="#7a1f17" stroke="#d4a24c" stroke-width=".6"/>`);
    case 'khay-chet': return ky(`<rect x="-20" y="-4" width="40" height="4" fill="#1a1a1a"/><path d="M-17 -4Q-14 -12 -6 -6Q-2 -12 2 -4Z" fill="#f8f6f0" stroke="#d9d4c8" stroke-width=".6"/>${CHEN(8,'#e8c24a')}<path d="M10 -6H19" stroke="#dfe4ea" stroke-width="2.2"/><path d="M13 -8V-4" stroke="#c9a24a" stroke-width="1.6"/>`);
    case 'ban-co': return ky(`<path d="M-17 -1L-12 -7H12L17 -1Z" fill="#d9b878" stroke="#8a6a3a" stroke-width=".6"/>${[-10,-5,0,5,10].map(x => `<path d="M${x} -7L${x*1.3} -1" stroke="#6a4a2a" stroke-width=".4"/>`).join('')}${[[-6,-4,'#111'],[3,-5,'#f6f3ec'],[8,-3,'#111'],[-1,-2,'#f6f3ec'],[-11,-2,'#111']].map(([x,y,c]) => `<circle cx="${x}" cy="${y}" r="1.4" fill="${c}"/>`).join('')}`);
    case 'but-giay': return `<rect x="-40" y="-36" width="80" height="7" fill="#5a2c18"/><rect x="-36" y="-29" width="5" height="29" fill="#3a1a0e"/><rect x="31" y="-29" width="5" height="29" fill="#3a1a0e"/><path d="M-26 -36L-22 -40H8L4 -36Z" fill="#f4ecd6" stroke="#b8a678" stroke-width=".5"/>${[-18,-12,-6,0].map(x => `<path d="M${x} -39.4L${x-1} -36.4" stroke="#2a1a17" stroke-width=".6"/>`).join('')}<rect x="12" y="-40" width="14" height="4" rx="1.5" fill="#2a2a2a"/><path d="M28 -37L36 -47" stroke="#6b3d10" stroke-width="1.8"/><path d="M28 -37l-2 3" stroke="#111" stroke-width="2.4"/>`;
    /* — đồ đứng trên sàn — */
    case 'lu-hoa': return `<path d="M-10 0Q-18 -16 -12 -34Q-8 -40 -7 -46H7Q8 -40 12 -34Q18 -16 10 0Z" fill="#f2efe6" stroke="#3a62a8" stroke-width="1.2"/><path d="M-12 -22Q0 -28 12 -22M-11 -12Q0 -6 11 -12" stroke="#3a62a8" stroke-width="1.6" fill="none"/><path d="M0 -46Q-6 -70 -18 -84M0 -46Q6 -66 16 -80M2 -50Q2 -72 4 -92" stroke="#5a3a22" stroke-width="2" fill="none"/>${[[-18,-84],[16,-80],[4,-92],[-10,-70],[10,-64],[-4,-78]].map(([x,y]) => hoa(x,y,3,HOA)).join('')}`;
    case 'canh-cay': return `<path d="M-34 -2Q-10 -8 8 -4T38 -6M-4 -6Q4 -16 14 -20M12 -4Q22 -12 30 -12" stroke="#5a3a22" stroke-width="3" fill="none" stroke-linecap="round"/>${[[14,-20],[30,-12],[-20,-6]].map(([x,y]) => `<ellipse cx="${x}" cy="${y}" rx="5" ry="2.4" fill="${XANH}" transform="rotate(-30 ${x} ${y})"/>`).join('')}`;
    case 'la': return Array.from({length:14}, (_,i) => { const x = (rnd(i+7)-.5)*90, y = -rnd(i+17)*8; return `<ellipse cx="${r1(x)}" cy="${r1(y)}" rx="5" ry="2.3" fill="${i % 3 ? XANH : '#b5482a'}" transform="rotate(${r1(rnd(i)*180)} ${r1(x)} ${r1(y)})"/>`; }).join('');
    case 'long-chim': return `<rect x="-2" y="-70" width="4" height="70" fill="#5a3a22"/><path d="M-12 0H12" stroke="#3a1a0e" stroke-width="3"/><path d="M0 -70V-116" stroke="#3a1a0e" stroke-width="1.4"/><path d="M-16 -74Q-16 -108 0 -112Q16 -108 16 -74Z" fill="#2a1a0e" opacity=".12" stroke="#8a5a2a" stroke-width="1.4"/>${[-10,-5,0,5,10].map(x => `<path d="M${x} -74Q${x*.8} -100 0 -111" stroke="#8a5a2a" stroke-width=".8" fill="none"/>`).join('')}<ellipse cx="0" cy="-74" rx="17" ry="3" fill="#6b3d10"/><path d="M-10 -86H10" stroke="#6b3d10" stroke-width="1.2"/><ellipse cx="-1" cy="-91" rx="5" ry="3.6" fill="#3fa37a"/><circle cx="4" cy="-94" r="2.6" fill="#3fa37a"/><path d="M6.4 -94l2.4 .8l-2.4 .8Z" fill="#e07a2a"/><path d="M-5 -91l-5 3" stroke="#2f7a5a" stroke-width="2"/>`;
    case 'quan-tai': return `<path d="M-66 0H58L62 -30H-70Z" fill="#1a0c0a"/><path d="M-70 -30H62L58 -40H-64Z" fill="#3a1410"/><path d="M58 0L72 -6L76 -40L62 -30Z" fill="#2a0e0a"/><path d="M-60 -16H52" stroke="#c9a24a" stroke-width="1.4" opacity=".7"/><circle cx="68" cy="-22" r="5" fill="none" stroke="#c9a24a" stroke-width="1.2"/><path d="M-50 -30L-30 -40" stroke="#f8f6f0" stroke-width="6" opacity=".9"/>`;
    case 'linh-vi': return `<rect x="-30" y="-40" width="60" height="7" fill="#1a0c0a"/><rect x="-26" y="-33" width="4" height="33" fill="#120806"/><rect x="22" y="-33" width="4" height="33" fill="#120806"/><path d="M-30 -33H30" stroke="#f8f6f0" stroke-width="3"/><rect x="-6" y="-78" width="12" height="36" rx="2" fill="#2a1410" stroke="#c9a24a"/><path d="M0 -72V-48" stroke="#c9a24a" stroke-width="1" stroke-dasharray="2 1.4"/>${[-20,20].map(x => `<rect x="${x-2}" y="-56" width="4" height="15" fill="#f8f6f0"/><path d="M${x} -56q-2 -5 0 -8q2 3 0 8Z" fill="#f08a2a"/><circle cx="${x}" cy="-60" r="7" fill="url(#lua)" opacity=".5"/>`).join('')}<path d="M-12 -42L-14 -56M-10 -42L-10 -57M-8 -42L-6 -56" stroke="#8a2a1f" stroke-width="1"/>`;
    case 'co': return `<rect x="-2" y="-150" width="4" height="150" fill="#5a3a22"/><path d="M2 -146L52 -132L44 -118L52 -104L2 -96Z" fill="#9c2a1e"/><path d="M2 -146L52 -132L44 -118L52 -104L2 -96" stroke="#e8c24a" stroke-width="1.6" fill="none"/><circle cx="22" cy="-121" r="9" fill="none" stroke="#e8c24a" stroke-width="2"/><path d="M-6 -150L0 -160L6 -150Z" fill="#c9a24a"/>`;
    case 'gia-vu-khi': return `<path d="M-30 0V-90M30 0V-90M-34 -76H34M-34 -14H34" stroke="#5a3a22" stroke-width="4"/>${[-20,-8,4,16].map((x,i) => `<path d="M${x} -10V-110" stroke="#6a4a2e" stroke-width="2"/><path d="M${x-3} -110L${x} -${i % 2 ? 124 : 120}L${x+3} -110Z" fill="#cfd4da"/><path d="M${x} -108q-4 6 0 10" stroke="#c0392b" stroke-width="2" fill="none"/>`).join('')}`;
    case 'trong': return `<path d="M-26 0L-20 -24M26 0L20 -24" stroke="#5a3a22" stroke-width="4"/><ellipse cy="-46" rx="10" ry="26" fill="#d8c8a0" stroke="#5a2c18" stroke-width="2"/><path d="M0 -72H30Q36 -46 30 -20H0" fill="#9c2a1e" stroke="#5a2c18" stroke-width="2"/><ellipse cx="30" cy="-46" rx="8" ry="26" fill="#cbb98e" stroke="#5a2c18" stroke-width="2"/><path d="M6 -70V-22M24 -70V-22" stroke="#e8c24a" stroke-width="1.4" stroke-dasharray="1.6 3"/>`;
    /* — con vật — */
    case 'meo': return `<ellipse cy="-1" rx="15" ry="3" fill="#000" opacity=".25"/><path d="M-12 0Q-14 -16 -4 -22Q6 -20 8 -8L9 0Z" fill="#ece2d2"/><path d="M-12 -2Q-24 -4 -22 -16" stroke="#ece2d2" stroke-width="3.6" fill="none" stroke-linecap="round"/><circle cx="2" cy="-27" r="7.4" fill="#ece2d2"/><path d="M-4 -31L-3.4 -38L1 -33ZM3.6 -33L8 -38L8.6 -31Z" fill="#ece2d2"/><path d="M-1 -27.6h1.6M4 -27.6h1.6" stroke="#2a1a17" stroke-width="1.1"/><path d="M2 -24.6l-1 1h2Z" fill="#d9707a"/><path d="M-8 -16q4 -3 8 0M-10 -8q5 -3 10 0" stroke="#c9a06a" stroke-width="1.6" fill="none"/>`;
    case 'cho': return `<ellipse cy="-1" rx="20" ry="3.4" fill="#000" opacity=".25"/><path d="M-18 0Q-20 -20 -4 -26Q10 -24 12 -10L12 0Z" fill="#c8945a"/><path d="M-18 -16q-8 -6 -6 -14" stroke="#c8945a" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M2 -24Q4 -42 14 -40Q24 -38 24 -30Q22 -26 14 -26Z" fill="#c8945a"/><path d="M6 -40Q2 -32 6 -26" stroke="#9a6a3a" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="16" cy="-34" r="1.2" fill="#111"/><circle cx="24" cy="-30" r="1.6" fill="#111"/><path d="M4 0V-8M10 0V-8" stroke="#a87a4a" stroke-width="3"/>`;
    case 'tho': return `<ellipse cy="-1" rx="10" ry="2" fill="#000" opacity=".22"/><ellipse cx="-2" cy="-7" rx="9" ry="7" fill="#f6f3ee"/><circle cx="6" cy="-13" r="5" fill="#f6f3ee"/><path d="M4 -17Q2 -28 5 -28Q7 -26 7 -17M7 -17Q8 -27 11 -26Q11 -22 9 -16" fill="#f6f3ee" stroke="#e8c8c8" stroke-width=".6"/><circle cx="8" cy="-13.4" r=".9" fill="#c0392b"/><circle cx="-11" cy="-8" r="2.4" fill="#ffffff"/>`;
    case 'chim': return `<path d="M0 0V-84" stroke="#5a3a22" stroke-width="3"/><path d="M0 -84H18M-14 -70H0" stroke="#5a3a22" stroke-width="2.4"/><ellipse cx="10" cy="-90" rx="6.5" ry="4.6" fill="#e8c24a"/><circle cx="15" cy="-94" r="3.4" fill="#e8c24a"/><path d="M18 -94.4l3 1l-3 1.2Z" fill="#e07a2a"/><path d="M4 -90l-6 -2l1.4 4.6Z" fill="#b8902a"/><circle cx="16" cy="-94.8" r=".8" fill="#111"/><ellipse cx="-8" cy="-75" rx="5" ry="3.6" fill="#5a8ac0"/><circle cx="-12" cy="-78" r="2.8" fill="#5a8ac0"/><path d="M-14.6 -78.4l-2.4 .8l2.4 1Z" fill="#e07a2a"/>`;
    case 'qua': return [[-40,-290,1.3],[10,-310,1],[44,-276,.9]].map(([x,y,k]) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-14 -2Q-7 -10 0 -2Q7 -10 14 -2Q7 -5 0 0Q-7 -5 -14 -2Z" fill="#111"/></g>`).join('');
    case 'buom': return [[-14,-70,'#f2a03a'],[12,-92,'#f2f0e6']].map(([x,y,c]) => `<g transform="translate(${x} ${y})"><path d="M0 0Q-8 -9 -9 -2Q-8 4 0 1Q8 4 9 -2Q8 -9 0 0Z" fill="${c}" stroke="#3a2a1a" stroke-width=".6"/><path d="M0 -2V3" stroke="#2a1a0e" stroke-width="1.2"/></g>`).join('');
    case 'hac': return `<ellipse cy="-1" rx="16" ry="3" fill="#000" opacity=".22"/><path d="M-2 0L0 -30M6 0L4 -30" stroke="#2a2a2a" stroke-width="1.6"/><path d="M-16 -36Q-10 -52 6 -50Q16 -46 10 -34Q0 -28 -16 -36Z" fill="#f6f6f2"/><path d="M-16 -36Q-24 -34 -22 -28Q-14 -30 -10 -34Z" fill="#1a1a1a"/><path d="M8 -46Q14 -60 10 -74" stroke="#f6f6f2" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M8 -62Q11 -68 10 -72" stroke="#1a1a1a" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="10" cy="-76" r="3.6" fill="#f6f6f2"/><circle cx="10" cy="-79" r="2" fill="#d42a2a"/><path d="M13 -76l10 3l-10 0Z" fill="#8a8070"/>`;
    case 'ca': return `<ellipse cy="-8" rx="38" ry="12" fill="#8a8478"/><path d="M-38 -8V0Q0 12 38 0V-8" fill="#7a746a"/><ellipse cy="-9" rx="32" ry="8" fill="#2f5f6f"/><path d="M-14 -10q6 -4 12 0q-6 3 -12 0Zm-1 0l-4 -3v6Z" fill="#f08a2a"/><path d="M8 -7q6 -3 11 0q-5 3 -11 0Zm19 0l4 -3v6Z" fill="#f6f0e6"/><circle cx="11" cy="-7" r="1.6" fill="#e04a2a"/><ellipse cx="-24" cy="-10" rx="5" ry="2" fill="#4f8a3a"/>`;
    case 'ngua': return `<ellipse cy="-1" rx="44" ry="5" fill="#000" opacity=".25"/><path d="M-34 0V-40M-24 0V-42M22 0V-42M32 0V-40" stroke="#6a3a1e" stroke-width="5"/><path d="M-40 -40Q-44 -70 -10 -70H24Q42 -70 40 -44Q38 -36 26 -36H-30Q-38 -36 -40 -40Z" fill="#8a4a24"/><path d="M28 -66Q40 -96 52 -100Q62 -96 60 -88L44 -60Z" fill="#8a4a24"/><path d="M28 -66Q34 -90 46 -98" stroke="#2a1a10" stroke-width="5" fill="none"/><circle cx="54" cy="-94" r="1.4" fill="#111"/><path d="M-40 -60Q-54 -54 -50 -30" stroke="#2a1a10" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M-10 -70H16L14 -60H-8Z" fill="#9c2a1e"/><path d="M-2 -60V-48" stroke="#c9a24a" stroke-width="1.6"/>`;
    case 'ran': return `<path d="M-26 -3Q-10 -12 4 -4T30 -6Q36 -10 30 -16Q22 -20 18 -12" stroke="#3a6a2a" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M-26 -3Q-10 -12 4 -4T30 -6" stroke="#9fc06a" stroke-width="1.4" fill="none" stroke-dasharray="2 3"/><ellipse cx="17" cy="-12" rx="4.6" ry="3.4" fill="#3a6a2a"/><path d="M13 -12l-5 -1M13 -12l-5 1" stroke="#c0392b" stroke-width=".8"/><circle cx="18" cy="-13.4" r=".8" fill="#f4d36b"/>`;
  }
  return '';
}
const VAT_MOI = ['binh-doc','bat-thuoc','thu','sach','dao','ruou','guong','khay-chet','ban-co','but-giay','lu-hoa','canh-cay','la','long-chim','quan-tai','linh-vi','co','gia-vu-khi','trong','meo','cho','tho','chim','qua','buom','hac','ca','ngua','ran'];
const VAT_LECH = {ban:36, 'chau-than':42, 'binh-doc':36, 'bat-thuoc':36, thu:36, sach:36, dao:36, ruou:36, guong:36, 'khay-chet':36, 'ban-co':36, 'but-giay':40, meo:36, cho:40, tho:32, hac:44, ran:36, buom:30, ca:58, chim:-44, 'lu-hoa':-44, 'long-chim':-40, co:-50, 'gia-vu-khi':-60, trong:-56, ngua:60};

/* ---------- Nền mới: quân doanh biên ải, phố kinh thành ---------- */
function quandoanh(){
  let s = TROI + nuiXa(200, '#8a96a6', 90) + nuiXa(226, '#7a8696', 50);
  s += `<path d="M0 236H400V460H0Z" fill="${CTX.mua === 'dong' ? '#d8d6ce' : '#a08a62'}"/><path d="M0 300Q200 286 400 304V460H0Z" fill="${CTX.mua === 'dong' ? '#e6e4dc' : '#8f7a54'}" opacity=".7"/>`;
  s += Array.from({length:26}, (_,i) => `<path d="M${i*16} 252V214L${i*16+6} 204L${i*16+12} 214V252Z" fill="#6a4a2e" stroke="#4a3018" stroke-width="1"/>`).join('') + `<path d="M0 226H400M0 244H400" stroke="#4a3018" stroke-width="3"/>`;
  s += [[70,262,.9,'#d8ccb0'],[330,262,.9,'#d8ccb0'],[200,252,1.1,'#c9b890']].map(([x,y,k,c]) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-46 0L0 -54L46 0Z" fill="${c}" stroke="#8a7a5a" stroke-width="1.5"/><path d="M0 -54V0" stroke="#8a7a5a" stroke-width="1.2"/><path d="M-8 0L0 -26L8 0Z" fill="#3a2a1e"/><path d="M0 -54V-66" stroke="#5a3a22" stroke-width="2"/><path d="M0 -66L14 -62L0 -58Z" fill="#9c2a1e"/></g>`).join('');
  s += [[24,'#9c2a1e'],[136,'#e8b830'],[264,'#9c2a1e'],[378,'#e8b830']].map(([x,c],i) => `<rect x="${x-2}" y="120" width="4" height="150" fill="#3a2a1e"/><path d="M${x+2} 124L${x+42} ${132+i%2*4}L${x+36} 144L${x+42} 156L${x+2} 164Z" fill="${c}"/><circle cx="${x+20}" cy="144" r="7" fill="none" stroke="${c === '#9c2a1e' ? '#e8c24a' : '#9c2a1e'}" stroke-width="1.6"/>`).join('');
  s += `<g transform="translate(200 330)"><circle r="40" fill="url(#lua)" opacity=".5"/><path d="M-18 6L18 -4M-18 -4L18 6" stroke="#4a2e1a" stroke-width="5"/><path d="M-10 0Q-12 -18 0 -30Q4 -16 10 -20Q12 -6 6 2Z" fill="#f08a2a"/><path d="M-4 0Q-4 -10 2 -18Q4 -8 6 -4Z" fill="#ffd36b"/></g>`;
  return s;
}
function pho(){
  let s = TROI;
  const nha = (x, w, c) => `<rect x="${x}" y="150" width="${w}" height="96" fill="${c}"/>` + maiM(x-10, x+w+10, 152, 30, '#5a5a62', '#44444c', '#2e2e36') + `<rect x="${x+8}" y="176" width="${w-16}" height="70" fill="#3a2418"/>` + Array.from({length:Math.floor((w-16)/14)}, (_,i) => `<rect x="${x+10+i*14}" y="180" width="10" height="62" fill="url(#luoi)" opacity=".7"/>`).join('') + `<rect x="${x+w/2-14}" y="160" width="28" height="12" fill="#1a1410" stroke="#c9a24a" stroke-width="1"/>`;
  s += nha(-10, 120, '#7a3a2a') + nha(130, 140, '#6a2a22') + nha(290, 120, '#7a3a2a');
  s += denLong(30, 200, 7) + denLong(150, 200, 7) + denLong(250, 200, 7) + denLong(370, 200, 7);
  s += `<path d="M0 246H400V460H0Z" fill="#8a8478"/>` + Array.from({length:9}, (_,i) => `<path d="M0 ${262 + i*24}H400" stroke="#6e6a60" stroke-width="1.2"/>`).join('') + Array.from({length:14}, (_,i) => `<path d="M${i*32} 246L${i*32 + (i-7)*14} 460" stroke="#6e6a60" stroke-width="1"/>`).join('');
  s += `<rect x="60" y="214" width="3" height="40" fill="#5a3a22"/><rect x="63" y="214" width="22" height="34" fill="#e8dcc0" stroke="#8a6a3a"/><path d="M74 220V242" stroke="#2a1a17" stroke-width="1.2" stroke-dasharray="3 2"/>`;
  return s;
}

const DS_VAT = ['ban','chau-than','den','gieng','noi','ban-da','lu-huong','kieu','dan', ...VAT_MOI];
function noiThat(c){
  let s = '';
  if ((c.nen || {}).loai === 'dien'){
    const [x,y,sc] = SLOT['chu-toa'];
    s += vat('phuong-toa', x, y, sc);
    for (const k of ['trai-1','phai-1','trai-2','phai-2']){ const [a,b,t] = SLOT[k]; s += vat('ghe', a, b, t*1.02); }
  }
  for (const v of (c.vat || [])){
    const p = SLOT[v.vt] || SLOT['giua-3'];
    const dx = (VAT_LECH[v.loai] || 0) * (p[0] > 200 ? -1 : 1);
    s += vat(v.loai, p[0] + dx, p[1] - 4, p[2] * .85);
  }
  return s;
}

/* ---------- Bản đồ ba vùng: Tử Cấm Thành (400×760), Viên Minh Viên (400×580), Ngoài thành (400×470) ---------- */
function dongChu(ten, w){
  if (ten.length*7 <= w - 4) return [ten];
  const t = ten.split(' ');
  if (t.length < 2) return [ten];
  if (w <= 56 && t.length <= 2) return t;
  const h = Math.ceil(t.length/2);
  return [t.slice(0,h).join(' '), t.slice(h).join(' ')];
}
const CHU = 'font-family="Noto Serif,serif"';
function nenBanDo(v){
  if (v === 'vmv'){
    let s = `<rect width="400" height="580" fill="#6e8a63"/><rect x="10" y="14" width="380" height="552" rx="26" fill="#a9bf94" stroke="#7a8a6a" stroke-width="4"/>`;
    s += [[40,60,60,30],[360,420,50,40],[30,500,70,30],[360,520,50,26],[200,220,50,16]].map(([x,y,a,b]) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="#8fae7c"/>`).join('');
    s += `<path d="M200 182Q180 220 200 255M200 325Q230 350 200 364M290 180Q300 230 262 262M140 130Q170 150 205 125" stroke="#6fa3b8" stroke-width="9" fill="none" stroke-linecap="round"/>`;
    s += `<path d="M200 528V488M200 452V400M200 364V325" stroke="#e8e1cc" stroke-width="6" stroke-dasharray="2 5"/>`;
    s += `<text x="24" y="560" font-size="13" fill="#2f4a2a" ${CHU}>Viên Minh Viên · tây bắc kinh thành</text>`;
    return s;
  }
  if (v === 'ngoai'){
    let s = `<rect width="400" height="470" fill="#c9bd96"/>`;
    s += `<path d="M0 20Q120 60 200 20T400 30V0H0Z" fill="#9fae86"/><path d="M230 10L262 -2L300 12L340 -4L400 14V0H230Z" fill="#8a9a7a"/>`;
    s += `<path d="M200 270V350M200 186V172M140 226Q100 140 80 64M260 200Q290 140 316 104" stroke="#f0e6c8" stroke-width="6" fill="none" stroke-dasharray="3 6" stroke-linecap="round"/>`;
    s += `<rect x="12" y="124" width="280" height="180" fill="none" stroke="#8e2a20" stroke-width="4" stroke-dasharray="14 4"/><text x="290" y="318" text-anchor="end" font-size="12" fill="#6b1a12" ${CHU}>Hoàng thành</text>`;
    s += `<text x="384" y="120" text-anchor="end" font-size="11" fill="#6b1a12" ${CHU}>↑ ngoài Trường Thành, năm ngày đường</text>`;
    s += `<text x="12" y="460" font-size="12" fill="#5a4a2a" ${CHU}>Bấm vào Tử Cấm Thành hoặc Viên Minh Viên để xem bản đồ bên trong</text>`;
    return s;
  }
  let s = `<rect width="400" height="760" fill="#3c5a66"/><rect x="8" y="16" width="384" height="728" fill="#8e2a20"/><rect x="14" y="22" width="372" height="716" fill="#d9ceb4"/>`;
  s += `<rect x="176" y="56" width="48" height="672" fill="#ebe3cf"/>`;
  s += `<rect x="20" y="70" width="118" height="170" fill="#cdbf9f"/><rect x="262" y="70" width="118" height="170" fill="#cdbf9f"/>`;
  s += `<rect x="20" y="294" width="128" height="196" fill="#d2c5a6"/><rect x="258" y="250" width="124" height="120" fill="#d2c5a6"/>`;
  s += `<path d="M104 424H296" stroke="#8e2a20" stroke-width="4" stroke-dasharray="10 5"/><text x="294" y="418" text-anchor="end" font-size="12" fill="#5a2a1e" ${CHU}>↑ Hậu cung · Nội đình</text><text x="268" y="441" font-size="12" fill="#5a2a1e" ${CHU}>↓ Tiền triều</text>`;
  s += `<path d="M110 656Q200 626 290 656" stroke="#6fa3b8" stroke-width="12" fill="none"/>`;
  return s;
}
function banDo(C, hd, noiBan, chon, v){
  v = v || 'tcth';
  let s = nenBanDo(v);
  for (const k in C){
    const c = C[k];
    if ((c.vung || 'tcth') !== v) continue;
    const x = c.x - c.w/2, y = c.y - c.h/2;
    const fill = c.den ? '#2a4f8a' : c.loai === 'vuon' ? '#5f7d55' : c.loai === 'mon' ? '#6b1a12' : c.loai === 'ho' ? '#3f7f9a' : c.loai === 'duong' ? '#8a7a62' : v === 'vmv' ? '#7d5a4a' : '#a3322a';
    const sel = k === chon;
    s += `<g class="cung${c.den ? ' den' : ''}" data-k="${k}"${c.den ? ` data-den="${c.den}"` : ''} tabindex="0" role="button" aria-label="${esc(c.ten)}${c.den ? ' (mở bản đồ)' : ''}">`;
    s += `<rect x="${x}" y="${y}" width="${c.w}" height="${c.h}" rx="${c.loai === 'ho' ? Math.min(18, c.h/2) : 3}" fill="${fill}" stroke="${sel ? '#ffe08a' : c.den ? '#e8c24a' : '#5a1a12'}" stroke-width="${sel ? 3 : c.den ? 2.5 : 1.5}"/>`;
    if (!['vuon','ho','duong'].includes(c.loai) && !c.den) s += `<rect x="${x}" y="${y}" width="${c.w}" height="${Math.min(7, c.h/3)}" fill="${v === 'vmv' ? '#5d6670' : '#d8a93a'}"/>`;
    const ten = c.den ? c.ten + ' ➜' : c.ten;
    const ls = dongChu(ten, c.w), lh = 14, y0 = c.y + (c.nhanY || 0) + 5 - (ls.length-1)*lh/2;
    s += ls.map((l,i) => `<text x="${c.x}" y="${y0 + i*lh}" text-anchor="middle" font-size="13" fill="#fbf3e2" ${CHU}>${esc(l)}</text>`).join('');
    if (hd[k]) s += `<circle class="nhay" cx="${x + c.w - 4}" cy="${y + 4}" r="7" fill="#ffd36b" stroke="#5a1a12" stroke-width="1.5"/>`;
    if (k === noiBan) s += `<circle cx="${x + 6}" cy="${y + 6}" r="8" fill="#c0392b" stroke="#fbf3e2" stroke-width="2"/>`;
    s += `</g>`;
  }
  return s;
}

return {PHUC, TT, DS_TT, DS_BC, SLOT, DS_VT, MAC, SO, apDung, trangThai, khung, dNen, nguoi, nhanTen, veNen, noiThat, banDo, esc, THEME,
  phucCua, tiLe, DS_PH, DS_NEN, DS_TROI, DS_VAT, BAC, DS_CAM};
})();
