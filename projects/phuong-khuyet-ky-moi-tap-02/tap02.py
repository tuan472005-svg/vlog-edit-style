# Tập 2 "Than của ai?" (Phòng biên kịch, cụm 1). Claude viết toàn bộ thoại, người dùng góp ý trong trang.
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

# ======================= SÂN KHẤU =======================
SAN = {
 # hook — Vĩnh Thọ giờ Tỵ (tua trước cảnh S7)
 'hook_vt': ('Vĩnh Thọ cung · giờ Tỵ', NEN('dien', 'vinh-tho', 'trua'), [],
   {'vqp': P('chu-toa', 'ngoi', 'lanh'), 'atruc': P('giua-2', 'dung', 'so', 1), 'tqp': P('giua-4', 'chi-tay', 'dien', -1, cam='tram'), 'manhi': P('giua-5', 'cui-dau', 'so', -1)}),
 # tập trước (sepia)
 'tr_kn': ('Khôn Ninh cung · mùng 8', NEN('dien', 'khon-ninh'), [{'loai': 'chau-than', 'vt': 'giua-1'}],
   {'hh': P('chu-toa', 'ngoi', 'lanh'), 'tqp': P('trai-1', 'ngoi', 'gian'), 'vqp': P('truoc-phai', 'khoanh-tay', 'khinh', -1), 'dao': P('trai-2', 'ngoi', 'cuoi', cam='quat'),
    'van': P('truoc-giua', 'quy', 'nghi'), 'ham': P('giua-3', 'quy', 'so')}),
 'tr_dk': ('Dực Khôn cung · đêm mùng 8', NEN('dien', 'duc-khon', 'dem'), [],
   {'tqp': P('chu-toa', 'dung', 'kinh'), 'dao': P('trai-1', 'che-mieng', 'kinh'), 'manhi': P('giua-3', 'quy-xin', 'kinh', cam='tram'), 'honglang': P('giua-5', 'lui-lai', 'so', -1, cam='bat')}),
 'tr_van': ('Khôn Ninh cung · đầu giờ Thìn', NEN('dien', 'khon-ninh'), [{'loai': 'chau-than', 'vt': 'giua-1'}],
   {'thamle': P('giua-2', 'dung', 'lanh', 1), 'van': P('giua-4', 'dung', 'kinh', -1), 'ham': P('giua-5', 'dung', 'binh', -1)}),
 # giới thiệu nhân vật mới
 'gt_atruc': ('Vĩnh Thọ cung', NEN('dien', 'vinh-tho'), [], {'vqp': P('chu-toa', 'ngoi', 'binh'), 'atruc': P('giua-3', 'dung', 'binh', -1)}),
 'gt_tieubao': ('Vĩnh Thọ cung · hành lang', NEN('hanhlang', 'vinh-tho'), [], {'tieubao': P('giua-3', 'cui-lay', 'vui', -1)}),
 'gt_tqs': ('Nội Vụ Phủ', NEN('thuphong', 'noi-vu-phu'), [], {'tienquansu': P('giua-3', 'cui-lay', 'cuoi', -1, cam='sach')}),
 'gt_manhi': ('Dực Khôn cung', NEN('dien', 'duc-khon'), [], {'tqp': P('chu-toa', 'ngoi', 'gian'), 'manhi': P('giua-3', 'cui-dau', 'so', -1, cam='tram')}),
 'gt_khang': ('Từ Ninh cung', NEN('dien', 'tu-ninh'), [], {'thaihau': P('chu-toa', 'ngoi', 'binh', cam='chuoi-hat'), 'khangmama': P('giua-3', 'dung', 'binh', -1, cam='hop')}),
 'gt_phung': ('Dưỡng Tâm điện', NEN('dien', 'duong-tam'), [], {'ht': P('chu-toa', 'ngoi', 'nghi', cam='sach'), 'phung': P('giua-3', 'cui-dau', 'binh', -1)}),
 # chương 1 — lệnh giả
 'vt_mao': ('Vĩnh Thọ cung · giờ Mão mùng 9', NEN('dien', 'vinh-tho', 'dem'), [{'loai': 'den', 'vt': 'phai-2'}],
   {'vqp': P('chu-toa', 'ngoi', 'nghi', cam='sach'), 'atruc': P('canh-toa', 'dung', 'binh', -1)}),
 'nvp': ('Nội Vụ Phủ · giờ Thìn', NEN('thuphong', 'noi-vu-phu'), [],
   {'tienquansu': P('giua-4', 'quy', 'so', -1), 'badu': P('truoc-phai', 'dung', 'gian', -1), 'vqp': P('giua-2', 'dung', 'lanh'), 'tieubao': P('giua-1', 'dung', 'binh'),
    'atruc': P('truoc-trai', 'dung', 'binh')}),
 'tt': ('Trữ Tú cung · cùng lúc đó', NEN('dien', 'tru-tu'), [], {'dao': P('chu-toa', 'ngoi', 'cuoi', cam='quat'), 'bichha': P('giua-3', 'cui-lay', 'binh', -1)}),
 # chương 2 — trâm bạc đen
 'vt_ty': ('Vĩnh Thọ cung · giờ Tỵ', NEN('dien', 'vinh-tho', 'trua'), [],
   {'vqp': P('chu-toa', 'ngoi', 'lanh'), 'atruc': P('canh-toa', 'dung', 'binh', -1), 'tieubao': P('phai-2', 'dung', 'binh', -1)}),
 'vt_san': ('Vĩnh Thọ cung · sân tuyết', NEN('san', 'vinh-tho', 'trua', 'tuyet'), [],
   {'manhi': P('giua-3', 'quy', 'khoc'), 'tieubao': P('giua-5', 'dung', 'lanh', -1)}),
 'vt_hach': ('Vĩnh Thọ cung · thiên điện', NEN('tam', 'vinh-tho', 'trua', 'tuyet'), [],
   {'sat': P('giua-2', 'nhin-troi', 'so', cam='ngoc'), 'thuylieu': P('giua-4', 'cui-dau', 'binh', -1)}),
 'tn': ('Từ Ninh cung · giờ Ngọ', NEN('dien', 'tu-ninh', 'trua'), [],
   {'thaihau': P('chu-toa', 'ngoi', 'binh', cam='chuoi-hat'), 'khangmama': P('canh-toa', 'dung', 'binh', -1), 'hh': P('phai-1', 'ngoi', 'cuoi', -1)}),
 # chương 3 — ngọn đèn Hàm Phúc
 'hp': ('Hàm Phúc cung · chiều mùng 9', NEN('tam', 'ham-phuc', 'chieu'), [{'loai': 'chau-than', 'vt': 'giua-1'}, {'loai': 'den', 'vt': 'phai-2'}],
   {'ham': P('giua-3', 'che-mieng', 'met', -1), 'mainhi': P('giua-5', 'cui-dau', 'so', -1)}),
 'dt': ('Dưỡng Tâm điện · canh một', NEN('dien', 'duong-tam', 'dem'), [{'loai': 'den', 'vt': 'trai-2'}],
   {'ht': P('chu-toa', 'ngoi', 'nghi', cam='sach'), 'phung': P('giua-4', 'cui-dau', 'binh', -1)}),
}

# tiếng nền theo bối cảnh (CC0 FSD50K: gió 400992, lửa than 164471)
AMB = {'vt_san': 'amb_gio', 'vt_hach': 'amb_gio', 'hp': 'amb_lua', 'tr_van': 'amb_lua', 'gt_tieubao': 'amb_gio'}

ROLE = {
    'vqp': ('VƯƠNG QUÝ PHI', 'Nhiếp lục cung sự · Vĩnh Thọ cung'), 'van': ('LỤC THƯỜNG TẠI', '⭐ Nữ chính · Lục Tiểu Vân'),
    'ham': ('TÔ THƯỜNG TẠI', 'Tô Mặc Hàm · tỷ muội của nữ chính'), 'lan': ('LAN PHI', 'Chủ vị Diên Hy · che chở nữ chính'),
    'hh': ('HOÀNG HẬU', 'Khôn Ninh cung · cầm cân lục cung'), 'thamle': ('THẨM LỆ', 'Cô cô tâm phúc Hoàng hậu'),
    'tqp': ('TRIỆU QUÝ PHI', 'Ngoại tộc · Dực Khôn · mẹ Tam a ca'), 'dao': ('DAO TẦN', 'Ngoại tộc · Trữ Tú · mẹ Nhị a ca'),
    'thaihau': ('THÁI HẬU', 'Từ Ninh cung'), 'ht': ('HOÀNG THƯỢNG', 'Tiêu Thừa Diễn'), 'phung': ('PHÙNG CÔNG CÔNG', 'Tổng quản Dưỡng Tâm điện'),
    'atruc': ('A TRÚC', 'Cung nữ thân cận Vương Quý phi'), 'manhi': ('MẪN NHI', 'Cung nữ Triệu Quý phi'), 'honglang': ('HỒNG LĂNG', 'Cung nữ Dực Khôn'),
    'bichha': ('BÍCH HÀ', 'Cung nữ thân cận Dao tần'), 'tieubao': ('TIỂU BẢO', 'Thái giám nhỏ của Vĩnh Thọ'),
    'tienquansu': ('TIỀN QUẢN SỰ', 'Nội Vụ Phủ · giữ sổ than'), 'badu': ('BA ĐỒ', 'Thái giám Dực Khôn'),
    'sat': ('HÁCH QUÝ NHÂN', 'Tân nhân · thiên điện Vĩnh Thọ'), 'thuylieu': ('THÚY LIỄU', 'Cung nữ Hách Quý nhân'),
    'khangmama': ('KHANG MA MA', 'Tâm phúc Thái hậu'), 'tocam': ('TỐ CẦM', 'Cung nữ của nữ chính'), 'mainhi': ('MAI NHI', 'Cung nữ Tô Thường tại'),
}

C = []
def canh(id, ten, nguon, *loi, khuc=None):
    C.append({'id': id, 'ten': ten, 'nguon': nguon, 'loi': [list(x) for x in loi], 'khuc': khuc})

# ======================= HOOK (~20 giây) =======================
canh('S1', 'Hook', 'hook_vt',
     ['tqp', 'Vương thị! Cắt than chưa đủ, còn *hạ *độc! Ngươi nhìn cho kỹ cây trâm này!', 'het',
      {'z': 1.12, 'd': {'tqp': P(tt='nem', bc='dien', cam='bo')}, 'sfx': [('sfx_tram', 'trâm')], 'k': [('☠️ TRÂM BẠC ĐEN', D, 'trâm')]}],
     ['dan', 'Triệu Quý phi tát thẳng mặt A Trúc.', 'kegap',
      {'d': {'tqp': P('giua-3', 'tat', 'dien', -1), 'atruc': P(tt='bi-tat', bc='khoc')}, 'sfx': [('sfx_tat_manh', 'tát')], 'k': [('✋ TÁT NGƯỜI VĨNH THỌ', H, 'tát')], 'nghi': 0.55}],
     ['vqp', 'Nếu là bổn cung hạ độc… thì trâm bạc *đã *không *thử *ra.', 'lanhgap',
      {'d': {'vqp': P(tt='dung', bc='khinh')}, 'z': 1.1, 'nhin': 'vqp', 'k': [('🧠 ĐỘC THỬ RA ĐƯỢC?', T, 'trâm')]}],
     ['dan', 'Lệnh cắt than mang dấu Vĩnh Thọ. Bát yến độc cũng đổ về Vĩnh Thọ. Nhưng Vương Quý phi… chưa từng ký lệnh nào.', 'kephim',
      {'k': [('❓ AI MƯỢN DẤU VĨNH THỌ?', V, 'chưa')], 'nghi': 0.3}],
     khuc='hook')
# ======================= TẬP TRƯỚC (sepia) =======================
canh('S2', 'Tập trước', 'tr_kn',
     ['dan', 'Tập trước. Ở Khôn Ninh, một chậu than bị dời sát chiếc ghế đầu. Hai Quý phi cắn nhau, Vương Quý phi mất ghế.', 'kephim',
      {'k': [('🪑 VƯƠNG QUÝ PHI MẤT GHẾ ĐẦU', D, 'hai')]}],
     ['dan', 'Đêm đó, trâm bạc thử bát yến của Triệu Quý phi hóa đen. Nàng tin chắc Vĩnh Thọ vừa cắt than, vừa hạ độc.', 'kephim',
      {'n': 'tr_dk', 'k': [('☠️ BÁT YẾN CÓ ĐỘC', D, 'trâm')]}],
     ['dan', 'Chỉ Lục Tiểu Vân thấy vệt tro trên tay áo Thẩm Lệ. Và nàng chọn… im lặng.', 'kephim',
      {'n': 'tr_van', 'z': 1.1, 'nhin': 'van', 'k': [('🤐 NÀNG CHỌN IM LẶNG', T, 'im')]}],
     khuc='truoc')
canh('S3', 'Tên tập', 'BANDO',
     ['dan', 'Phượng Khuyết Ký. Tập hai: Than của ai?', 'kephim', {'nghi': 1.7}],
     khuc='tuade')
# ======================= GIỚI THIỆU NHÂN VẬT MỚI (~55 giây) =======================
GT = 1.22
canh('S4', 'Nhân vật mới', 'gt_atruc',
     ['dan', 'Trong tập này. A Trúc, cung nữ thân cận nhất của Vương Quý phi, theo chủ từ phủ Quốc sư vào cung.', 'kephim', {'z': GT, 'nhin': 'atruc', 'tag': ['atruc']}],
     ['dan', 'Tiểu Bảo, thái giám nhỏ của Vĩnh Thọ. Lanh lợi, chạy việc khắp hậu cung.', 'kephim', {'n': 'gt_tieubao', 'z': GT, 'nhin': 'tieubao', 'tag': ['tieubao']}],
     ['dan', 'Tiền quản sự ở Nội Vụ Phủ, người giữ sổ than của cả hậu cung. Ai đứng cao hơn, ông ta cúi thấp hơn.', 'kephim',
      {'n': 'gt_tqs', 'z': GT, 'nhin': 'tienquansu', 'tag': ['tienquansu'], 'k': [('📒 GIỮ SỔ THAN', V, 'giữ')]}],
     ['dan', 'Mẫn Nhi, cung nữ của Triệu Quý phi, người đã thử ra bát yến có độc.', 'kephim', {'n': 'gt_manhi', 'z': GT, 'nhin': 'manhi', 'tag': ['manhi']}],
     ['dan', 'Khang ma ma, tâm phúc của Thái hậu. Lời nào Thái hậu không tiện nói, đều qua miệng bà.', 'kephim', {'n': 'gt_khang', 'z': GT, 'nhin': 'khangmama', 'tag': ['khangmama']}],
     ['dan', 'Và Phùng công công, tổng quản Dưỡng Tâm điện, đôi tai của Hoàng thượng.', 'kephim', {'n': 'gt_phung', 'z': GT, 'nhin': 'phung', 'tag': ['phung'], 'nghi': 0.4}],
     khuc='gioithieu')

# ======================= CHƯƠNG 1 · LỆNH GIẢ =======================
canh('S5', 'Ấn lệch nửa phân', 'vt_mao',
     ['dan', 'Chương một. Lệnh giả.', 'kephim', {'z': 1.0, 'chuong': (1, 'LỆNH GIẢ', 'Giờ Mão mùng 9 · Vĩnh Thọ cung'), 'nghi': 0.4}],
     ['dan', 'Trời chưa sáng, Vương Quý phi đã cho mang sổ than của Nội Vụ Phủ về Vĩnh Thọ.', 'ke', {'tag': ['vqp', 'atruc']}],
     ['atruc', 'Nương nương, lệnh cắt nửa than Dực Khôn đóng dấu Nhiếp lục cung sự. Nô tỳ đã so, nét ấn… lệch nửa phân.', 'thi',
      {'d': {'atruc': P('giua-3', 'dang-vat', 'nghi', -1, cam='giay')}, 'k': [('🔍 ẤN LỆCH NỬA PHÂN', V, 'lệch')]}],
     ['vqp', 'Ấn của bổn cung chưa từng lệch. Kẻ khắc ấn giả… *tay *run rồi.', 'mia', {'d': {'vqp': P(tt='ngoi', bc='khinh', cam='bo')}, 'k': [('🪪 LỆNH GIẢ', D, 'giả')]}],
     ['atruc', 'Còn bát yến của Dực Khôn, sổ phần lệ đêm qua không ghi một chữ nào.', 'thi', {'d': {'atruc': P(tt='cui-dau', cam='bo')}}],
     ['vqp', 'Không qua sổ, tức là từ trong Dực Khôn bưng ra. Có kẻ muốn Triệu thị… *tin *là *ta.', 'lanh',
      {'d': {'vqp': P(tt='ngoi', bc='nghi')}, 'z': 1.08, 'nhin': 'vqp', 'k': [('🍲 YẾN KHÔNG CÓ TRONG SỔ', T, 'không')]}],
     ['tieubao', 'Bẩm nương nương, mấy đêm nay nô tài thấy Tiền quản sự ra vào cửa sau Trữ Tú.', 'gap',
      {'d': {'tieubao': P('giua-4', 'cui-lay', 'so', -1)}, 'sfx': [('sfx_buoc', 0)], 'k': [('🚪 CỬA SAU TRỮ TÚ', H, 'cửa')]}],
     ['vqp', 'Trữ Tú… Đi. Bổn cung muốn nghe chính miệng hắn nói.', 'lanh', {'d': {'vqp': P('giua-2', 'dung', 'lanh'), 'atruc': P('giua-1', 'dung', 'binh')}}])
canh('S6', 'Lệnh miệng', 'nvp',
     ['dan', 'Nội Vụ Phủ. Tiền quản sự quỳ rạp, run như cầy sấy. Ba Đồ, thái giám Dực Khôn, cũng đang đứng đó đòi than.', 'ke',
      {'tag': ['tienquansu', 'badu'], 'sfx': [('sfx_cua', 0)]}],
     ['vqp', 'Tiền quản sự. Lệnh cắt than Dực Khôn… *ai đưa cho ngươi?', 'lanhgap', {'d': {'vqp': P(tt='khoanh-tay', bc='lanh')}}],
     ['tienquansu', 'Bẩm… bẩm nương nương, là Tiểu Bảo công công truyền lệnh miệng. Nói là ý của nương nương.', 'so',
      {'d': {'tienquansu': P(tt='khau-dau', bc='so')}, 'z': 1.08, 'nhin': 'tienquansu', 'k': [('😱 ĐỔ CHO TIỂU BẢO', D, 'tiểu')]}],
     ['tieubao', 'Ngươi ngậm máu phun người! Ta chưa từng bước chân tới đây!', 'het', {'d': {'tieubao': P(tt='chi-tay', bc='gian')}}],
     ['badu', 'Nghe rõ cả rồi. Nô tài phải về bẩm chủ tử ngay.', 'mia', {'d': {'badu': P('ngoai-phai', 'dung', 'gian', -1)}, 'sfx': [('sfx_buoc', 0)]}],
     ['vqp', 'Lệnh của Vĩnh Thọ xưa nay đều có ấn. Tiền quản sự, nhớ kỹ câu ngươi vừa nói. Sau này… *đừng *khai *lại.', 'mia',
      {'d': {'vqp': P(tt='chi-tay', bc='hiem')}, 'z': 1.08, 'nhin': 'vqp', 'k': [('🗡️ NHỚ KỸ LỜI KHAI', T, 'nhớ')]}],
     ['dan', 'Kết quả: Vĩnh Thọ bị đổ tội ngay trước mặt người Dực Khôn. Ba Đồ đã chạy về báo tin.', 'ke', {'k': [('📌 KẾT QUẢ', V, 'kết')]}],
     ['dan', 'Cùng lúc ấy, ở Trữ Tú, Bích Hà vừa thì thầm xong. Dao tần phe phẩy quạt.', 'ke', {'n': 'tt', 'cung': '⏱️ CÙNG LÚC ĐÓ', 'tag': ['dao', 'bichha']}],
     ['dao', 'Một câu lệnh miệng, đổi lấy cả Vĩnh Thọ. Rẻ thật.', 'ngot', {'d': {'dao': P(tt='che-mieng', bc='hiem')}, 'z': 1.1, 'nhin': 'dao', 'k': [('🐍 RẺ THẬT', H, 'rẻ')]}],
     ['bichha', 'Còn Hồng Lăng bên Dực Khôn, nương nương có cần dặn thêm?', 'thi', {'d': {'bichha': P(tt='thi-tham', bc='lanh')}}],
     ['dao', 'Cho nó thêm bạc. Kẻ tham bạc thì sợ chết, mà sợ chết… *thì *biết *câm.', 'mia', {'d': {'dao': P(tt='ngoi', bc='hiem')}, 'k': [('💰 THÊM BẠC ĐỂ CÂM', V, 'cho')]}])

# ======================= CHƯƠNG 2 · TRÂM BẠC ĐEN =======================
canh('S7', 'Trâm bạc đen', 'vt_ty',
     ['dan', 'Chương hai. Trâm bạc đen.', 'kephim', {'z': 1.0, 'chuong': (2, 'TRÂM BẠC ĐEN', 'Giờ Tỵ · Vĩnh Thọ cung'), 'nghi': 0.4}],
     ['dan', 'Vương Quý phi vừa về tới cửa, Triệu Quý phi đã dẫn người xông thẳng vào Vĩnh Thọ.', 'kegap',
      {'d': {'tqp': P('truoc-phai', 'dung', 'dien', -1, cam='tram'), 'manhi': P('phai-2', 'cui-dau', 'so', -1), 'tieubao': P('ngoai-phai', 'dung')}, 'sfx': [('sfx_buoc', 0)], 'tag': ['tqp', 'manhi']}],
     ['tqp', 'Vương thị! Cắt than chưa đủ, còn *hạ *độc! Ngươi nhìn cho kỹ cây trâm này!', 'het',
      {'d': {'tqp': P('giua-4', 'nem', 'dien', -1, cam='bo')}, 'sfx': [('sfx_tram', 'trâm')], 'z': 1.08, 'k': [('☠️ TRÂM BẠC ĐEN', D, 'trâm')]}],
     ['atruc', 'Triệu Quý phi, đây là Vĩnh Thọ. Xin nương nương giữ lễ!', 'gap', {'d': {'atruc': P('giua-2', 'dua-tay', 'gian', 1)}}],
     ['dan', 'Triệu Quý phi tát thẳng mặt A Trúc.', 'kegap',
      {'d': {'tqp': P('giua-3', 'tat', 'dien', -1), 'atruc': P(tt='bi-tat', bc='khoc')}, 'sfx': [('sfx_tat_manh', 'tát')], 'k': [('✋ TÁT NGƯỜI VĨNH THỌ', H, 'tát')], 'nghi': 0.55}],
     ['vqp', 'Nếu là bổn cung hạ độc… thì trâm bạc *đã *không *thử *ra.', 'lanhgap',
      {'d': {'vqp': P(tt='dung', bc='khinh'), 'atruc': P(tt='cui-dau', bc='khoc')}, 'z': 1.1, 'nhin': 'vqp', 'k': [('🧠 ĐỘC THỬ RA ĐƯỢC = KHÔNG PHẢI TA', T, 'trâm')]}],
     ['tqp', 'Ngươi còn dám chối! Tiền quản sự đã khai người của ngươi truyền lệnh!', 'het', {'d': {'tqp': P(tt='chi-tay', bc='gian')}}],
     ['vqp', 'Ngươi đánh người của ta, ta không đánh ngươi. Ta phạt người của ngươi.', 'lanhgap',
      {'d': {'vqp': P(tt='khoanh-tay', bc='lanh')}, 'k': [('⚖️ ĐÁNH TỚ · PHẠT TỚ', V, 'phạt')]}],
     ['vqp', 'Mẫn Nhi. Ra sân tuyết… *quỳ *hai *canh *giờ.', 'lanh', {'d': {'manhi': P(tt='quy', bc='kinh')}}],
     ['tqp', 'Ngươi dám động vào người của bổn cung!', 'het', {'d': {'tqp': P(tt='dam-ban', bc='dien')}}],
     ['vqp', 'Ấn Nhiếp lục cung sự vẫn ở Vĩnh Thọ. Ngươi thử xem… bổn cung *có *dám *không.', 'mia',
      {'d': {'vqp': P(tt='chi-tay', bc='hiem')}, 'z': 1.08, 'k': [('👑 ẤN VẪN Ở VĨNH THỌ', T, 'ấn')]}],
     ['manhi', 'Nương nương đừng cãi nữa… nô tỳ quỳ là được.', 'khoc', {'d': {'manhi': P(tt='khau-dau', bc='khoc'), 'tqp': P(tt='dung', bc='buon')}, 'sfx': [('sfx_khoc1', 'quỳ')]}],
     ['dan', 'Người vừa cứu mạng chủ đêm qua, sáng nay quỳ thay chủ trong tuyết. Thù giữa Vĩnh Thọ và Dực Khôn… chồng thêm một lớp.', 'sau',
      {'n': 'vt_san', 'z': 1.1, 'nhin': 'manhi', 'k': [('❄️ QUỲ THAY CHỦ', X, 'quỳ')], 'nghi': 0.3}],
     ['dan', 'Từ thiên điện, Hách Quý nhân nhìn ra sân tuyết. Trên tay nàng vẫn là đôi vòng ngọc Quý phi ban hôm qua.', 'ke', {'n': 'vt_hach', 'tag': ['sat']}],
     ['sat', 'Thúy Liễu, ngươi thấy chưa? Người của một Quý phi khác, nói phạt là phạt.', 'so', {'d': {'sat': P(tt='che-mieng', bc='so')}}],
     ['sat', 'Ở gần mặt trời… hóa ra cũng *dễ *bị *thiêu.', 'thi', {'d': {'sat': P(tt='ngam', bc='buon')}, 'z': 1.1, 'nhin': 'sat', 'k': [('☀️ GẦN MẶT TRỜI DỄ BỊ THIÊU', H, 'gần')]}])
canh('S8', 'Trà Tuyết Sơn', 'tn',
     ['dan', 'Giờ Ngọ, Từ Ninh cung. Hoàng hậu dâng trà, kể lại chuyện sáng nay.', 'ke', {'tag': ['thaihau', 'hh'], 'd': {'hh': P(tt='dang-tra', cam='tra')}}],
     ['hh', 'Mẫu hậu, Vĩnh Thọ cầm ấn mà cắt than Dực Khôn, nay lại dính tới chén độc. Nhi thần sợ lục cung… sinh loạn.', 'ngot',
      {'d': {'hh': P(tt='ngoi', bc='buon', cam='bo')}, 'k': [('🎭 HOÀNG HẬU TÂU', H, 'vĩnh')]}],
     ['thaihau', 'Hai đứa nó cắn nhau, Khôn Ninh… chẳng phải *được *yên sao?', 'lanh',
      {'d': {'thaihau': P(tt='ngoi', bc='lanh')}, 'z': 1.08, 'nhin': 'thaihau', 'k': [('👁️ THÁI HẬU NHÌN THẤU', T, 'khôn')]}],
     ['hh', 'Nhi thần không dám.', 'so', {'d': {'hh': P(tt='cui-dau', bc='so')}}],
     ['dan', 'Thái hậu không đáp thêm. Bà lần chuỗi hạt, rồi dặn Khang ma ma một câu rất bình thường.', 'ke', {}],
     ['thaihau', 'Mùng Một này, trà Tuyết Sơn… vẫn gửi Vĩnh Thọ *như *cũ.', 'lanh', {'k': [('🍵 TRÀ TUYẾT SƠN', X, 'trà')]}],
     ['khangmama', 'Nô tỳ hiểu. Vẫn như mọi năm.', 'lanh', {'d': {'khangmama': P(tt='cui-lay', bc='binh')}}],
     ['dan', 'Một hộp trà. Một câu dặn. Hãy nhớ lấy chén trà này.', 'kephim',
      {'z': 1.1, 'nhin': 'khangmama', 'k': [('❓ HÃY NHỚ CHÉN TRÀ NÀY', V, 'hãy')], 'nghi': 0.4}])

# ======================= CHƯƠNG 3 · NGỌN ĐÈN HÀM PHÚC =======================
canh('S9', 'Ngọn đèn Hàm Phúc', 'hp',
     ['dan', 'Chương ba. Ngọn đèn Hàm Phúc.', 'kephim', {'z': 1.0, 'chuong': (3, 'NGỌN ĐÈN HÀM PHÚC', 'Chiều mùng 9 · Hàm Phúc cung'), 'nghi': 0.4}],
     ['dan', 'Hàm Phúc cung mù mịt khói. Than phát xuống toàn than ẩm. Tô Mặc Hàm ho không dứt.', 'ke', {'tag': ['ham'], 'k': [('💨 TOÀN THAN ẨM', X, 'than')]}],
     ['ham', 'Không sao… muội quen rồi. Than tốt phải để cho các chủ vị trước.', 'so', {'d': {'ham': P(tt='che-mieng', bc='met')}}],
     ['mainhi', 'Nội Vụ Phủ nói than tốt đã chia hết về các cung lớn. Cung nhỏ… chỉ còn than ẩm.', 'buon', {'d': {'mainhi': P(tt='cui-dau', bc='buon')}, 'tag': ['mainhi']}],
     ['dan', 'Lục Tiểu Vân bước vào, Tố Cầm ôm theo cả giỏ than.', 'ke',
      {'d': {'van': P('giua-2', 'dung', 'thuong'), 'tocam': P('truoc-trai', 'dang-vat', 'binh', cam='hop')}, 'sfx': [('sfx_buoc', 0)], 'tag': ['van', 'tocam']}],
     ['van', 'Tố Cầm, đổ hết phần than của ta vào chậu.', 'lanh', {'d': {'tocam': P('giua-1', 'cui-dau', 'binh', cam='bo')}}],
     ['ham', 'Tỷ đưa hết cho muội, đêm nay Diên Hy lấy gì sưởi?', 'so', {'d': {'ham': P(tt='dung', bc='kinh')}}],
     ['van', 'Diên Hy còn có Lan phi che. Hàm Phúc… chỉ có muội thôi.', 'ngot', {'d': {'van': P(tt='nam-tay', bc='thuong'), 'ham': P(tt='nam-tay', bc='khoc')}}],
     ['van', 'Than tốt của cả hậu cung… rốt cuộc *đã *đi *đâu?', 'thi', {'d': {'van': P(tt='ngam', bc='nghi')}, 'z': 1.08, 'nhin': 'van', 'k': [('🤔 THAN TỐT ĐI ĐÂU?', T, 'than')]}],
     ['dan', 'Bên ngọn đèn dầu, hai người nắm tay, kết nghĩa tỷ muội.', 'ke', {'d': {'van': P(tt='quy', bc='thuong'), 'ham': P(tt='quy', bc='vui')}, 'k': [('🕯️ KẾT NGHĨA TỶ MUỘI', V, 'kết')]}],
     ['ham', 'Từ nay, tỷ về muộn ngày nào, muội thắp đèn chờ tỷ ngày ấy.', 'ngot', {'d': {'ham': P(tt='nam-tay', bc='vui')}}],
     ['van', 'Có tỷ một bát cơm, thì có muội một bát. Không ai bỏ ai.', 'ngot', {'d': {'van': P(tt='nam-tay', bc='vui')}}])
canh('S10', 'Bài thơ trên quạt', 'dt',
     ['dan', 'Canh một, Dưỡng Tâm điện.', 'ke', {'tag': ['ht', 'phung']}],
     ['phung', 'Bẩm Hoàng thượng, sáng nay Triệu Quý phi làm loạn ở Vĩnh Thọ. Cung nữ Dực Khôn còn đang quỳ trong tuyết.', 'lanh', {'d': {'phung': P(tt='cui-lay')}}],
     ['ht', 'Than, yến, ấn… Cứ để họ cắn nhau. Trẫm muốn xem Quốc sư… *lên *tiếng thế nào.', 'lanh',
      {'d': {'ht': P(tt='ngoi', bc='hiem', cam='bo')}, 'z': 1.08, 'nhin': 'ht', 'k': [('♟️ HOÀNG THƯỢNG ĐỨNG XEM', T, 'cứ')]}],
     ['ht', 'Phải rồi. Bài thơ trên quạt hôm tuyển tú… là của ai?', 'lanh', {'d': {'ht': P(tt='ngoi', bc='nghi')}}],
     ['phung', 'Bẩm, của Lục Thường tại ở Diên Hy cung.', 'lanh', {'d': {'phung': P(tt='dang-vat', cam='quat')}, 'k': [('🪭 BÀI THƠ TRÊN QUẠT', H, 'lục')]}],
     ['ht', 'Tuyết phủ cành mai, hoa chưa nở. Chẳng vội tranh xuân… *đợi *gió *về.', 'thi',
      {'d': {'ht': P(tt='ngam', bc='cuoi', cam='quat'), 'phung': P(tt='cui-dau', cam='bo')}, 'z': 1.1, 'nhin': 'ht', 'k': [('❄️🌸 TUYẾT PHỦ CÀNH MAI', V, 'tuyết')]}],
     ['ht', 'Hậu cung này… lại có người *không *vội *tranh.', 'ngot', {}],
     ['phung', 'Đêm nay Hoàng thượng có lật thẻ Diên Hy không ạ?', 'lanh', {'d': {'phung': P(tt='cui-lay')}}],
     ['ht', 'Chưa. Hoa chưa nở… trẫm *đợi.', 'ngot', {'d': {'ht': P(tt='ngoi', bc='cuoi')}, 'k': [('🌸 HOA CHƯA NỞ · TRẪM ĐỢI', H, 'hoa')]}],
     ['dan', 'Than của ai, vẫn chưa ai biết. Nhưng đêm nay, Hoàng thượng đã nhớ tới một cái tên… Lục Tiểu Vân.', 'kephim',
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
    kb = {'ten': 'Phượng Khuyết Ký · Tập 2 · Than của ai?', 'canh': [], 'bo_giong': BO_GIONG,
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
