# Tập 3 "Đêm tại Tử Cấm Thành" (Phòng biên kịch, cụm 1). Claude viết toàn bộ thoại theo góp ý của người dùng.
# Mỗi cảnh tự khai sân khấu (SAN) và cách diễn từng câu ('d' = đổi vị trí/tư thế/biểu cảm lúc câu bắt đầu).
# Chạy: python3 tap02.py -> kichban.json (lồng tiếng) + src/canh.json (Remotion)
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

# ======================= SÂN KHẤU (Tập 3 "Đêm tại Tử Cấm Thành": viết theo góp ý "Sửa lại toàn bộ" trong Phòng biên kịch, 22/12/2026) =======================
TUYET = 'tuyet'
SAN = {
 # hook — sân Hàm Phúc canh ba: lục ra than, "đánh chết cho ta"
 'hook_hp': ('Hàm Phúc cung · canh ba', NEN('tam', 'ham-phuc', 'dem'), [{'loai': 'chau-than', 'vt': 'giua-3'}, {'loai': 'den', 'vt': 'phai-2'}],
   {'tqp': P('giua-5', 'chi-tay', 'dien', -1), 'badu': P('giua-4', 'dung', 'gian', -1), 'ham': P('giua-2', 'quy-xin', 'khoc'), 'mainhi': P('giua-1', 'quy', 'so')}),
 # tập trước (sepia)
 'tr_vt': ('Vĩnh Thọ cung · giờ Dần mùng 9', NEN('tam', 'vinh-tho', 'dem'), [{'loai': 'den', 'vt': 'phai-2'}],
   {'vqp': P('giua-2', 'phat-tay', 'khinh', cam='guong'), 'atruc': P('giua-3', 'thi-tham', 'cuoi', -1)}),
 'tr_nhv': ('Ngự Hoa Viên · giờ Tỵ mùng 9', NEN('vuon', 'ngu-hoa-vien', 'trua', TUYET), [],
   {'tqp': P('giua-5', 'chi-tay', 'dien', -1), 'badu': P('giua-4', 'tat', 'gian', -1, cam='roi'), 'ma': P('giua-3', 'gao-khoc', 'dau', -1), 'luu': P('giua-1', 'cui-dau', 'so')}),
 'tr_tnh': ('Đông trường nhai · tối mùng 9', NEN('truongnhai', 'dong-truong-nhai', 'dem', TUYET), [],
   {'tocam': P('giua-1', 'dung', 'binh', cam='den-long'), 'van': P('giua-2', 'cui-lay', 'cuoi'), 'ht': P('giua-4', 'dung', 'cuoi', -1), 'phung': P('phai-2', 'cui-dau', 'kinh', -1, cam='den-long')}),
 # giới thiệu nhân vật mới
 'gt_dao': ('Trữ Tú cung', NEN('dien', 'tru-tu'), [], {'dao': P('chu-toa', 'ngoi', 'cuoi', cam='quat'), 'bichha': P('giua-4', 'cui-dau', 'binh', -1)}),
 'gt_nguyet': ('Chung Túy cung', NEN('dien', 'chung-tuy'), [], {'luu': P('chu-toa', 'ngoi', 'binh'), 'nguyet': P('giua-3', 'khoanh-tay', 'khinh', -1)}),
 # chương 1 — giỏ than
 'dk': ('Dực Khôn cung · canh hai', NEN('dien', 'duc-khon', 'dem'), [{'loai': 'den', 'vt': 'trai-2'}],
   {'tqp': P('chu-toa', 'ngoi', 'binh'), 'manhi': P('canh-toa', 'dung', 'binh', -1), 'dao': P('ngoai-phai', 'dung', 'cuoi', -1), 'bichha': P('ngoai-phai', 'dung', 'binh', -1, cam='den-long'),
    'badu': P('ngoai-trai', 'dung', 'binh')}),
 'hp_dem': ('Hàm Phúc cung · canh ba', NEN('tam', 'ham-phuc', 'dem'), [{'loai': 'chau-than', 'vt': 'giua-3'}, {'loai': 'den', 'vt': 'phai-2'}],
   {'ham': P('giua-2', 'nam', 'met'), 'mainhi': P('giua-1', 'dung', 'met'), 'tqp': P('ngoai-phai', 'dung', 'gian', -1), 'badu': P('ngoai-phai', 'dung', 'gian', -1),
    'van': P('ngoai-trai', 'chay', 'so'), 'tocam': P('ngoai-trai', 'chay', 'so')}),
 # chương 2 — quỳ trên tuyết
 'dh_dem': ('Diên Hy cung · canh ba', NEN('dien', 'dien-hy', 'dem'), [{'loai': 'den', 'vt': 'trai-2'}],
   {'lan': P('chu-toa', 'ngoi', 'kinh'), 'thanhdai': P('canh-toa', 'dung', 'so', -1), 'tocam': P('giua-3', 'quy-xin', 'khoc', -1)}),
 'hp_san': ('Sân Hàm Phúc · canh ba', NEN('san', 'ham-phuc', 'dem', TUYET), [{'loai': 'den', 'vt': 'phai-2'}],
   {'van': P('giua-2', 'quy', 'khoc'), 'ham': P('giua-1', 'quy', 'met'), 'tqp': P('giua-5', 'khoanh-tay', 'khinh', -1), 'badu': P('phai-2', 'dung', 'gian', -1),
    'tocam': P('truoc-trai', 'quy', 'so'), 'lan': P('ngoai-trai', 'dung', 'lanh'), 'thanhdai': P('ngoai-trai', 'dung', 'so', cam='den-long'),
    'hh': P('ngoai-phai', 'dung', 'lanh', -1), 'thamle': P('ngoai-phai', 'dung', 'lanh', -1, cam='den-long'),
    'ht': P('ngoai-phai', 'dung', 'lanh', -1), 'phung': P('ngoai-phai', 'dung', 'binh', -1, cam='den-long')}),
 # chương 3 — sáng hôm sau
 'kn': ('Khôn Ninh cung · giờ Thìn mùng 10', NEN('dien', 'khon-ninh', 'sang', TUYET), [],
   {'hh': P('chu-toa', 'ngoi', 'met'), 'thamle': P('canh-toa', 'dung', 'binh', -1), 'tqp': P('trai-1', 'ngoi', 'gian'), 'lan': P('trai-2', 'ngoi', 'binh'),
    'ma': P('phai-2', 'ngoi', 'khinh', -1), 'luu': P('truoc-trai', 'ngoi', 'so'), 'vqp': P('ngoai-phai', 'dung', 'khinh', -1)}),
 'ct': ('Chung Túy cung · giờ Tỵ', NEN('san', 'chung-tuy', 'trua', TUYET), [],
   {'luu': P('ngoai-trai', 'dung', 'met'), 'xuandao': P('ngoai-trai', 'dung', 'binh'), 'nguyet': P('giua-4', 'khoanh-tay', 'khinh', -1)}),
 'ct_tam': ('Chung Túy cung · tẩm điện', NEN('tam', 'chung-tuy', 'trua'), [],
   {'luu': P('giua-2', 'ngoi-khoc', 'khoc'), 'xuandao': P('giua-4', 'quy', 'khoc', -1)}),
}

# tiếng nền theo bối cảnh (CC0 FSD50K: gió 400992, lửa than 164471)
AMB = {'hook_hp': 'amb_gio', 'tr_nhv': 'amb_gio', 'tr_tnh': 'amb_gio', 'hp_dem': 'amb_gio', 'hp_san': 'amb_gio', 'ct': 'amb_gio', 'dk': 'amb_lua', 'dh_dem': 'amb_lua'}

ROLE = {
    'vqp': ('VƯƠNG QUÝ PHI', 'Nhiếp lục cung sự · Vĩnh Thọ cung'), 'van': ('LỤC THƯỜNG TẠI', '⭐ Nữ chính · Lục Tiểu Vân'),
    'ham': ('TÔ THƯỜNG TẠI', 'Tô Mặc Hàm · tỷ muội của nữ chính'), 'lan': ('LAN PHI', 'Chủ vị Diên Hy · nơi nữ chính ở'),
    'hh': ('HOÀNG HẬU', 'Khôn Ninh cung · không có con'), 'thamle': ('THẨM LỆ', 'Cô cô tâm phúc Hoàng hậu'),
    'tqp': ('TRIỆU QUÝ PHI', 'Ngoại tộc · Dực Khôn · mẹ Tam a ca'), 'dao': ('DAO TẦN', 'Thác Bạt thị · Trữ Tú · mẹ Nhị a ca'),
    'ht': ('HOÀNG THƯỢNG', 'Tiêu Thừa Diễn'), 'phung': ('PHÙNG CÔNG CÔNG', 'Tổng quản Dưỡng Tâm điện'),
    'manhi': ('MẪN NHI', 'Cung nữ Triệu Quý phi'), 'badu': ('BA ĐỒ', 'Thái giám Dực Khôn'), 'bichha': ('BÍCH HÀ', 'Cung nữ Dao tần'),
    'luu': ('LƯU TẦN', 'Chủ vị Chung Túy cung'), 'xuandao': ('XUÂN ĐÀO', 'Cung nữ Lưu tần'), 'nguyet': ('QUÁCH THƯỜNG TẠI', 'Chung Túy cung · tân nhân'),
    'ma': ('MÃ QUÝ NHÂN', 'Cảnh Dương cung · mẹ Ngũ a ca'), 'thanhdai': ('THANH ĐẠI', 'Cung nữ thân cận Lan phi'),
    'tocam': ('TỐ CẦM', 'Cung nữ của nữ chính'), 'mainhi': ('MAI NHI', 'Cung nữ Tô Thường tại'), 'atruc': ('A TRÚC', 'Cung nữ Vương Quý phi'),
}

C = []
def canh(id, ten, nguon, *loi, khuc=None):
    C.append({'id': id, 'ten': ten, 'nguon': nguon, 'loi': [list(x) for x in loi], 'khuc': khuc})

HOOK_TAT = 'Không nói thì là ăn cắp. Người đâu! *Đánh *chết cho ta!'
# ======================= HOOK (~16 giây) =======================
canh('S1', 'Hook', 'hook_hp',
     ['tqp', HOOK_TAT, 'het', {'z': 1.12, 'k': [('💀 ĐÁNH CHẾT CHO TA!', D, 'đánh')], 'sfx': [('sfx_dap', 'người')]}],
     ['ham', 'Nương nương tha mạng! Tần thiếp không ăn cắp!', 'khocgap', {'d': {'ham': P(tt='khau-dau', bc='khoc')}, 'sfx': [('sfx_khoc2', 0)]}],
     ['dan', 'Canh ba, giữa trời tuyết. Chỉ vì nửa giỏ than… Hàm Phúc cung sắp có người mất mạng.', 'kegap',
      {'z': 1.1, 'nhin': 'ham', 'k': [('❓ AI SẼ TỚI CỨU NÀNG?', V, 'hàm')], 'nghi': 0.3}],
     khuc='hook')
# ======================= TẬP TRƯỚC (sepia) =======================
canh('S2', 'Tập trước', 'tr_vt',
     ['dan', 'Tập trước. Vương Quý phi gạt tên hai tân nhân Lục, Tô vì không đáng. Ở Ngự Hoa Viên, Triệu Quý phi ban nhất tam mây, Lưu tần bị nhắm tới.', 'kephim',
      {'k': [('💅 KHÔNG ĐÁNG ĐỂ NHÌN', D, 'vương')]}],
     ['dan', 'Lục Tiểu Vân mang hết phần than của mình sang Hàm Phúc. Trên đường về, nàng gặp một người lạ… và gọi người ấy là Cửu vương gia.', 'kephim',
      {'n': 'tr_tnh', 'z': 1.1, 'nhin': 'ht', 'k': [('🤭 NHẬN NHẦM HOÀNG THƯỢNG', T, 'cửu')]}],
     khuc='truoc')
canh('S3', 'Tên tập', 'BANDO',
     ['dan', 'Phượng Khuyết Ký. Tập ba: Đêm tại Tử Cấm Thành.', 'kephim', {'nghi': 1.7}],
     khuc='tuade')
# ======================= GIỚI THIỆU NHÂN VẬT MỚI =======================
GT = 1.22
canh('S4', 'Nhân vật mới', 'gt_dao',
     ['dan', 'Trong tập này. Dao tần, Thác Bạt thị, mẹ của Nhị a ca, cùng phe ngoại tộc với Triệu Quý phi.', 'kephim', {'z': GT, 'nhin': 'dao', 'tag': ['dao']}],
     ['dan', 'Và Quách Thường tại, tân nhân giọng hát hay, ở chung Chung Túy cung với Lưu tần.', 'kephim', {'n': 'gt_nguyet', 'z': GT, 'nhin': 'nguyet', 'tag': ['nguyet'], 'nghi': 0.4}],
     khuc='gioithieu')

# ======================= CHƯƠNG 1 · GIỎ THAN =======================
canh('S5', 'Dực Khôn', 'dk',
     ['dan', 'Chương một. Giỏ than.', 'kephim', {'z': 1.0, 'chuong': (1, 'GIỎ THAN', 'Canh hai đêm mùng 9 · Dực Khôn cung'), 'nghi': 0.4}],
     ['dan', 'Canh hai, Dực Khôn cung. Dao tần đội tuyết tới, Bích Hà cầm đèn theo sau.', 'ke',
      {'d': {'dao': P('giua-3', 'cui-lay', 'cuoi', -1), 'bichha': P('giua-5', 'cui-dau', 'binh', -1, cam='den-long')}, 'sfx': [('sfx_buoc', 0)], 'tag': ['tqp', 'bichha']}],
     ['tqp', 'Khuya thế này còn qua đây, chắc không phải để uống trà với bổn cung.', 'mia', {'d': {'tqp': P(tt='ngoi', bc='khinh'), 'dao': P(tt='dung', bc='cuoi')}}],
     ['dao', 'Tỷ tỷ, Bích Hà vừa nghe cung nữ Hàm Phúc khoe. Tối nay Tô Thường tại bỗng dưng có cả chậu than tốt.', 'ngot',
      {'d': {'dao': P(tt='thi-tham', bc='cuoi')}, 'k': [('🔥 TÔ THƯỜNG TẠI CÓ THAN TỐT', V, 'tô')]}],
     ['tqp', 'Than tốt? Nội Vụ Phủ nói than tốt đã chia hết về các cung lớn. Một Thường tại lấy đâu ra?', 'lanh', {'d': {'tqp': P(tt='dung', bc='nghi')}}],
     ['dao', 'Muội cũng thấy lạ. Sáng nay tỷ tỷ vừa lập uy ở Ngự Hoa Viên… tối đã có người dám ăn cắp ngay dưới mắt tỷ.', 'mia',
      {'d': {'dao': P(tt='che-mieng', bc='hiem')}, 'k': [('🐍 THÊM DẦU VÀO LỬA', H, 'ăn')]}],
     ['tqp', 'Ba Đồ! Gọi người, theo bổn cung sang Hàm Phúc!', 'quat',
      {'d': {'tqp': P('giua-2', 'chi-tay', 'gian'), 'badu': P('trai-1', 'cui-dau', 'gian')}, 'z': 1.08, 'nhin': 'tqp', 'sfx': [('sfx_trong', 0)]}],
     ['dan', 'Dao tần cúi đầu tiễn. Khóe môi nàng… khẽ cong lên.', 'kephim',
      {'d': {'tqp': P('ngoai-trai', 'dung', 'gian'), 'badu': P('ngoai-trai', 'dung', 'gian'), 'dao': P(tt='cui-lay', bc='hiem')},
       'z': 1.15, 'nhin': 'dao', 'k': [('😏 DAO TẦN MỈM CƯỜI', T, 'khóe')], 'nghi': 0.3}])
canh('S6', 'Lục soát', 'hp_dem',
     ['dan', 'Canh ba, Hàm Phúc cung. Tô Mặc Hàm vừa chợp mắt thì cửa bị đạp tung.', 'kegap',
      {'d': {'tqp': P('giua-5', 'khoanh-tay', 'gian', -1), 'badu': P('giua-4', 'dung', 'gian', -1)}, 'sfx': [('sfx_dap', 'đạp')], 'tag': ['ham', 'badu']}],
     ['badu', 'Triệu Quý phi giá đáo! Tất cả ra quỳ!', 'quat', {'d': {'ham': P(tt='quy', bc='so'), 'mainhi': P(tt='quy', bc='so')}, 'tag': ['mainhi']}],
     ['ham', 'Tần thiếp thỉnh an Quý phi nương nương. Đêm khuya thế này…', 'so', {'d': {'ham': P(tt='cui-lay', bc='so')}}],
     ['tqp', 'Có người báo Hàm Phúc ăn cắp than. Lục soát cho ta!', 'lanh',
      {'d': {'tqp': P(tt='chi-tay', bc='gian')}, 'k': [('🔍 LỤC SOÁT HÀM PHÚC', D, 'lục')]}],
     ['dan', 'Rương bị lật, chăn đệm bị quăng ra tuyết. Tô Mặc Hàm gào khóc giữa đêm.', 'kegap',
      {'d': {'badu': P('giua-3', 'nem', 'gian', -1), 'ham': P(tt='gao-khoc', bc='khoc')}, 'sfx': [('sfx_vo', 'rương'), ('sfx_khoc1', 'gào')]}],
     ['ham', 'Nương nương, đó là đồ hồi môn của tần thiếp! Xin đừng đập!', 'khocgap', {'d': {'ham': P(tt='quy-xin', bc='khoc')}}],
     ['badu', 'Bẩm nương nương, tìm được rồi! Nửa giỏ than bạc, giấu dưới gầm giường!', 'gap',
      {'d': {'badu': P('giua-4', 'dang-vat', 'cuoi', -1)}, 'k': [('🧺 NỬA GIỎ THAN BẠC', V, 'nửa')]}],
     ['tqp', 'Than bạc. Đến bổn cung cũng chỉ được chia vừa đủ. Một Thường tại như ngươi… lấy ở đâu ra?', 'mia', {'d': {'tqp': P(tt='khoanh-tay', bc='hiem')}, 'z': 1.08, 'nhin': 'tqp'}],
     ['ham', 'Là… là có người cho tần thiếp…', 'khoc', {'d': {'ham': P(tt='quy', bc='khoc')}}],
     ['tqp', 'Ai cho? Nói!', 'quat', {'d': {'tqp': P('giua-4', 'chi-tay', 'dien', -1), 'badu': P('phai-2', 'dung', 'gian', -1)}}],
     ['ham', 'Tần thiếp… không thể nói.', 'khoc', {'d': {'ham': P(tt='cui-dau', bc='tuyetvong')}, 'z': 1.1, 'nhin': 'ham', 'k': [('🤐 KHÔNG KHAI TÊN TIỂU VÂN', T, 'không')]}],
     ['tqp', HOOK_TAT, 'het', {'d': {'tqp': P(tt='chi-tay', bc='dien')}, 'z': 1.12, 'k': [('💀 ĐÁNH CHẾT CHO TA!', D, 'đánh')], 'sfx': [('sfx_dap', 'người')]}])

# ======================= CHƯƠNG 2 · QUỲ TRÊN TUYẾT =======================
canh('S7', 'Tiểu Vân', 'hp_dem',
     ['dan', 'Chương hai. Quỳ trên tuyết.', 'kephim', {'z': 1.0, 'chuong': (2, 'QUỲ TRÊN TUYẾT', 'Canh ba · Hàm Phúc cung'), 'nghi': 0.4}],
     ['dan', 'Tiếng khóc vọng sang tận Diên Hy. Lục Tiểu Vân khoác vội áo, chạy sang.', 'kegap',
      {'d': {'van': P('giua-3', 'chay', 'so'), 'tocam': P('truoc-trai', 'chay', 'so')}, 'sfx': [('sfx_buoc', 0)], 'tag': ['van', 'tocam']}],
     ['van', 'Dừng tay! Than đó là của ta! Là ta mang sang cho tỷ ấy!', 'gap',
      {'d': {'van': P('giua-3', 'dua-tay', 'gian')}, 'z': 1.08, 'nhin': 'van', 'k': [('🙋 THAN LÀ CỦA TA!', X, 'than')]}],
     ['tqp', 'Của ngươi? Ngươi là ai mà dám xông vào đây quát với bổn cung?', 'mia', {'d': {'tqp': P(tt='chong-nanh', bc='gian')}}],
     ['dan', 'Tố Cầm kéo áo chủ. Lúc ấy Tiểu Vân mới nhớ ra… nàng chưa hành lễ.', 'ke',
      {'d': {'tocam': P('giua-2', 'quy', 'so'), 'van': P(tt='dung', bc='kinh')}, 'k': [('😳 QUÊN HÀNH LỄ', H, 'chưa')]}],
     ['van', 'Tần thiếp là Lục Thường tại… thỉnh an Quý phi nương nương.', 'so', {'d': {'van': P(tt='quy', bc='so')}}],
     ['tqp', 'Muộn rồi. Thấy Quý phi không quỳ, còn dám lớn tiếng. Diên Hy dạy quy củ như vậy sao?', 'lanh', {'d': {'tqp': P(tt='khoanh-tay', bc='khinh')}}],
     ['tqp', 'Vả miệng hai mươi cái! Xong thì cả hai quỳ ngoài tuyết cho ta!', 'het',
      {'d': {'tqp': P(tt='chi-tay', bc='dien')}, 'z': 1.1, 'nhin': 'tqp', 'k': [('❄️ QUỲ NGOÀI TUYẾT', D, 'quỳ')]}],
     ['dan', 'Tiếng tát vang lên giữa đêm tuyết. Tố Cầm vụt chạy ra cửa.', 'kegap',
      {'d': {'badu': P('giua-4', 'tat', 'gian', -1), 'van': P(tt='bi-tat', bc='dau'), 'tocam': P('ngoai-trai', 'chay', 'so')},
       'sfx': [('sfx_tat_manh', 'tát'), ('sfx_tat', 'vang')], 'nghi': 0.3}])
canh('S8', 'Lan phi', 'dh_dem',
     ['dan', 'Diên Hy cung. Tố Cầm quỳ sụp trước mặt Lan phi.', 'ke', {'tag': ['lan', 'thanhdai']}],
     ['tocam', 'Nương nương cứu mạng! Triệu Quý phi bắt chủ tử nhà nô tỳ quỳ ngoài tuyết!', 'khocgap', {'d': {'tocam': P(tt='khau-dau', bc='khoc')}}],
     ['lan', 'Thanh Đại, cầm lệnh bài sang Dưỡng Tâm điện. Nói với Phùng công công, Diên Hy có chuyện, xin Hoàng thượng tới.', 'lanh',
      {'d': {'lan': P('chu-toa', 'dung', 'lanh'), 'thanhdai': P(tt='cui-dau', bc='so', cam='lenh-bai')}, 'k': [('🏃 ĐI MỜI HOÀNG THƯỢNG', X, 'lệnh')]}],
     ['lan', 'Lấy áo choàng. Bổn cung sang Hàm Phúc.', 'lanh', {'d': {'thanhdai': P('ngoai-phai', 'chay', 'so', -1, cam='lenh-bai')}, 'z': 1.08, 'nhin': 'lan'}],
     ['dan', 'Lan phi đội tuyết tới. Giữa sân, hai người quỳ trên tuyết, môi đã tím tái. Rồi Tô Mặc Hàm ngã gục xuống.', 'kegap',
      {'n': 'hp_san', 'd': {'lan': P('giua-3', 'dung', 'kinh'), 'ham': P(tt='ngat', bc='met')}, 'sfx': [('sfx_hut', 'ngã')], 'k': [('🥶 TÔ MẶC HÀM NGẤT', D, 'ngã')]}],
     ['van', 'Tỷ tỷ! Tỷ tỉnh lại đi!', 'khocgap', {'d': {'van': P(tt='quy-om', bc='khoc')}}],
     ['lan', 'Triệu Quý phi, hai đứa trẻ này là người của Diên Hy. Có lỗi, để bổn cung dạy.', 'lanh', {'d': {'lan': P(tt='dung', bc='lanh')}}],
     ['tqp', 'Lan phi đến đúng lúc lắm. Người của ngươi vô lễ, là ngươi dạy không nghiêm. Quỳ xuống, quỳ cùng chúng nó!', 'mia',
      {'d': {'tqp': P(tt='chi-tay', bc='hiem')}, 'z': 1.08, 'nhin': 'tqp', 'k': [('😱 BẮT LAN PHI QUỲ', D, 'quỳ')]}],
     ['dan', 'Lan phi nhìn Triệu Quý phi rất lâu. Rồi nàng vén áo… quỳ xuống tuyết.', 'kephim',
      {'d': {'lan': P(tt='quy', bc='lanh')}, 'z': 1.12, 'nhin': 'lan', 'k': [('🧎 LAN PHI QUỲ XUỐNG', T, 'quỳ')], 'nghi': 0.4}])
canh('S9', 'Hoàng hậu', 'hp_san',
     ['dan', 'Đúng lúc ấy, đèn lồng Khôn Ninh tới cổng.', 'kegap', {'d': {'hh': P('chu-toa', 'dung', 'lanh'), 'thamle': P('canh-toa', 'dung', 'lanh', -1, cam='den-long'), 'badu': P('ngoai-phai', 'dung', 'gian', -1)}}],
     ['thamle', 'Hoàng hậu nương nương giá đáo!', 'xuong', {'sfx': [('sfx_chieng', 0)], 'tag': ['hh']}],
     ['hh', 'Dừng tay hết cho bổn cung! Nửa đêm đánh người, bắt một chủ vị quỳ trên tuyết. Triệu Quý phi muốn cả cung này cùng biết sao?', 'lanh',
      {'d': {'hh': P(tt='chi-tay', bc='gian'), 'tqp': P(tt='dung', bc='kinh')}, 'z': 1.08, 'nhin': 'hh', 'k': [('✋ HOÀNG HẬU NGĂN LẠI', V, 'dừng')]}],
     ['tqp', 'Hoàng hậu tới đúng lúc. Hàm Phúc ăn cắp than, thần thiếp chỉ giữ quy củ thay nương nương thôi.', 'mia', {'d': {'tqp': P(tt='cui-lay', bc='khinh')}}],
     ['hh', 'Đưa Tô Thường tại vào trong, truyền thái y. Lan phi, đứng lên.', 'lanh',
      {'d': {'ham': P('ngoai-trai', 'ngat', 'met'), 'lan': P('giua-3', 'dung', 'lanh'), 'tocam': P('ngoai-trai', 'dung', 'so')}}],
     ['lan', 'Bẩm Hoàng hậu. Than ấy là phần lệ của Diên Hy. Tháng nào Nội Vụ Phủ cũng phát đủ, Diên Hy không thiếu. Lục Thường tại đem phần của mình cho tỷ muội… sao gọi là ăn cắp?', 'lanh',
      {'d': {'lan': P(tt='cui-lay', bc='lanh')}, 'k': [('📜 THAN LÀ PHẦN LỆ DIÊN HY', X, 'phần')]}],
     ['tqp', 'Lan phi… ngươi nhớ kỹ đêm nay đấy.', 'lanh', {'d': {'tqp': P('giua-4', 'dung', 'gian', -1)}, 'z': 1.1, 'nhin': 'tqp'}],
     ['dan', 'Triệu Quý phi quay sang, lườm Lan phi một cái. Cả sân không ai dám thở mạnh.', 'ke', {'k': [('😠 GHI THÙ LAN PHI', D, 'lườm')]}])
canh('S10', 'Hoàng thượng', 'hp_san',
     ['dan', 'Rồi tiếng xướng vang lên từ đầu ngõ.', 'kegap', {'d': {'ht': P('phai-2', 'dung', 'lanh', -1), 'phung': P('ngoai-phai', 'dung', 'binh', -1, cam='den-long')}}],
     ['phung', 'Hoàng thượng giá đáo!', 'xuong',
      {'d': {'hh': P('trai-1', 'cui-lay', 'binh'), 'thamle': P('trai-2', 'cui-dau', 'binh'), 'ht': P('chu-toa', 'dung', 'lanh'), 'phung': P('canh-toa', 'cui-dau', 'binh', -1, cam='den-long'),
               'tqp': P('giua-5', 'quy', 'so', -1), 'lan': P('giua-4', 'quy', 'binh', -1)},
       'sfx': [('sfx_chieng', 0)], 'tag': ['ht']}],
     ['dan', 'Cả sân quỳ rạp. Lục Tiểu Vân ngẩng lên… và sững người.', 'ke', {'d': {'van': P(tt='quy', bc='kinh')}, 'z': 1.1, 'nhin': 'van'}],
     ['van', 'Là… người tối nay ở Đông trường nhai… Cửu vương gia?', 'thi', {'k': [('😲 CỬU VƯƠNG GIA = HOÀNG THƯỢNG', V, 'cửu')]}],
     ['ht', 'Quý phi, đêm đã khuya. Về Dực Khôn nghỉ đi. Than của Hàm Phúc… trả lại cho Hàm Phúc.', 'lanh',
      {'d': {'ht': P(tt='phat-tay', bc='lanh')}, 'z': 1.08, 'nhin': 'ht', 'k': [('🔥 TRẢ THAN LẠI', X, 'trả')]}],
     ['tqp', 'Thần thiếp… tuân chỉ.', 'lanh', {'d': {'tqp': P('ngoai-phai', 'dung', 'gian', -1)}}],
     ['ht', 'Phùng, lấy hai chiếc áo lông cáo, ban cho Tô Thường tại và Lục Thường tại.', 'ngot', {'k': [('🧥 BAN ÁO LÔNG CÁO', H, 'áo')]}],
     ['van', 'Tần thiếp có mắt không tròng, tối nay đã gọi Hoàng thượng là Vương gia. Xin Hoàng thượng trị tội.', 'khoc', {'d': {'van': P(tt='khau-dau', bc='khoc')}}],
     ['ht', 'Mắt đỏ hết cả rồi kìa. Gọi sai một tiếng, trẫm không trách.', 'ngot',
      {'d': {'ht': P('giua-3', 'dua-tay', 'thuong', -1), 'van': P(tt='quy', bc='xauho')}, 'z': 1.12, 'nhin': 'van', 'k': [('💗 TRẪM KHÔNG TRÁCH', H, 'trẫm')]}],
     ['ht', 'Hoàng hậu. Chuyện đêm nay, giao cho Hoàng hậu xử.', 'lanh', {'d': {'ht': P('chu-toa', 'dung', 'lanh')}}],
     ['hh', 'Thần thiếp lĩnh chỉ.', 'lanh', {'d': {'hh': P(tt='cui-lay', bc='lanh')}}],
     ['dan', 'Hoàng thượng nhìn đôi mắt đỏ hoe của nàng rất lâu… rồi mới rời đi.', 'kephim', {'z': 1.12, 'nhin': 'van', 'nghi': 0.4}])

# ======================= CHƯƠNG 3 · SÁNG HÔM SAU =======================
canh('S11', 'Thỉnh an', 'kn',
     ['dan', 'Chương ba. Sáng hôm sau.', 'kephim', {'z': 1.0, 'chuong': (3, 'SÁNG HÔM SAU', 'Giờ Thìn mùng 10 · Khôn Ninh cung'), 'nghi': 0.4}],
     ['dan', 'Giờ Thìn, Khôn Ninh cung. Các phi tần tới thỉnh an. Tô Thường tại và Lục Thường tại được miễn, vì đêm qua nhiễm lạnh.', 'ke',
      {'tag': ['ma', 'luu'], 'k': [('🤒 HAI TÂN NHÂN ĐƯỢC MIỄN', X, 'miễn')]}],
     ['ma', 'Được miễn thỉnh an cơ đấy. Quỳ tuyết có một đêm mà được Hoàng thượng ban áo, phúc phần lớn thật.', 'mia', {'d': {'ma': P(tt='che-mieng', bc='khinh')}}],
     ['dan', 'Ghế đầu vẫn trống. Một lúc lâu sau, Vương Quý phi mới tới.', 'ke', {'d': {'vqp': P('giua-3', 'dung', 'khinh', -1)}, 'sfx': [('sfx_buoc', 0)], 'tag': ['vqp'], 'k': [('⏰ ĐẾN MUỘN', H, 'vương')]}],
     ['vqp', 'Thần thiếp thỉnh an Hoàng hậu. Tuyết dày quá, kiệu đi chậm.', 'mia', {'d': {'vqp': P(tt='cui-lay', bc='khinh')}}],
     ['dan', 'Nàng chỉ khẽ nhún người, chưa đợi cho phép đã tự ngồi xuống.', 'ke', {'d': {'vqp': P('phai-1', 'ngoi', 'khinh', -1)}, 'k': [('💅 THỈNH AN HỜI HỢT', T, 'chưa')]}],
     ['vqp', 'Nghe nói đêm qua Hàm Phúc náo nhiệt lắm. Nửa giỏ than mà kéo được cả Hoàng hậu lẫn Hoàng thượng tới. Than ấy… đúng là *quý thật.', 'mia',
      {'d': {'vqp': P(tt='phat-tay', bc='cuoi', cam='quat')}, 'z': 1.08, 'nhin': 'vqp'}],
     ['tqp', 'Vương Quý phi ngủ ngon như thế, sao biết được chuyện đêm qua?', 'lanh', {'d': {'tqp': P(tt='ngoi', bc='gian')}}],
     ['vqp', 'Trong cung này, có chuyện gì mà bổn cung không biết.', 'ngot', {'d': {'vqp': P(tt='ngoi', bc='cuoi')}}],
     ['hh', 'Các ngươi im hết cho bổn cung!', 'quat', {'d': {'hh': P('chu-toa', 'dam-ban', 'gian')}, 'z': 1.1, 'nhin': 'hh', 'sfx': [('sfx_dap', 'im')]}],
     ['hh', 'Đêm qua một người ngất trên tuyết, một chủ vị phải quỳ. Từ nay còn ai gây chuyện, đừng trách bổn cung không nể mặt. Trong cung… phải sống *hòa *thuận.', 'lanh',
      {'d': {'hh': P('chu-toa', 'dung', 'gian')}, 'k': [('🔥 HOÀNG HẬU NỔI GIẬN', D, 'đừng')]}],
     ['dan', 'Cả điện im phăng phắc. Lần đầu tiên, Hoàng hậu nổi giận trước mặt hai vị Quý phi.', 'kephim',
      {'d': {'vqp': P(tt='ngoi', bc='kinh'), 'tqp': P(tt='ngoi', bc='kinh'), 'ma': P(tt='cui-dau', bc='so')}, 'nghi': 0.4}])
canh('S12', 'Chung Túy', 'ct',
     ['dan', 'Giờ Tỵ, Chung Túy cung. Lưu tần vừa về đã thấy Quách Thường tại đứng chắn trước cửa.', 'ke',
      {'d': {'luu': P('giua-2', 'dung', 'met'), 'xuandao': P('giua-1', 'dung', 'binh')}, 'tag': ['nguyet', 'xuandao']}],
     ['nguyet', 'Lưu tần nương nương về rồi à. Hôm qua ở Ngự Hoa Viên, nương nương cười vui lắm mà.', 'mia', {'d': {'nguyet': P(tt='che-mieng', bc='khinh')}}],
     ['luu', 'Quách muội muội, có chuyện gì thì vào trong rồi nói.', 'so', {'d': {'luu': P(tt='cui-dau', bc='so')}}],
     ['nguyet', 'Vào trong làm gì. Cả cung đều biết Triệu Quý phi để mắt tới nương nương rồi. Chủ vị như thế, muội còn phải kính sao?', 'mia',
      {'d': {'nguyet': P('giua-3', 'chong-nanh', 'hiem', -1)}, 'k': [('😤 PHẠM THƯỢNG', D, 'chủ')]}],
     ['xuandao', 'Quách Thường tại! Người nói năng với chủ vị như vậy là phạm thượng!', 'gap', {'d': {'xuandao': P('giua-2', 'chi-tay', 'gian'), 'luu': P('giua-1', 'dung', 'so')}}],
     ['nguyet', 'Một con nô tỳ mà cũng dám dạy ta?', 'quat', {'d': {'nguyet': P(tt='tat', bc='dien')}, 'z': 1.08, 'nhin': 'nguyet'}],
     ['dan', 'Cái tát giáng xuống mặt Xuân Đào. Lưu tần đứng đó… không nói được câu nào.', 'kegap',
      {'d': {'xuandao': P(tt='bi-tat', bc='dau')}, 'sfx': [('sfx_tat_manh', 'tát')], 'k': [('✋ TÁT XUÂN ĐÀO', D, 'tát')]}],
     ['nguyet', 'Nương nương nên dạy lại người của mình. Kẻo lần sau… không đến lượt muội ra tay đâu.', 'mia', {'d': {'nguyet': P('ngoai-phai', 'dung', 'khinh', -1)}}],
     ['dan', 'Cửa khép lại. Lưu tần ngồi bên mép giường, ôm lấy Xuân Đào… rồi bật khóc.', 'sau', {'n': 'ct_tam', 'sfx': [('sfx_cua', 0), ('sfx_khoc3', 'bật')]}],
     ['luu', 'Là ta vô dụng… đến người của mình cũng không giữ nổi.', 'khoc', {'d': {'luu': P(tt='ngoi-khoc', bc='tuyetvong')}, 'z': 1.12, 'nhin': 'luu'}],
     ['dan', 'Người hiền nhất Chung Túy cung… đã bị dồn tới đường cùng.', 'kephim',
      {'z': 1.18, 'nhin': 'luu', 'k': [('💧 BỊ DỒN TỚI ĐƯỜNG CÙNG', T, 'dồn')], 'nghi': 0.6}],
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
    kb = {'ten': 'Phượng Khuyết Ký · Tập 3 · Đêm tại Tử Cấm Thành', 'canh': [], 'bo_giong': BO_GIONG,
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
