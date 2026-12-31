# Kịch bản Tập 2 "Phượng Khuyết Ký" (lượt 27–49, ~14–15 phút, kể theo 4 chương, mỗi cảnh trọn rồi mới sang cảnh khác) + dữ liệu dựng hình.
# Chạy: python3 kichban_nguon.py <luot.jsonl>  ->  kichban.json (công cụ lồng tiếng) + src/canh.json (Remotion)
# Mỗi câu: [vai, lời, cảm xúc, {tuỳ chọn}]   — vai '_' = nhịp im (chỉ hình + sticker), {'dai': giây}
#   n   : nguồn cảnh trong game ('L41' = cảnh chính lượt 41, 'L41.1' = cảnh song hành thứ 2) -> mở shot mới
#   b   : nhịp diễn của cảnh nguồn khi câu bắt đầu (số thứ tự, hoặc chữ có trong lời/diễn của nhịp)
#   k   : sticker [(chữ, màu, chữ-mốc)]     tag: id nhân vật cần thẻ tên ở câu này
#   sfx : [(tệp, chữ-mốc hoặc giây)]        nghi: nghỉ thêm sau câu (giây)
#   cung: băng "⏱️ CÙNG LÚC ĐÓ"             z: zoom riêng cho câu     nhin: id nhân vật máy quay nhìn vào + vòng sáng (câu người kể)
# Bí mật của GM (sổ mưu, kế hoạch 90 tập, kẻ thật đứng sau các vụ) KHÔNG đưa vào đây; chỉ dùng lời/diễn công khai của lượt.
import json, sys, re, os, copy

ROLE = {  # thẻ tên: (TÊN, mô tả)
    'vqp': ('VƯƠNG QUÝ PHI', 'Nhiếp lục cung sự · Vĩnh Thọ cung'), 'van': ('LỤC THƯỜNG TẠI', '⭐ Nữ chính · Lục Tiểu Vân'),
    'hh': ('HOÀNG HẬU', 'Đổng Ngạc thị · Khôn Ninh cung'), 'ht': ('HOÀNG THƯỢNG', 'Tiêu Thừa Diễn'),
    'thaihau': ('THÁI HẬU', 'Từ Ninh cung · cán cân hậu cung'), 'tqp': ('TRIỆU QUÝ PHI', 'Ngoại tộc · Dực Khôn cung'),
    'lan': ('LAN PHI', 'Diên Hy cung · che chở nữ chính'), 'dao': ('DAO TẦN', 'Ngoại tộc · Trữ Tú cung'),
    'luu': ('LƯU TẦN', 'Chủ vị Chung Túy cung'), 'nguyet': ('QUÁCH THƯỜNG TẠI', 'Tân nhân · ở cùng Lưu tần'),
    'ma': ('MÃ QUÝ NHÂN', 'Cảnh Dương · mẹ Ngũ a ca'), 'sat': ('HÁCH QUÝ NHÂN', 'Tân nhân · ở cùng Vĩnh Thọ cung'),
    'ham': ('TÔ THƯỜNG TẠI', 'Tân nhân · Hàm Phúc · đau ốm'), 'thuy': ('HÀ ĐÁP ỨNG', 'Bị Quý phi điều sang Dực Khôn'),
    'thamle': ('THẨM LỆ', 'Cô cô tâm phúc Hoàng hậu'), 'giangphuc': ('GIANG PHÚC', 'Thái giám Khôn Ninh · giữ sổ'),
    'phung': ('PHÙNG CÔNG CÔNG', 'Tổng quản Dưỡng Tâm điện'), 'atruc': ('A TRÚC', 'Cung nữ thân cận Quý phi'),
    'tieubao': ('TIỂU BẢO', 'Thái giám Vĩnh Thọ cung'), 'tocam': ('TỐ CẦM', 'Cung nữ của nữ chính'),
    'bichha': ('BÍCH HÀ', 'Cung nữ Dao tần'), 'manhi': ('MẪN NHI', 'Cung nữ Triệu Quý phi'),
    'badu': ('BA ĐỒ', 'Thái giám Dực Khôn cung'), 'honglang': ('HỒNG LĂNG', 'Cung nữ Dực Khôn cung'),
    'tienquansu': ('TIỀN QUẢN SỰ', 'Kho than Nội Vụ Phủ'), 'xuandao': ('XUÂN ĐÀO', 'Cung nữ Lưu tần'),
    'oanhnhi': ('OANH NHI', 'Cung nữ Quách Thường tại'), 'tuchau': ('TÚ CHÂU', 'Cung nữ Mã Quý nhân'),
    'tieulotu': ('TIỂU LỘ TỬ', 'Kính Sự Phòng · giữ thẻ thị tẩm'), 'chuthaiy': ('CHU THÁI Y', 'Thái y viện'),
    'dothaiy': ('ĐỖ THÁI Y', 'Thái y viện · coi mạch Hàm Phúc'), 'lamvienphan': ('LÂM VIỆN PHÁN', 'Đứng đầu Thái y viện'),
    'khangmama': ('KHANG MA MA', 'Tâm phúc Thái hậu'), 'tieuthat': ('TIỂU THẤT', 'Cung nữ của Hà Đáp ứng'),
    'mainhi': ('MAI NHI', 'Cung nữ Tô Thường tại'), 'thuylieu': ('THÚY LIỄU', 'Cung nữ Hách Quý nhân'),
    'quocsu': ('VƯƠNG QUỐC SƯ', 'Cha của Quý phi'), 'vuongphunhan': ('VƯƠNG PHU NHÂN', 'Mẹ của Quý phi'),
    'vuongtuong': ('VƯƠNG ĐẠI TƯỚNG QUÂN', 'Anh trai Quý phi · trấn biên ải'),
    'dongngac': ('ĐỔNG NGẠC THƯỢNG THƯ', 'Hộ bộ · giữ sổ lương quân'), 'thive': ('NẠP LAN THỊ VỆ', 'Ngự tiền thị vệ'),
    'vunuoi': ('VÚ NUÔI', 'Bế Ngũ a ca'), 'tgvt': ('TIỂU THÁI GIÁM', 'Vĩnh Thọ cung · mang tin'),
}
V, H, X, T, L, D = 'vang', 'hong', 'xanh', 'tim', 'la', 'do'   # màu sticker
DOI_ID = {'L48': {'tieubao': 'tgvt'}, 'L49': {'tieubao': 'tgvt'}}
DOI_VT = {'L35': {'van': 'giua-4'}, 'L36': {'van': 'giua-4'}}   # nữ chính quỳ ngay sau lưng Quý phi (truoc-giua) bị che hết → dịch sang một ô để khán giả thấy   # lượt 48–49: người mang tin là tiểu thái giám khác (Tiểu Bảo đang bị giam)

C = []
def canh(id, ten, nguon, *loi, khuc=None):
    C.append({'id': id, 'ten': ten, 'nguon': nguon, 'loi': [list(x) for x in loi], 'khuc': khuc})

# ======================= HOOK =======================
canh('S1', 'Hook', 'L34',
     ['vqp', 'Quách Thường tại… *thăng *tần *vị! Lưu tần… *xuống *gian *nhỏ!', 'danh', {'b': 0, 'z': 1.12, 'k': [('⬆️ THĂNG VỊ', V, 'thăng'), ('⬇️ GIÁNG CHỦ VỊ', H, 'xuống')]}],
     ['dan', 'Quý phi dám thăng vị, dám giáng cả chủ vị một cung. Hoang đường!', 'kephim', {'n': 'L33', 'b': 'chưa từng nghe', 'z': 1.12, 'nhin': 'luu', 'k': [('🤯 HOANG ĐƯỜNG!', D, 'hoang')]}],
     ['dan', 'Còn Lục Tiểu Vân… đã lâm nguy.', 'kephim', {'n': 'L35', 'b': 'lĩnh phạt', 'z': 1.15, 'nhin': 'van', 'k': [('⚠️ LỤC TIỂU VÂN LÂM NGUY', D, 'lâm')], 'nghi': 0.3}],
     khuc='hook')
# ======================= TẬP TRƯỚC =======================
canh('S2', 'Tập trước', 'L1',
     ['dan', 'Tập trước: than của Dực Khôn bị cắt, kẻ cắt nói đó là lệnh Nhiếp lục cung sự.', 'kephim', {'b': 4, 'k': [('⏪ TẬP TRƯỚC', V, 'tập')]}],
     ['dan', 'Vương Quý phi tát Triệu Quý phi ngay trước mặt Hoàng hậu, rồi bỏ ngang khẩu dụ của Hoàng thượng.', 'kephim', {'n': 'L9', 'b': 0, 'sfx': [('sfx_tat_manh', 'tát')]}],
     ['dan', 'Ở Trữ Tú cung, nàng ép Dao tần nhận lệnh trừ khử Lục Tiểu Vân.', 'kephim', {'n': 'L25', 'b': 1, 'k': [('🎯 TRỪ KHỬ NỮ CHÍNH', D, 'trừ')]}],
     ['dan', 'Dao tần nhận lời, máu rỉ qua kẽ tay. Bạn hay thù, chưa ai biết.', 'kephim', {'n': 'L27', 'b': 12, 'nghi': 0.3}],
     khuc='truoc')
# ======================= TÊN TẬP =======================
canh('S3', 'Tên tập', 'BANDO',
     ['dan', 'Phượng Khuyết Ký. Tập hai: Mượn danh.', 'kephim', {'nghi': 1.7}],
     khuc='tuade')
# ======================= GIỚI THIỆU NHÂN VẬT THEO PHE (~2 phút) =======================
GT = 1.22   # zoom khi giới thiệu từng người (đẩy chậm)
canh('S4', 'Phe Vĩnh Thọ', 'L36',
     ['dan', 'Trước khi vào truyện, cùng điểm qua các phe trong hậu cung.', 'kephim', {'b': 0, 'z': 1.0, 'k': [('👥 CÁC PHE TRONG HẬU CUNG', V, 'các')]}],
     ['dan', 'Phe Vĩnh Thọ cung: Vương Quý phi, nắm quyền Nhiếp lục cung sự, thay Hoàng hậu quản việc hậu cung.', 'kephim', {'b': 0, 'z': GT, 'nhin': 'vqp', 'tag': ['vqp'], 'k': [('👑 QUÝ PHI QUYỀN KHUYNH', V, 'nhiếp')]}],
     ['dan', 'Cha nàng là Quốc sư, anh trai là Đại tướng quân trấn giữ biên ải.', 'kephim', {'b': 0, 'z': GT, 'nhin': 'vqp', 'k': [('🏯 CHA QUỐC SƯ · ANH TƯỚNG QUÂN', T, 'cha')]}],
     ['dan', 'Bên cạnh nàng có cung nữ A Trúc và thái giám Tiểu Bảo.', 'kephim', {'b': 0, 'z': GT, 'nhin': 'atruc', 'tag': ['atruc', 'tieubao']}],
     ['dan', 'Ở cùng Vĩnh Thọ cung còn có Hách Quý nhân, tân nhân vừa được Hoàng thượng ban trâm.', 'kephim', {'n': 'L48', 'b': 0, 'z': GT, 'nhin': 'sat', 'tag': ['sat']}],
     khuc='gioithieu')
canh('S5', 'Phe Khôn Ninh', 'L31',
     ['dan', 'Phe Khôn Ninh cung: Hoàng hậu Đổng Ngạc thị, chính cung. Việc gì xảy ra, Hoàng hậu cũng sai người ghi vào sổ.', 'kephim', {'b': 0, 'z': GT, 'nhin': 'hh', 'tag': ['hh'], 'k': [('📒 VIỆC GÌ CŨNG GHI SỔ', X, 'ghi')]}],
     ['dan', 'Bên Hoàng hậu có cô cô Thẩm Lệ và thái giám Giang Phúc, người giữ sổ.', 'kephim', {'b': 0, 'z': GT, 'nhin': 'thamle', 'tag': ['thamle', 'giangphuc']}],
     khuc='gioithieu')
canh('S6', 'Phe Dực Khôn', 'L36.0',
     ['dan', 'Phe Dực Khôn cung: Triệu Quý phi, người ngoại tộc. Tập trước, nàng bị cắt than, lại bị Vương Quý phi tát giữa điện.', 'kephim', {'b': 0, 'z': GT, 'nhin': 'tqp', 'tag': ['tqp'], 'k': [('🔥 BỊ CẮT THAN · BỊ TÁT', D, 'cắt')]}],
     ['dan', 'Theo hầu nàng có cung nữ Hồng Lăng, Mẫn Nhi, và Hà Đáp ứng vừa bị điều từ Trữ Tú sang.', 'kephim', {'b': 0, 'z': GT, 'nhin': 'honglang', 'tag': ['honglang', 'manhi', 'thuy']}],
     khuc='gioithieu')
canh('S7', 'Trữ Tú', 'L37.1',
     ['dan', 'Trữ Tú cung: Dao tần, cũng là người ngoại tộc. Tập trước, nàng đã nhận lệnh Vương Quý phi… trừ khử nữ chính.', 'kephim', {'b': 0, 'z': GT, 'nhin': 'dao', 'tag': ['dao'], 'k': [('🎭 BẠN HAY THÙ?', H, 'trừ')]}],
     khuc='gioithieu')
canh('S8', 'Diên Hy', 'L38.2',
     ['dan', 'Diên Hy cung: nữ chính Lục Thường tại, tên thật Lục Tiểu Vân. Phẩm vị thấp, nhưng điềm tĩnh và biết nhẫn.', 'kephim', {'b': 0, 'z': GT, 'nhin': 'van', 'tag': ['van', 'tocam'], 'k': [('⭐ NỮ CHÍNH', V, 'nữ')]}],
     ['dan', 'Chủ vị Diên Hy là Lan phi, người luôn che chở nàng.', 'kephim', {'b': 0, 'z': GT, 'nhin': 'lan', 'tag': ['lan']}],
     khuc='gioithieu')
canh('S9', 'Chung Túy · Cảnh Dương', 'L30.0',
     ['dan', 'Chung Túy cung: Lưu tần làm chủ vị, hiền lành, ít nói. Ở cùng là tân nhân Quách Thường tại, rất thích chưng diện.', 'kephim', {'b': 0, 'z': GT, 'nhin': 'luu', 'tag': ['luu', 'nguyet']}],
     ['dan', 'Cảnh Dương cung: Mã Quý nhân, mẹ của Ngũ a ca, sống rất cẩn thận.', 'kephim', {'n': 'L38.1', 'b': 0, 'z': GT, 'nhin': 'ma', 'tag': ['ma']}],
     khuc='gioithieu')
canh('S10', 'Từ Ninh · Dưỡng Tâm', 'L36.1',
     ['dan', 'Đứng trên tất cả là Thái hậu ở Từ Ninh cung, cùng tâm phúc Khang ma ma.', 'kephim', {'b': 0, 'z': GT, 'nhin': 'thaihau', 'tag': ['thaihau', 'khangmama']}],
     ['dan', 'Và Hoàng thượng Tiêu Thừa Diễn ở Dưỡng Tâm điện, bên cạnh là tổng quản Phùng công công.', 'kephim', {'n': 'L37.0', 'b': 0, 'z': GT, 'nhin': 'ht', 'tag': ['ht', 'phung'], 'nghi': 0.5}],
     khuc='gioithieu')

# ======================= CHƯƠNG 1 · BUỔI SÁNG THỈNH AN (L28–37) =======================
canh('S11', 'Chung Túy · áo cáo', 'L28.0',
     ['dan', 'Chương một. Buổi sáng thỉnh an.', 'kephim', {'n': 'L28', 'b': 0, 'z': 1.0, 'chuong': (1, 'BUỔI SÁNG THỈNH AN', 'Giờ Mão · Khôn Ninh cung'), 'nghi': 0.5}],
          ['dan', 'Giờ Mão ở Chung Túy cung, Quách Thường tại khoác lên mình chiếc áo lông cáo… của Lưu tần.', 'ke', {'n': 'L30.0', 'b': 0, 'k': [('🦊 ÁO CỦA AI?', V, 'áo')]}],
     ['nguyet', 'Áo này ấm thật, tạ ơn Lưu tần tỷ tỷ nhường lại.', 'ngot', {'b': 'ấm thật'}],
     ['luu', 'Muội muội thích thì cứ mặc, trời lạnh, đừng để nhiễm hàn.', 'lanh', {'b': 4}])
canh('S12', 'Trước cửa Khôn Ninh', 'L28',
     ['dan', 'Trước cửa Khôn Ninh cung, Dao tần tay còn quấn vải, chủ động đến làm quen với nữ chính.', 'ke', {'b': 0}],
     ['van', 'Tần thiếp bái kiến Dao tần nương nương.', 'lanh', {'b': 2}],
     ['dao', 'Từ nay tỷ muội ta… đi chung một đường.', 'ngot', {'b': 10, 'k': [('🤝 KHĂN TAY KẾT THÂN', V, 'từ')]}],
     ['thamle', 'Lục Thường tại, trong điện nóng, để nô tỳ giữ áo choàng giúp người.', 'lanh', {'n': 'L29', 'b': 'giữ áo choàng', 'k': [('👀 THẨM LỆ BÁM SÁT NỮ CHÍNH', H, 'giữ')]}],
     ['van', 'Tạ ơn cô cô, tần thiếp tự giữ được.', 'lanh', {'b': 5}],
     ['dan', 'Vương Quý phi tới. Dao tần lập tức quay sang đón nàng.', 'ke', {'n': 'L30', 'b': 0}],
     ['dao', 'Quý phi nương nương, để tần thiếp mở đường cho người.', 'ngot', {'b': 5, 'k': [('🎭 VỪA KẾT THÂN, VỪA NỊNH', T, 'mở')]}])
canh('S13', 'Ai đến muộn', 'L31',
     ['dan', 'Trong chính điện, Hoàng hậu đã ngồi trên. Người của Chung Túy cung vẫn chưa thấy đâu.', 'ke', {'b': 0}],
     ['vqp', 'Quách thị và Lưu muội… sao vẫn *chưa *tới nhỉ?', 'mia', {'b': 0}],
     ['dao', 'Quách muội muội mới có áo mới, e mải soi gương nên chậm chân.', 'ngot', {'b': 'soi gương', 'k': [('😏 "MẢI SOI GƯƠNG"', H, 'soi')]}],
     ['_', '', '', {'b': 'đệm lót', 'dai': 1.7, 'k': [('🧡 NỮ CHÍNH ĐẶT ĐỆM CHO LƯU TẦN', L)]}],
     ['giangphuc', 'Lưu tần nương nương, Quách Thường tại đến!', 'xuong', {'b': 12}],
     ['nguyet', 'Thần thiếp đến muộn, xin Hoàng hậu thứ tội.', 'so', {'b': 16}],
     ['hh', 'Áo cáo này là hàng Nội Vụ Phủ phát cho Chung Túy cung. Ai ban cho muội?', 'lanh', {'b': 'Áo cáo này', 'k': [('❓ AI BAN ÁO?', V, 'ai')]}],
     ['vqp', 'Triệu Quý phi, Lan phi, Mã Quý nhân, Hà Đáp ứng… đâu hết rồi? Hoàng hậu quản hậu cung thế này sao? Ai không đến thỉnh an… *phạt *năm *tháng bổng lộc!', 'danh', {'n': 'L32', 'b': 0, 'k': [('💰 PHẠT 5 THÁNG BỔNG', V, 'phạt')]}],
     ['nguyet', 'Là… Lưu tần tỷ tỷ cho thần thiếp mượn.', 'so', {'b': 'mượn'}],
     ['hh', 'Mượn? Lưu tần, áo của muội, muội nói xem.', 'lanh', {'b': 'muội nói xem'}],
     ['luu', 'Tần thiếp… không dám đòi lại.', 'sau', {'b': 'đòi lại', 'k': [('😶 "KHÔNG DÁM ĐÒI"', X, 'không')]}])
canh('S14', 'Thăng vị', 'L33',
     ['vqp', 'Quách Thường tại biết cách chưng diện. Theo lệnh bổn cung… *thăng *lên *tần *vị! Chính điện, nhường cho Quách muội.', 'danh', {'b': 0, 'k': [('⬆️ "THĂNG TẦN VỊ"', V, 'thăng')]}],
     ['hh', 'Thăng vị là việc của Hoàng thượng và bổn cung. Giang Phúc, ghi lại.', 'lanh', {'b': 'chưa từng nghe', 'k': [('📒 GHI SỔ: CHƯA CÓ CHỈ DỤ', X, 'ghi')]}],
     ['vqp', 'Quách muội lên chính điện, Lưu tần… *xuống *gian *nhỏ. Bổn cung mệt rồi, đi thôi.', 'lanh', {'n': 'L34', 'b': 0, 'k': [('🏚️ LƯU TẦN → GIAN NHỎ', T, 'xuống')]}],
     ['hh', 'Giang Phúc, ghi cả câu cuối của Quý phi.', 'lanh', {'b': 'ghi cả câu cuối', 'k': [('📒 GHI CẢ CÂU CUỐI', X, 'ghi')]}],
     ['van', 'Xin Hoàng hậu cho Lưu tần tỷ tỷ đứng dậy, tỷ ấy quỳ đã lâu.', 'lanh', {'b': 'Lưu tần tỷ tỷ', 'k': [('🙏 NỮ CHÍNH XIN THAY', L, 'xin')]}])
canh('S15', 'Phạt quỳ ba canh giờ', 'L35',
     ['dan', 'Quý phi ra tới sân. Lúc ấy nữ chính đang đỡ Lưu tần, chưa kịp hành lễ.', 'ke', {'b': 0}],
     ['vqp', 'Lục Thường tại không thỉnh an khi bổn cung rời đi. Phạt quỳ đọc tôn ti… *ba *canh *giờ!', 'danh', {'b': 0, 'k': [('❄️ QUỲ 3 CANH GIỜ', D, 'quỳ')]}],
     ['van', 'Tần thiếp lĩnh phạt. Lúc ấy, tay tần thiếp còn đang đỡ Lưu tần tỷ tỷ.', 'lanh', {'b': 'lĩnh phạt', 'k': [('✋ THẨM LỆ NẮM CỔ TAY DÒ XÉT', V, 'lúc')]}],
     ['vqp', 'A Trúc, mua chuộc một tên thích khách, nằm dưới gầm giường Lục Tiểu Vân. Đêm nay… *bắt *gian.', 'thi', {'n': 'L36', 'b': 0, 'z': 1.08, 'k': [('🗡️ KẾ BẮT GIAN 🤫', D, 'thích')]}],
     ['atruc', 'Nô tỳ… xin lĩnh mệnh.', 'sau'],
     ['thamle', 'Tố Cầm, trong tay áo ngươi giấu gì?', 'lanh', {'b': 'trong tay áo ngươi giấu'}],
     ['tieubao', 'Thẩm cô cô, đây là sân Khôn Ninh hay Thận Hình Ty?', 'quat', {'b': 'công đường', 'sfx': [('sfx_dap', 0)], 'k': [('🪓 QUẤT TAY THẨM LỆ', H, 'thẩm')]}],
     ['phung', 'Hoàng thượng giá lâm!', 'xuong', {'b': 'giá lâm', 'sfx': [('sfx_trong', 0)]}],
     ['ht', 'Ngày đông ba canh giờ, đầu gối nàng còn dùng được không?', 'lanh', {'b': 'Ngày đông'}],
     ['ht', 'Rút còn một canh. Ban lò sưởi tay của trẫm cho Lục Thường tại.', 'lanh', {'b': 'Rút còn', 'k': [('⏱️ 3 CANH → 1 CANH', L, 'rút'), ('🔥 LÒ SƯỞI NGỰ BAN', V, 'ban')]}],
     ['ht', 'Quý phi đừng thay trẫm thăng vị cho ai. Giờ Ngọ, đến Dưỡng Tâm điện.', 'lanh', {'b': 'Giờ Ngọ', 'k': [('⚠️ BỊ CẢNH CÁO', H, 'đừng')]}])
canh('S16', 'Bỏ triều phục', 'L37',
     ['vqp', 'Đến thỉnh an Hoàng thượng, rồi đến Thái hậu. Đi thôi.', 'lanh', {'b': 0, 'k': [('👘 BỎ TRIỀU PHỤC, MẶC GIẢN DỊ', T, 'đến')]}],
     ['thamle', 'Quý phi cởi triều phục ngay giữa sân Hoàng hậu, ghi cho rõ.', 'lanh', {'b': 4}],
     ['giangphuc', 'Thẩm Lệ, vật Hoàng thượng ngự ban, ngươi dám động vào sao?', 'quat', {'b': 'dám động vào', 'k': [('😮 GIANG PHÚC CHẶN THẨM LỆ', V, 'vật')]}],
     ['phung', 'Khẩu dụ: Lục Thường tại về Diên Hy, không cần quỳ nữa.', 'xuong', {'b': 'Khẩu dụ', 'k': [('📒 SỔ KHÔN NINH → HOÀNG THƯỢNG', X, 'khẩu')]}])
# ---- trong buổi sáng ấy (mỗi nơi một cảnh trọn) ----
canh('S17', 'Nội Vụ Phủ · than xỉ', 'L28.1',
     ['dan', 'Trong lúc đó, ở Nội Vụ Phủ, than phát bù cho Dực Khôn, bẻ ra toàn là xỉ.', 'ke', {'cung': 1, 'b': 0, 'tag': ['badu', 'tienquansu'], 'k': [('⚫ THAN LẪN XỈ', T, 'xỉ')]}],
     ['badu', 'Nửa sọt toàn xỉ, ta mang cả sọt sang Khôn Ninh!', 'quat', {'b': 'Nửa sọt'}],
     ['tienquansu', 'Hàng nhập kho từ sớm, ngươi muốn vu thì phải có chứng.', 'lanh', {'n': 'L30.1', 'b': 3}])
canh('S18', 'Dực Khôn · cả buổi sáng', 'L31.0',
     ['dan', 'Còn ở Dực Khôn cung, Triệu Quý phi cáo bệnh, không đi thỉnh an.', 'ke', {'cung': 1, 'b': 0}],
     ['tqp', 'Báo Khôn Ninh, ta nhức đầu, không đi. Hôm qua nhục chưa đủ sao?', 'quat', {'b': 1, 'k': [('🤕 CÁO BỆNH', T, 'nhức')]}],
     ['tqp', 'Nội Vụ Phủ phát cho bổn cung thứ này sao? Hồng Lăng, ngươi run cái gì?', 'quat', {'n': 'L34.0', 'b': 5}],
     ['dan', 'Sau kho, Tiền quản sự dúi bạc, dụ Hồng Lăng trốn qua cửa tây.', 'ke', {'n': 'L35.1', 'b': 'Cầm lấy', 'k': [('💰 DỤ BỎ TRỐN', V, 'dúi')]}],
     ['tqp', 'Chỉ có mình ngươi nhớ đến bổn cung.', 'sau', {'n': 'L36.0', 'b': 'Chỉ có mình'}],
     ['dao', 'Người ta nói, lệnh cắt than… là từ Vĩnh Thọ cung.', 'ngot', {'b': 'người ta nói', 'k': [('🔥 DAO TẦN CHÂM LỬA', H, 'người')]}],
     ['tqp', 'Giờ Dậu, bọc xỉ này mang đến Từ Ninh, tâu Thái hậu bổn cung bị cắt than!', 'quat', {'b': 12, 'k': [('⏰ GIỜ DẬU · TỪ NINH', V, 'giờ')]}])
canh('S19', 'Kính Sự Phòng · Dưỡng Tâm', 'L31.2',
     ['phung', 'Khẩu dụ của Hoàng thượng: thẻ Vĩnh Thọ cung… tạm úp xuống.', 'xuong', {'cung': 1, 'tag': ['tieulotu'], 'k': [('🃏 ÚP THẺ VĨNH THỌ', H, 'úp')]}],
     ['dan', 'Úp thẻ: Hoàng thượng không lật thẻ Quý phi nữa.', 'sau', {'k': [('💔 THẤT SỦNG?', T, 'không')]}],
     ['ht', 'Lấy sổ phát lương của Hộ bộ. Đừng để ai biết là trẫm cần.', 'lanh', {'n': 'L32.1', 'b': 'Hộ bộ', 'k': [('📜 SỔ LƯƠNG HỘ BỘ 🤫', V, 'sổ')]}],
     ['tieulotu', 'Có kẻ đưa nửa lượng bạc, nhờ báo Tiểu Bảo: thẻ Vĩnh Thọ sẽ được lật.', 'so', {'n': 'L37.0', 'b': 'có kẻ nhờ', 'k': [('🃏 TIN GIẢ VỀ THẺ', H, 'có')]}],
     ['ht', 'Kẻ nào nhờ? Nói tên.', 'lanh', {'b': 7}],
     ['tieulotu', 'Nô tài chỉ thấy một tiểu thái giám áo xám, mặt lạ.', 'so', {'b': 'áo xám', 'k': [('👤 THÁI GIÁM ÁO XÁM, MẶT LẠ', T, 'áo')]}])
canh('S20', 'Từ Ninh · gói bột', 'L35.2',
     ['dan', 'Ở Từ Ninh cung, Thái hậu nhận một gói bột nâu, rơi từ tay Chu thái y.', 'ke', {'cung': 1, 'b': 'lấy ở đâu', 'tag': ['lamvienphan'], 'k': [('⚠️ GÓI BỘT NÂU', D, 'gói')]}],
     ['thaihau', 'Giờ Dậu, hai Quý phi đến Từ Ninh. Ai gia muốn nghe chính miệng nàng.', 'lanh', {'n': 'L36.1', 'b': 'Giờ Dậu'}])
canh('S21', 'Ngự Hoa Viên · cây trâm', 'L36.2',
     ['sat', 'Lan phi sao biết chuyện trâm?', 'lanh', {'cung': 1, 'b': 'sao biết chuyện trâm'}],
     ['lan', 'Vĩnh Thọ cung có người… không muốn trâm ấy yên.', 'lanh', {'b': 'không muốn trâm', 'k': [('💍 TRÂM NGỰ BAN CỦA HÁCH QUÝ NHÂN', X, 'trâm')]}],
     ['sat', 'Tần thiếp tự biết lo thân.', 'lanh', {'b': 11}])
canh('S22', 'Trữ Tú · con tin', 'L37.1',
     ['dao', 'Tiểu Thất nói ngươi từng nghe vài chữ ở Vĩnh Thọ cung. Chữ nào?', 'ngot', {'cung': 1, 'b': 5, 'tag': ['tieuthat']}],
     ['thuy', 'Tần thiếp chỉ nghe loáng thoáng, không dám bịa đặt.', 'so', {'b': 8}],
     ['dao', 'Tiểu Thất ở lại Trữ Tú. Ngươi về Dực Khôn, chỉ mang theo miệng kín.', 'lanh', {'b': 'Tiểu Thất ở lại', 'k': [('🔒 GIỮ NGƯỜI LÀM CON TIN', T, 'tiểu')]}])

# ======================= CHƯƠNG 2 · TRƯA (L38–42) =======================
canh('S23', 'Từ Ninh · tạm đình quyền', 'L38',
     ['dan', 'Chương hai. Lời khai và tấm thẻ.', 'kephim', {'b': 0, 'z': 1.0, 'chuong': (2, 'LỜI KHAI VÀ TẤM THẺ', 'Giờ Tỵ – giờ Mùi · Từ Ninh, Dưỡng Tâm'), 'nghi': 0.5}],
     ['dan', 'Quý phi mặc giản dị, đến thẳng Từ Ninh cung thỉnh an Thái hậu.', 'ke', {'b': 0}],
     ['vqp', 'Thần thiếp thỉnh an Thái hậu. Thái hậu vạn phúc kim an.', 'lanh', {'b': 0}],
     ['thaihau', 'Ăn mặc thế này là định cho ai xem? Từ giờ đến giờ Dậu, mọi lệnh của con… tạm đình.', 'lanh', {'b': 'tạm đình', 'k': [('⛔ TẠM ĐÌNH QUYỀN', D, 'tạm'), ('❌ THU HỒI LỆNH THĂNG QUÁCH', V, 'từ')]}],
     ['thaihau', 'Hoàng thượng triệu con giờ Ngọ. Đi đi, giờ Dậu ai gia đợi ở đây.', 'lanh', {'b': 18}])
canh('S24', 'Dưỡng Tâm · hầu chờ', 'L39',
     ['dan', 'Giờ Ngọ, Dưỡng Tâm điện. Hoàng thượng chưa về, chỉ để lại khẩu dụ.', 'ke', {'b': 0}],
     ['phung', 'Khẩu dụ: Quý phi vào điện hầu chờ, nghĩ lại chuyện thăng vị.', 'xuong', {'b': 'hầu chờ', 'k': [('🧎 HẦU CHỜ · NGHĨ LẠI', V, 'hầu')]}],
     ['tieubao', 'Lộ Tử? Sao huynh ở đây?', 'so', {'b': 8}],
     ['tieulotu', 'Đừng nhìn ta! Ta bị oan, có kẻ gài thẻ!', 'khoc', {'b': 'Đừng nhìn', 'k': [('🃏 GÀI THẺ', H, 'gài')]}],
     ['vqp', 'Hoàng thượng… bao lâu nữa mới tới?', 'lanh', {'n': 'L40', 'b': 0, 'k': [('😤 "KHÔNG ĐỢI LÂU ĐƯỢC"', V, 'bao')]}],
     ['ht', 'Nàng không đợi được lâu? Trẫm cũng không rảnh để nàng đợi.', 'lanh', {'b': 'không rảnh'}],
     ['ht', 'Tiểu Lộ Tử, đối chất ngay trước mặt Quý phi.', 'lanh', {'b': 'đối chất', 'k': [('⚔️ ĐỐI CHẤT', H, 'đối')]}])
canh('S25', 'Che hay bỏ', 'L41',
     ['vqp', 'Không biết… có chuyện gì, Hoàng thượng nhỉ?', 'lanh', {'b': 0}],
     ['ht', 'Nàng không biết? Vậy để Tiểu Lộ Tử nói cho nàng biết.', 'lanh', {'b': 2}],
     ['tieulotu', 'Nô tài nhận thẻ từ tay người ta, nói là Tiểu Bảo ca dặn!', 'khoc', {'b': 'nhận thẻ'}],
     ['ht', 'Thẻ bị gài tin giả, người của nàng lại là kẻ đưa thẻ. Nàng nghĩ trẫm nên tin ai?', 'lanh', {'b': 'nên tin ai', 'k': [('❓ TRẪM NÊN TIN AI?', V, 'tin')]}],
     ['tieubao', 'Nô tài chưa từng đưa gì cho huynh ấy!', 'khoc', {'b': 'chưa từng đưa'}],
     ['tieulotu', 'Huynh nói dối! Huynh nhét bạc vào tay ta!', 'quat', {'b': 'nói dối', 'k': [('💰 "NHÉT BẠC"', V, 'nhét')]}],
     ['ht', 'Ngẩng đầu lên, nhìn trẫm. Người này là người của nàng… nàng muốn *che, hay muốn *bỏ?', 'lanh', {'b': 'Ngẩng đầu', 'z': 1.08, 'k': [('CHE 🛡️ HAY BỎ ❌?', H, 'che')], 'nghi': 0.6}])
canh('S26', 'Thẻ giả', 'L42',
     ['vqp', 'Thần thiếp muốn nghe… đó là *thẻ *gì?', 'lanh', {'b': 0}],
     ['ht', 'Thẻ ghi nàng cáo bệnh. Trẫm chưa từng nhận tin ấy từ nàng.', 'lanh', {'b': 'ghi nàng cáo bệnh', 'k': [('🃏 THẺ GIẢ: "QUÝ PHI CÁO BỆNH"', H, 'thẻ')]}],
     ['tieulotu', 'Chính là thẻ này! Người đưa che mặt, tay áo dính mực!', 'quat', {'b': 'Chính là thẻ', 'k': [('🖋️ TAY ÁO DÍNH MỰC', V, 'tay')]}],
     ['dan', 'Tiểu Bảo lao vào đánh, cả điện hỗn loạn.', 'ke', {'b': 'Hất tay A Trúc', 'sfx': [('sfx_dap', 'đánh')], 'k': [('📄 LÂM VIỆN PHÁN GIẤU GIẤY', T, 'cả')]}],
     ['ht', 'Tiểu Bảo, tra ba ngày. Nàng, ba ngày không được động tới thẻ.', 'lanh', {'b': 'tra đủ ba ngày', 'k': [('⛓️ TIỂU BẢO BỊ GIAM', D, 'tiểu')]}])
# ---- trong lúc đó ----
canh('S27', 'Cảnh Dương · Ngũ a ca', 'L38.1',
     ['ma', 'Tú Châu, cho chó trong viện nếm trước.', 'lanh', {'b': 'chó', 'k': [('🐕 YẾN SÀO CỦA DAO TẦN: CHO CHÓ NẾM', V, 'chó')]}],
     ['dao', 'Giấy đỏ của Khôn Ninh, muội đốt không sạch rồi.', 'lanh', {'n': 'L41.1', 'b': 'đốt không sạch', 'k': [('📃 GIẤY ĐỎ KHÔN NINH', D, 'giấy')]}],
     ['ma', 'Tần thiếp không biết giấy gì cả!', 'so', {'b': 7}],
     ['dao', 'Cháy rồi thì tốt, nhưng người thấy nó cháy thì không cháy theo được.', 'doa', {'b': 9}],
     ['thaihau', 'Ai gia không hỏi ngươi đốt, ai gia hỏi trong đó viết gì.', 'lanh', {'n': 'L41.3', 'b': 'không hỏi ngươi đốt'}],
     ['ma', 'Giấy ấy… đòi giao Ngũ a ca cho Hoàng hậu nuôi.', 'khoc', {'b': 'Giấy ấy hỏi'}],
     ['thaihau', 'Từ nay, Ngũ a ca về Từ Ninh. Ai gia tự nuôi.', 'lanh', {'b': 'Từ nay Ngũ', 'k': [('👶 NGŨ A CA → TỪ NINH', V, 'ngũ')]}])
canh('S28', 'Diên Hy · phúc hay họa', 'L38.2',
     ['van', 'Nương nương, Hoàng thượng ban lò sưởi, chẳng biết là phúc hay họa.', 'lanh', {'cung': 1, 'b': 4}],
     ['lan', 'Phúc hay họa, còn xem ngươi cầm thế nào.', 'lanh', {'b': 'Phúc hay họa còn', 'k': [('🍀 LÒ SƯỞI: PHÚC HAY HỌA?', L, 'phúc')]}])
canh('S29', 'Dưỡng Tâm · nét chữ', 'L38.3',
     ['ht', 'Chữ này không phải chữ Tiểu Bảo.', 'lanh', {'cung': 1, 'b': 'không phải chữ Tiểu Bảo', 'k': [('✍️ "KHÔNG PHẢI CHỮ TIỂU BẢO"', X, 'chữ')]}],
     ['ht', 'Lan Nhược, nàng vì Lục Thường tại mà đến, hay vì Vĩnh Thọ cung?', 'lanh', {'n': 'L39.3', 'b': 3}],
     ['lan', 'Thần thiếp chỉ lo Hoàng thượng đêm qua lao lực.', 'lanh', {'b': 4}],
     ['ht', 'Chữ gài tin nghiêng trái, giống chữ nàng viết. Lan phi, cấm túc ba ngày.', 'lanh', {'b': 'nghiêng bên trái', 'k': [('❓ LAN PHI BỊ NGHI', T, 'chữ'), ('🔒 CẤM TÚC 3 NGÀY', X, 'cấm')]}])
canh('S30', 'Dực Khôn · hương Trữ Tú', 'L39.0',
     ['tienquansu', 'Nô tài đến đòi người, nghe nói cung nữ này trộm than.', 'lanh', {'cung': 1, 'b': 1}],
     ['badu', 'Kẻ trộm chính là hắn, hộp gỗ trầm của hắn đầy bạc nén!', 'quat', {'b': 2}],
     ['tqp', 'Giấy dầu có hương Trữ Tú cung! Ba Đồ, trói cả hai!', 'quat', {'b': 'hương của Trữ Tú', 'k': [('🌸 HƯƠNG TRỮ TÚ', H, 'hương')]}])
canh('S31', 'Chung Túy · nữ chính đứng ra', 'L39.1',
     ['nguyet', 'Quý phi nói muội ở chính điện, thì mặc gì cũng xứng.', 'ngot', {'cung': 1, 'b': 1}],
     ['van', 'Lệnh thăng vị đã bị thu hồi. Áo này, chớ khoe quá sớm.', 'lanh', {'b': 'chớ khoe', 'k': [('💪 NỮ CHÍNH ĐỨNG RA', L, 'lệnh')]}],
     ['nguyet', 'Ngươi là ai mà dám dạy ta?', 'quat', {'b': 'dám dạy ta'}],
     ['luu', 'Muội muội, đây là Chung Túy cung, ta vẫn là chủ vị.', 'lanh', {'b': 'chủ vị', 'k': [('🏠 "TA VẪN LÀ CHỦ VỊ"', L, 'chủ')]}])
canh('S32', 'Trữ Tú · tai mắt', 'L40.0',
     ['dao', 'Hà muội muội, hôm qua nàng đổi cung, hôm nay đã quên ai giữ mạng cho nàng?', 'doa', {'cung': 1, 'b': 1}],
     ['dao', 'Ở Dực Khôn, mắt nàng là mắt ta, tai nàng là tai ta.', 'doa', {'b': 'mắt nàng', 'k': [('👁️ CÀI TAI MẮT VÀO DỰC KHÔN', T, 'mắt')]}],
     ['dao', 'Chiều nay nàng ngồi cạnh Triệu Quý phi, thấy gì nghe gì đều nhớ kỹ.', 'lanh', {'b': 8}])
canh('S33', 'Khôn Ninh · Triệu Quý phi', 'L40.2',
     ['tqp', 'Nương nương muốn bao che cho Vĩnh Thọ cắt than, bổn cung sẽ tâu thẳng Thái hậu!', 'quat', {'cung': 1, 'b': 6}],
     ['hh', 'Giang Phúc, ghi Dực Khôn quát tháo trong điện. Hồng Lăng giao Thận Hình Ty.', 'lanh', {'b': 11, 'k': [('⛓️ HỒNG LĂNG → THẬN HÌNH TY', D, 'hồng')]}])
canh('S34', 'Trâm bạc · kẻ khai thứ nhất', 'L42.0',
     ['dan', 'Cây trâm bạc ở Dực Khôn: mũi ngả đen, đuôi khắc chữ Trữ Tú.', 'ke', {'cung': 1, 'b': 'mũi trâm ngả', 'k': [('🪡 TRÂM BẠC NGẢ ĐEN', T, 'cây'), ('🌸 KHẮC "TRỮ TÚ"', H, 'đuôi')]}],
     ['tienquansu', 'Tiểu nhân chỉ làm theo lệnh… Nhiếp lục cung sự!', 'khoc', {'n': 'L42.1', 'b': 'Nhiếp lục', 'k': [('🗣️ KẺ KHAI THỨ NHẤT', V, 'nhiếp')]}],
     ['thamle', 'Ký tên vào đi, ngươi sẽ được sống.', 'doa', {'n': 'L42.2', 'b': 'Ký tên', 'k': [('📝 LỜI KHAI VIẾT SẴN: "VĨNH THỌ"', D, 'ký')]}],
     ['honglang', 'Nô tỳ chưa từng nghe lệnh của Vĩnh Thọ cung…', 'so', {'b': 'chưa từng nghe lệnh', 'k': [('🙅 "CHƯA TỪNG NGHE LỆNH"', X, 'chưa')]}],
     ['thamle', 'Dực Khôn đã bỏ ngươi, đừng cố che cho kẻ khác.', 'doa', {'b': 6}])

# ======================= CHƯƠNG 3 · GIỜ DẬU (L43–47) =======================
canh('S35', 'Hộp xỉ trước Từ Ninh', 'L43',
     ['dan', 'Chương ba. Giờ Dậu ở Từ Ninh cung.', 'kephim', {'b': 0, 'z': 1.0, 'chuong': (3, 'GIỜ DẬU Ở TỪ NINH', 'Thái hậu phân xử vụ than'), 'nghi': 0.5}],
     ['dan', 'Đúng giờ Dậu, Vương Quý phi, Triệu Quý phi và Hoàng hậu cùng đến Từ Ninh.', 'ke', {'b': 0}],
     ['khangmama', 'Thái hậu đang bận. Xin ba vị chờ ngoài này.', 'lanh', {'b': 'Thái hậu đang'}],
     ['tqp', 'Chờ ư? Bổn cung ôm cả hộp xỉ tới đây, để chờ sao!', 'quat', {'b': 'ôm cả hộp xỉ', 'sfx': [('sfx_vo', 'chờ')], 'k': [('💥 HỘP XỈ', T, 'hộp')]}],
     ['hh', 'Trước cửa Từ Ninh mà ném đồ, Triệu Quý phi, e là thất lễ.', 'lanh', {'b': 'ném đồ'}],
     ['phung', 'Hoàng thượng giá lâm!', 'xuong', {'b': 'Bước qua mép', 'sfx': [('sfx_trong', 0)]}],
     ['ht', 'Mẫn Nhi, vật ngươi giấu trong ngực, đưa đây.', 'lanh', {'b': 'vật ngươi vừa giấu', 'k': [('🪡 THU TRÂM BẠC', X, 'vật')]}],
     ['ht', 'Vào điện, nàng chỉ nói chuyện than. Thẻ Vĩnh Thọ… không một chữ.', 'lanh', {'b': 'chỉ nói chuyện than', 'k': [('🤐 "KHÔNG MỘT CHỮ"', H, 'không')]}])
canh('S36', 'Vào điện trước', 'L44',
     ['vqp', 'Thỉnh an Thái hậu, Hoàng thượng, Hoàng hậu vạn an.', 'lanh', {'b': 0}],
     ['tqp', 'Vương Quý phi, trước mặt Thái hậu, bổn cung xem ngươi chối thế nào!', 'quat', {'b': 'chối thế nào', 'k': [('😤 "XEM NGƯƠI CHỐI"', H, 'chối')]}],
     ['ht', 'Triệu Quý phi, trẫm vừa nói gì?', 'lanh', {'b': 'trẫm vừa nói gì'}],
     ['ht', 'Vương Quý phi, vào trước. Trẫm muốn nhìn nàng nói chuyện than.', 'lanh', {'b': 'vào trước'}])
canh('S37', 'Dụ ý tiết kiệm', 'L45',
     ['ht', 'Nói đi. Ai bảo nàng cắt than của Dực Khôn?', 'lanh', {'b': 'Nói đi', 'k': [('🔥 AI CẮT THAN?', D, 'ai')]}],
     ['vqp', 'Thật ra… đây là dụ ý của thần thiếp. Hậu cung tiêu xài xa hoa, thần thiếp muốn… *tiết *kiệm. Mong Hoàng thượng minh xét.', 'sau', {'n': 'L46', 'b': 0, 'z': 1.08, 'k': [('😢 "DỤ Ý TIẾT KIỆM"', X, 'tiết')]}],
     ['tqp', 'Cắt than của bổn cung, mà gọi là tiết kiệm sao!', 'quat', {'b': 'gọi là tiết kiệm'}],
     ['ht', 'Nàng là Nhiếp lục cung sự, không phải Nội Vụ Phủ. Họ Vương… đừng tính sai.', 'lanh', {'b': 'Họ Vương', 'k': [('🧊 "HỌ VƯƠNG… ĐỪNG TÍNH SAI"', H, 'họ')]}],
     ['ht', 'Triệu Quý phi, than ấy lấy từ kho riêng của trẫm.', 'lanh', {'b': 'kho riêng', 'k': [('🎁 THAN TỪ KHO RIÊNG', V, 'kho')]}],
     ['ht', 'Sổ ấy, tối nay trẫm đọc trước.', 'lanh', {'b': 'tối nay trẫm đọc', 'k': [('📕 "SỔ ẤY, TRẪM ĐỌC TRƯỚC"', X, 'sổ')]}])
canh('S38', 'Khẩu dụ ban thưởng', 'L47',
     ['vqp', 'Mong Hoàng thượng minh xét.', 'sau', {'b': 0}],
     ['ht', 'Đứng dậy đi. Quỳ giữa đống xỉ này trẫm nhìn không nổi.', 'lanh', {'b': 2}],
     ['ht', 'Ném đồ, hất tay Hoàng hậu, gạt gậy Khang ma ma. Ba lần bất kính.', 'lanh', {'b': 'Ba lần bất kính', 'k': [('3 LẦN BẤT KÍNH ❌', D, 'ba')]}],
     ['phung', 'Khẩu dụ: Triệu Quý phi chép kinh, phạt bổng. Vương Quý phi, ban áo hồ ly trắng. Hoàng hậu, ban ngọc như ý.', 'xuong', {'b': 'Khẩu dụ', 'k': [('📜 CHÉP KINH + PHẠT BỔNG', T, 'chép'), ('🤍 ÁO HỒ LY TRẮNG', V, 'áo'), ('💎 NGỌC NHƯ Ý', X, 'ngọc')]}],
     ['ht', 'Chuyện nàng làm mấy hôm nay, trẫm nhớ rõ từng việc.', 'lanh', {'b': 'nhớ rõ', 'k': [('🤫 "TRẪM NHỚ RÕ TỪNG VIỆC"', H, 'nhớ')]}],
     ['khangmama', 'Ý chỉ Thái hậu: quyền Nhiếp lục cung sự… tạm đình thêm sáu ngày.', 'lanh', {'b': 'ý chỉ', 'k': [('⛔ ĐÌNH QUYỀN THÊM 6 NGÀY', D, 'tạm')]}])
# ---- trong lúc đó ----
canh('S39', 'Phủ Quốc sư', 'L43.1',
     ['dan', 'Trong lúc đó, ngoài cung, ở phủ Quốc sư: cha, mẹ và anh trai của Quý phi.', 'kephim', {'cung': 1, 'b': 0, 'tag': ['quocsu', 'vuongphunhan'], 'k': [('🏯 NGOÀI CUNG · NHÀ HỌ VƯƠNG', V, 'phủ')]}],
     ['quocsu', 'Vĩnh Thọ úp thẻ rồi, con bé phải nhẫn.', 'lanh', {'b': 'phải nhẫn', 'k': [('🤐 "CON BÉ PHẢI NHẪN"', X, 'nhẫn')]}],
     ['vuongphunhan', 'Con bé gầy lắm rồi…', 'khoc', {'b': 'gầy lắm'}],
     ['vuongtuong', 'Em ta bị úp thẻ, mà cha còn bảo nhẫn?', 'quat', {'b': 'Nhẫn nhịn', 'tag': ['vuongtuong']}],
     ['quocsu', 'Biên ải chưa có lương, ngươi đòi động đến Hoàng thượng?', 'quat', {'b': 'Biên ải', 'k': [('⚔️ BIÊN ẢI THIẾU LƯƠNG', D, 'biên')]}])
canh('S40', 'Diên Hy · bỏ quân', 'L46.2',
     ['van', 'Tạ ơn nương nương ban thuốc. Thần thiếp không dám quên.', 'lanh', {'cung': 1, 'b': 3}],
     ['lan', 'Muốn thắng, đừng giữ quân… mà hãy bỏ quân.', 'lanh', {'b': 'Muốn thắng', 'k': [('♟️ BỎ QUÂN', V, 'bỏ')]}],
     ['van', 'Nương nương muốn thần thiếp bỏ ai?', 'lanh', {'b': 'bỏ ai'}])
canh('S41', 'Thận Hình Ty · bát cháo', 'L46.3',
     ['dao', 'Tỷ muội cùng chủ, ta tới đưa bát cháo.', 'ngot', {'cung': 1, 'b': 1, 'tag': ['bichha']}],
     ['honglang', 'Nô tỳ… vẫn chưa hề ký tên.', 'so', {'b': 'chưa ký', 'k': [('✋ "CHƯA KÝ"', X, 'chưa')]}],
     ['dao', 'Người lỡ lời, thì không sống được lâu.', 'doa', {'b': 'lỡ lời', 'k': [('🥣 BÁT CHÁO VÀO NGỤC', H, 'người')]}])
canh('S42', 'Kẻ khai thứ hai', 'L47.0',
     ['chuthaiy', 'Thần chỉ làm theo lệnh Nhiếp lục cung sự!', 'khoc', {'cung': 1, 'b': 'Thần chỉ', 'tag': ['dothaiy'], 'k': [('🗣️ KẺ KHAI THỨ HAI', V, 'thần')]}],
     ['dothaiy', 'Bẩm Thái hậu, sổ phát dược không thiếu một vị nào.', 'lanh', {'b': 'không thiếu', 'k': [('📗 SỔ KHÔNG THIẾU', L, 'không')]}],
     ['thaihau', 'Lời vừa rồi, ai gia nhớ từng chữ.', 'lanh', {'b': 11}])
canh('S43', 'Tây trường nhai · áo mượn', 'L47.1',
     ['dao', 'Quách muội đi vội thế, quên lễ với tần vị sao?', 'mia', {'cung': 1, 'b': 3}],
     ['dao', 'Áo mượn, lời hứa thăng vị cũng mượn. Chỉ còn thể diện là của muội.', 'mia', {'b': 'Áo mượn', 'k': [('🧥 ÁO MƯỢN · LỜI HỨA CŨNG MƯỢN', V, 'áo')]}],
     ['dao', 'Chép lại từng chữ Quý phi hứa với muội. Sớm muộn có người cần.', 'lanh', {'b': 'Chép lại', 'k': [('🖊️ CHÉP LỜI HỨA CỦA QUÝ PHI', H, 'chép')]}],
     ['nguyet', 'Chép xong, tần thiếp được gì?', 'lanh', {'b': 11}],
     ['dao', 'Một người đứng cạnh muội khi gió đổi chiều.', 'ngot', {'b': 12}])

# ======================= CHƯƠNG 4 · ĐÊM (L48–49) =======================
canh('S44', 'Đêm Vĩnh Thọ', 'L48',
     ['dan', 'Chương bốn. Đêm ở Vĩnh Thọ cung.', 'kephim', {'b': 0, 'z': 1.0, 'chuong': (4, 'ĐÊM Ở VĨNH THỌ', 'Giờ Dậu – giờ Tuất'), 'nghi': 0.5}],
     ['vqp', 'A Trúc… mọi việc sắp xếp sao rồi?', 'thi', {'b': 0}],
     ['atruc', 'Bẩm nương nương, Tiểu Bảo vẫn bị giữ.', 'thi', {'b': 'Tiểu Bảo vẫn'}],
     ['dan', 'Rồi một mảnh giấy đến từ ngõ Tây Tứ. A Trúc làm đổ trà nóng lên tay.', 'sau', {'b': 'Giật mình quay', 'tag': ['tgvt'], 'k': [('📨 TIN TỪ NGÕ TÂY TỨ', V, 'mảnh')]}])
canh('S45', 'Bắt gian', 'L49',
     ['vqp', 'Chuyện ta bảo ngươi sắp xếp người vào cung Lục Thường tại… sao rồi?', 'thi', {'b': 0, 'z': 1.08, 'k': [('🗡️ CHUẨN BỊ BẮT GIAN', D, 'chuyện')]}],
     ['sat', 'Thúy Liễu, vụng về thế, còn không mau lui xuống!', 'quat', {'b': 'vụng về', 'tag': ['thuylieu'], 'sfx': [('sfx_vo', 0)]}],
     ['sat', 'Thần thiếp thất lễ, chỉ lo nô tỳ làm phiền nương nương.', 'lanh', {'b': 5}],
     ['atruc', 'Nương nương, mẹ nô tỳ ốm nặng…', 'khoc', {'b': 'mẹ nô tỳ', 'k': [('😢 A TRÚC CÓ CHUYỆN?', X, 'mẹ'), ('👤 BÓNG NGƯỜI CỬA HÔNG', T, 'ốm')]}])
# ---- cùng đêm ấy ----
canh('S46', 'Thận Hình Ty · điểm chỉ', 'L49.0',
     ['honglang', 'Cô cô, nô tỳ chỉ nhặt than về sưởi tay, nô tỳ không biết gì về Vĩnh Thọ.', 'khoc', {'cung': 1, 'b': 3}],
     ['dan', 'Nhưng cùng đêm ấy, Hồng Lăng vẫn phải điểm chỉ vào tờ khai.', 'sau', {'b': 'Nhúng ngón', 'k': [('👍 ĐÃ ĐIỂM CHỈ', D, 'điểm')]}])
canh('S47', 'Đông trường nhai · gật đầu', 'L49.1',
     ['dao', 'Giấy đỏ của Khôn Ninh, muội đốt chưa sạch, ta nhặt giúp.', 'doa', {'cung': 1, 'b': 7}],
     ['ma', 'Dao tần muốn gì ở tần thiếp?', 'so', {'b': 9}],
     ['dao', 'Mai Thái hậu hỏi Hoàng hậu vì sao ép muội, muội chỉ cần gật đầu.', 'ngot', {'b': 11, 'k': [('🙂 "CHỈ CẦN GẬT ĐẦU"', H, 'gật')]}])
canh('S48', 'Chung Túy · nhớ cả đời', 'L49.2',
     ['nguyet', 'Bị đuổi xuống gian nhỏ mà vẫn hiền thế. Quý phi họ Vương coi ngài là gì?', 'mia', {'cung': 1, 'b': 7}],
     ['luu', 'Hoàng hậu chưa chuẩn dời cung, ta vẫn ở chính điện. Lời đó đừng nói nữa.', 'lanh', {'b': 9}],
     ['luu', 'Người đỡ ta ở Khôn Ninh, ta sẽ nhớ cả đời.', 'sau', {'b': 'Người đỡ', 'k': [('🧡 "NHỚ CẢ ĐỜI"', L, 'nhớ')]}])
canh('S49', 'Dưỡng Tâm · sổ lương', 'L49.3',
     ['dongngac', 'Người ghi sổ lương là môn sinh của Quốc sư.', 'lanh', {'cung': 1, 'b': 'Lý Thị lang', 'tag': ['dongngac'], 'k': [('⚔️ LƯƠNG BIÊN ẢI ↔ QUỐC SƯ', D, 'môn')]}],
     ['ht', 'Ngày kia khanh sai người sao riêng một bản dâng trẫm, đừng để Hộ bộ biết.', 'lanh', {'b': 5}],
     ['ht', 'Mang thẻ này đi đối nét chữ. Vĩnh Thọ… vẫn úp thẻ.', 'lanh', {'b': 'Mang thẻ', 'tag': ['thive']}])
canh('S50', 'Kết', 'L49',
     ['dan', 'Một tờ khai đã điểm chỉ. Một cây trâm khắc Trữ Tú. Một tấm thẻ giả.', 'kephim', {'b': 'tiếng thái giám', 'z': 1.0, 'k': [('📝', V, 'tờ'), ('🪡', H, 'cây'), ('🃏', X, 'tấm')]}],
     ['dan', 'Đêm nay Quý phi định bắt gian. Nhưng đèn Từ Ninh… đã tới cổng Vĩnh Thọ.', 'kephim', {'k': [('🏮 ĐÈN TỪ NINH ĐÃ TỚI', D, 'đèn')], 'nghi': 0.4}],
     khuc='ket')

# ================= giọng =================
BO_GIONG = {'nam': {
    'dan': {'ten': 'Người kể', 'voice': 'Thái Sơn'},
    'vqp': {'ten': 'Vương Quý phi', 'voice': 'Thùy Dung', 'tempo': 0.84, 'nhiet': 0.85, 'gian': 0.5},
    'tqp': {'ten': 'Triệu Quý phi', 'voice': 'Kim Thanh'}, 'hh': {'ten': 'Hoàng hậu', 'voice': 'Thục Đoan', 'pitch': -1},
    'lan': {'ten': 'Lan phi', 'voice': 'Mỹ Duyên', 'pitch': -1.5}, 'dao': {'ten': 'Dao tần', 'voice': 'Kim Thanh', 'pitch': 2},
    'van': {'ten': 'Lục Thường tại', 'voice': 'Mỹ Duyên'}, 'thamle': {'ten': 'Thẩm Lệ', 'voice': 'Thục Đoan', 'pitch': 1.5},
    'phung': {'ten': 'Phùng công công', 'voice': 'Đức Trí', 'pitch': 4}, 'giangphuc': {'ten': 'Giang Phúc', 'voice': 'Thái Sơn', 'pitch': 3},
    'ht': {'ten': 'Hoàng thượng', 'voice': 'Adam', 'pitch': -1}, 'badu': {'ten': 'Ba Đồ', 'voice': 'Minh Triết', 'pitch': 3},
    'tienquansu': {'ten': 'Tiền quản sự', 'voice': 'Adam', 'pitch': 2}, 'tieubao': {'ten': 'Tiểu Bảo', 'voice': 'Đức Trí', 'pitch': 6},
    # vai mới Tập 2
    'thaihau': {'ten': 'Thái hậu', 'voice': 'Thục Đoan', 'pitch': -3, 'tempo': 0.95},
    'khangmama': {'ten': 'Khang ma ma', 'voice': 'Thùy Dung', 'pitch': -2.5},
    'atruc': {'ten': 'A Trúc', 'voice': 'Mỹ Duyên', 'pitch': 2},
    'luu': {'ten': 'Lưu tần', 'voice': 'Mỹ Duyên', 'pitch': 1},
    'nguyet': {'ten': 'Quách Thường tại', 'voice': 'Kim Thanh', 'pitch': 3.5},
    'ma': {'ten': 'Mã Quý nhân', 'voice': 'Thục Đoan', 'pitch': 3},
    'sat': {'ten': 'Hách Quý nhân', 'voice': 'Kim Thanh', 'pitch': -1.5},
    'vuongphunhan': {'ten': 'Vương phu nhân', 'voice': 'Thùy Dung', 'pitch': -1.5},
    'tieulotu': {'ten': 'Tiểu Lộ Tử', 'voice': 'Minh Triết', 'pitch': 6},
    'chuthaiy': {'ten': 'Chu thái y', 'voice': 'Minh Triết', 'pitch': -1},
    'dothaiy': {'ten': 'Đỗ thái y', 'voice': 'Đức Trí'},
    'quocsu': {'ten': 'Vương Quốc sư', 'voice': 'Thái Sơn', 'pitch': -3},
    'vuongtuong': {'ten': 'Vương Đại tướng quân', 'voice': 'Minh Triết', 'pitch': -2},
    'dongngac': {'ten': 'Đổng Ngạc Thượng thư', 'voice': 'Adam', 'pitch': -3},
    'honglang': {'ten': 'Hồng Lăng', 'voice': 'Thùy Dung', 'pitch': 2.5},
    'thuy': {'ten': 'Hà Đáp ứng', 'voice': 'Thục Đoan', 'pitch': 5},
}}

# ================= xuất =================
am = lambda s: len(re.sub(r'[*…]', ' ', s).split())
sach = lambda s: re.sub(r'[^\w\s]', ' ', s.lower())

def khop(beats, vai, chu, b, cur):
    """tìm nhịp diễn ứng với câu"""
    if isinstance(b, int): return min(b, len(beats) - 1)
    if isinstance(b, str):
        q = sach(b).split()
        for rng in (range(cur, len(beats)), range(0, len(beats))):
            for i in rng:
                t = sach((beats[i].get('thoai') or '') + ' ' + (beats[i].get('dien') or '') + ' ' + (beats[i].get('ke') or ''))
                if ' '.join(q) in ' '.join(t.split()): return i
        raise SystemExit(f'không thấy nhịp "{b}"')
    if vai not in ('dan', '_'):
        ws = set(sach(chu).split()); best, bi = 0, cur
        for i in range(cur, len(beats)):
            if beats[i].get('ai') == vai and beats[i].get('thoai'):
                s = len(ws & set(sach(beats[i]['thoai']).split()))
                if s > best: best, bi = s, i
        return bi
    return cur

def main(p):
    LUOT = {}
    for l in open(p):
        x = json.loads(l); LUOT['L%d' % int(x['id'])] = x['data']
    def nguon(k):
        if k == 'BANDO': return None
        l, _, s = k.partition('.')
        d = LUOT[l]; c = d['san'] if s == '' else d['songHanh'][int(s)]
        c = copy.deepcopy(c); gio = c.get('gio') or d.get('gio') or ''
        m = DOI_ID.get(l)
        if m:
            c['vai'] = {m.get(i, i): v for i, v in c['vai'].items()}
            for bt in c['buoc']:
                if bt.get('ai') in m: bt['ai'] = m[bt['ai']]
                bt['doi'] = {m.get(i, i): v for i, v in (bt.get('doi') or {}).items()}
        for i, vt in DOI_VT.get(k, {}).items():
            if i in c['vai']: c['vai'][i]['vt'] = vt
        noi = (c.get('diaDiem') or '').split('—')[0].strip()
        return {'vai': c['vai'], 'buoc': [{'doi': bt.get('doi') or {}} for bt in c['buoc']], 'nen': c.get('nen'), 'vat': c.get('vat') or [],
                'noi': noi + (f' · {gio}' if gio and not re.match(r'^[A-Z]$', gio) else ''), '_b': c['buoc']}
    kb = {'ten': 'Phượng Khuyết Ký · Tập 2 · Mượn danh', 'canh': [], 'bo_giong': BO_GIONG,
          'cam_xuc': json.load(open('../phuong-khuyet-ky-tap-1/kichban.json'))['cam_xuc']}
    kb['cam_xuc']['so'] = {'mo': 'sợ hãi: run nhẹ, nhỏ', 'tempo': 0.95, 'gian': 1.4, 'vang': 0.08, 'lufs': -17, 'run': 1}
    NGUON, chuoi, SHOT, STK, TAG, SFX, CUNG, KHUC, VONG, CHUONG = {}, [], [], [], [], [], [], [], [], []
    da_tag = set()
    for c in C:
        kc = {'id': c['id'], 'ten': c['ten'], 'loi': []}
        src = c['nguon']; cur = -1; shot = None; j = 0
        for li, (vai, chu, cx, *o) in enumerate(c['loi']):
            o = o[0] if o else {}
            if vai == '_': key = f"{c['id']}_im{li}"
            else: key = f"{c['id']}_{j}"; j += 1; kc['loi'].append([vai, chu, cx])
            if 'n' in o or shot is None:
                src = o.get('n', src)
                if src not in NGUON: NGUON[src] = nguon(src)
                cur = -1
                shot = {'id': f'{key}', 'nguon': src, 'loi': [], 'cung': bool(o.get('cung')), 'khuc': c['khuc'] if not SHOT or SHOT[-1]['khuc'] != c['khuc'] or True else None}
                SHOT.append(shot)
            g = NGUON[src]
            k = cur
            if g is not None:
                k = khop(g['_b'], vai, chu, o.get('b'), max(cur, 0))
                if k < cur: k = cur
            ai = vai if vai not in ('dan', '_') else None
            shot['loi'].append({'key': key, 'k': k, 'ai': ai, 'z': o.get('z'), 'nhin': o.get('nhin'), 'gt': c['khuc'] == 'gioithieu'})
            if o.get('nhin'): VONG.append({'key': key, 'id': o['nhin']})
            if o.get('chuong'): CHUONG.append({'key': key, 'so': o['chuong'][0], 'ten': o['chuong'][1], 'phu': o['chuong'][2]})
            cur = k
            chuoi.append({'key': key, 'canh': c['id'], 'im': o.get('dai') if vai == '_' else None, 'nghi': o.get('nghi')})
            for s in o.get('k', []):
                STK.append({'key': key, 'chu': s[0], 'mau': s[1], 'w': s[2] if len(s) > 2 else None})
            ids = ([vai] if vai not in ('dan', '_') else []) + o.get('tag', [])
            for i in ids:
                pha = 'gt' if c['khuc'] == 'gioithieu' else 'tr'   # thẻ tên: một lần ở phần giới thiệu, một lần khi vào truyện
                if (pha, i) in da_tag or i not in ROLE or c['khuc'] in ('hook', 'truoc'): continue
                da_tag.add((pha, i)); TAG.append({'key': key, 'id': i, 'ten': ROLE[i][0], 'phu': ROLE[i][1]})
            for f, w in o.get('sfx', []): SFX.append({'key': key, 'f': f, 'w': w})
            if o.get('cung'): CUNG.append(key)
        if c['khuc']: KHUC.append({'khuc': c['khuc'], 'tu': chuoi[-len(c['loi'])]['key'], 'den': chuoi[-1]['key']})
        kb['canh'].append(kc)
    for g in NGUON.values():
        if g: g.pop('_b')
    json.dump(kb, open('kichban.json', 'w'), ensure_ascii=False, indent=1)
    json.dump({'nguon': NGUON, 'chuoi': chuoi, 'shot': SHOT, 'sticker': STK, 'tag': TAG, 'sfx': SFX, 'cung': CUNG, 'khuc': KHUC, 'vong': VONG, 'chuong': CHUONG},
              open('src/canh.json', 'w'), ensure_ascii=False)
    that = [l for c in kb['canh'] for l in c['loi']]
    tong = sum(am(l[1]) for l in that); im = sum(x['im'] or 0 for x in chuoi)
    uoc = sum(am(l[1]) / (3.0 if l[0] == 'vqp' else 3.45) + 0.25 for l in that) + 0.3 * len(chuoi) + 0.5 * len(C) + im + 6
    print(f'canh {len(C)}  cau {len(that)}  nhip im {sum(1 for x in chuoi if x["im"])}  am tiet {tong}  shot {len(SHOT)}  the ten {len(TAG)}  sticker {len(STK)}')
    print(f'uoc tinh do dai: {uoc/60:.0f} phut {uoc%60:.0f} giay')
    vai = {}
    for l in that: vai[l[0]] = vai.get(l[0], 0) + 1
    print('so cau theo vai:', dict(sorted(vai.items(), key=lambda x: -x[1])))
    thieu = [v for v in vai if v not in BO_GIONG['nam']]
    if thieu: print('THIẾU GIỌNG:', thieu)

if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else '/tmp/claude-0/s/510861199362/scratchpad/tap2/luot.jsonl')
