# Kịch bản Tập 2 "Phượng Khuyết Ký" (lượt 27–49, ~9–10 phút) + dữ liệu dựng hình.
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

# ======================= GIỜ MÃO · KHÔN NINH (L28–30) =======================
canh('S4', 'Khăn tay', 'L28',
     ['dan', 'Sáng hôm sau, Dao tần tay còn quấn vải, chủ động kết thân với nữ chính.', 'ke', {'b': 0, 'tag': ['dao', 'van']}],
     ['dao', 'Từ nay tỷ muội ta… đi chung một đường.', 'ngot', {'k': [('🤝 KHĂN TAY KẾT THÂN', V, 'từ')], 'tag': ['tocam']}],
     ['thamle', 'Lục Thường tại, trong điện nóng, để nô tỳ giữ áo choàng giúp người.', 'lanh', {'n': 'L29', 'b': 'giữ áo choàng', 'k': [('👀 THẨM LỆ BÁM SÁT NỮ CHÍNH', H, 'giữ')]}],
     ['_', '', '', {'n': 'L30', 'b': 'chắn', 'dai': 1.6, 'tag': ['tieubao']}])
canh('S5', 'Áo cáo · than xỉ', 'L28.0',
     ['dan', 'Cùng lúc đó, Quách Thường tại khoác áo lông cáo… của Lưu tần.', 'ke', {'cung': 1, 'b': 0, 'tag': ['nguyet', 'luu'], 'k': [('🦊 ÁO CỦA AI?', V, 'áo')]}],
     ['nguyet', 'Áo này ấm thật, tạ ơn Lưu tần tỷ tỷ nhường lại.', 'ngot', {'n': 'L30.0', 'b': 'ấm thật'}],
     ['dan', 'Ở Nội Vụ Phủ, than phát bù cho Dực Khôn, bẻ ra toàn là xỉ.', 'ke', {'n': 'L28.1', 'b': 0, 'tag': ['badu', 'tienquansu'], 'k': [('⚫ THAN LẪN XỈ', T, 'xỉ')]}],
     ['badu', 'Nửa sọt toàn xỉ, ta mang cả sọt sang Khôn Ninh!', 'quat', {'b': 'Nửa sọt'}])
# ======================= KHÔN NINH CHÍNH ĐIỆN (L31–34) =======================
canh('S6', 'Ai đến muộn', 'L31',
     ['vqp', 'Quách thị và Lưu muội… sao vẫn *chưa *tới nhỉ?', 'mia', {'b': 0, 'tag': ['vqp']}],
     ['dao', 'Quách muội muội mới có áo mới, e mải soi gương nên chậm chân.', 'ngot', {'b': 'soi gương', 'k': [('😏 "MẢI SOI GƯƠNG"', H, 'soi')]}],
     ['_', '', '', {'b': 'đệm lót', 'dai': 1.7, 'k': [('🧡 NỮ CHÍNH ĐẶT ĐỆM CHO LƯU TẦN', L)]}],
     ['hh', 'Áo cáo này là hàng Nội Vụ Phủ phát cho Chung Túy cung. Ai ban cho muội?', 'lanh', {'b': 'Áo cáo này', 'k': [('❓ AI BAN ÁO?', V, 'ai')]}])
canh('S7', 'Úp thẻ', 'L31.2',
     ['phung', 'Khẩu dụ của Hoàng thượng: thẻ Vĩnh Thọ cung… tạm úp xuống.', 'xuong', {'cung': 1, 'tag': ['tieulotu'], 'k': [('🃏 ÚP THẺ VĨNH THỌ', H, 'úp')]}],
     ['dan', 'Úp thẻ: Hoàng thượng không lật thẻ Quý phi nữa.', 'sau', {'k': [('💔 THẤT SỦNG?', T, 'không')]}])
canh('S8', 'Phạt năm tháng bổng', 'L32',
     ['vqp', 'Triệu Quý phi, Lan phi, Mã Quý nhân, Hà Đáp ứng… đâu hết rồi? Hoàng hậu quản hậu cung thế này sao? Ai không đến thỉnh an… *phạt *năm *tháng bổng lộc!', 'danh', {'b': 0, 'k': [('💰 PHẠT 5 THÁNG BỔNG', V, 'phạt')]}],
     ['nguyet', 'Là… Lưu tần tỷ tỷ cho thần thiếp mượn.', 'so', {'b': 'mượn'}],
     ['hh', 'Mượn? Lưu tần, áo của muội, muội nói xem.', 'lanh', {'b': 'muội nói xem'}],
     ['luu', 'Tần thiếp… không dám đòi lại.', 'sau', {'b': 'đòi lại', 'k': [('😶 "KHÔNG DÁM ĐÒI"', X, 'không')]}])
canh('S9', 'Sổ lương', 'L32.1',
     ['ht', 'Lấy sổ phát lương của Hộ bộ. Đừng để ai biết là trẫm cần.', 'lanh', {'cung': 1, 'b': 'Hộ bộ', 'tag': ['ht'], 'k': [('📜 SỔ LƯƠNG HỘ BỘ 🤫', V, 'sổ')]}])
canh('S10', 'Thăng vị', 'L33',
     ['vqp', 'Quách Thường tại biết cách chưng diện. Theo lệnh bổn cung… *thăng *lên *tần *vị! Chính điện, nhường cho Quách muội.', 'danh', {'b': 0, 'k': [('⬆️ "THĂNG TẦN VỊ"', V, 'thăng')]}],
     ['hh', 'Thăng vị là việc của Hoàng thượng và bổn cung. Giang Phúc, ghi lại.', 'lanh', {'b': 'chưa từng nghe', 'tag': ['hh', 'giangphuc'], 'k': [('📒 GHI SỔ: CHƯA CÓ CHỈ DỤ', X, 'ghi')]}])
canh('S11', 'Quý phi rời điện', 'L34',
     ['vqp', 'Quách muội lên chính điện, Lưu tần… *xuống *gian *nhỏ. Bổn cung mệt rồi, đi thôi.', 'lanh', {'b': 0, 'k': [('🏚️ LƯU TẦN → GIAN NHỎ', T, 'xuống')]}],
     ['hh', 'Giang Phúc, ghi cả câu cuối của Quý phi.', 'lanh', {'b': 'ghi cả câu cuối', 'k': [('📒 GHI CẢ CÂU CUỐI', X, 'ghi')]}],
     ['van', 'Xin Hoàng hậu cho Lưu tần tỷ tỷ đứng dậy, tỷ ấy quỳ đã lâu.', 'lanh', {'b': 'Lưu tần tỷ tỷ', 'k': [('🙏 NỮ CHÍNH XIN THAY', L, 'xin')]}])
# ======================= PHẠT GIỮA SÂN (L35–37) =======================
canh('S12', 'Phạt quỳ ba canh giờ', 'L35',
     ['vqp', 'Lục Thường tại không thỉnh an khi bổn cung rời đi. Phạt quỳ đọc tôn ti… *ba *canh *giờ!', 'danh', {'b': 0, 'k': [('❄️ QUỲ 3 CANH GIỜ', D, 'quỳ')]}],
     ['van', 'Tần thiếp lĩnh phạt. Lúc ấy, tay tần thiếp còn đang đỡ Lưu tần tỷ tỷ.', 'lanh', {'b': 'lĩnh phạt', 'k': [('✋ THẨM LỆ NẮM CỔ TAY DÒ XÉT', V, 'lúc')]}])
canh('S13', 'Giếng · bột nâu', 'L35.1',
     ['dan', 'Ở Dực Khôn, Tiền quản sự dúi bạc, dụ Hồng Lăng trốn qua cửa tây.', 'ke', {'cung': 1, 'b': 'Cầm lấy', 'tag': ['honglang'], 'k': [('💰 DỤ BỎ TRỐN', V, 'dúi')]}],
     ['dan', 'Còn ở Từ Ninh, Thái hậu nhận một gói bột nâu, rơi từ tay Chu thái y.', 'ke', {'n': 'L35.2', 'b': 'lấy ở đâu', 'tag': ['thaihau', 'lamvienphan'], 'k': [('⚠️ GÓI BỘT NÂU', D, 'gói')]}])
canh('S14', 'Lời thì thầm', 'L36',
     ['vqp', 'A Trúc, mua chuộc một tên thích khách, nằm dưới gầm giường Lục Tiểu Vân. Đêm nay… *bắt *gian.', 'thi', {'b': 0, 'z': 1.18, 'tag': ['atruc'], 'k': [('🗡️ KẾ BẮT GIAN 🤫', D, 'thích')]}],
     ['atruc', 'Nô tỳ… xin lĩnh mệnh.', 'sau'],
     ['thamle', 'Tố Cầm, trong tay áo ngươi giấu gì?', 'lanh', {'b': 'trong tay áo ngươi giấu', 'tag': ['tocam']}],
     ['tieubao', 'Thẩm cô cô, đây là sân Khôn Ninh hay Thận Hình Ty?', 'quat', {'b': 'công đường', 'sfx': [('sfx_dap', 0)], 'k': [('🪓 QUẤT TAY THẨM LỆ', H, 'thẩm')]}],
     ['phung', 'Hoàng thượng giá lâm!', 'xuong', {'b': 'giá lâm', 'sfx': [('sfx_trong', 0)]}],
     ['ht', 'Ngày đông ba canh giờ, đầu gối nàng còn dùng được không?', 'lanh', {'b': 'Ngày đông'}],
     ['ht', 'Rút còn một canh. Ban lò sưởi tay của trẫm cho Lục Thường tại.', 'lanh', {'b': 'Rút còn', 'k': [('⏱️ 3 CANH → 1 CANH', L, 'rút'), ('🔥 LÒ SƯỞI NGỰ BAN', V, 'ban')]}],
     ['ht', 'Quý phi đừng thay trẫm thăng vị cho ai. Giờ Ngọ, đến Dưỡng Tâm điện.', 'lanh', {'b': 'Giờ Ngọ', 'k': [('⚠️ BỊ CẢNH CÁO', H, 'đừng')]}])
canh('S15', 'Dao tần châm lửa', 'L36.0',
     ['tqp', 'Chỉ có mình ngươi nhớ đến bổn cung.', 'sau', {'cung': 1, 'b': 'Chỉ có mình', 'tag': ['tqp']}],
     ['dao', 'Người ta nói, lệnh cắt than… là từ Vĩnh Thọ cung.', 'ngot', {'b': 'người ta nói', 'k': [('🔥 DAO TẦN CHÂM LỬA', H, 'người')]}],
     ['thaihau', 'Giờ Dậu, hai Quý phi đến Từ Ninh. Ai gia muốn nghe chính miệng nàng.', 'lanh', {'n': 'L36.1', 'b': 'Giờ Dậu', 'tag': ['khangmama'], 'k': [('⏰ GIỜ DẬU · TỪ NINH', V, 'giờ')]}],
     ['sat', 'Lan phi sao biết chuyện trâm?', 'lanh', {'n': 'L36.2', 'b': 'sao biết chuyện trâm', 'tag': ['lan']}],
     ['lan', 'Vĩnh Thọ cung có người… không muốn trâm ấy yên.', 'lanh', {'b': 'không muốn trâm', 'k': [('💍 TRÂM NGỰ BAN CỦA HÁCH QUÝ NHÂN', X, 'trâm')]}])
canh('S16', 'Bỏ triều phục', 'L37',
     ['vqp', 'Đến thỉnh an Hoàng thượng, rồi đến Thái hậu. Đi thôi.', 'lanh', {'b': 0, 'k': [('👘 BỎ TRIỀU PHỤC, MẶC GIẢN DỊ', T, 'đến')]}],
     ['giangphuc', 'Thẩm Lệ, vật Hoàng thượng ngự ban, ngươi dám động vào sao?', 'quat', {'b': 'dám động vào', 'k': [('😮 GIANG PHÚC CHẶN THẨM LỆ', V, 'vật')]}],
     ['phung', 'Khẩu dụ: Lục Thường tại về Diên Hy, không cần quỳ nữa.', 'xuong', {'b': 'Khẩu dụ', 'k': [('📒 SỔ KHÔN NINH → HOÀNG THƯỢNG', X, 'khẩu')]}])
canh('S17', 'Tin giả · con tin', 'L37.0',
     ['tieulotu', 'Có kẻ đưa nửa lượng bạc, nhờ báo Tiểu Bảo: thẻ Vĩnh Thọ sẽ được lật.', 'so', {'cung': 1, 'b': 'có kẻ nhờ', 'k': [('🃏 TIN GIẢ VỀ THẺ', H, 'có')]}],
     ['tieulotu', 'Nô tài chỉ thấy một tiểu thái giám áo xám, mặt lạ.', 'so', {'b': 'áo xám', 'k': [('👤 THÁI GIÁM ÁO XÁM, MẶT LẠ', T, 'áo')]}],
     ['dao', 'Tiểu Thất ở lại Trữ Tú. Ngươi về Dực Khôn, chỉ mang theo miệng kín.', 'lanh', {'n': 'L37.1', 'b': 'Tiểu Thất ở lại', 'tag': ['thuy', 'tieuthat'], 'k': [('🔒 GIỮ NGƯỜI LÀM CON TIN', T, 'tiểu')]}])
# ======================= TỪ NINH · DƯỠNG TÂM (L38–42) =======================
canh('S18', 'Thỉnh an Từ Ninh', 'L38',
     ['vqp', 'Thần thiếp thỉnh an Thái hậu. Thái hậu vạn phúc kim an.', 'lanh', {'b': 0}],
     ['thaihau', 'Ăn mặc thế này là định cho ai xem? Từ giờ đến giờ Dậu, mọi lệnh của con… tạm đình.', 'lanh', {'b': 'tạm đình', 'k': [('⛔ TẠM ĐÌNH QUYỀN', D, 'tạm'), ('❌ THU HỒI LỆNH THĂNG QUÁCH', V, 'từ')]}])
canh('S19', 'Chó nếm · phúc họa', 'L38.1',
     ['ma', 'Tú Châu, cho chó trong viện nếm trước.', 'lanh', {'cung': 1, 'b': 'chó', 'tag': ['ma'], 'k': [('🐕 YẾN SÀO CỦA DAO TẦN: CHO CHÓ NẾM', V, 'chó')]}],
     ['lan', 'Phúc hay họa, còn xem ngươi cầm thế nào.', 'lanh', {'n': 'L38.2', 'b': 'Phúc hay họa còn', 'k': [('🍀 LÒ SƯỞI: PHÚC HAY HỌA?', L, 'phúc')]}],
     ['ht', 'Chữ này không phải chữ Tiểu Bảo.', 'lanh', {'n': 'L38.3', 'b': 'không phải chữ Tiểu Bảo', 'k': [('✍️ "KHÔNG PHẢI CHỮ TIỂU BẢO"', X, 'chữ')]}])
canh('S20', 'Dưỡng Tâm điện', 'L39',
     ['phung', 'Khẩu dụ: Quý phi vào điện hầu chờ, nghĩ lại chuyện thăng vị.', 'xuong', {'b': 'hầu chờ', 'k': [('🧎 HẦU CHỜ · NGHĨ LẠI', V, 'hầu')]}],
     ['tieulotu', 'Đừng nhìn ta! Ta bị oan, có kẻ gài thẻ!', 'khoc', {'b': 'Đừng nhìn', 'k': [('🃏 GÀI THẺ', H, 'gài')]}])
canh('S21', 'Ba nơi cùng lúc', 'L39.0',
     ['tqp', 'Giấy dầu có hương Trữ Tú cung! Ba Đồ, trói cả hai!', 'quat', {'cung': 1, 'b': 'hương của Trữ Tú', 'k': [('🌸 HƯƠNG TRỮ TÚ', H, 'hương')]}],
     ['van', 'Lệnh thăng vị đã bị thu hồi. Áo này, chớ khoe quá sớm.', 'lanh', {'n': 'L39.1', 'b': 'chớ khoe', 'k': [('💪 NỮ CHÍNH ĐỨNG RA', L, 'lệnh')]}],
     ['nguyet', 'Ngươi là ai mà dám dạy ta?', 'quat', {'b': 'dám dạy ta'}],
     ['luu', 'Muội muội, đây là Chung Túy cung, ta vẫn là chủ vị.', 'lanh', {'b': 'chủ vị', 'k': [('🏠 "TA VẪN LÀ CHỦ VỊ"', L, 'chủ')]}],
     ['ht', 'Chữ gài tin nghiêng trái, giống chữ nàng viết. Lan phi, cấm túc ba ngày.', 'lanh', {'n': 'L39.3', 'b': 'nghiêng bên trái', 'k': [('❓ LAN PHI BỊ NGHI', T, 'chữ'), ('🔒 CẤM TÚC 3 NGÀY', X, 'cấm')]}])
canh('S22', 'Noãn các chờ giá', 'L40',
     ['vqp', 'Hoàng thượng… bao lâu nữa mới tới?', 'lanh', {'b': 0, 'k': [('😤 "KHÔNG ĐỢI LÂU ĐƯỢC"', V, 'bao')]}],
     ['ht', 'Nàng không đợi được lâu? Trẫm cũng không rảnh để nàng đợi.', 'lanh', {'b': 'không rảnh'}],
     ['ht', 'Tiểu Lộ Tử, đối chất ngay trước mặt Quý phi.', 'lanh', {'b': 'đối chất', 'k': [('⚔️ ĐỐI CHẤT', H, 'đối')]}])
canh('S23', 'Tai mắt', 'L40.0',
     ['dao', 'Ở Dực Khôn, mắt nàng là mắt ta, tai nàng là tai ta.', 'doa', {'cung': 1, 'b': 'mắt nàng', 'k': [('👁️ CÀI TAI MẮT VÀO DỰC KHÔN', T, 'mắt'), ('⛓️ HỒNG LĂNG → THẬN HÌNH TY', D, 'tai')]}])
canh('S24', 'Che hay bỏ', 'L41',
     ['vqp', 'Không biết… có chuyện gì, Hoàng thượng nhỉ?', 'lanh', {'b': 0}],
     ['tieulotu', 'Nô tài nhận thẻ từ tay người ta, nói là Tiểu Bảo ca dặn!', 'khoc', {'b': 'nhận thẻ'}],
     ['ht', 'Thẻ bị gài tin giả, người của nàng lại là kẻ đưa thẻ. Nàng nghĩ trẫm nên tin ai?', 'lanh', {'b': 'nên tin ai', 'k': [('❓ TRẪM NÊN TIN AI?', V, 'tin')]}],
     ['tieubao', 'Nô tài chưa từng đưa gì cho huynh ấy!', 'khoc', {'b': 'chưa từng đưa'}],
     ['tieulotu', 'Huynh nói dối! Huynh nhét bạc vào tay ta!', 'quat', {'b': 'nói dối', 'k': [('💰 "NHÉT BẠC"', V, 'nhét')]}],
     ['ht', 'Ngẩng đầu lên, nhìn trẫm. Người này là người của nàng… nàng muốn *che, hay muốn *bỏ?', 'lanh', {'b': 'Ngẩng đầu', 'z': 1.18, 'k': [('CHE 🛡️ HAY BỎ ❌?', H, 'che')], 'nghi': 0.6}])
canh('S25', 'Giấy đỏ · Ngũ a ca', 'L41.1',
     ['dao', 'Giấy đỏ của Khôn Ninh, muội đốt không sạch rồi.', 'lanh', {'cung': 1, 'b': 'đốt không sạch', 'k': [('📃 GIẤY ĐỎ KHÔN NINH', D, 'giấy')]}],
     ['thaihau', 'Ai gia không hỏi ngươi đốt, ai gia hỏi trong đó viết gì.', 'lanh', {'n': 'L41.3', 'b': 'không hỏi ngươi đốt'}],
     ['ma', 'Giấy ấy… đòi giao Ngũ a ca cho Hoàng hậu nuôi.', 'khoc', {'b': 'Giấy ấy hỏi'}],
     ['thaihau', 'Từ nay, Ngũ a ca về Từ Ninh. Ai gia tự nuôi.', 'lanh', {'b': 'Từ nay Ngũ', 'k': [('👶 NGŨ A CA → TỪ NINH', V, 'ngũ')]}])
canh('S26', 'Thẻ giả', 'L42',
     ['vqp', 'Thần thiếp muốn nghe… đó là *thẻ *gì?', 'lanh', {'b': 0}],
     ['ht', 'Thẻ ghi nàng cáo bệnh. Trẫm chưa từng nhận tin ấy từ nàng.', 'lanh', {'b': 'ghi nàng cáo bệnh', 'k': [('🃏 THẺ GIẢ: "QUÝ PHI CÁO BỆNH"', H, 'thẻ')]}],
     ['tieulotu', 'Chính là thẻ này! Người đưa che mặt, tay áo dính mực!', 'quat', {'b': 'Chính là thẻ', 'k': [('🖋️ TAY ÁO DÍNH MỰC', V, 'tay')]}],
     ['dan', 'Tiểu Bảo lao vào đánh, cả điện hỗn loạn.', 'ke', {'b': 'Hất tay A Trúc', 'sfx': [('sfx_dap', 'đánh')], 'k': [('📄 LÂM VIỆN PHÁN GIẤU GIẤY', T, 'cả')]}],
     ['ht', 'Tiểu Bảo, tra ba ngày. Nàng, ba ngày không được động tới thẻ.', 'lanh', {'b': 'tra đủ ba ngày', 'k': [('⛓️ TIỂU BẢO BỊ GIAM', D, 'tiểu')]}])
canh('S27', 'Trâm bạc · kẻ khai thứ nhất', 'L42.0',
     ['dan', 'Cây trâm bạc ở Dực Khôn: mũi ngả đen, đuôi khắc chữ Trữ Tú.', 'ke', {'cung': 1, 'b': 'mũi trâm ngả', 'tag': ['manhi'], 'k': [('🪡 TRÂM BẠC NGẢ ĐEN', T, 'cây'), ('🌸 KHẮC "TRỮ TÚ"', H, 'đuôi')]}],
     ['tienquansu', 'Tiểu nhân chỉ làm theo lệnh… Nhiếp lục cung sự!', 'khoc', {'n': 'L42.1', 'b': 'Nhiếp lục', 'k': [('🗣️ KẺ KHAI THỨ NHẤT', V, 'nhiếp')]}],
     ['thamle', 'Ký tên vào đi, ngươi sẽ được sống.', 'doa', {'n': 'L42.2', 'b': 'Ký tên', 'k': [('📝 LỜI KHAI VIẾT SẴN: "VĨNH THỌ"', D, 'ký')]}],
     ['honglang', 'Nô tỳ chưa từng nghe lệnh của Vĩnh Thọ cung…', 'so', {'b': 'chưa từng nghe lệnh', 'k': [('🙅 "CHƯA TỪNG NGHE LỆNH"', X, 'chưa')]}])
# ======================= GIỜ DẬU · TỪ NINH (L43–47) =======================
canh('S28', 'Hộp xỉ trước Từ Ninh', 'L43',
     ['khangmama', 'Thái hậu đang bận. Xin ba vị chờ ngoài này.', 'lanh', {'b': 'Thái hậu đang', 'k': [('⏰ GIỜ DẬU · TỪ NINH', V, 'thái')]}],
     ['tqp', 'Chờ ư? Bổn cung ôm cả hộp xỉ tới đây, để chờ sao!', 'quat', {'b': 'ôm cả hộp xỉ', 'sfx': [('sfx_vo', 'chờ')], 'k': [('💥 HỘP XỈ', T, 'hộp')]}],
     ['hh', 'Trước cửa Từ Ninh mà ném đồ, Triệu Quý phi, e là thất lễ.', 'lanh', {'b': 'ném đồ'}],
     ['phung', 'Hoàng thượng giá lâm!', 'xuong', {'b': 'Bước qua mép', 'sfx': [('sfx_trong', 0)]}],
     ['ht', 'Mẫn Nhi, vật ngươi giấu trong ngực, đưa đây.', 'lanh', {'b': 'vật ngươi vừa giấu', 'k': [('🪡 THU TRÂM BẠC', X, 'vật')]}],
     ['ht', 'Vào điện, nàng chỉ nói chuyện than. Thẻ Vĩnh Thọ… không một chữ.', 'lanh', {'b': 'chỉ nói chuyện than', 'k': [('🤐 "KHÔNG MỘT CHỮ"', H, 'không')]}])
canh('S29', 'Phủ Quốc sư', 'L43.1',
     ['dan', 'Phủ Quốc sư: cha, mẹ và anh trai của Quý phi.', 'kephim', {'cung': 1, 'b': 0, 'tag': ['quocsu', 'vuongphunhan'], 'k': [('🏯 NGOÀI CUNG · NHÀ HỌ VƯƠNG', V, 'phủ')]}],
     ['quocsu', 'Vĩnh Thọ úp thẻ rồi, con bé phải nhẫn.', 'lanh', {'b': 'phải nhẫn', 'k': [('🤐 "CON BÉ PHẢI NHẪN"', X, 'nhẫn')]}],
     ['vuongphunhan', 'Con bé gầy lắm rồi…', 'khoc', {'b': 'gầy lắm'}],
     ['vuongtuong', 'Em ta bị úp thẻ, mà cha còn bảo nhẫn?', 'quat', {'b': 'Nhẫn nhịn', 'tag': ['vuongtuong']}],
     ['quocsu', 'Biên ải chưa có lương, ngươi đòi động đến Hoàng thượng?', 'quat', {'b': 'Biên ải', 'k': [('⚔️ BIÊN ẢI THIẾU LƯƠNG', D, 'biên')]}])
canh('S30', 'Vào điện trước', 'L44',
     ['vqp', 'Thỉnh an Thái hậu, Hoàng thượng, Hoàng hậu vạn an.', 'lanh', {'b': 0}],
     ['tqp', 'Vương Quý phi, trước mặt Thái hậu, bổn cung xem ngươi chối thế nào!', 'quat', {'b': 'chối thế nào', 'k': [('😤 "XEM NGƯƠI CHỐI"', H, 'chối')]}],
     ['ht', 'Triệu Quý phi, trẫm vừa nói gì?', 'lanh', {'b': 'trẫm vừa nói gì'}],
     ['_', '', '', {'b': 'Đứng cạnh cánh cửa', 'dai': 1.5, 'k': [('👁️ KHANG MA MA NHÌN TAY ÁO THẨM LỆ', T)]}],
     ['ht', 'Vương Quý phi, vào trước. Trẫm muốn nhìn nàng nói chuyện than.', 'lanh', {'b': 'vào trước'}])
canh('S31', 'Dụ ý tiết kiệm', 'L45',
     ['ht', 'Nói đi. Ai bảo nàng cắt than của Dực Khôn?', 'lanh', {'b': 'Nói đi', 'k': [('🔥 AI CẮT THAN?', D, 'ai')]}],
     ['vqp', 'Thật ra… đây là dụ ý của thần thiếp. Hậu cung tiêu xài xa hoa, thần thiếp muốn… *tiết *kiệm. Mong Hoàng thượng minh xét.', 'sau', {'n': 'L46', 'b': 0, 'z': 1.16, 'k': [('😢 "DỤ Ý TIẾT KIỆM"', X, 'tiết')]}],
     ['tqp', 'Cắt than của bổn cung, mà gọi là tiết kiệm sao!', 'quat', {'b': 'gọi là tiết kiệm'}],
     ['ht', 'Nàng là Nhiếp lục cung sự, không phải Nội Vụ Phủ. Họ Vương… đừng tính sai.', 'lanh', {'b': 'Họ Vương', 'k': [('🧊 "HỌ VƯƠNG… ĐỪNG TÍNH SAI"', H, 'họ')]}],
     ['ht', 'Triệu Quý phi, than ấy lấy từ kho riêng của trẫm.', 'lanh', {'b': 'kho riêng', 'k': [('🎁 THAN TỪ KHO RIÊNG', V, 'kho')]}],
     ['ht', 'Sổ ấy, tối nay trẫm đọc trước.', 'lanh', {'b': 'tối nay trẫm đọc', 'k': [('📕 "SỔ ẤY, TRẪM ĐỌC TRƯỚC"', X, 'sổ')]}])
canh('S32', 'Bỏ quân · bát cháo', 'L46.2',
     ['lan', 'Muốn thắng, đừng giữ quân… mà hãy bỏ quân.', 'lanh', {'cung': 1, 'b': 'Muốn thắng', 'k': [('♟️ BỎ QUÂN', V, 'bỏ')]}],
     ['van', 'Nương nương muốn thần thiếp bỏ ai?', 'lanh', {'b': 'bỏ ai'}],
     ['honglang', 'Nô tỳ… vẫn chưa hề ký tên.', 'so', {'n': 'L46.3', 'b': 'chưa ký', 'k': [('✋ "CHƯA KÝ"', X, 'chưa')]}],
     ['dao', 'Người lỡ lời, thì không sống được lâu.', 'doa', {'b': 'lỡ lời', 'k': [('🥣 BÁT CHÁO VÀO NGỤC', H, 'người')]}])
canh('S33', 'Khẩu dụ ban thưởng', 'L47',
     ['vqp', 'Mong Hoàng thượng minh xét.', 'sau', {'b': 0}],
     ['ht', 'Ném đồ, hất tay Hoàng hậu, gạt gậy Khang ma ma. Ba lần bất kính.', 'lanh', {'b': 'Ba lần bất kính', 'k': [('3 LẦN BẤT KÍNH ❌', D, 'ba')]}],
     ['tqp', 'Thần thiếp bị oan! Than của thần thiếp bị cắt thật mà!', 'khoc', {'b': 'bị oan'}],
     ['phung', 'Khẩu dụ: Triệu Quý phi chép kinh, phạt bổng. Vương Quý phi, ban áo hồ ly trắng. Hoàng hậu, ban ngọc như ý.', 'xuong', {'b': 'Khẩu dụ', 'k': [('📜 CHÉP KINH + PHẠT BỔNG', T, 'chép'), ('🤍 ÁO HỒ LY TRẮNG', V, 'áo'), ('💎 NGỌC NHƯ Ý', X, 'ngọc')]}],
     ['ht', 'Chuyện nàng làm mấy hôm nay, trẫm nhớ rõ từng việc.', 'lanh', {'b': 'nhớ rõ', 'k': [('🤫 "TRẪM NHỚ RÕ TỪNG VIỆC"', H, 'nhớ')]}],
     ['khangmama', 'Ý chỉ Thái hậu: quyền Nhiếp lục cung sự… tạm đình thêm sáu ngày.', 'lanh', {'b': 'ý chỉ', 'k': [('⛔ ĐÌNH QUYỀN THÊM 6 NGÀY', D, 'tạm')]}])
canh('S34', 'Kẻ khai thứ hai · chép lời hứa', 'L47.0',
     ['chuthaiy', 'Thần chỉ làm theo lệnh Nhiếp lục cung sự!', 'khoc', {'cung': 1, 'b': 'Thần chỉ', 'tag': ['chuthaiy', 'dothaiy'], 'k': [('🗣️ KẺ KHAI THỨ HAI', V, 'thần')]}],
     ['dothaiy', 'Bẩm Thái hậu, sổ phát dược không thiếu một vị nào.', 'lanh', {'b': 'không thiếu', 'k': [('📗 SỔ KHÔNG THIẾU', L, 'không')]}],
     ['dao', 'Áo mượn, lời hứa thăng vị cũng mượn. Chỉ còn thể diện là của muội.', 'mia', {'n': 'L47.1', 'b': 'Áo mượn', 'k': [('🧥 ÁO MƯỢN · LỜI HỨA CŨNG MƯỢN', V, 'áo')]}],
     ['dao', 'Chép lại từng chữ Quý phi hứa với muội. Sớm muộn có người cần.', 'lanh', {'b': 'Chép lại', 'k': [('🖊️ CHÉP LỜI HỨA CỦA QUÝ PHI', H, 'chép')]}])
# ======================= ĐÊM VĨNH THỌ (L48–49) =======================
canh('S35', 'Đêm Vĩnh Thọ', 'L48',
     ['vqp', 'A Trúc… mọi việc sắp xếp sao rồi?', 'thi', {'b': 0}],
     ['atruc', 'Bẩm nương nương, Tiểu Bảo vẫn bị giữ.', 'thi', {'b': 'Tiểu Bảo vẫn'}],
     ['sat', 'Nương nương, nghe nói Từ Ninh hôm nay không yên, người có sao không?', 'ngot', {'b': 'không yên'}],
     ['dan', 'Rồi một mảnh giấy đến từ ngõ Tây Tứ. A Trúc làm đổ trà nóng lên tay.', 'sau', {'b': 'Giật mình quay', 'tag': ['tgvt'], 'k': [('📨 TIN TỪ NGÕ TÂY TỨ', V, 'mảnh')]}])
canh('S36', 'Bắt gian', 'L49',
     ['vqp', 'Chuyện ta bảo ngươi sắp xếp người vào cung Lục Thường tại… sao rồi?', 'thi', {'b': 0, 'z': 1.16, 'k': [('🗡️ CHUẨN BỊ BẮT GIAN', D, 'chuyện')]}],
     ['sat', 'Thúy Liễu, vụng về thế, còn không mau lui xuống!', 'quat', {'b': 'vụng về', 'tag': ['thuylieu'], 'sfx': [('sfx_vo', 0)]}],
     ['atruc', 'Nương nương, mẹ nô tỳ ốm nặng…', 'khoc', {'b': 'mẹ nô tỳ', 'k': [('😢 A TRÚC CÓ CHUYỆN?', X, 'mẹ'), ('👤 BÓNG NGƯỜI CỬA HÔNG', T, 'ốm')]}])
canh('S37', 'Cùng đêm ấy', 'L49.0',
     ['dan', 'Cùng đêm ấy, Hồng Lăng điểm chỉ vào tờ khai.', 'sau', {'cung': 1, 'b': 'Nhúng ngón', 'k': [('👍 ĐÃ ĐIỂM CHỈ', D, 'điểm')]}],
     ['luu', 'Người đỡ ta ở Khôn Ninh, ta sẽ nhớ cả đời.', 'sau', {'n': 'L49.2', 'b': 'Người đỡ', 'k': [('🧡 "NHỚ CẢ ĐỜI"', L, 'nhớ')]}],
     ['dongngac', 'Người ghi sổ lương là môn sinh của Quốc sư.', 'lanh', {'n': 'L49.3', 'b': 'Lý Thị lang', 'tag': ['dongngac'], 'k': [('⚔️ LƯƠNG BIÊN ẢI ↔ QUỐC SƯ', D, 'môn')]}],
     ['ht', 'Mang thẻ này đi đối nét chữ. Vĩnh Thọ… vẫn úp thẻ.', 'lanh', {'b': 'Mang thẻ', 'tag': ['thive']}])
canh('S38', 'Kết', 'L49',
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
    NGUON, chuoi, SHOT, STK, TAG, SFX, CUNG, KHUC, VONG = {}, [], [], [], [], [], [], [], []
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
            shot['loi'].append({'key': key, 'k': k, 'ai': ai, 'z': o.get('z'), 'nhin': o.get('nhin')})
            if o.get('nhin'): VONG.append({'key': key, 'id': o['nhin']})
            cur = k
            chuoi.append({'key': key, 'canh': c['id'], 'im': o.get('dai') if vai == '_' else None, 'nghi': o.get('nghi')})
            for s in o.get('k', []):
                STK.append({'key': key, 'chu': s[0], 'mau': s[1], 'w': s[2] if len(s) > 2 else None})
            ids = ([vai] if vai not in ('dan', '_') else []) + o.get('tag', [])
            for i in ids:
                if i in da_tag or i not in ROLE or c['khuc'] in ('hook', 'truoc'): continue
                da_tag.add(i); TAG.append({'key': key, 'id': i, 'ten': ROLE[i][0], 'phu': ROLE[i][1]})
            for f, w in o.get('sfx', []): SFX.append({'key': key, 'f': f, 'w': w})
            if o.get('cung'): CUNG.append(key)
        if c['khuc']: KHUC.append({'khuc': c['khuc'], 'tu': chuoi[-len(c['loi'])]['key'], 'den': chuoi[-1]['key']})
        kb['canh'].append(kc)
    for g in NGUON.values():
        if g: g.pop('_b')
    json.dump(kb, open('kichban.json', 'w'), ensure_ascii=False, indent=1)
    json.dump({'nguon': NGUON, 'chuoi': chuoi, 'shot': SHOT, 'sticker': STK, 'tag': TAG, 'sfx': SFX, 'cung': CUNG, 'khuc': KHUC, 'vong': VONG},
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
