# Tập 1 "Chậu than" — bản viết lại (Phòng biên kịch, 20/12/2026). Claude viết toàn bộ thoại, người dùng góp ý trong trang.
# Không còn lượt chơi: mỗi cảnh tự khai sân khấu (SAN) và cách diễn từng câu ('d' = đổi vị trí/tư thế/biểu cảm lúc câu bắt đầu).
# Chạy: python3 tap01.py -> kichban.json (lồng tiếng) + src/canh.json (Remotion) + out/thoai.json (đưa vào Phòng biên kịch)
# Mỗi câu: [vai, lời, cảm xúc, {tuỳ chọn}]
#   n   : mở shot mới trên sân khấu SAN[n]     d   : {id: {vt, tt, bc, huong, cam, an}} áp dụng khi câu bắt đầu
#   k   : sticker [(chữ, màu, chữ-mốc)]        tag : id cần thẻ tên       sfx: [(tệp, chữ-mốc hoặc giây)]
#   nghi: nghỉ thêm sau câu   cung: băng "⏱️ ..."   z: đẩy máy (≤1,10; giới thiệu 1,22)   nhin: id máy nhìn vào   chuong: (số, tên, phụ)
import json, re, copy, os

V, H, X, T, L, D = 'vang', 'hong', 'xanh', 'tim', 'la', 'do'
SLOTX = {'chu-toa': 200, 'canh-toa': 258, 'trai-1': 100, 'phai-1': 300, 'trai-2': 46, 'phai-2': 354, 'giua-1': 132, 'giua-2': 176, 'giua-3': 220,
         'giua-4': 264, 'giua-5': 308, 'truoc-trai': 64, 'truoc-giua': 200, 'truoc-phai': 336, 'ngoai-trai': -70, 'ngoai-phai': 470}
QUY = {'quy', 'khau-dau', 'quy-xin', 'quy-om', 'quy-mot-goi'}
NGOI = {'ngoi', 'ngoi-khoc', 'ngoi-bet', 'dang-tra'}

def P(vt=None, tt=None, bc=None, h=None, cam=None, an=None):
    """một trạng thái (đủ hoặc một phần). Hướng mặc định: đứng bên trái nhìn sang phải và ngược lại."""
    o = {}
    if vt: o['vt'] = vt
    if tt:
        o['tt'] = tt; o['quy'] = 1 if tt in QUY else 0; o['ngoi'] = 1 if tt in NGOI else 0
    if bc: o['bc'] = bc
    if cam is not None: o['cam'] = cam
    if an is not None: o['an'] = an
    if h is not None: o['huong'] = h
    elif vt and vt in SLOTX: o['huong'] = 1 if SLOTX[vt] <= 200 else -1
    return o

def NEN(loai, cung, thoi='sang', troi=''):
    n = {'loai': loai, 'cung': cung, 'thoi': thoi, 'mua': 'dong'}
    if troi: n['troi'] = troi
    return n

# ======================= SÂN KHẤU =======================
SAN = {
 # hook (tua trước)
 'hook_kn': ('Khôn Ninh cung · giờ Thìn', NEN('dien', 'khon-ninh'), [{'loai': 'chau-than', 'vt': 'giua-1'}],
   {'hh': P('chu-toa', 'ngoi', 'lanh'), 'thamle': P('canh-toa', 'dung', 'lanh', -1), 'tqp': P('trai-1', 'ngoi', 'gian'), 'vqp': P('giua-4', 'khoanh-tay', 'khinh', -1),
    'atruc': P('giua-5', 'cui-dau', 'so', -1), 'van': P('truoc-giua', 'quy', 'nghi'), 'ham': P('giua-3', 'quy', 'so')}),
 'hook_dk': ('Dực Khôn cung · canh hai', NEN('dien', 'duc-khon', 'dem'), [],
   {'tqp': P('chu-toa', 'ngoi', 'gian'), 'dao': P('trai-1', 'ngoi', 'cuoi'), 'manhi': P('giua-3', 'quy', 'kinh', cam='tram'), 'honglang': P('giua-5', 'cui-dau', 'so', cam='bat')}),
 'hook_van': ('Khôn Ninh cung · đầu giờ Thìn', NEN('dien', 'khon-ninh'), [{'loai': 'chau-than', 'vt': 'giua-1'}],
   {'thamle': P('truoc-trai', 'day', 'lanh', 1), 'van': P('giua-4', 'dung', 'kinh', -1)}),
 # giới thiệu
 'gt_van': ('Diên Hy cung', NEN('san', 'dien-hy', 'sang', 'tuyet'), [], {'van': P('giua-3', 'dung', 'binh', -1), 'tocam': P('giua-5', 'cui-dau', 'binh', -1)}),
 'gt_ham': ('Hàm Phúc cung', NEN('san', 'ham-phuc', 'sang', 'tuyet'), [], {'ham': P('giua-3', 'che-mieng', 'buon', -1), 'mainhi': P('giua-5', 'cui-dau', 'thuong', -1)}),
 'gt_lan': ('Diên Hy cung', NEN('dien', 'dien-hy'), [], {'lan': P('chu-toa', 'ngoi', 'cuoi'), 'thanhdai': P('canh-toa', 'dung', 'binh', -1)}),
 'gt_hh': ('Khôn Ninh cung', NEN('dien', 'khon-ninh'), [], {'hh': P('chu-toa', 'ngoi', 'cuoi'), 'thamle': P('canh-toa', 'dung', 'lanh', -1)}),
 'gt_vqp': ('Vĩnh Thọ cung', NEN('dien', 'vinh-tho'), [], {'vqp': P('chu-toa', 'ngoi', 'khinh'), 'atruc': P('canh-toa', 'dung', 'binh', -1)}),
 'gt_tqp': ('Dực Khôn cung', NEN('dien', 'duc-khon'), [], {'tqp': P('chu-toa', 'ngoi', 'gian'), 'manhi': P('canh-toa', 'cui-dau', 'so', -1)}),
 'gt_dao': ('Trữ Tú cung', NEN('dien', 'tru-tu'), [], {'dao': P('chu-toa', 'ngoi', 'cuoi', cam='quat'), 'bichha': P('canh-toa', 'dung', 'lanh', -1)}),
 'gt_thaihau': ('Từ Ninh cung', NEN('dien', 'tu-ninh'), [], {'thaihau': P('chu-toa', 'ngoi', 'lanh', cam='chuoi-hat'), 'khangmama': P('canh-toa', 'dung', 'binh', -1)}),
 'gt_ht': ('Dưỡng Tâm điện', NEN('dien', 'duong-tam'), [], {'ht': P('chu-toa', 'ngoi', 'nghi', cam='sach'), 'phung': P('canh-toa', 'cui-dau', 'binh', -1)}),
 'gt_ket': ('Khôn Ninh cung', NEN('dien', 'khon-ninh', 'sang'), [{'loai': 'chau-than', 'vt': 'giua-1'}], {}),
 # chương 1 — đêm đầu trong cung
 'vt_dem': ('Vĩnh Thọ cung · thiên điện · đêm mùng 7', NEN('tam', 'vinh-tho', 'dem'), [{'loai': 'den', 'vt': 'phai-2'}],
   {'sat': P('giua-3', 'dung', 'vui', cam='guong'), 'thuylieu': P('giua-5', 'cui-dau', 'binh', -1)}),
 'tt_dem': ('Trữ Tú cung · đêm mùng 7', NEN('tam', 'tru-tu', 'dem'), [{'loai': 'den', 'vt': 'trai-2'}],
   {'thuy': P('giua-2', 'ngoi-khoc', 'khoc', cam='khan'), 'tieuthat': P('giua-4', 'cui-dau', 'buon', -1)}),
 'dh_dem': ('Diên Hy cung · thiên điện · canh ba', NEN('tam', 'dien-hy', 'dem', 'tuyet'), [{'loai': 'den', 'vt': 'trai-2'}],
   {'van': P('giua-2', 'nhin-troi', 'nghi'), 'tocam': P('truoc-trai', 'cui-dau', 'met')}),
 'dh_sang': ('Diên Hy cung · giờ Mão mùng 8', NEN('san', 'dien-hy', 'sang', 'tuyet'), [],
   {'van': P('giua-2', 'dung', 'binh'), 'ham': P('giua-3', 'dung', 'binh', -1), 'tocam': P('truoc-trai', 'cui-dau', 'binh')}),
 # chương 2 — Khôn Ninh
 'kn': ('Khôn Ninh cung · giờ Thìn', NEN('dien', 'khon-ninh'), [{'loai': 'chau-than', 'vt': 'giua-1'}],
   {'thamle': P('truoc-trai', 'day', 'lanh', 1), 'giangphuc': P('phai-2', 'dung', 'binh', -1)}),
 # chương 3
 'tr': ('Tây trường nhai · cuối giờ Thìn', NEN('truongnhai', 'tay-truong-nhai', 'sang', 'tuyet'), [],
   {'van': P('giua-1', 'dung', 'binh'), 'ham': P('giua-2', 'dung', 'binh'), 'dao': P('giua-4', 'chi-tay', 'cuoi', -1, cam='quat'), 'bichha': P('giua-5', 'dung', 'lanh', -1),
    'thuy': P('truoc-giua', 'cui-dau', 'so', -1), 'nguyet': P('truoc-trai', 'dung', 'cuoi')}),
 'dk': ('Dực Khôn cung · canh hai', NEN('dien', 'duc-khon', 'dem'), [],
   {'tqp': P('chu-toa', 'ngoi', 'gian'), 'manhi': P('giua-3', 'quy', 'so'), 'dao': P('ngoai-trai', 'dung', 'cuoi')}),
 'dk_rem': ('Dực Khôn cung · sau tấm rèm', NEN('hanhlang', 'duc-khon', 'dem'), [],
   {'honglang': P('giua-2', 'cui-dau', 'so'), 'bichha': P('giua-4', 'dua-tay', 'lanh', -1, cam='hop')}),
}

ROLE = {
    'vqp': ('VƯƠNG QUÝ PHI', 'Nhiếp lục cung sự · Vĩnh Thọ cung'), 'van': ('LỤC THƯỜNG TẠI', '⭐ Nữ chính · Lục Tiểu Vân'),
    'ham': ('TÔ THƯỜNG TẠI', 'Tô Mặc Hàm · tỷ muội của nữ chính'), 'lan': ('LAN PHI', 'Chủ vị Diên Hy · che chở nữ chính'),
    'hh': ('HOÀNG HẬU', 'Khôn Ninh cung · cầm cân lục cung'), 'thamle': ('THẨM LỆ', 'Cô cô tâm phúc Hoàng hậu'),
    'tqp': ('TRIỆU QUÝ PHI', 'Ngoại tộc · Dực Khôn · mẹ Tam a ca'), 'dao': ('DAO TẦN', 'Ngoại tộc · Trữ Tú · mẹ Nhị a ca'),
    'thaihau': ('THÁI HẬU', 'Từ Ninh cung'), 'ht': ('HOÀNG THƯỢNG', 'Tiêu Thừa Diễn'), 'phung': ('PHÙNG CÔNG CÔNG', 'Tổng quản Dưỡng Tâm điện'),
    'sat': ('HÁCH QUÝ NHÂN', 'Tân nhân · thiên điện Vĩnh Thọ'), 'thuy': ('HÀ ĐÁP ỨNG', 'Tân nhân · Trữ Tú cung'),
    'nguyet': ('QUÁCH THƯỜNG TẠI', 'Tân nhân · Chung Túy cung'), 'giangphuc': ('GIANG PHÚC', 'Thái giám Khôn Ninh'),
    'atruc': ('A TRÚC', 'Cung nữ thân cận Quý phi'), 'manhi': ('MẪN NHI', 'Cung nữ Triệu Quý phi'), 'honglang': ('HỒNG LĂNG', 'Cung nữ Dực Khôn'),
    'bichha': ('BÍCH HÀ', 'Cung nữ thân cận Dao tần'), 'thuylieu': ('THÚY LIỄU', 'Cung nữ Hách Quý nhân'),
    'tieulotu': ('TIỂU LỘ TỬ', 'Kính Sự Phòng · giữ thẻ thị tẩm'), 'tieuthat': ('TIỂU THẤT', 'Cung nữ Hà Đáp ứng'),
    'tocam': ('TỐ CẦM', 'Cung nữ của nữ chính'), 'thanhdai': ('THANH ĐẠI', 'Cung nữ Lan phi'), 'khangmama': ('KHANG MA MA', 'Tâm phúc Thái hậu'),
    'mainhi': ('MAI NHI', 'Cung nữ Tô Thường tại'),
}

C = []
def canh(id, ten, nguon, *loi, khuc=None):
    C.append({'id': id, 'ten': ten, 'nguon': nguon, 'loi': [list(x) for x in loi], 'khuc': khuc})

TAN = ['nguyet', 'van', 'ham', 'sat', 'thuy']   # năm tân nhân

# ======================= HOOK (~20 giây) =======================
canh('S1', 'Hook', 'hook_kn',
     ['vqp', 'Triệu thị, chẳng qua nhờ ngoại tộc lập công… ngươi mới được *ngồi *ghế này!', 'mia', {'z': 1.12, 'd': {'vqp': P(tt='chi-tay', bc='khinh')}, 'k': [('🗡️ NHỜ NGOẠI TỘC MỚI CÓ GHẾ', D, 'ngoại')]}],
     ['tqp', 'Dù sao ta cũng là Quý phi do Hoàng thượng *đích *thân sắc phong!', 'quat', {'d': {'tqp': P(tt='dam-ban', bc='gian')}}],
     ['vqp', 'Sắc phong… *thì *sao?', 'lanh', {'d': {'vqp': P(tt='khoanh-tay', bc='khinh')}, 'k': [('😏 THÌ SAO?', H, 'thì')]}],
     ['manhi', 'Nương nương đừng ăn! Trâm bạc *đen *rồi!', 'khoc', {'n': 'hook_dk', 'z': 1.1, 'sfx': [('sfx_vo', 'trâm')], 'k': [('☠️ YẾN SÀO CÓ ĐỘC', D, 'trâm')]}],
     ['dan', 'Một chậu than bị dời, một bát yến có độc. Và người duy nhất thấy kẻ dời than… là một Thường tại vừa vào cung.', 'kephim',
      {'n': 'hook_van', 'z': 1.1, 'nhin': 'van', 'k': [('👀 CHỈ NÀNG NHÌN THẤY', V, 'người')], 'nghi': 0.3}],
     khuc='hook')
# ======================= BỐI CẢNH + TÊN TẬP =======================
canh('S2', 'Bối cảnh', 'BANDO',
     ['dan', 'Triều Đại Khải, Cảnh Hòa năm thứ năm, đầu mùa đông. Năm tân nhân vừa nhập cung.', 'kephim', {'k': [('❄️ ĐẦU ĐÔNG · CẢNH HÒA NĂM 5', X, 'cảnh')]}],
     khuc='truoc')
canh('S3', 'Tên tập', 'BANDO',
     ['dan', 'Phượng Khuyết Ký. Tập một: Chậu than.', 'kephim', {'nghi': 1.7}],
     khuc='tuade')
# ======================= GIỚI THIỆU (~75 giây) =======================
GT = 1.22
canh('S4', 'Nhân vật', 'gt_van',
     ['dan', 'Nữ chính Lục Tiểu Vân, Thường tại ở Diên Hy cung. Ít nói, nhưng nhìn thấy điều người khác bỏ qua.', 'kephim', {'z': GT, 'nhin': 'van', 'tag': ['van'], 'k': [('⭐ NỮ CHÍNH', V, 'nữ')]}],
     ['dan', 'Tô Mặc Hàm, Thường tại ở Hàm Phúc cung, tỷ muội thân nhất của Tiểu Vân. Người yếu, gặp khói là ho.', 'kephim', {'n': 'gt_ham', 'z': GT, 'nhin': 'ham', 'tag': ['ham'], 'k': [('🤍 TỶ MUỘI THÂN THIẾT', L, 'tỷ')]}],
     ['dan', 'Lan phi, chủ vị Diên Hy. Cười nhiều, nói ít, che chở Tiểu Vân như em gái.', 'kephim', {'n': 'gt_lan', 'z': GT, 'nhin': 'lan', 'tag': ['lan']}],
     ['dan', 'Hoàng hậu ở Khôn Ninh cung, người cầm cân lục cung. Bên cạnh luôn có cô cô Thẩm Lệ.', 'kephim', {'n': 'gt_hh', 'z': GT, 'nhin': 'hh', 'tag': ['hh', 'thamle']}],
     ['dan', 'Vương Quý phi ở Vĩnh Thọ, nắm quyền Nhiếp lục cung sự. Cha là Quốc sư, anh trai là Đại tướng quân trấn biên.', 'kephim', {'n': 'gt_vqp', 'z': GT, 'nhin': 'vqp', 'tag': ['vqp', 'atruc'], 'k': [('👑 QUYỀN KHUYNH LỤC CUNG', T, 'nhiếp')]}],
     ['dan', 'Triệu Quý phi ở Dực Khôn, cùng bậc Quý phi, xuất thân ngoại tộc, mẹ của Tam a ca. Nghĩ gì nói nấy.', 'kephim', {'n': 'gt_tqp', 'z': GT, 'nhin': 'tqp', 'tag': ['tqp', 'manhi'], 'k': [('⚔️ ĐỐI THỦ CỦA VƯƠNG QUÝ PHI', D, 'cùng')]}],
     ['dan', 'Dao tần ở Trữ Tú, cũng là ngoại tộc, mẹ của Nhị a ca. Giọng ngọt nhất hậu cung.', 'kephim', {'n': 'gt_dao', 'z': GT, 'nhin': 'dao', 'tag': ['dao', 'bichha']}],
     ['dan', 'Thái hậu ở Từ Ninh cung, người giữ cán cân cả hậu cung.', 'kephim', {'n': 'gt_thaihau', 'z': GT, 'nhin': 'thaihau', 'tag': ['thaihau']}],
     ['dan', 'Và Hoàng thượng Tiêu Thừa Diễn, người lật thẻ, cũng là người định đoạt số phận tất cả.', 'kephim', {'n': 'gt_ht', 'z': GT, 'nhin': 'ht', 'tag': ['ht', 'phung']}],
     ['dan', 'Chín mươi tập. Một ngôi phượng. Bắt đầu từ… một chậu than.', 'kephim', {'n': 'gt_ket', 'k': [('🔥 90 TẬP · 1 NGÔI PHƯỢNG', V, 'chín')], 'nghi': 0.4}],
     khuc='gioithieu')

# ======================= CHƯƠNG 1 · ĐÊM ĐẦU TRONG CUNG (góp ý: cảm nghĩ tân nhân, người vui, người nhớ nhà, người đăm chiêu) =======================
canh('S5', 'Hách Quý nhân · người vui', 'vt_dem',
     ['dan', 'Chương một. Đêm đầu trong cung.', 'kephim', {'z': 1.0, 'chuong': (1, 'ĐÊM ĐẦU TRONG CUNG', 'Đêm mùng 7 tháng Mười'), 'nghi': 0.4}],
     ['dan', 'Đêm trước buổi thỉnh an, năm tân nhân, năm tâm trạng. Ở thiên điện Vĩnh Thọ, Hách Quý nhân ướm áo mới, cười mãi không thôi.', 'ke', {'tag': ['sat', 'thuylieu'], 'k': [('😊 NGƯỜI THẤY VUI', V, 'hách')]}],
     ['sat', 'Thúy Liễu, ngươi xem. Ở sát vách Quý phi, gần mặt trời thế này, sợ gì không được sủng?', 'ngot', {'d': {'sat': P(tt='cuoi-lon', bc='vui')}}],
     ['tieulotu', 'Hách tiểu chủ, Hoàng thượng lật thẻ người! Xin tiểu chủ mau chuẩn bị.', 'xuong', {'d': {'tieulotu': P('truoc-phai', 'cui-lay', 'vui'), 'sat': P(tt='che-mieng', bc='kinh'), 'thuylieu': P(tt='vo-tay', bc='vui')},
      'sfx': [('sfx_cua', 0)], 'k': [('🃏 ĐƯỢC LẬT THẺ ĐÊM ĐẦU', H, 'lật')]}])
canh('S6', 'Hà Đáp ứng · người nhớ nhà', 'tt_dem',
     ['dan', 'Cùng đêm ấy, ở Trữ Tú cung, Hà Đáp ứng ôm gói áo mẹ khâu, khóc không thành tiếng.', 'ke', {'cung': '⏱️ CÙNG ĐÊM ẤY', 'tag': ['thuy']}],
     ['thuy', 'Mẹ ơi, con nhớ nhà. Trong này lạnh quá, chẳng ai nói với con một câu.', 'khoc', {'k': [('🥺 NGƯỜI NHỚ NHÀ', X, 'mẹ')], 'sfx': [('sfx_khoc2', 'nhớ')]}],
     ['dan', 'Ngoài cửa, Dao tần nghe thấy hết. Nàng chỉ mỉm cười, rồi quay đi.', 'ke', {'d': {'dao': P('truoc-phai', 'che-mieng', 'cuoi', -1)}, 'z': 1.08, 'nhin': 'dao'}])
canh('S7', 'Diên Hy · người đăm chiêu', 'dh_dem',
     ['dan', 'Còn ở Diên Hy, nữ chính Lục Tiểu Vân ngồi bên cửa sổ, nhìn tuyết rơi suốt đêm.', 'ke', {'cung': '⏱️ CÙNG ĐÊM ẤY', 'z': 1.08, 'nhin': 'van', 'k': [('🤔 NGƯỜI ĐĂM CHIÊU', T, 'nữ')]}],
     ['van', 'Cha dặn, vào cung đừng tin ai, đừng tranh gì. Nhưng không tranh… thì lấy gì mà sống?', 'thi', {'d': {'van': P(tt='ngam', bc='buon')}}],
     ['dan', 'Tô Mặc Hàm khoác áo sang, tay ôm lò sưởi nhỏ, vừa đi vừa ho.', 'ke', {'d': {'ham': P('giua-4', 'che-mieng', 'cuoi', -1), 'van': P(tt='dung', bc='vui')}, 'sfx': [('sfx_buoc', 0)]}],
     ['ham', 'Tỷ lại thức trắng rồi. Tỷ cầm một tay, muội cầm một tay. Hai người một lò, không ai lạnh.', 'ngot', {'d': {'ham': P('giua-3', 'nam-tay', 'cuoi', -1), 'van': P(tt='nam-tay', bc='thuong')}, 'k': [('🔥 CHUNG MỘT LÒ SƯỞI', V, 'hai')]}],
     ['van', 'Mai thỉnh an, muội đi sát bên tỷ. Có chuyện gì, đừng ngẩng đầu.', 'lanh', {'d': {'van': P(bc='nghi')}}],
     ['dan', 'Giờ Mão, Lan phi bước vào. Nàng rút cây trâm ngọc trai trên tóc Tiểu Vân.', 'ke', {'n': 'dh_sang', 'd': {'lan': P('giua-4', 'cham-tram', 'lanh', -1, cam='tram'), 'van': P(tt='cui-dau', bc='kinh')}, 'tag': ['lan']}],
     ['lan', 'Hoa đừng nở trước tuyết. Nở sớm thì gió lạnh bẻ đầu tiên.', 'lanh', {'z': 1.08, 'k': [('🌸 HOA ĐỪNG NỞ TRƯỚC TUYẾT', H, 'hoa')]}],
     ['van', 'Tần thiếp ghi nhớ. Tạ ơn nương nương.', 'lanh', {'d': {'van': P(tt='cui-lay', bc='binh'), 'ham': P(tt='cui-lay')}}])

# ======================= CHƯƠNG 2 · CHIẾC GHẾ ĐẦU =======================
canh('S8', 'Vệt tro', 'kn',
     ['dan', 'Chương hai. Chiếc ghế đầu.', 'kephim', {'z': 1.0, 'chuong': (2, 'CHIẾC GHẾ ĐẦU', 'Giờ Thìn · Khôn Ninh cung'), 'nghi': 0.4}],
     ['dan', 'Hai tỷ muội đến Khôn Ninh sớm nhất. Thẩm Lệ, cô cô tâm phúc của Hoàng hậu, đang tự tay kéo chậu than sát chiếc ghế đầu.', 'ke',
      {'tag': ['thamle'], 'd': {'van': P('giua-4', 'dung', 'nghi', -1), 'ham': P('giua-5', 'dung', 'binh', -1)}, 'k': [('🔥 CHẬU THAN BỊ DỜI', D, 'chậu')]}],
     ['giangphuc', 'Cô cô, việc nặng để nô tài làm cho.', 'lanh', {'d': {'giangphuc': P(tt='cui-dau')}}],
     ['thamle', 'Không cần. Ngươi ra cửa đón các vị nương nương.', 'lanh', {'d': {'thamle': P(tt='phat-tay', bc='lanh'), 'giangphuc': P('ngoai-phai', 'dung')}}],
     ['dan', 'Thẩm Lệ quay lại. Trên tay áo nàng ta… một vệt tro.', 'sau', {'d': {'thamle': P('giua-2', 'dung', 'lanh', 1)}, 'z': 1.1, 'nhin': 'thamle', 'k': [('👀 VỆT TRO TRÊN TAY ÁO', V, 'vệt')]}],
     ['thamle', 'Lục Thường tại đến sớm thật. Mắt cũng tinh thật.', 'doa', {'d': {'thamle': P(tt='chi-tay', bc='hiem')}}],
     ['van', 'Tần thiếp mới vào cung, chỉ sợ đến muộn.', 'so', {'d': {'van': P(tt='cui-lay', bc='so')}}],
     ['ham', 'Tỷ vừa thấy gì vậy?', 'thi', {'d': {'ham': P(tt='thi-tham', bc='nghi')}}],
     ['van', 'Không thấy gì cả. Muội cũng chưa thấy gì, nhớ chưa?', 'thi', {'d': {'van': P(tt='thi-tham', bc='nghi')}, 'k': [('🤐 GIẢ VỜ KHÔNG THẤY', T, 'không')]}])
canh('S9', 'Thì sao?', 'kn',
     ['dan', 'Các phi tần lần lượt tới. Triệu Quý phi ngồi ngay vào chiếc ghế có chậu than. Ghế ấy xưa nay là chỗ của Vương Quý phi.', 'ke',
      {'d': {'thamle': P('canh-toa', 'dung', 'lanh', -1), 'hh': P('chu-toa', 'ngoi', 'binh'), 'tqp': P('trai-1', 'ngoi', 'gian'), 'dao': P('trai-2', 'ngoi', 'cuoi', cam='quat'),
             'nguyet': P('giua-2', 'quy', 'binh'), 'ham': P('giua-3', 'quy', 'binh'), 'thuy': P('giua-4', 'quy', 'so', -1), 'sat': P('giua-5', 'quy', 'vui', -1), 'van': P('truoc-giua', 'quy', 'nghi')},
       'tag': ['tqp'], 'k': [('🪑 GHẾ CỦA VƯƠNG QUÝ PHI', V, 'ghế')]}],
     ['giangphuc', 'Vương Quý phi nương nương giá đáo!', 'xuong', {'sfx': [('sfx_trong', 0)]}],
     ['tqp', 'Dực Khôn bị cắt nửa than, theo lệnh Nhiếp lục cung sự. Ghế này ấm, bổn cung ngồi đây thì đã sao!', 'quat',
      {'d': {'vqp': P('truoc-phai', 'dung', 'lanh', -1), 'atruc': P('ngoai-phai', 'dung', 'binh', -1), 'tqp': P(tt='chi-tay', bc='gian')}, 'tag': ['vqp'], 'k': [('❄️ DỰC KHÔN BỊ CẮT NỬA THAN', X, 'dực')]}],
     ['vqp', 'Triệu thị, ngươi thật… *không *biết *điều.', 'lanh', {'d': {'vqp': P(tt='khoanh-tay', bc='khinh')}}],
     ['vqp', 'Chẳng qua nhờ ngoại tộc lập công, ngươi mới được ngồi ghế Quý phi. Ngó xem trong cung này… có *mấy *ai kính trọng ngươi?', 'mia',
      {'d': {'vqp': P(tt='chi-tay', bc='khinh')}, 'z': 1.08, 'k': [('🗡️ NHỜ NGOẠI TỘC MỚI CÓ GHẾ', D, 'ngoại')]}],
     ['tqp', 'Dù sao ta cũng là Quý phi do Hoàng thượng *đích *thân sắc phong!', 'quat', {'d': {'tqp': P('trai-1', 'dam-ban', 'gian')}}],
     ['vqp', 'Sắc phong… *thì *sao?', 'lanh', {'d': {'vqp': P(tt='khoanh-tay', bc='khinh')}, 'k': [('😏 THÌ SAO?', H, 'thì')], 'nghi': 0.4}],
     ['hh', '*Đủ *rồi! Các tân nhân đều đang nhìn. Hai vị Quý phi định làm gương cho các muội ấy… như thế này sao?', 'quat',
      {'d': {'hh': P(tt='dam-ban', bc='gian'), 'tqp': P(tt='ngoi', bc='so'), 'vqp': P(tt='dung', bc='lanh')}, 'sfx': [('sfx_dap', 'đủ')], 'z': 1.08, 'k': [('👑 HOÀNG HẬU RA UY', T, 'đủ')]}],
     ['hh', 'Triệu Quý phi người lạnh, cứ ngồi. Người đâu, thêm ghế cho Vương Quý phi.', 'lanh', {'d': {'hh': P(tt='ngoi', bc='lanh')}, 'k': [('🪑 QUÝ PHI MẤT GHẾ ĐẦU', D, 'thêm')]}],
     ['dan', 'Năm tân nhân quỳ xuống dập đầu. Hoàng hậu ban từng người về cung của chủ vị.', 'ke',
      {'d': {**{i: P(tt='khau-dau') for i in TAN}, 'vqp': P('phai-1', 'ngoi', 'lanh', -1)}, 'tag': ['sat', 'nguyet', 'thuy'], 'sfx': [('sfx_trong', 'quỳ')]}],
     ['hh', 'Hách Quý nhân về Vĩnh Thọ, Hà Đáp ứng về Trữ Tú, Quách Thường tại về Chung Túy, Tô Thường tại về Hàm Phúc, Lục Thường tại về Diên Hy. Từ nay theo chủ vị mà học quy củ.', 'lanh',
      {'k': [('🏯 5 TÂN NHÂN · 5 CUNG', V, 'hách')]}])
canh('S10', 'Vòng ngọc', 'kn',
     ['hh', 'Phải rồi, đêm qua Hoàng thượng lật thẻ Hách Quý nhân. Vương Quý phi ở cùng cung, chắc đã biết rồi?', 'ngot',
      {'d': {i: P(tt='quy') for i in TAN}, 'k': [('🃏 THẺ LẬT: HÁCH QUÝ NHÂN', H, 'lật')]}],
     ['dan', 'Cả sảnh nín thở. Người ở chung cung với Quý phi lại được sủng trước. Ai cũng chờ nàng nổi giận.', 'ke', {'d': {'sat': P(tt='quy', bc='so', h=-1)}}],
     ['sat', 'Tần thiếp… tần thiếp không dám tranh với nương nương.', 'so', {'d': {'sat': P(tt='khau-dau', bc='so')}}],
     ['dan', 'Vương Quý phi chỉ cười nhếch mép.', 'ke', {'d': {'vqp': P(tt='che-mieng', bc='khinh')}, 'z': 1.1, 'nhin': 'vqp', 'k': [('😏 CƯỜI NHẾCH MÉP', T, 'cười')]}],
     ['vqp', 'Ngươi hầu Hoàng thượng tốt, là phúc của Vĩnh Thọ. A Trúc, lấy đôi vòng ngọc… *ban cho Hách Quý nhân.', 'lanh',
      {'d': {'vqp': P(tt='phat-tay', bc='cuoi'), 'atruc': P('truoc-phai', 'dang-vat', 'binh', -1, cam='ngoc')}, 'k': [('💚 BAN VÒNG NGỌC', L, 'vòng')]}],
     ['dan', 'Kết quả: Vương Quý phi mất chiếc ghế đầu nhưng không mất mặt. Còn Hoàng hậu, chẳng cần nói nặng, vẫn đứng trên tất cả.', 'ke',
      {'d': {'hh': P(tt='ngoi', bc='cuoi'), 'atruc': P('ngoai-phai', 'dung')}, 'k': [('📌 KẾT QUẢ', V, 'kết')]}])

# ======================= CHƯƠNG 3 · BÁT YẾN CÓ ĐỘC =======================
canh('S11', 'Dao tần quỳ tuyết', 'tr',
     ['dan', 'Chương ba. Bát yến có độc.', 'kephim', {'z': 1.0, 'chuong': (3, 'BÁT YẾN CÓ ĐỘC', 'Cuối giờ Thìn · Tây trường nhai'), 'nghi': 0.4}],
     ['dan', 'Tan thỉnh an, Tiểu Vân và Tô Mặc Hàm đi sát bên nhau. Giữa đường, Dao tần gọi các tân nhân lại.', 'ke', {}],
     ['dao', 'Các muội mới vào, chưa biết đường đi nước bước. Muốn yên thân, cứ đến Trữ Tú hỏi bổn cung.', 'ngot', {'k': [('🍯 LÔI KÉO TÂN NHÂN', V, 'muốn')]}],
     ['dao', 'Còn Vĩnh Thọ ấy à… ngay cả cái ghế cũng không giữ nổi.', 'mia', {'d': {'dao': P(tt='che-mieng', bc='khinh'), 'nguyet': P(tt='cuoi-lon', bc='cuoi')}}],
     ['dan', 'Kiệu Vương Quý phi vừa dừng ngay sau lưng.', 'ke', {'d': {'vqp': P('truoc-phai', 'dung', 'gian', -1), 'atruc': P('phai-2', 'dung', 'binh', -1),
      'dao': P(tt='dung', bc='kinh'), 'nguyet': P(tt='cui-dau', bc='so'), 'van': P(tt='cui-dau'), 'ham': P(tt='cui-dau')}, 'sfx': [('sfx_buoc', 0)]}],
     ['vqp', 'Dao tần dạy dỗ tân nhân… từ khi nào *thay *được Hoàng hậu? *Quỳ *xuống.', 'lanh', {'z': 1.08, 'k': [('⬇️ DAO TẦN BỊ PHẠT QUỲ', D, 'quỳ')]}],
     ['dao', 'Tần thiếp lỡ lời. Xin nương nương bớt giận.', 'so', {'d': {'dao': P(tt='quy', bc='so'), 'bichha': P(tt='quy', bc='so')}}],
     ['vqp', 'Quỳ đến khi tuyết ngập gối… rồi hẵng *đứng *dậy.', 'lanh', {}],
     ['vqp', 'Lục Thường tại. Ban nãy ở Khôn Ninh… ngươi nhìn gì *mãi vậy?', 'lanh', {'d': {'vqp': P('giua-3', 'dung', 'nghi', -1)}}],
     ['van', 'Bẩm nương nương, tần thiếp chỉ nhìn tuyết. Năm nay tuyết rơi sớm.', 'lanh', {'d': {'van': P(tt='cui-lay', bc='binh')}}],
     ['vqp', 'Biết giữ miệng… thì *sống *lâu. Bổn cung nhớ ngươi rồi.', 'mia', {'d': {'vqp': P(tt='dung', bc='cuoi')}, 'z': 1.08, 'k': [('🤐 BIẾT GIỮ MIỆNG THÌ SỐNG LÂU', T, 'biết')]}],
     ['ham', 'Tỷ ơi, Quý phi nhớ mặt tỷ rồi. Là phúc… hay là họa?', 'so', {'d': {'vqp': P('ngoai-phai', 'dung'), 'atruc': P('ngoai-phai', 'dung'), 'ham': P(tt='nam-tay', bc='so'), 'van': P(tt='nam-tay', bc='nghi')}}])
canh('S12', 'Bát yến', 'dk',
     ['dan', 'Canh hai, Dực Khôn cung lạnh như hầm băng. Tam a ca ho suốt từ chập tối.', 'sau', {}],
     ['tqp', 'Mẫn Nhi! Than đâu? Ngươi đi Nội Vụ Phủ cả buổi mà về tay không?', 'quat', {'d': {'tqp': P(tt='dam-ban', bc='gian')}}],
     ['manhi', 'Nô tỳ đáng chết. Tiền quản sự nói, lệnh trên chỉ cấp chừng ấy.', 'khoc', {'d': {'manhi': P(tt='khau-dau', bc='khoc')}}],
     ['dao', 'Tỷ tỷ, sáng nay muội cũng bị Vĩnh Thọ bắt quỳ trong tuyết. Hôm nay cắt than, mai còn cắt gì nữa?', 'ngot',
      {'d': {'dao': P('trai-1', 'ngoi', 'buon'), 'tqp': P(tt='ngoi', bc='gian')}, 'k': [('🍯 AN ỦI… HAY CHÂM DẦU?', V, 'hôm')]}],
     ['dan', 'Hồng Lăng bưng lên một bát yến sào, nói là phần lệ Nội Vụ Phủ vừa đưa sang. Mẫn Nhi rút trâm bạc thử trước như mọi khi.', 'ke',
      {'d': {'honglang': P('giua-5', 'dang-vat', 'binh', -1, cam='bat'), 'manhi': P('giua-3', 'quy', 'binh', 1, cam='tram')}, 'tag': ['honglang']}],
     ['manhi', 'Nương nương đừng ăn! Trâm bạc *đen *rồi!', 'khoc', {'d': {'manhi': P(tt='quy-xin', bc='kinh'), 'honglang': P(tt='lui-lai', bc='so'), 'tqp': P(tt='dung', bc='kinh'), 'dao': P(tt='che-mieng', bc='kinh')},
      'sfx': [('sfx_vo', 'trâm')], 'z': 1.08, 'k': [('☠️ YẾN SÀO CÓ ĐỘC', D, 'trâm')]}],
     ['tqp', 'Cắt than chưa đủ, giờ còn muốn lấy mạng ta! Sáng mai, bổn cung tự mình đến Vĩnh Thọ hỏi tội!', 'quat',
      {'d': {'tqp': P(tt='chi-tay', bc='dien')}, 'k': [('🔥 MAI ĐẾN VĨNH THỌ HỎI TỘI', D, 'sáng')]}],
     ['dan', 'Cùng lúc ấy, sau tấm rèm, Hồng Lăng nhận một túi bạc nặng… từ tay Bích Hà, cung nữ của Dao tần.', 'thi',
      {'n': 'dk_rem', 'cung': '⏱️ SAU TẤM RÈM', 'sfx': [('sfx_bac', 'túi')], 'd': {'honglang': P(tt='nhan-tra', bc='so', cam='hop'), 'bichha': P(tt='dung', bc='lanh', cam='')}, 'k': [('💰 TÚI BẠC TỪ TRỮ TÚ', V, 'túi')]}],
     ['bichha', 'Đêm nay ngươi làm gọn lắm. Chủ tử ta sẽ không quên ngươi.', 'thi', {'d': {'bichha': P(tt='thi-tham', bc='hiem')}}],
     ['honglang', 'Nô tỳ chỉ xin… nhớ lời hứa chuộc em gái nô tỳ.', 'so', {'d': {'honglang': P(tt='cui-lay', bc='so')}}],
     ['dan', 'Triệu Quý phi tin chắc Vĩnh Thọ vừa cắt than vừa hạ độc. Còn người đứng sau túi bạc… vẫn đang rót trà cho nàng.', 'kephim',
      {'n': 'dk', 'd': {'dao': P('trai-1', 'dang-tra', 'cuoi', cam='tra'), 'tqp': P(tt='ngoi', bc='gian'), 'manhi': P(tt='cui-dau', bc='so')}, 'z': 1.1, 'nhin': 'dao', 'k': [('🫖 AI MỚI LÀ KẺ HẠ ĐỘC?', T, 'người')], 'nghi': 0.4}],
     khuc='ket')

# ================= giọng =================
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'giong.py')).read())   # BO_GIONG (bộ Nam, như Tập 3) + vai mới

# ================= xuất =================
am = lambda s: len(re.sub(r'[*…]', ' ', s).split())

def gop(a, b):
    """gộp trạng thái một phần b vào a (giữ các khóa cũ)"""
    o = dict(a or {}); o.update(b); return o

def main():
    STATE = {k: copy.deepcopy(v[3]) for k, v in SAN.items()}
    kb = {'ten': 'Phượng Khuyết Ký · Tập 1 · Chậu than', 'canh': [], 'bo_giong': BO_GIONG,
          'cam_xuc': json.load(open('../phuong-khuyet-ky-tap-3/kichban.json'))['cam_xuc']}
    NGUON, chuoi, SHOT, STK, TAG, SFX, CUNG, KHUC, VONG, CHUONG = {}, [], [], [], [], [], [], [], [], []
    da_tag = set()
    for c in C:
        kc = {'id': c['id'], 'ten': c['ten'], 'loi': []}
        san = c['nguon']; shot = None; j = 0
        for li, (vai, chu, cx, *o) in enumerate(c['loi']):
            o = o[0] if o else {}
            key = f"{c['id']}_{j}"; j += 1; kc['loi'].append([vai, chu, cx])
            if 'n' in o or shot is None:
                san = o.get('n', san)
                sid = f'{key}'
                if san == 'BANDO': NGUON[sid] = None
                else:
                    noi, nen, vat, _ = SAN[san]
                    NGUON[sid] = {'vai': copy.deepcopy(STATE[san]), 'buoc': [], 'nen': nen, 'vat': vat, 'noi': noi}
                shot = {'id': sid, 'nguon': 'BANDO' if san == 'BANDO' else sid, 'loi': [], 'cung': bool(o.get('cung')), 'khuc': c['khuc'], '_san': san}
                SHOT.append(shot)
            g = NGUON[shot['id']]
            k = -1
            if g is not None:
                doi = o.get('d', {})
                g['buoc'].append({'doi': doi})
                k = len(g['buoc']) - 1
                for i, d in doi.items(): STATE[san][i] = gop(STATE[san].get(i), d)
            ai = vai if vai not in ('dan', '_') else None
            shot['loi'].append({'key': key, 'k': k, 'ai': ai, 'z': o.get('z'), 'nhin': o.get('nhin'), 'gt': c['khuc'] == 'gioithieu'})
            if o.get('nhin'): VONG.append({'key': key, 'id': o['nhin']})
            if o.get('chuong'): CHUONG.append({'key': key, 'so': o['chuong'][0], 'ten': o['chuong'][1], 'phu': o['chuong'][2]})
            chuoi.append({'key': key, 'canh': c['id'], 'im': None, 'nghi': o.get('nghi')})
            for s in o.get('k', []): STK.append({'key': key, 'chu': s[0], 'mau': s[1], 'w': s[2] if len(s) > 2 else None})
            ids = ([vai] if vai not in ('dan', '_') else []) + o.get('tag', [])
            for i in ids:
                pha = 'gt' if c['khuc'] == 'gioithieu' else 'tr'
                if (pha, i) in da_tag or i not in ROLE or c['khuc'] in ('hook', 'truoc'): continue
                da_tag.add((pha, i)); TAG.append({'key': key, 'id': i, 'ten': ROLE[i][0], 'phu': ROLE[i][1]})
            for f, w in o.get('sfx', []): SFX.append({'key': key, 'f': f, 'w': w})
            if o.get('cung'): CUNG.append({'key': key, 'chu': o['cung']})
        if c['khuc']: KHUC.append({'khuc': c['khuc'], 'tu': chuoi[-len(c['loi'])]['key'], 'den': chuoi[-1]['key']})
        kb['canh'].append(kc)
    # nhịp đầu của mỗi shot: đổi ở câu đầu áp dụng ngay (k0 = -1 là trạng thái gốc của shot)
    for s in SHOT: s.pop('_san')
    json.dump(kb, open('kichban.json', 'w'), ensure_ascii=False, indent=1)
    json.dump({'nguon': {k: v for k, v in NGUON.items() if v}, 'chuoi': chuoi, 'shot': SHOT, 'sticker': STK, 'tag': TAG, 'sfx': SFX, 'cung': CUNG, 'khuc': KHUC, 'vong': VONG, 'chuong': CHUONG},
              open('src/canh.json', 'w'), ensure_ascii=False)
    that = [l for c in kb['canh'] for l in c['loi']]
    uoc = sum(am(l[1]) / (2.9 if l[0] == 'vqp' else 3.25) + 0.35 for l in that) + 0.42 * len(C) + sum(x['nghi'] or 0 for x in chuoi) + 5
    print(f'canh {len(C)}  cau {len(that)}  shot {len(SHOT)}  the ten {len(TAG)}  sticker {len(STK)}  uoc {uoc // 60:.0f}:{uoc % 60:02.0f}')
    vai = {}
    for l in that: vai[l[0]] = vai.get(l[0], 0) + 1
    print('so cau theo vai:', dict(sorted(vai.items(), key=lambda x: -x[1])))
    thieu = [v for v in vai if v not in BO_GIONG['nam']]
    if thieu: print('THIẾU GIỌNG:', thieu)

if __name__ == '__main__':
    main()
