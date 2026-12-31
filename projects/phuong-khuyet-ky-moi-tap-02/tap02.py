# Tập 2 "Nhất tam mây" (trước là "Than của ai?") (Phòng biên kịch, cụm 1). Claude viết toàn bộ thoại, người dùng góp ý trong trang.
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

# ======================= SÂN KHẤU (bản 2: viết lại theo 7 góp ý trong Phòng biên kịch, 22/12/2026) =======================
SAN = {
 # hook — Ngự Hoa Viên giờ Tỵ (tua trước cảnh S7): ban nhất tam mây
 'hook_nhv': ('Ngự Hoa Viên · giờ Tỵ', NEN('vuon', 'ngu-hoa-vien', 'trua', 'tuyet'), [],
   {'tqp': P('giua-5', 'chi-tay', 'dien', -1), 'badu': P('giua-3', 'dung', 'gian', -1, cam='roi'), 'ma': P('giua-2', 'quy', 'so'),
    'luu': P('trai-2', 'che-mieng', 'so'), 'xuandao': P('trai-1', 'cui-dau', 'so')}),
 # tập trước (sepia)
 'tr_kn': ('Khôn Ninh cung · mùng 8', NEN('dien', 'khon-ninh'), [{'loai': 'chau-than', 'vt': 'giua-1'}],
   {'hh': P('chu-toa', 'ngoi', 'lanh'), 'tqp': P('trai-1', 'ngoi', 'gian'), 'vqp': P('truoc-phai', 'khoanh-tay', 'khinh', -1), 'dao': P('trai-2', 'ngoi', 'cuoi', cam='quat'),
    'van': P('truoc-giua', 'quy', 'nghi'), 'ham': P('giua-3', 'quy', 'so')}),
 'tr_dk': ('Dực Khôn cung · đêm mùng 8', NEN('dien', 'duc-khon', 'dem'), [],
   {'tqp': P('chu-toa', 'dung', 'kinh'), 'dao': P('trai-1', 'che-mieng', 'kinh'), 'manhi': P('giua-3', 'quy-xin', 'kinh', cam='tram'), 'honglang': P('giua-5', 'lui-lai', 'so', -1, cam='bat')}),
 'tr_van': ('Khôn Ninh cung · đầu giờ Thìn', NEN('dien', 'khon-ninh'), [{'loai': 'chau-than', 'vt': 'giua-1'}],
   {'thamle': P('giua-2', 'dung', 'lanh', 1), 'van': P('giua-4', 'dung', 'kinh', -1), 'ham': P('giua-5', 'dung', 'binh', -1)}),
 # giới thiệu nhân vật mới (Lưu tần, Mã Quý nhân giới thiệu ngay trong cảnh)
 'gt_atruc': ('Vĩnh Thọ cung', NEN('dien', 'vinh-tho'), [], {'vqp': P('chu-toa', 'ngoi', 'binh'), 'atruc': P('giua-3', 'dung', 'binh', -1)}),
 'gt_phung': ('Dưỡng Tâm điện', NEN('dien', 'duong-tam'), [], {'ht': P('chu-toa', 'ngoi', 'nghi', cam='sach'), 'phung': P('giua-3', 'cui-dau', 'binh', -1)}),
 # chương 1 — đêm thị tẩm
 'vt_tam': ('Vĩnh Thọ cung · tẩm điện · giờ Dần', NEN('tam', 'vinh-tho', 'dem'), [{'loai': 'den', 'vt': 'phai-2'}],
   {'vqp': P('giua-2', 'ngoi', 'cuoi'), 'ht': P('giua-4', 'dung', 'binh', -1), 'phung': P('phai-2', 'cui-dau', 'binh', -1), 'atruc': P('truoc-trai', 'cui-dau', 'binh')}),
 'dh': ('Diên Hy cung · giờ Thìn', NEN('dien', 'dien-hy'), [],
   {'lan': P('chu-toa', 'ngoi', 'binh', cam='quat-tron'), 'van': P('giua-3', 'cui-lay', 'buon', -1), 'tocam': P('giua-5', 'cui-dau', 'binh', -1)}),
 # chương 2 — nhất tam mây
 'nhv': ('Ngự Hoa Viên · giờ Tỵ', NEN('vuon', 'ngu-hoa-vien', 'trua', 'tuyet'), [],
   {'luu': P('giua-2', 'dung', 'cuoi'), 'xuandao': P('giua-1', 'dung', 'vui'), 'ma': P('ngoai-phai', 'dung', 'vui', -1),
    'tqp': P('ngoai-phai', 'dung', 'gian', -1), 'badu': P('ngoai-phai', 'dung', 'gian', -1, cam='roi')}),
 'tn': ('Từ Ninh cung · giờ Ngọ', NEN('dien', 'tu-ninh', 'trua'), [],
   {'thaihau': P('chu-toa', 'ngoi', 'binh', cam='chuoi-hat'), 'khangmama': P('canh-toa', 'dung', 'binh', -1), 'hh': P('phai-1', 'ngoi', 'buon', -1, cam='tra')}),
 # chương 3 — ngọn đèn Hàm Phúc
 'hp': ('Hàm Phúc cung · chiều mùng 9', NEN('tam', 'ham-phuc', 'chieu'), [{'loai': 'chau-than', 'vt': 'giua-1'}, {'loai': 'den', 'vt': 'phai-2'}],
   {'ham': P('giua-3', 'che-mieng', 'met', -1), 'mainhi': P('giua-5', 'cui-dau', 'so', -1)}),
 'tnh': ('Đông trường nhai · tối mùng 9', NEN('truongnhai', 'dong-truong-nhai', 'dem', 'tuyet'), [],
   {'tocam': P('giua-1', 'dung', 'binh', cam='den-long'), 'van': P('giua-2', 'dung', 'binh'), 'ht': P('giua-4', 'nhin-troi', 'binh', -1), 'phung': P('phai-2', 'cui-dau', 'binh', -1, cam='den-long')}),
 'dt': ('Dưỡng Tâm điện · canh một', NEN('dien', 'duong-tam', 'dem'), [{'loai': 'den', 'vt': 'trai-2'}],
   {'ht': P('chu-toa', 'ngoi', 'nghi', cam='sach'), 'phung': P('giua-4', 'cui-dau', 'binh', -1)}),
}

# tiếng nền theo bối cảnh (CC0 FSD50K: gió 400992, lửa than 164471)
AMB = {'hook_nhv': 'amb_gio', 'nhv': 'amb_gio', 'tnh': 'amb_gio', 'hp': 'amb_lua', 'tr_van': 'amb_lua'}

ROLE = {
    'vqp': ('VƯƠNG QUÝ PHI', 'Nhiếp lục cung sự · Vĩnh Thọ cung'), 'van': ('LỤC THƯỜNG TẠI', '⭐ Nữ chính · Lục Tiểu Vân'),
    'ham': ('TÔ THƯỜNG TẠI', 'Tô Mặc Hàm · tỷ muội của nữ chính'), 'lan': ('LAN PHI', 'Chủ vị Diên Hy · nơi nữ chính ở'),
    'hh': ('HOÀNG HẬU', 'Khôn Ninh cung · không có con'), 'thamle': ('THẨM LỆ', 'Cô cô tâm phúc Hoàng hậu'),
    'tqp': ('TRIỆU QUÝ PHI', 'Ngoại tộc · Dực Khôn · mẹ Tam a ca'), 'dao': ('DAO TẦN', 'Ngoại tộc · Trữ Tú · mẹ Nhị a ca'),
    'thaihau': ('THÁI HẬU', 'Từ Ninh cung'), 'ht': ('HOÀNG THƯỢNG', 'Tiêu Thừa Diễn'), 'phung': ('PHÙNG CÔNG CÔNG', 'Tổng quản Dưỡng Tâm điện'),
    'atruc': ('A TRÚC', 'Cung nữ thân cận Vương Quý phi'), 'manhi': ('MẪN NHI', 'Cung nữ Triệu Quý phi'), 'honglang': ('HỒNG LĂNG', 'Cung nữ Dực Khôn'),
    'badu': ('BA ĐỒ', 'Thái giám Dực Khôn'), 'khangmama': ('KHANG MA MA', 'Tâm phúc Thái hậu'),
    'luu': ('LƯU TẦN', 'Chung Túy cung · con gái Lang trung Hộ bộ'), 'xuandao': ('XUÂN ĐÀO', 'Cung nữ Lưu tần'),
    'ma': ('MÃ QUÝ NHÂN', 'Cảnh Dương cung · mẹ Ngũ a ca'),
    'tocam': ('TỐ CẦM', 'Cung nữ của nữ chính'), 'mainhi': ('MAI NHI', 'Cung nữ Tô Thường tại'),
}

C = []
def canh(id, ten, nguon, *loi, khuc=None):
    C.append({'id': id, 'ten': ten, 'nguon': nguon, 'loi': [list(x) for x in loi], 'khuc': khuc})

# ======================= HOOK (~20 giây): ban nhất tam mây =======================
canh('S1', 'Hook', 'hook_nhv',
     ['tqp', 'Người đâu! Ban… *nhất *tam *mây!', 'het',
      {'z': 1.12, 'd': {'tqp': P(tt='chi-tay', bc='dien')}, 'k': [('🪵 NHẤT TAM MÂY', D, 'nhất')]}],
     ['dan', 'Roi mây quất xuống. Một roi. Hai roi. Ba roi.', 'kegap',
      {'d': {'badu': P(tt='tat', bc='gian'), 'ma': P(tt='gao-khoc', bc='dau')}, 'sfx': [('sfx_roi', 'Một'), ('sfx_roi', 'Hai'), ('sfx_roi', 'Ba')], 'nghi': 0.3}],
     ['ma', 'Quý phi tha mạng! Tần thiếp biết sai rồi!', 'khocgap', {'d': {'ma': P(tt='khau-dau', bc='khoc')}, 'sfx': [('sfx_khoc2', 0)]}],
     ['dan', 'Chỉ vì vài câu nói sau lưng. Còn Lưu tần đứng ngay bên cạnh… liệu có phải người tiếp theo?', 'kephim',
      {'z': 1.1, 'nhin': 'luu', 'k': [('❓ AI LÀ NGƯỜI TIẾP THEO?', V, 'người')], 'nghi': 0.3}],
     khuc='hook')
# ======================= TẬP TRƯỚC (sepia) =======================
canh('S2', 'Tập trước', 'tr_kn',
     ['dan', 'Tập trước. Ở Khôn Ninh, một chậu than bị dời sát chiếc ghế đầu. Hai Quý phi cắn nhau, Vương Quý phi mất ghế.', 'kephim',
      {'k': [('🪑 VƯƠNG QUÝ PHI MẤT GHẾ ĐẦU', D, 'hai')]}],
     ['dan', 'Đêm đó, trâm bạc thử bát yến của Triệu Quý phi hóa đen. Kẻ hạ độc là ai… đến giờ vẫn chưa ai biết.', 'kephim',
      {'n': 'tr_dk', 'k': [('☠️ BÁT YẾN CÓ ĐỘC', D, 'trâm')]}],
     ['dan', 'Chỉ Lục Tiểu Vân thấy vệt tro trên tay áo Thẩm Lệ. Và nàng chọn… im lặng.', 'kephim',
      {'n': 'tr_van', 'z': 1.1, 'nhin': 'van', 'k': [('🤐 NÀNG CHỌN IM LẶNG', T, 'im')]}],
     khuc='truoc')
canh('S3', 'Tên tập', 'BANDO',
     ['dan', 'Phượng Khuyết Ký. Tập hai: Nhất tam mây.', 'kephim', {'nghi': 1.7}],
     khuc='tuade')
# ======================= GIỚI THIỆU NHÂN VẬT MỚI =======================
GT = 1.22
canh('S4', 'Nhân vật mới', 'gt_atruc',
     ['dan', 'Trong tập này. A Trúc, cung nữ thân cận nhất của Vương Quý phi, theo chủ từ phủ Quốc sư vào cung.', 'kephim', {'z': GT, 'nhin': 'atruc', 'tag': ['atruc']}],
     ['dan', 'Và Phùng công công, tổng quản Dưỡng Tâm điện, người theo Hoàng thượng như hình với bóng.', 'kephim', {'n': 'gt_phung', 'z': GT, 'nhin': 'phung', 'tag': ['phung'], 'nghi': 0.4}],
     khuc='gioithieu')

# ======================= CHƯƠNG 1 · ĐÊM THỊ TẨM =======================
canh('S5', 'Đêm thị tẩm', 'vt_tam',
     ['dan', 'Chương một. Đêm thị tẩm.', 'kephim', {'z': 1.0, 'chuong': (1, 'ĐÊM THỊ TẨM', 'Giờ Dần mùng 9 · Vĩnh Thọ cung'), 'nghi': 0.4}],
     ['dan', 'Trời chưa sáng. Đêm qua Hoàng thượng nghỉ lại Vĩnh Thọ, giờ đã phải lên triều.', 'ke', {'tag': ['vqp', 'ht'], 'k': [('🌙 HOÀNG THƯỢNG NGHỈ Ở VĨNH THỌ', T, 'hoàng')]}],
     ['phung', 'Hoàng thượng khởi giá!', 'xuong', {'d': {'ht': P('ngoai-phai', 'dung', 'binh', -1), 'phung': P('ngoai-phai', 'dung', 'binh', -1), 'vqp': P(tt='cui-lay', bc='cuoi')}, 'sfx': [('sfx_cua', 0)]}],
     ['dan', 'Cửa vừa khép, A Trúc đã cầm lược chải tóc cho chủ, miệng không ngớt lời.', 'ke',
      {'d': {'vqp': P('giua-2', 'ngoi', 'cuoi', cam='guong'), 'atruc': P('giua-3', 'dung', 'vui', -1)}, 'tag': ['atruc']}],
     ['atruc', 'Nương nương, cả tháng nay Hoàng thượng đến Vĩnh Thọ nhiều nhất. Trong cung này còn ai so được với nương nương?', 'ngot',
      {'k': [('👑 SỦNG NHẤT HẬU CUNG', V, 'nhiều')]}],
     ['vqp', 'Ồ? Ngươi nói thử xem.', 'mia', {'d': {'vqp': P(tt='ngoi', bc='khinh')}}],
     ['atruc', 'Hoàng hậu thì không có hoàng tử, người lại già yếu. Triệu Quý phi thì nóng như lửa, chọc một câu là nổ.', 'ngot',
      {'d': {'atruc': P(tt='thi-tham', bc='cuoi')}, 'k': [('🎯 ĐIỂM YẾU TỪNG NGƯỜI', H, 'hoàng')]}],
     ['atruc', 'Dao tần à, cả nhà ngoại của nàng ta còn phải trông vào lão gia nhà mình. Còn Lưu tần… hiền đến nhạt, ai thèm để mắt.', 'mia',
      {'d': {'atruc': P(tt='che-mieng', bc='khinh')}}],
     ['atruc', 'Chỉ có đám tân nhân mới vào, Lục Thường tại với Tô Thường tại… nhan sắc thì cũng có.', 'thi',
      {'d': {'atruc': P(tt='thi-tham', bc='nghi')}, 'k': [('🌸 TÂN NHÂN CÓ NHAN SẮC', T, 'lục')]}],
     ['vqp', 'Thì sao? Bổn cung là ai chứ. Mấy đứa thường tại nhỏ xíu như thế… *không *đáng để ta nhìn.', 'mia',
      {'d': {'vqp': P(tt='phat-tay', bc='khinh', cam='bo')}, 'z': 1.1, 'nhin': 'vqp', 'k': [('💅 KHÔNG ĐÁNG ĐỂ NHÌN', D, 'không')]}],
     ['dan', 'Nàng không biết, hai cái tên vừa bị gạt đi ấy… sẽ còn quay lại.', 'kephim', {'nghi': 0.3}])
canh('S6', 'Diên Hy', 'dh',
     ['dan', 'Giờ Thìn, Diên Hy cung. Nội Vụ Phủ lại bớt than của các cung nhỏ.', 'ke', {'tag': ['lan', 'van'], 'k': [('🔥 CUNG NHỎ BỊ BỚT THAN', X, 'bớt')]}],
     ['van', 'Nương nương, Hàm Phúc bên kia chỉ được phát than ẩm. Tô tỷ tỷ ho mấy đêm liền rồi.', 'so', {}],
     ['lan', 'Ngươi định đi Nội Vụ Phủ đòi à? Đừng. Người mới vào cung, ai lên tiếng trước thì bị nhớ mặt trước.', 'lanh',
      {'d': {'lan': P(tt='ngoi', bc='lanh')}, 'z': 1.08, 'nhin': 'lan', 'k': [('🤫 ĐỪNG LÊN TIẾNG', T, 'đừng')]}],
     ['van', 'Vậy… cứ để tỷ ấy ho sao?', 'buon', {'d': {'van': P(tt='dung', bc='buon')}}],
     ['lan', 'Phần than của ngươi, ngươi muốn mang cho ai thì mang. Bổn cung không thấy gì cả.', 'ngot',
      {'d': {'lan': P(tt='phat-tay', bc='cuoi')}, 'k': [('🙈 LAN PHI LÀM NGƠ', V, 'bổn')]}],
     ['van', 'Tạ nương nương!', 'ngot', {'d': {'van': P(tt='cui-lay', bc='vui'), 'tocam': P(tt='cui-lay', bc='vui')}}])

# ======================= CHƯƠNG 2 · NHẤT TAM MÂY =======================
canh('S7', 'Nhất tam mây', 'nhv',
     ['dan', 'Chương hai. Nhất tam mây.', 'kephim', {'z': 1.0, 'chuong': (2, 'NHẤT TAM MÂY', 'Giờ Tỵ · Ngự Hoa Viên'), 'nghi': 0.4}],
     ['dan', 'Ngự Hoa Viên. Lưu tần đang ngắm tuyết cùng mấy cung nữ, nói cười rôm rả.', 'ke', {'tag': ['xuandao']}],
     ['dan', 'Lưu tần, con gái Lang trung Hộ bộ. Hiền lành, xưa nay ít khi tranh với ai.', 'ke',
      {'z': GT, 'nhin': 'luu', 'tag': ['luu'], 'k': [('🌼 HIỀN, ÍT TRANH', V, 'hiền')]}],
     ['xuandao', 'Nương nương, tuyết năm nay rơi sớm. Mai trong vườn sắp nở rồi.', 'ngot', {}],
     ['dan', 'Rồi Mã Quý nhân tới. Mẹ của Ngũ a ca, mấy hôm nay vừa được Hoàng thượng để mắt.', 'ke',
      {'d': {'ma': P('giua-4', 'dung', 'vui', -1)}, 'sfx': [('sfx_buoc', 0)], 'tag': ['ma'], 'k': [('✨ ĐANG ĐƯỢC SỦNG', H, 'hoàng')]}],
     ['ma', 'Lưu tỷ tỷ! Muội vừa ở Dưỡng Tâm điện về, Hoàng thượng còn khen muội pha trà khéo đấy.', 'ngot', {'d': {'ma': P(tt='vo-tay', bc='vui')}}],
     ['luu', 'Muội được sủng là phúc. Nhưng nói nhỏ thôi, trong vườn đông người.', 'ngot', {'d': {'luu': P(tt='dung', bc='so')}}],
     ['ma', 'Sợ gì chứ. Triệu Quý phi bây giờ oai thế thôi, chứ hồi còn là Quý nhân, bị Vương Quý phi bắt nhảy điệu Côn khúc giữa tiệc, nhảy đến rách cả giày.', 'mia',
      {'d': {'ma': P(tt='che-mieng', bc='cuoi')}, 'k': [('💃 ĐIỆU CÔN KHÚC', T, 'côn')]}],
     ['ma', 'Leo được lên ghế Quý phi, chẳng qua nhờ nhà ngoại có công. Gặp Vương Quý phi, vẫn phải nhường ba phần.', 'mia', {'d': {'ma': P(tt='cuoi-lon', bc='cuoi')}}],
     ['dan', 'Mã Quý nhân chưa dứt lời, Triệu Quý phi đã đứng ngay sau lưng.', 'kegap',
      {'d': {'tqp': P('giua-5', 'khoanh-tay', 'gian', -1), 'badu': P('phai-2', 'dung', 'gian', -1, cam='roi'), 'luu': P(tt='cui-dau', bc='so'), 'xuandao': P(tt='cui-dau', bc='so')},
       'sfx': [('sfx_buoc', 0)], 'tag': ['tqp', 'badu'], 'k': [('😨 NGAY SAU LƯNG', D, 'triệu')]}],
     ['tqp', 'Nhảy đến rách cả giày… ngươi nhớ kỹ thật nhỉ.', 'mia', {'d': {'tqp': P(tt='khoanh-tay', bc='hiem')}, 'z': 1.08, 'nhin': 'tqp'}],
     ['ma', 'Quý… Quý phi nương nương! Tần thiếp chỉ nói đùa thôi!', 'khocgap', {'d': {'ma': P('giua-3', 'quy', 'so', -1)}}],
     ['tqp', 'Người đâu! Ban… *nhất *tam *mây!', 'het', {'d': {'tqp': P(tt='chi-tay', bc='dien')}, 'z': 1.1, 'k': [('🪵 NHẤT TAM MÂY', D, 'nhất')]}],
     ['dan', 'Nhất tam mây: ba roi mây, quất cho tới khi máu thấm vào thân cây.', 'kegap',
      {'d': {'badu': P('giua-4', 'tat', 'gian', -1, cam='roi'), 'ma': P(tt='gao-khoc', bc='dau')}, 'sfx': [('sfx_roi', 'ba'), ('sfx_roi', 'quất'), ('sfx_roi', 'máu')],
       'k': [('🩸 BA ROI MÂY', D, 'ba')], 'nghi': 0.3}],
     ['ma', 'A! Quý phi tha mạng! Tần thiếp biết sai rồi!', 'khocgap', {'d': {'ma': P(tt='ngoi-bet', bc='khoc')}, 'sfx': [('sfx_khoc2', 0)]}],
     ['luu', 'Quý phi nương nương, Mã Quý nhân còn đang nuôi Ngũ a ca…', 'so', {'d': {'luu': P(tt='quy-xin', bc='so')}}],
     ['tqp', 'Lưu tần, vừa rồi ngươi cũng cười vui lắm. Có muốn nếm thử roi mây không?', 'mia',
      {'d': {'tqp': P('giua-3', 'chi-tay', 'hiem', -1)}, 'k': [('⚠️ THÁCH THỨC LƯU TẦN', H, 'roi')]}],
     ['luu', 'Tần thiếp không dám.', 'so', {'d': {'luu': P(tt='cui-dau', bc='so')}}],
     ['tqp', 'Cha ngươi giữ sổ bạc ở Hộ bộ, phải không? Về nhắn ông ấy, sổ sách… nên ghi cho *cẩn *thận.', 'lanh',
      {'z': 1.08, 'nhin': 'tqp', 'k': [('📒 NHẮM VÀO NHÀ LƯU TẦN', T, 'sổ')]}],
     ['dan', 'Triệu Quý phi đi rồi. Mã Quý nhân nằm trên tuyết, máu nhỏ xuống gốc mai. Lưu tần cúi đầu… nhưng tay nàng siết chặt chiếc khăn.', 'sau',
      {'d': {'tqp': P('ngoai-phai', 'dung', 'gian', -1), 'badu': P('ngoai-phai', 'dung', 'gian', -1), 'luu': P(tt='cui-dau', bc='gian', cam='khan')},
       'z': 1.1, 'nhin': 'luu', 'k': [('✊ LƯU TẦN SIẾT KHĂN', X, 'siết')], 'nghi': 0.3}])
canh('S8', 'Quốc mẫu', 'tn',
     ['dan', 'Giờ Ngọ, Từ Ninh cung. Hoàng hậu dâng trà.', 'ke', {'tag': ['thaihau', 'hh'], 'd': {'hh': P(tt='dang-tra', cam='tra')}}],
     ['hh', 'Thưa Thái hậu, sáng nay Triệu Quý phi đánh Mã Quý nhân ngay giữa Ngự Hoa Viên. Thần thiếp… không biết nên xử thế nào.', 'ngot',
      {'d': {'hh': P(tt='ngoi', bc='buon', cam='bo')}}],
     ['thaihau', 'Con là Hoàng hậu. Cai quản lục cung là việc của con. Chạy sang Từ Ninh hỏi ai gia, người ngoài nhìn vào sẽ nói gì?', 'lanh',
      {'d': {'thaihau': P(tt='ngoi', bc='lanh')}, 'z': 1.08, 'nhin': 'thaihau', 'k': [('👁️ THÁI HẬU NHẮC', T, 'con')]}],
     ['hh', 'Thần thiếp biết lỗi.', 'so', {'d': {'hh': P(tt='cui-dau', bc='so')}}],
     ['thaihau', 'Vương gia, Triệu gia bây giờ đang mạnh. Nhịn được thì cứ nhịn, không cần tranh với họ từng câu.', 'lanh', {'k': [('🤐 NHỊN THẾ LỰC ĐANG MẠNH', X, 'nhịn')]}],
     ['thaihau', 'Nhưng con phải nhớ. Bọn họ ồn ào đến đâu, con vẫn là *quốc *mẫu Đại Khải.', 'lanh',
      {'d': {'thaihau': P(tt='chi-tay', bc='lanh')}, 'z': 1.1, 'nhin': 'thaihau', 'k': [('👑 VẪN LÀ QUỐC MẪU', V, 'quốc')]}],
     ['hh', 'Thần thiếp nhớ rồi.', 'lanh', {'d': {'hh': P(tt='cui-lay', bc='binh')}}],
     ['dan', 'Hoàng hậu lui ra. Lần đầu tiên sau nhiều năm, nàng ngẩng đầu khi bước qua cửa Từ Ninh.', 'kephim',
      {'d': {'hh': P('ngoai-phai', 'dung', 'lanh', -1)}, 'nghi': 0.4}])

# ======================= CHƯƠNG 3 · NGỌN ĐÈN HÀM PHÚC =======================
canh('S9', 'Ngọn đèn Hàm Phúc', 'hp',
     ['dan', 'Chương ba. Ngọn đèn Hàm Phúc.', 'kephim', {'z': 1.0, 'chuong': (3, 'NGỌN ĐÈN HÀM PHÚC', 'Chiều mùng 9 · Hàm Phúc cung'), 'nghi': 0.4}],
     ['dan', 'Hàm Phúc cung mù mịt khói. Than phát xuống toàn than ẩm. Tô Mặc Hàm ho không dứt.', 'ke', {'tag': ['ham'], 'k': [('💨 TOÀN THAN ẨM', X, 'than')]}],
     ['ham', 'Không sao… muội quen rồi. Than tốt phải để cho các chủ vị trước.', 'so', {'d': {'ham': P(tt='che-mieng', bc='met')}}],
     ['mainhi', 'Nội Vụ Phủ nói than tốt đã chia hết về các cung lớn. Cung nhỏ… chỉ còn than ẩm.', 'buon', {'d': {'mainhi': P(tt='cui-dau', bc='buon')}, 'tag': ['mainhi']}],
     ['dan', 'Lục Tiểu Vân bước vào, Tố Cầm ôm theo cả giỏ than.', 'ke',
      {'d': {'van': P('giua-2', 'dung', 'thuong'), 'tocam': P('truoc-trai', 'dang-vat', 'binh', cam='hop')}, 'sfx': [('sfx_buoc', 0)], 'tag': ['tocam']}],
     ['van', 'Tố Cầm, đổ hết phần than của ta vào chậu.', 'lanh', {'d': {'tocam': P('giua-1', 'cui-dau', 'binh', cam='bo')}}],
     ['ham', 'Tỷ đưa hết cho muội, đêm nay Diên Hy lấy gì sưởi?', 'so', {'d': {'ham': P(tt='dung', bc='kinh')}}],
     ['van', 'Diên Hy còn có Lan phi che. Hàm Phúc… chỉ có muội thôi.', 'ngot', {'d': {'van': P(tt='nam-tay', bc='thuong'), 'ham': P(tt='nam-tay', bc='khoc')}}],
     ['dan', 'Bên ngọn đèn dầu, hai người nắm tay, kết nghĩa tỷ muội.', 'ke', {'d': {'van': P(tt='quy', bc='thuong'), 'ham': P(tt='quy', bc='vui')}, 'k': [('🕯️ KẾT NGHĨA TỶ MUỘI', V, 'kết')]}],
     ['ham', 'Từ nay, tỷ về muộn ngày nào, muội thắp đèn chờ tỷ ngày ấy.', 'ngot', {'d': {'ham': P(tt='nam-tay', bc='vui')}}],
     ['van', 'Có tỷ một bát cơm, thì có muội một bát. Không ai bỏ ai.', 'ngot', {'d': {'van': P(tt='nam-tay', bc='vui')}}])
canh('S9B', 'Cửu vương gia', 'tnh',
     ['dan', 'Trên đường về Diên Hy, trời đã tối. Tố Cầm cầm đèn đi trước.', 'ke', {'sfx': [('sfx_buoc', 0)]}],
     ['dan', 'Đầu đường, một người đàn ông khoác áo choàng đứng ngắm tuyết. Sau lưng chỉ có một thái giám cầm đèn.', 'ke',
      {'z': 1.08, 'nhin': 'ht', 'k': [('❓ NGƯỜI LẠ NGẮM TUYẾT', T, 'người')]}],
     ['ht', 'Muộn thế này rồi, ngươi là người của cung nào?', 'ngot', {'d': {'ht': P(tt='dung', bc='nghi')}}],
     ['van', 'Tần thiếp là Lục Thường tại ở Diên Hy. Còn vị đại nhân đây là…', 'lanh', {'d': {'van': P(tt='cui-lay', bc='nghi')}}],
     ['van', 'À, nghe nói hôm nay Cửu vương gia vào cung thỉnh an Thái hậu. Chắc là Cửu vương gia rồi.', 'ngot',
      {'d': {'van': P(tt='dung', bc='vui')}, 'k': [('🤦 NHẬN NHẦM LÀ CỬU THÚC', H, 'cửu')]}],
     ['phung', 'Ngươi có biết đây là…', 'gap', {'d': {'phung': P(tt='chi-tay', bc='kinh')}}],
     ['ht', 'Phải… chính là ta.', 'ngot', {'d': {'ht': P(tt='phat-tay', bc='cuoi'), 'phung': P(tt='cui-dau', bc='binh')}, 'z': 1.1, 'nhin': 'ht'}],
     ['van', 'Tuyết lớn, đường trơn. Vương gia đi cẩn thận.', 'ngot', {'d': {'van': P(tt='cui-lay', bc='vui')}}],
     ['dan', 'Nàng không biết, người vừa được nàng gọi là Cửu thúc… chính là Hoàng thượng.', 'kephim',
      {'d': {'van': P('ngoai-trai', 'dung', 'vui', 1), 'tocam': P('ngoai-trai', 'dung', 'binh', 1)}, 'z': 1.1, 'nhin': 'ht', 'k': [('👑 LÀ HOÀNG THƯỢNG!', V, 'chính')], 'nghi': 0.4}])
canh('S10', 'Hai nhà ngoại tộc', 'dt',
     ['dan', 'Canh một, Dưỡng Tâm điện.', 'ke', {}],
     ['phung', 'Bẩm Hoàng thượng, sáng nay Triệu Quý phi ban roi mây cho Mã Quý nhân ở Ngự Hoa Viên.', 'lanh', {'d': {'phung': P(tt='cui-lay')}}],
     ['ht', 'Anh của Triệu thị đang thay trẫm giữ hòa với Bắc Nhung. Thác Bạt thị năm ngoái dâng ba nghìn con chiến mã. Hai nhà ngoại tộc ấy… đều có công.', 'lanh',
      {'d': {'ht': P(tt='ngoi', bc='nghi', cam='bo')}, 'k': [('⚔️ CÔNG LAO HAI NHÀ NGOẠI TỘC', T, 'hai')]}],
     ['ht', 'Có công thì được nuông một chút. Ban thuốc cho Mã Quý nhân, thưởng thêm hai xấp gấm. Chuyện này… *dừng *ở *đây.', 'lanh',
      {'d': {'ht': P(tt='phat-tay', bc='lanh')}, 'z': 1.08, 'nhin': 'ht', 'k': [('♟️ HOÀNG THƯỢNG GIỮ CÂN BẰNG', V, 'dừng')]}],
     ['phung', 'Nô tài tuân chỉ.', 'lanh', {'d': {'phung': P(tt='cui-lay')}}],
     ['ht', 'Phải rồi. Tối nay có người gọi trẫm là Cửu vương gia.', 'ngot', {'d': {'ht': P(tt='ngoi', bc='cuoi')}}],
     ['phung', 'Bẩm, là Lục Thường tại ở Diên Hy. Chính là người viết bài thơ trên quạt hôm tuyển tú.', 'lanh',
      {'d': {'phung': P(tt='dang-vat', cam='quat')}, 'k': [('🪭 BÀI THƠ TRÊN QUẠT', H, 'bài')]}],
     ['ht', 'Tuyết phủ cành mai, hoa chưa nở. Chẳng vội tranh xuân… *đợi *gió *về.', 'thi',
      {'d': {'ht': P(tt='ngam', bc='cuoi', cam='quat'), 'phung': P(tt='cui-dau', cam='bo')}, 'z': 1.1, 'nhin': 'ht', 'k': [('❄️🌸 TUYẾT PHỦ CÀNH MAI', V, 'tuyết')]}],
     ['phung', 'Đêm nay Hoàng thượng có lật thẻ Diên Hy không ạ?', 'lanh', {'d': {'phung': P(tt='cui-lay')}}],
     ['ht', 'Chưa. Hoa chưa nở… trẫm *đợi.', 'ngot', {'d': {'ht': P(tt='ngoi', bc='cuoi')}, 'k': [('🌸 HOA CHƯA NỞ · TRẪM ĐỢI', H, 'hoa')]}],
     ['dan', 'Sáng nay, Vương Quý phi gạt tên nàng đi vì không đáng. Đêm nay, Hoàng thượng đã nhớ tới cái tên ấy… Lục Tiểu Vân.', 'kephim',
      {'k': [('⭐ HOÀNG THƯỢNG NHỚ TÊN NÀNG', V, 'lục')], 'nghi': 0.4}],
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
    kb = {'ten': 'Phượng Khuyết Ký · Tập 2 · Nhất tam mây', 'canh': [], 'bo_giong': BO_GIONG,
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
