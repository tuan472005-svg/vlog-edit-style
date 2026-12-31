# Tập 4 "Cây trâm phượng" (Phòng biên kịch, cụm 1). Claude viết toàn bộ thoại theo góp ý của người dùng.
# Mỗi cảnh tự khai sân khấu (SAN) và cách diễn từng câu ('d' = đổi vị trí/tư thế/biểu cảm lúc câu bắt đầu).
# Chạy: python3 tap04.py -> kichban.json (lồng tiếng) + src/canh.json (Remotion)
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

def P(vt=None, tt=None, bc=None, h=None, cam=None, an=None, tram=None):
    """một trạng thái (đủ hoặc một phần). Hướng mặc định: đứng bên trái nhìn sang phải và ngược lại."""
    o = {}
    if vt: o['vt'] = vt
    if tt:
        o['tt'] = tt; o['quy'] = 1 if tt in QUY else 0; o['ngoi'] = 1 if tt in NGOI else 0
    if bc: o['bc'] = bc
    if cam is not None: o['cam'] = cam
    if an is not None: o['an'] = an
    if tram is not None: o['tram'] = tram
    if h is not None: o['huong'] = h
    elif vt and vt in SLOTX: o['huong'] = 1 if SLOTX[vt] <= 200 else -1
    return o

def NEN(loai, cung, thoi='sang', troi=''):
    n = {'loai': loai, 'cung': cung, 'thoi': thoi, 'mua': 'dong'}
    if troi: n['troi'] = troi
    return n

# ======================= SÂN KHẤU (Tập 4 "Cây trâm phượng": viết theo góp ý "Thay lại toàn bộ" trong Phòng biên kịch, 22/12/2026) =======================
TUYET = 'tuyet'
TP = 'phuong'   # trâm phượng cài trên tóc
SAN = {
 # hook — tiệc sinh thần Nhị a ca: hai cây trâm giống hệt nhau
 'hook_sn': ('Trữ Tú cung · sinh thần Nhị a ca', NEN('dien', 'tru-tu'), [{'loai': 'ban', 'vt': 'trai-2'}, {'loai': 'ban', 'vt': 'phai-2'}],
   {'tqp': P('giua-4', 'chi-tay', 'gian', -1, tram=TP), 'luu': P('giua-2', 'cui-dau', 'so', tram=TP), 'vqp': P('phai-1', 'ngoi', 'cuoi', -1, cam='quat'),
    'dao': P('trai-1', 'dung', 'kinh')}),
 # tập trước (sepia)
 'tr_hp': ('Sân Hàm Phúc · canh ba', NEN('san', 'ham-phuc', 'dem', TUYET), [{'loai': 'den', 'vt': 'phai-2'}],
   {'van': P('giua-2', 'quy', 'khoc'), 'ham': P('giua-1', 'quy', 'met'), 'tqp': P('giua-5', 'khoanh-tay', 'khinh', -1), 'ht': P('chu-toa', 'dung', 'lanh'), 'phung': P('canh-toa', 'cui-dau', 'binh', -1, cam='den-long')}),
 'tr_ct': ('Chung Túy cung · giờ Tỵ', NEN('san', 'chung-tuy', 'trua', TUYET), [],
   {'luu': P('giua-1', 'dung', 'so'), 'xuandao': P('giua-2', 'bi-tat', 'dau'), 'nguyet': P('giua-3', 'tat', 'dien', -1)}),
 # giới thiệu nhân vật mới
 'gt_atruc': ('Vĩnh Thọ cung', NEN('dien', 'vinh-tho'), [], {'vqp': P('chu-toa', 'ngoi', 'binh', cam='quat'), 'atruc': P('giua-4', 'cui-dau', 'binh', -1)}),
 'gt_vt': ('Biên ải phương Bắc', NEN('quandoanh', 'bien-ai', 'sang', TUYET), [], {'vuongtuong': P('giua-3', 'cam-kiem', 'cuoi', cam='kiem')}),
 # chương 1 — cây trâm
 'vt': ('Vĩnh Thọ cung · giờ Mùi mùng 10', NEN('dien', 'vinh-tho', 'trua', TUYET), [{'loai': 'lu-huong', 'vt': 'phai-2'}],
   {'vqp': P('chu-toa', 'ngoi', 'binh', cam='tra'), 'atruc': P('phai-1', 'dung', 'binh', -1)}),
 'ct': ('Chung Túy cung · giờ Thân', NEN('dien', 'chung-tuy', 'chieu'), [],
   {'luu': P('chu-toa', 'ngoi', 'met'), 'xuandao': P('trai-1', 'dung', 'binh'), 'atruc': P('ngoai-phai', 'dung', 'binh', -1, cam='hop')}),
 'duong': ('Ngự Hoa Viên · chạng vạng', NEN('vuon', 'ngu-hoa-vien', 'chieu', TUYET), [],
   {'ham': P('giua-2', 'dung', 'met', cam='goi-thuoc'), 'mainhi': P('trai-1', 'dung', 'binh'), 'tqp': P('ngoai-phai', 'dung', 'khinh', -1), 'badu': P('ngoai-phai', 'dung', 'gian', -1), 'manhi': P('ngoai-phai', 'dung', 'binh', -1)}),
 'ho': ('Ngự Hoa Viên · sáng mùng 11', NEN('ho', 'ngu-hoa-vien', 'sang', TUYET), [],
   {'van': P('giua-1', 'dung', 'cuoi'), 'ham': P('giua-2', 'dung', 'met'), 'luu': P('ngoai-phai', 'nhin-troi', 'buon', -1)}),
 # chương 2 — chiến công
 'dt': ('Dưỡng Tâm điện · mùng 12', NEN('dien', 'duong-tam'), [],
   {'ht': P('chu-toa', 'ngoi', 'binh', cam='thu'), 'phung': P('phai-1', 'dung', 'binh', -1)}),
 'kn': ('Khôn Ninh cung · giờ Thìn mùng 13', NEN('dien', 'khon-ninh', 'sang', TUYET), [],
   {'hh': P('chu-toa', 'ngoi', 'binh', cam='tra'), 'tqp': P('trai-1', 'ngoi', 'binh'), 'lan': P('trai-2', 'ngoi', 'binh'),
    'ma': P('phai-2', 'ngoi', 'binh', -1), 'dao': P('giua-1', 'ngoi', 'binh'), 'vqp': P('ngoai-phai', 'dung', 'cuoi', -1)}),
 # chương 3 — sinh thần
 'tt': ('Trữ Tú cung · rằm tháng Mười', NEN('dien', 'tru-tu'), [{'loai': 'ban', 'vt': 'phai-2'}],
   {'hh': P('chu-toa', 'ngoi', 'binh'), 'thamle': P('canh-toa', 'dung', 'binh', -1), 'vqp': P('phai-1', 'ngoi', 'cuoi', -1, cam='quat'), 'lan': P('trai-1', 'ngoi', 'binh'),
    'dao': P('trai-2', 'dung', 'cuoi'), 'nhiaca': P('giua-3', 'dung', 'cuoi', -1),
    'luu': P('ngoai-trai', 'dung', 'so', tram=TP), 'tqp': P('ngoai-phai', 'dung', 'khinh', -1, tram=TP)}),
 # đêm rằm
 'vt_dem': ('Vĩnh Thọ cung · đêm rằm', NEN('tam', 'vinh-tho', 'dem'), [{'loai': 'den', 'vt': 'trai-2'}, {'loai': 'den', 'vt': 'phai-2'}],
   {'vqp': P('giua-3', 'ngoi', 'binh'), 'atruc': P('ngoai-phai', 'dung', 'so', -1)}),
 'dt_dem': ('Dưỡng Tâm điện · đêm rằm', NEN('dien', 'duong-tam', 'dem'), [{'loai': 'den', 'vt': 'trai-2'}],
   {'ht': P('chu-toa', 'ngoi', 'binh', cam='sach'), 'phung': P('giua-4', 'dang-vat', 'binh', -1, cam='lenh-bai')}),
 'dh_dem': ('Diên Hy cung · đêm rằm', NEN('san', 'dien-hy', 'dem', TUYET), [{'loai': 'kieu', 'vt': 'giua-4'}, {'loai': 'den', 'vt': 'phai-2'}],
   {'van': P('giua-2', 'cui-dau', 'xauho'), 'tocam': P('giua-1', 'dung', 'cuoi', cam='den-long'), 'phung': P('phai-1', 'dung', 'binh', -1, cam='lenh-bai')}),
 # sáng mùng 16
 'dh_sang': ('Diên Hy cung · sáng mùng 16', NEN('dien', 'dien-hy', 'sang', TUYET), [],
   {'phung': P('giua-5', 'tuyen-chi', 'binh', -1, cam='thu'), 'van': P('giua-2', 'quy', 'binh'), 'ham': P('trai-1', 'dung', 'vui'), 'tocam': P('giua-1', 'quy', 'cuoi')}),
 'tt_sang': ('Trữ Tú cung · sáng mùng 16', NEN('dien', 'tru-tu', 'sang'), [], {'dao': P('chu-toa', 'ngoi', 'hiem', cam='quat'), 'bichha': P('canh-toa', 'dung', 'binh', -1)}),
 'vt_sang': ('Vĩnh Thọ cung · sáng mùng 16', NEN('dien', 'vinh-tho', 'sang', TUYET), [], {'vqp': P('chu-toa', 'ngoi', 'lanh', cam='tra'), 'atruc': P('canh-toa', 'cui-dau', 'so', -1)}),
}

# tiếng nền theo bối cảnh (CC0 FSD50K: gió 400992, lửa than 164471)
AMB = {'tr_hp': 'amb_gio', 'tr_ct': 'amb_gio', 'gt_vt': 'amb_gio', 'duong': 'amb_gio', 'ho': 'amb_gio', 'dh_dem': 'amb_gio', 'vt_dem': 'amb_lua', 'dt_dem': 'amb_lua'}

ROLE = {
    'vqp': ('VƯƠNG QUÝ PHI', 'Nhiếp lục cung sự · Vĩnh Thọ cung'), 'van': ('LỤC THƯỜNG TẠI', '⭐ Nữ chính · Lục Tiểu Vân'),
    'ham': ('TÔ THƯỜNG TẠI', 'Tô Mặc Hàm · tỷ muội của nữ chính'), 'lan': ('LAN PHI', 'Chủ vị Diên Hy · nơi nữ chính ở'),
    'hh': ('HOÀNG HẬU', 'Khôn Ninh cung · không có con'), 'thamle': ('THẨM LỆ', 'Cô cô tâm phúc Hoàng hậu'),
    'tqp': ('TRIỆU QUÝ PHI', 'Ngoại tộc · Dực Khôn · mẹ Tam a ca'), 'dao': ('DAO TẦN', 'Thác Bạt thị · Trữ Tú · mẹ Nhị a ca'),
    'ht': ('HOÀNG THƯỢNG', 'Tiêu Thừa Diễn'), 'phung': ('PHÙNG CÔNG CÔNG', 'Tổng quản Dưỡng Tâm điện'),
    'manhi': ('MẪN NHI', 'Cung nữ Triệu Quý phi'), 'badu': ('BA ĐỒ', 'Thái giám Dực Khôn'), 'bichha': ('BÍCH HÀ', 'Cung nữ Dao tần'),
    'luu': ('LƯU TẦN', 'Chủ vị Chung Túy cung'), 'xuandao': ('XUÂN ĐÀO', 'Cung nữ Lưu tần'), 'nguyet': ('QUÁCH THƯỜNG TẠI', 'Chung Túy cung · tân nhân'),
    'ma': ('MÃ QUÝ NHÂN', 'Cảnh Dương cung · mẹ Ngũ a ca'), 'thanhdai': ('THANH ĐẠI', 'Cung nữ thân cận Lan phi'),
    'tocam': ('TỐ CẦM', 'Cung nữ của nữ chính'), 'mainhi': ('MAI NHI', 'Cung nữ Tô Thường tại'),
    'atruc': ('A TRÚC', 'Cung nữ thân cận Vương Quý phi'), 'vuongtuong': ('VƯƠNG ĐẠI TƯỚNG QUÂN', 'Vương Chiêu Liệt · anh trai Quý phi'),
    'nhiaca': ('NHỊ A CA', 'Con trai Dao tần'),
}

C = []
def canh(id, ten, nguon, *loi, khuc=None):
    C.append({'id': id, 'ten': ten, 'nguon': nguon, 'loi': [list(x) for x in loi], 'khuc': khuc})

HOOK_HOI = 'Lưu tần! Cây trâm trên đầu ngươi ở đâu ra?'
HOOK_NGANG = 'Đứng cạnh nhau thế này… trông cũng *ngang *hàng lắm.'
# ======================= HOOK (~14 giây) =======================
canh('S1', 'Hook', 'hook_sn',
     ['tqp', HOOK_HOI, 'quat', {'z': 1.1, 'nhin': 'tqp', 'k': [('👑 HAI CÂY TRÂM GIỐNG HỆT', V, 'cây')], 'sfx': [('sfx_dap', 'lưu')]}],
     ['vqp', HOOK_NGANG, 'mia', {'d': {'vqp': P(tt='phat-tay', bc='cuoi')}, 'z': 1.08, 'nhin': 'vqp', 'k': [('😏 NGANG HÀNG?', H, 'ngang')]}],
     ['dan', 'Một cây trâm của Hoàng hậu… vừa biến Lưu tần thành cái gai trong mắt Dực Khôn.', 'kegap',
      {'d': {'luu': P(tt='quy', bc='so')}, 'z': 1.12, 'nhin': 'luu', 'k': [('❓ AI SẼ TRẢ GIÁ?', V, 'cái')], 'nghi': 0.3}],
     khuc='hook')
# ======================= TẬP TRƯỚC (sepia) =======================
canh('S2', 'Tập trước', 'tr_hp',
     ['dan', 'Tập trước. Triệu Quý phi lục soát Hàm Phúc giữa đêm, bắt Lục Tiểu Vân và Tô Mặc Hàm quỳ trên tuyết. Hoàng thượng tới, Tiểu Vân mới biết Cửu vương gia chính là Hoàng thượng.', 'kephim',
      {'k': [('❄️ QUỲ TRÊN TUYẾT', D, 'quỳ'), ('😲 CỬU VƯƠNG GIA = HOÀNG THƯỢNG', V, 'cửu')]}],
     ['dan', 'Ở Chung Túy, Quách Thường tại tát cung nữ của Lưu tần. Người hiền nhất cung… chỉ biết ngồi khóc.', 'kephim',
      {'n': 'tr_ct', 'z': 1.1, 'nhin': 'luu', 'k': [('✋ TÁT XUÂN ĐÀO', D, 'tát')]}],
     khuc='truoc')
canh('S3', 'Tên tập', 'BANDO',
     ['dan', 'Phượng Khuyết Ký. Tập bốn: Cây trâm phượng.', 'kephim', {'nghi': 1.7}],
     khuc='tuade')
# ======================= GIỚI THIỆU NHÂN VẬT MỚI =======================
GT = 1.22
canh('S4', 'Nhân vật mới', 'gt_atruc',
     ['dan', 'Trong tập này. A Trúc, cung nữ thân cận nhất của Vương Quý phi.', 'kephim', {'z': GT, 'nhin': 'atruc', 'tag': ['atruc']}],
     ['dan', 'Và Vương Đại tướng quân, anh trai Quý phi, đang trấn giữ biên ải phương Bắc.', 'kephim', {'n': 'gt_vt', 'z': GT, 'nhin': 'vuongtuong', 'tag': ['vuongtuong'], 'nghi': 0.4}],
     khuc='gioithieu')

# ======================= CHƯƠNG 1 · CÂY TRÂM =======================
canh('S5', 'Vĩnh Thọ', 'vt',
     ['dan', 'Chương một. Cây trâm.', 'kephim', {'z': 1.0, 'chuong': (1, 'CÂY TRÂM', 'Giờ Mùi mùng 10 · Vĩnh Thọ cung'), 'nghi': 0.4}],
     ['dan', 'Giờ Mùi, Vĩnh Thọ cung. Chuyện ở Chung Túy, chưa tới trưa đã bay tới tai Vương Quý phi.', 'ke', {'tag': ['vqp', 'atruc']}],
     ['atruc', 'Nương nương, Quách Thường tại tát cung nữ của Lưu tần ngay trước cửa. Lưu tần không nói được câu nào.', 'thi',
      {'d': {'atruc': P('phai-1', 'thi-tham', 'binh', -1)}, 'k': [('👂 TIN TỪ CHUNG TÚY', X, 'tát')]}],
     ['vqp', 'Một Thường tại dám tát người của chủ vị. Chung Túy… đúng là hết quy củ rồi.', 'lanh', {'d': {'vqp': P(tt='ngoi', bc='khinh', cam='bo')}}],
     ['vqp', 'A Trúc, mở hộp. Lấy cây trâm phượng Hoàng hậu ban đầu xuân.', 'lanh',
      {'d': {'atruc': P('giua-4', 'dang-vat', 'binh', -1, cam='hop')}, 'sfx': [('sfx_sparkle', 'trâm')], 'k': [('👑 TRÂM PHƯỢNG HOÀNG HẬU BAN', V, 'trâm')]}],
     ['atruc', 'Nương nương, đó là trâm Hoàng hậu ban riêng cho hai vị Quý phi. Đem tặng người khác, e là…', 'so', {'d': {'atruc': P(tt='cui-dau', bc='so')}}],
     ['vqp', 'Sắp tới sinh thần Nhị a ca. Đem sang Chung Túy. Nói với Lưu tần, hôm ấy… *phải *cài.', 'lanh',
      {'d': {'vqp': P(tt='phat-tay', bc='hiem')}, 'z': 1.1, 'nhin': 'vqp', 'k': [('⚠️ BẮT PHẢI CÀI', D, 'phải')]}],
     ['dan', 'Một cây trâm. Vương Quý phi không giải thích thêm nửa lời.', 'kephim', {'d': {'atruc': P('ngoai-phai', 'dung', 'binh', -1, cam='hop')}, 'z': 1.12, 'nhin': 'vqp', 'nghi': 0.3}])
canh('S6', 'Chung Túy', 'ct',
     ['dan', 'Giờ Thân, Chung Túy cung. A Trúc mang hộp gấm tới.', 'ke',
      {'d': {'atruc': P('giua-4', 'cui-lay', 'binh', -1, cam='hop')}, 'sfx': [('sfx_buoc', 0)], 'tag': ['luu', 'xuandao']}],
     ['atruc', 'Vương Quý phi ban cho Lưu tần nương nương. Sinh thần Nhị a ca, xin nương nương cài cây trâm này mà tới dự.', 'lanh',
      {'d': {'atruc': P(tt='dang-vat', bc='binh')}, 'k': [('🎁 QUÀ CỦA VĨNH THỌ', T, 'vương')]}],
     ['luu', 'Trâm phượng… Cô cô, bổn cung chỉ là tần. Cài thứ này, e là không hợp phép.', 'so', {'d': {'luu': P('giua-2', 'dung', 'so')}}],
     ['atruc', 'Quý phi dặn: người của Chung Túy phải có thể diện. Nương nương đừng để Quý phi nhắc lần thứ hai.', 'lanh',
      {'d': {'atruc': P(tt='dung', bc='lanh')}, 'z': 1.08, 'nhin': 'atruc', 'k': [('😶 KHÔNG ĐƯỢC TỪ CHỐI', D, 'đừng')]}],
     ['xuandao', 'Nương nương, không nhận là trái ý Vĩnh Thọ. Mà nhận rồi… nô tỳ lại sợ Dực Khôn.', 'thi', {'d': {'xuandao': P('trai-1', 'thi-tham', 'so'), 'atruc': P('ngoai-phai', 'dung', 'binh', -1, cam='bo')}}],
     ['dan', 'Lưu tần cầm cây trâm rất lâu. Nàng nhận… vì không dám không nhận.', 'kephim',
      {'d': {'luu': P(tt='dung', bc='buon', cam='tram')}, 'z': 1.14, 'nhin': 'luu', 'nghi': 0.3}])
canh('S7', 'Gói thuốc', 'duong',
     ['dan', 'Chạng vạng. Tô Mặc Hàm vẫn còn ho, tự mình sang Thái y viện lấy thuốc.', 'ke', {'tag': ['ham', 'mainhi']}],
     ['dan', 'Giữa đường… nàng gặp kiệu Dực Khôn.', 'kegap',
      {'d': {'tqp': P('giua-4', 'khoanh-tay', 'khinh', -1), 'badu': P('phai-2', 'dung', 'gian', -1), 'manhi': P('phai-1', 'dung', 'binh', -1)}, 'sfx': [('sfx_buoc', 0)], 'tag': ['tqp']}],
     ['ham', 'Tần thiếp thỉnh an Triệu Quý phi nương nương.', 'so', {'d': {'ham': P(tt='cui-lay', bc='so'), 'mainhi': P(tt='cui-dau', bc='so')}}],
     ['tqp', 'Ồ, người được ban áo lông cáo đây mà. Quỳ có một đêm, giờ đi đâu cũng phải mang thuốc theo à?', 'mia',
      {'d': {'tqp': P(tt='che-mieng', bc='hiem')}, 'z': 1.08, 'nhin': 'tqp', 'k': [('🧥 VẪN NHỚ CHUYỆN ÁO LÔNG', H, 'áo')]}],
     ['ham', 'Tần thiếp nhiễm lạnh, nên đi lấy thuốc.', 'so', {'d': {'ham': P(tt='cui-dau', bc='met')}}],
     ['tqp', 'Ăn cắp than mà còn được ban áo. Số ngươi tốt thật.', 'mia', {'d': {'tqp': P('giua-4', 'chong-nanh', 'khinh', -1)}}],
     ['dan', 'Triệu Quý phi đi ngang, hích mạnh vào vai. Tô Mặc Hàm ngã xuống tuyết, gói thuốc rơi tung tóe.', 'kegap',
      {'d': {'tqp': P('giua-3', 'dung', 'gian', -1), 'ham': P('giua-2', 'ngoi-bet', 'dau', cam='bo'), 'mainhi': P('trai-1', 'dung', 'so')},
       'sfx': [('sfx_hut', 'hích'), ('sfx_dap', 'ngã')], 'k': [('💥 HÍCH VAI LÀM NGÃ', D, 'hích')]}],
     ['mainhi', 'Chủ tử! Chủ tử có sao không?', 'khocgap', {'d': {'mainhi': P('giua-1', 'quy-om', 'khoc')}}],
     ['tqp', 'Đường trơn, đi cho cẩn thận. Lần sau… không có ai tới cứu đâu.', 'lanh',
      {'d': {'tqp': P('ngoai-trai', 'dung', 'khinh'), 'badu': P('ngoai-trai', 'dung', 'gian'), 'manhi': P('ngoai-trai', 'dung', 'binh')}, 'z': 1.06, 'nhin': 'tqp'}],
     ['dan', 'Tô Mặc Hàm cúi nhặt từng gói thuốc. Nàng không khóc… chỉ ho.', 'kephim',
      {'d': {'ham': P(tt='quy', bc='met', cam='goi-thuoc')}, 'z': 1.14, 'nhin': 'ham', 'k': [('😷 KHÔNG KHÓC, CHỈ HO', T, 'ho')], 'nghi': 0.3}])
canh('S8', 'Bên hồ', 'ho',
     ['dan', 'Sáng hôm sau, Ngự Hoa Viên. Lục Tiểu Vân dìu Tô Mặc Hàm đi dạo.', 'ke', {'tag': ['van']}],
     ['van', 'Tỷ còn nhớ không? Ở nhà, cứ tuyết đầu mùa là mẹ muội nấu chè gừng, cả xóm kéo sang uống.', 'ngot', {'d': {'van': P(tt='dua-tay', bc='cuoi')}, 'k': [('🏡 NHỚ NHÀ', X, 'nhà')]}],
     ['ham', 'Nhớ chứ. Nhà tỷ có cây mai trước ngõ. Giờ này chắc… sắp nở rồi.', 'buon', {'d': {'ham': P(tt='nhin-troi', bc='buon')}}],
     ['van', 'Vào cung rồi, đến tuyết cũng lạnh hơn ở nhà.', 'buon', {'d': {'van': P(tt='dung', bc='buon')}}],
     ['dan', 'Cuối lối đi, Lưu tần đứng một mình bên hồ, mắt vẫn còn đỏ.', 'ke', {'d': {'luu': P('giua-5', 'nhin-troi', 'buon', -1)}, 'z': 1.08, 'nhin': 'luu'}],
     ['van', 'Tần thiếp thỉnh an Lưu tần nương nương.', 'ngot', {'d': {'van': P(tt='cui-lay', bc='binh'), 'ham': P(tt='cui-lay', bc='met')}}],
     ['luu', 'Hai muội muội đứng lên đi. Đêm hôm ấy, bổn cung có nghe tiếng khóc từ Hàm Phúc.', 'buon', {'d': {'luu': P(tt='dua-tay', bc='buon'), 'van': P(tt='dung'), 'ham': P(tt='dung')}}],
     ['ham', 'Nương nương cũng… vừa có chuyện không vui.', 'buon', {'d': {'ham': P(tt='dung', bc='thuong')}}],
     ['luu', 'Ở cung này, người hiền thì bị tát, người tốt thì bị quỳ. Hóa ra… chúng ta giống nhau.', 'buon',
      {'d': {'luu': P('giua-4', 'dung', 'buon', -1)}, 'z': 1.08, 'nhin': 'luu', 'k': [('💔 CÙNG CẢNH NGỘ', T, 'giống')]}],
     ['van', 'Vậy sau này, ba người giống nhau đứng cạnh nhau, có được không nương nương?', 'ngot', {'d': {'van': P(tt='chap-tay', bc='cuoi')}, 'k': [('🤝 ĐỨNG CẠNH NHAU', X, 'đứng')]}],
     ['dan', 'Lưu tần nhìn hai tân nhân rất lâu. Rồi lần đầu tiên sau nhiều ngày… nàng mỉm cười.', 'kephim',
      {'d': {'luu': P(tt='dung', bc='cuoi')}, 'z': 1.14, 'nhin': 'luu', 'nghi': 0.4}])

# ======================= CHƯƠNG 2 · CHIẾN CÔNG =======================
canh('S9', 'Dưỡng Tâm', 'dt',
     ['dan', 'Chương hai. Chiến công.', 'kephim', {'z': 1.0, 'chuong': (2, 'CHIẾN CÔNG', 'Mùng 12 · Dưỡng Tâm điện'), 'nghi': 0.4}],
     ['dan', 'Mùng mười hai, Dưỡng Tâm điện. Tin thắng trận từ biên ải phương Bắc đưa về.', 'kegap', {'sfx': [('sfx_trong', 0)], 'tag': ['ht', 'phung']}],
     ['phung', 'Bẩm Hoàng thượng! Vương Đại tướng quân đại phá Bắc Nhung, chém ba nghìn quân địch, giữ vững biên ải!', 'gap',
      {'d': {'phung': P('giua-4', 'dang-vat', 'vui', -1, cam='thu'), 'ht': P(cam='bo')}, 'k': [('⚔️ ĐẠI PHÁ BẮC NHUNG', V, 'đại')]}],
     ['ht', 'Lại thắng. Năm nay… là trận thứ ba rồi.', 'lanh', {'d': {'ht': P(tt='doc-thu', bc='nghi', cam='thu'), 'phung': P('phai-1', 'cui-dau', 'binh', -1, cam='bo')}, 'z': 1.08, 'nhin': 'ht'}],
     ['phung', 'Triều thần đều nói, công lao nhà họ Vương lớn nhất triều. Trong ngoài ai cũng kính nể.', 'so', {'d': {'phung': P(tt='chap-tay', bc='binh')}, 'k': [('🏯 HỌ VƯƠNG LÊN ĐỈNH', H, 'công')]}],
     ['ht', 'Công lớn thì phải thưởng. Thưởng tới mức… không còn gì để thưởng nữa.', 'lanh',
      {'d': {'ht': P(tt='ngoi', bc='lanh', cam='bo')}, 'z': 1.12, 'nhin': 'ht', 'k': [('🤔 THƯỞNG HAY…?', T, 'không')]}],
     ['dan', 'Hoàng thượng gấp tấu chương lại. Không ai đoán được ngài đang nghĩ gì.', 'kephim', {'z': 1.14, 'nhin': 'ht', 'nghi': 0.3}])
canh('S10', 'Thỉnh an', 'kn',
     ['dan', 'Tin thắng trận lan khắp hậu cung. Sáng hôm sau, Khôn Ninh cung.', 'ke', {'tag': ['hh', 'ma', 'dao', 'lan']}],
     ['dan', 'Lần này Vương Quý phi tới sớm. Các phi tần đứng cả dậy… nhún người chào nàng trước.', 'ke',
      {'d': {'vqp': P('giua-3', 'dung', 'cuoi', -1), 'tqp': P(tt='dung', bc='gian'), 'lan': P(tt='cui-lay', bc='binh'), 'ma': P(tt='cui-lay', bc='cuoi'), 'dao': P(tt='cui-lay', bc='cuoi')},
       'sfx': [('sfx_buoc', 0)], 'tag': ['vqp'], 'k': [('🙇 AI CŨNG CHÀO TRƯỚC', H, 'nhún')]}],
     ['ma', 'Chúc mừng Quý phi nương nương. Vương Đại tướng quân lại lập công lớn.', 'ngot', {'d': {'ma': P(tt='cui-lay', bc='cuoi')}}],
     ['dao', 'Cả triều đều nói, giang sơn này nửa phần nhờ nhà họ Vương giữ.', 'ngot', {'d': {'dao': P(tt='dung', bc='cuoi')}}],
     ['vqp', 'Huynh trưởng chỉ làm phận sự bề tôi thôi. Hoàng hậu thấy sao?', 'ngot',
      {'d': {'vqp': P('phai-1', 'ngoi', 'cuoi', -1, cam='quat'), 'tqp': P(tt='ngoi'), 'lan': P(tt='ngoi'), 'ma': P(tt='ngoi'), 'dao': P(tt='ngoi')}}],
     ['hh', 'Đại tướng quân trung thành, là phúc của triều đình.', 'lanh', {'d': {'hh': P(tt='ngoi', bc='lanh')}}],
     ['vqp', 'Mấy hôm nay thần thiếp đọc sử. Đời Hán, Trần Hoàng hậu không có con, bị phế vào Trường Môn cung.', 'mia',
      {'d': {'vqp': P(tt='phat-tay', bc='cuoi')}, 'z': 1.08, 'nhin': 'vqp', 'k': [('📜 TRẦN HẬU KHÔNG CON → BỊ PHẾ', D, 'phế')]}],
     ['vqp', 'Còn Vệ Tử Phu, có em trai lập công ngoài biên ải… thì được lập làm Hoàng hậu.', 'mia', {'k': [('⚔️ EM TRAI LẬP CÔNG → LẬP HẬU', V, 'lập')]}],
     ['vqp', 'Sử sách chép rõ cả. Ngôi Trung cung xưa nay… đâu phải *ai *ngồi *mãi.', 'mia',
      {'d': {'vqp': P(tt='ngoi', bc='hiem')}, 'z': 1.12, 'nhin': 'vqp', 'k': [('😱 PHẠM THƯỢNG', D, 'ngôi')]}],
     ['dan', 'Chén trà trong tay Hoàng hậu khựng lại. Cả điện… không một ai dám ho.', 'kegap',
      {'d': {'hh': P(tt='ngoi', bc='gian', cam='tra'), 'tqp': P(bc='kinh'), 'ma': P(tt='cui-dau', bc='so'), 'lan': P(bc='kinh'), 'dao': P(tt='cui-dau', bc='so')},
       'z': 1.12, 'nhin': 'hh', 'sfx': [('sfx_chen', 'chén')], 'k': [('🤐 CẢ ĐIỆN IM BẶT', T, 'không')]}],
     ['hh', 'Hôm nay bổn cung mệt. Các ngươi lui cả đi.', 'lanh', {'d': {'hh': P(tt='phat-tay', bc='met', cam='bo')}}],
     ['dan', 'Lần đầu tiên, Vương Quý phi đứng dậy rời điện… trước cả Hoàng hậu.', 'kephim',
      {'d': {'vqp': P('ngoai-phai', 'dung', 'cuoi', -1, cam='quat'), 'hh': P(tt='ngoi', bc='gian')}, 'z': 1.12, 'nhin': 'hh', 'k': [('👑 RỜI ĐIỆN TRƯỚC HOÀNG HẬU', H, 'rời')], 'nghi': 0.4}])

# ======================= CHƯƠNG 3 · SINH THẦN =======================
canh('S11', 'Sinh thần', 'tt',
     ['dan', 'Chương ba. Sinh thần.', 'kephim', {'z': 1.0, 'chuong': (3, 'SINH THẦN', 'Rằm tháng Mười · Trữ Tú cung'), 'nghi': 0.4}],
     ['dan', 'Rằm tháng Mười, Trữ Tú cung. Sinh thần Nhị a ca, các chủ vị đều tề tựu.', 'ke', {'sfx': [('sfx_trong', 0)], 'tag': ['nhiaca', 'dao']}],
     ['dao', 'Đa tạ Hoàng hậu và các tỷ tỷ đã tới. Nhị a ca, mau dập đầu tạ ơn.', 'ngot', {'d': {'dao': P(tt='cui-lay', bc='cuoi'), 'nhiaca': P(tt='khau-dau', bc='cuoi')}, 'k': [('🎂 SINH THẦN NHỊ A CA', V, 'nhị')]}],
     ['dan', 'Rồi Lưu tần bước vào. Trên tóc nàng, một cây trâm phượng vàng… rực rỡ hơn cả chủ tiệc.', 'kegap',
      {'d': {'luu': P('giua-2', 'dung', 'so', tram=TP), 'nhiaca': P('ngoai-trai', 'dung', 'binh'), 'dao': P(tt='dung', bc='kinh')}, 'z': 1.12, 'nhin': 'luu',
       'sfx': [('sfx_sparkle', 'trâm')], 'k': [('✨ TRÂM PHƯỢNG RỰC RỠ', V, 'trâm')]}],
     ['hh', 'Cây trâm đó… Thẩm Lệ, có phải là…', 'thi', {'d': {'hh': P(tt='ngoi', bc='kinh')}, 'z': 1.08, 'nhin': 'hh', 'k': [('😨 HOÀNG HẬU GIẬT MÌNH', D, 'cây')]}],
     ['thamle', 'Bẩm nương nương, là trâm phượng nương nương ban cho hai vị Quý phi đầu xuân.', 'thi', {'d': {'thamle': P(tt='thi-tham', bc='so')}}],
     ['dan', 'Đúng lúc ấy, Triệu Quý phi bước vào. Trên tóc nàng… cũng là cây trâm phượng ấy.', 'kegap',
      {'d': {'tqp': P('giua-4', 'dung', 'khinh', -1, tram=TP)}, 'sfx': [('sfx_buoc', 0), ('sfx_ding', 'cũng')], 'tag': ['tqp']}],
     ['dan', 'Hai cây trâm giống hệt nhau. Một trên đầu Quý phi… một trên đầu một tần nhỏ.', 'kephim',
      {'d': {'tqp': P(tt='dung', bc='kinh')}, 'z': 1.16, 'nhin': 'luu', 'k': [('👑 = 👑 ?', H, 'hai')]}],
     ['vqp', 'Ồ. Hôm nay Dực Khôn với Chung Túy hẹn nhau cài chung một kiểu trâm à?', 'mia', {'d': {'vqp': P(tt='che-mieng', bc='cuoi')}, 'z': 1.08, 'nhin': 'vqp'}],
     ['vqp', HOOK_NGANG, 'mia', {'d': {'vqp': P(tt='phat-tay', bc='cuoi')}, 'k': [('😏 NGANG HÀNG?', H, 'ngang')]}],
     ['tqp', HOOK_HOI, 'quat', {'d': {'tqp': P(tt='chi-tay', bc='gian')}, 'z': 1.1, 'nhin': 'tqp', 'sfx': [('sfx_dap', 'lưu')]}],
     ['luu', 'Bẩm… bẩm nương nương, là Vương Quý phi ban cho tần thiếp…', 'so', {'d': {'luu': P(tt='quy', bc='so')}, 'k': [('😰 LƯU TẦN SỢ HÃI', T, 'bẩm')]}],
     ['vqp', 'Bổn cung thương Lưu tần hiền lành, bị người ta bắt nạt. Có gì sai sao, Triệu Quý phi?', 'ngot', {'d': {'vqp': P(tt='ngoi', bc='cuoi', cam='quat')}, 'z': 1.08, 'nhin': 'vqp'}],
     ['dan', 'Triệu Quý phi không nói thêm. Nàng chỉ nhìn Lưu tần… như nhìn một kẻ thù.', 'kegap',
      {'d': {'tqp': P(tt='khoanh-tay', bc='dien')}, 'z': 1.12, 'nhin': 'tqp', 'k': [('😠 LƯỜM', D, 'nhìn')]}],
     ['dan', 'Tiệc sinh thần tan sớm. Từ hôm ấy, Dực Khôn có thêm một người để ghét.', 'kephim',
      {'d': {'tqp': P('ngoai-phai', 'dung', 'gian', -1, tram=TP), 'hh': P(tt='ngoi', bc='lanh')}, 'z': 1.1, 'nhin': 'luu', 'k': [('🎯 DỰC KHÔN GHI THÙ LƯU TẦN', D, 'ghét')], 'nghi': 0.4}])
canh('S12', 'Đêm rằm', 'vt_dem',
     ['dan', 'Đêm ấy, ai cũng nghĩ Hoàng thượng sẽ tới Vĩnh Thọ, mừng công cho nhà họ Vương.', 'ke', {'z': 1.06, 'nhin': 'vqp'}],
     ['dan', 'Vĩnh Thọ cung đã thắp đèn. Vương Quý phi ngồi chờ.', 'ke', {'z': 1.12, 'nhin': 'vqp', 'k': [('🕯️ THẮP ĐÈN CHỜ', V, 'chờ')]}],
     ['phung', 'Bẩm Hoàng thượng, đêm nay… Hoàng thượng lật thẻ nào ạ?', 'so', {'n': 'dt_dem'}],
     ['ht', 'Diên Hy cung. Lục Thường tại.', 'ngot', {'d': {'ht': P(tt='ngoi', bc='cuoi', cam='bo')}, 'z': 1.1, 'nhin': 'ht', 'k': [('💗 LẬT THẺ LỤC THƯỜNG TẠI', H, 'lục')]}],
     ['phung', 'Lục Thường tại… thị tẩm!', 'xuong', {'n': 'dh_dem', 'sfx': [('sfx_chieng', 0)], 'z': 1.06, 'nhin': 'phung', 'tag': ['tocam']}],
     ['atruc', 'Nương nương… kiệu đón người đã sang Diên Hy rồi.', 'thi', {'n': 'vt_dem', 'd': {'atruc': P('giua-5', 'cui-dau', 'so', -1)}}],
     ['vqp', 'Tắt hết đèn đi.', 'lanh', {'d': {'vqp': P(tt='ngoi', bc='lanh')}, 'z': 1.14, 'nhin': 'vqp'}],
     ['dan', 'Ngọn đèn cuối cùng ở Vĩnh Thọ tắt… đúng lúc đèn Diên Hy vừa sáng.', 'kephim', {'z': 1.16, 'nhin': 'vqp', 'k': [('🌑 VĨNH THỌ TẮT ĐÈN', T, 'tắt')], 'nghi': 0.5}])
canh('S13', 'Quý nhân', 'dh_sang',
     ['dan', 'Sáng hôm sau, chỉ dụ truyền khắp lục cung.', 'kegap', {'sfx': [('sfx_chieng', 0)]}],
     ['phung', 'Lục Thường tại Diên Hy cung, đoan trang hiền thục, tấn phong làm Quý nhân!', 'xuong',
      {'z': 1.08, 'nhin': 'van', 'k': [('⬆️ THƯỜNG TẠI → QUÝ NHÂN', V, 'quý')], 'sfx': [('sfx_sparkle', 'quý')]}],
     ['ham', 'Tiểu Vân… muội làm được rồi.', 'khoc', {'d': {'ham': P('giua-3', 'quy-om', 'vui', -1), 'van': P(tt='quy', bc='xauho'), 'phung': P('ngoai-phai', 'dung', 'binh', -1, cam='bo')}}],
     ['dao', 'Một đêm mà từ Thường tại lên Quý nhân. Vĩnh Thọ… chắc không vui đâu.', 'mia', {'n': 'tt_sang', 'z': 1.08, 'nhin': 'dao', 'k': [('🐍 DAO TẦN CHÂM NGÒI', T, 'vĩnh')]}],
     ['vqp', 'Lục Quý nhân… cái tên này, bổn cung nhớ rồi.', 'lanh', {'n': 'vt_sang', 'd': {'vqp': P(tt='ngoi', bc='hiem', cam='bo')}, 'z': 1.14, 'nhin': 'vqp'}],
     ['dan', 'Một cây trâm khiến Dực Khôn ghét Lưu tần. Một đêm thị tẩm… khiến Lục Tiểu Vân thành cái gai trong mắt Vĩnh Thọ.', 'kephim',
      {'z': 1.18, 'nhin': 'vqp', 'k': [('🌵 CÁI GAI TRONG MẮT', D, 'cái')], 'nghi': 0.6}],
     khuc='ket')

# ================= giọng =================
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'giong.py')).read())   # BO_GIONG (bộ Nam, như Tập 3) + vai mới

# ================= cảm xúc · giọng v2 =================
# Góp ý sau Tập 1: "giọng quá yếu, lúc cao trào phải nhanh và gấp gáp hơn, lúc bình thường theo tâm trạng, nhớ là con người".
# Tập 1 đo được: câu quát chỉ to hơn câu thường 2,5 dB và nhanh ngang người kể (3,6 vs 3,45 chữ/s) -> cao trào bị san phẳng.
# Bốn tầng: CAO TRÀO (het, khocgap) · GẤP (gap, kegap, lanhgap) · BÌNH (ke, lanh, ngot…) · TRẦM (thi, sau, buon, so).
CAM_XUC = json.load(open('../phuong-khuyet-ky-tap-3/kichban.json'))['cam_xuc']
for k, v in CAM_XUC.items(): v['vang'] = round(v['vang'] * 0.7, 3)       # bớt vang: chữ rõ hơn
CAM_XUC['thi']['lufs'] = -17.5; CAM_XUC['quat']['lufs'] = -13.5
CAM_XUC.update({
    'het':     {'mo': 'CAO TRÀO: hét, gấp, to, có lực', 'tempo': 1.25, 'pitch': 2.0, 'gian': 0.8, 'vang': 0.07, 'lufs': -12.5, 'gat': 1, 'hot': 1, 'nhiet': 1.0},
    'khocgap': {'mo': 'CAO TRÀO: kêu thất thanh, run', 'tempo': 1.15, 'pitch': 1.5, 'gian': 0.85, 'vang': 0.07, 'lufs': -13.5, 'gat': 1, 'run': 1, 'nhiet': 1.0},
    'gap':     {'mo': 'GẤP: nói nhanh, dồn, căng', 'tempo': 1.2, 'pitch': 1.0, 'gian': 0.9, 'vang': 0.06, 'lufs': -14, 'gat': 1, 'nhiet': 0.95},
    'kegap':   {'mo': 'GẤP: người kể dồn nhịp ở đoạn căng', 'tempo': 1.12, 'pitch': 0, 'gian': 1.0, 'vang': 0.05, 'lufs': -15, 'gat': 1},
    'lanhgap': {'mo': 'GẤP (Quý phi): lạnh mà sắc, dứt khoát', 'tempo': 1.08, 'pitch': 0.5, 'gian': 1.15, 'vang': 0.07, 'lufs': -14, 'gat': 1, 'hot': 1},
    'buon':    {'mo': 'TRẦM: buồn, chậm, nhỏ', 'tempo': 0.9, 'pitch': -0.5, 'gian': 1.5, 'vang': 0.06, 'lufs': -17.5},
})
GAP = {'het', 'khocgap', 'gap', 'kegap', 'lanhgap'}   # câu thuộc tầng này nói chen ngay sau câu trước (khoảng nghỉ 0,06 s thay vì 0,24 s)

# ================= xuất =================
am = lambda s: len(re.sub(r'[*…]', ' ', s).split())

def gop(a, b):
    """gộp trạng thái một phần b vào a (giữ các khóa cũ)"""
    o = dict(a or {}); o.update(b); return o

def main():
    STATE = {k: copy.deepcopy(v[3]) for k, v in SAN.items()}
    kb = {'ten': 'Phượng Khuyết Ký · Tập 4 · Cây trâm phượng', 'canh': [], 'bo_giong': BO_GIONG,
          'cam_xuc': CAM_XUC}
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
                shot = {'id': sid, 'nguon': 'BANDO' if san == 'BANDO' else sid, 'loi': [], 'cung': bool(o.get('cung')), 'khuc': c['khuc'], '_san': san, 'amb': AMB.get(san)}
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
            if cx in GAP and li > 0 and chuoi: chuoi[-1]['nghi'] = round((chuoi[-1]['nghi'] or 0) - 0.18, 2)   # chen lời: cãi nhau không chờ nhau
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
