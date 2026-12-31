# Kịch bản Tập 3 "Phượng Khuyết Ký" (lượt 50–58, ~7–8 phút, 3 chương, mỗi cảnh trọn, có câu 'Kết quả' cuối chương) + dữ liệu dựng hình.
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
    'luu': ('LƯU TẦN', 'Chủ vị Chung Túy cung'), 'nguyet': ('QUÁCH THƯỜNG TẠI', 'Ở cùng Lưu tần · hay chèn ép'),
    'ma': ('MÃ QUÝ NHÂN', 'Cảnh Dương · mẹ Ngũ a ca'), 'sat': ('HÁCH QUÝ NHÂN', 'Tân nhân · ở cùng Vĩnh Thọ cung'),
    'ham': ('TÔ THƯỜNG TẠI', 'Hàm Phúc cung · tỷ muội của nữ chính'), 'thuy': ('HÀ ĐÁP ỨNG', 'Bị Quý phi điều sang Dực Khôn'),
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
    'vunuoi': ('VÚ NUÔI', 'Bế Ngũ a ca'), 'quangia': ('VƯƠNG QUẢN GIA', 'Quản gia phủ Quốc sư'),
}
V, H, X, T, L, D = 'vang', 'hong', 'xanh', 'tim', 'la', 'do'   # màu sticker
DOI_ID = {}
DOI_VT = {}   # nữ chính quỳ ngay sau lưng Quý phi (truoc-giua) bị che hết → dịch sang một ô để khán giả thấy   # lượt 48–49: người mang tin là tiểu thái giám khác (Tiểu Bảo đang bị giam)

C = []
def canh(id, ten, nguon, *loi, khuc=None):
    C.append({'id': id, 'ten': ten, 'nguon': nguon, 'loi': [list(x) for x in loi], 'khuc': khuc})

# ======================= HOOK =======================
canh('S1', 'Hook', 'L54',
     ['ham', 'Tiểu Vân, nếu một ngày tỷ phải leo cao… đừng quên Hàm Phúc còn một ngọn đèn chờ.', 'sau', {'b': 22, 'z': 1.15, 'k': [('🩸 HO RA MÁU', D, 'tiểu'), ('🏮 "MỘT NGỌN ĐÈN CHỜ"', V, 'ngọn')]}],
     ['dan', 'Một nắm tuyết ném lệch… kéo cả hậu cung vào cuộc.', 'kephim', {'n': 'L51', 'b': 6, 'z': 1.1, 'nhin': 'tqp', 'k': [('❄️ MỘT NẮM TUYẾT', X, 'nắm')]}],
     ['thaihau', 'Quý phi, giờ Dậu đến Từ Ninh… một mình.', 'lanh', {'n': 'L57', 'b': 23, 'z': 1.15, 'k': [('⏰ GIỜ DẬU · MỘT MÌNH', D, 'giờ')], 'nghi': 0.3}],
     khuc='hook')
# ======================= TẬP TRƯỚC =======================
canh('S2', 'Tập trước', 'L38',
     ['dan', 'Tập trước: Vương Quý phi ra lệnh vượt quyền, bị Thái hậu tạm đình quyền Nhiếp lục cung sự.', 'kephim', {'b': 'tạm đình', 'k': [('⏪ TẬP TRƯỚC', V, 'tập')]}],
     ['dan', 'Thẻ Vĩnh Thọ bị úp vì một tấm thẻ giả, thái giám Tiểu Bảo bị giam tra hỏi.', 'kephim', {'n': 'L42', 'b': 'Chính là thẻ', 'k': [('🃏 THẺ GIẢ', H, 'thẻ')]}],
     ['dan', 'Đêm ấy, đèn Từ Ninh dừng trước cửa Vĩnh Thọ. Thái hậu đích thân tới.', 'kephim', {'n': 'L50', 'b': 7, 'k': [('🏮 THÁI HẬU TỚI', D, 'thái')]}],
     ['dan', 'Tám ngày sau, Quý phi được phục quyền, nhưng mọi việc thưởng phạt phải cùng Hoàng hậu đóng ấn.', 'kephim', {'n': 'L51', 'b': 0, 'k': [('⏩ 8 NGÀY SAU', X, 'tám'), ('🔏 PHẢI CÙNG HOÀNG HẬU ĐÓNG ẤN', T, 'cùng')], 'nghi': 0.3}],
     khuc='truoc')
canh('S3', 'Tên tập', 'BANDO',
     ['dan', 'Phượng Khuyết Ký. Tập ba: Ngọn đèn Hàm Phúc.', 'kephim', {'nghi': 1.7}],
     khuc='tuade')
# ======================= GIỚI THIỆU (~1 phút) =======================
GT = 1.22
canh('S4', 'Nhân vật tập này', 'L52',
     ['dan', 'Tập này xoay quanh những người sau.', 'kephim', {'b': 0, 'z': 1.0, 'k': [('👥 NHÂN VẬT TẬP NÀY', V, 'nhân')]}],
     ['dan', 'Nữ chính Lục Thường tại, tên Lục Tiểu Vân, ở Diên Hy cung. Chủ vị Lan phi luôn che chở nàng.', 'kephim', {'b': 0, 'z': GT, 'nhin': 'van', 'tag': ['van', 'lan'], 'k': [('⭐ NỮ CHÍNH', V, 'nữ')]}],
     ['dan', 'Tô Thường tại ở Hàm Phúc cung, thân như chị em với Tiểu Vân. Nàng yếu, ho quanh năm.', 'kephim', {'n': 'L54', 'b': 13, 'z': GT, 'nhin': 'ham', 'tag': ['ham'], 'k': [('🤍 TỶ MUỘI THÂN THIẾT', L, 'thân')]}],
     ['dan', 'Triệu Quý phi ở Dực Khôn, đang bị phạt chép kinh, vẫn hận Vĩnh Thọ vụ cắt than.', 'kephim', {'n': 'L52', 'b': 2, 'z': GT, 'nhin': 'tqp', 'tag': ['tqp', 'manhi']}],
     ['dan', 'Lưu tần, chủ vị Chung Túy, hiền lành, bị Quách Thường tại ở cùng cung chèn ép.', 'kephim', {'n': 'L53.0', 'b': 1, 'z': GT, 'nhin': 'luu', 'tag': ['luu', 'nguyet', 'xuandao']}],
     ['dan', 'Vương Quý phi, Nhiếp lục cung sự. Cha nàng là Quốc sư, anh trai là Đại tướng quân trấn biên.', 'kephim', {'n': 'L56', 'b': 4, 'z': GT, 'nhin': 'vqp', 'tag': ['vqp', 'quocsu']}],
     ['dan', 'Và Thái hậu, người nắm cán cân hậu cung, cùng Phùng công công, kẻ ghi lại mọi lời cho Hoàng thượng.', 'kephim', {'n': 'L57', 'b': 9, 'z': GT, 'nhin': 'thaihau', 'tag': ['thaihau', 'khangmama', 'phung'], 'nghi': 0.4}],
     khuc='gioithieu')

# ======================= CHƯƠNG 1 · KINH RƠI TRÊN TUYẾT =======================
canh('S5', 'Ném tuyết', 'L51',
     ['dan', 'Chương một. Kinh rơi trên tuyết.', 'kephim', {'b': 0, 'z': 1.0, 'chuong': (1, 'KINH RƠI TRÊN TUYẾT', 'Giờ Mão · Ngự Hoa Viên'), 'nghi': 0.4}],
     ['dan', 'Sáng ngày mười bảy, Ngự Hoa Viên phủ tuyết. Lục Thường tại và Lan phi đùa ném tuyết, Vương Quý phi cũng đang dạo vườn.', 'ke', {'b': 1, 'tag': ['atruc']}],
     ['lan', 'Tiểu Vân, ném lệch thì đừng đổ cho cành mai. Ném nữa là bổn cung không tha đâu.', 'ngot', {'b': 3, 'k': [('😊 LAN PHI & NỮ CHÍNH', L, 'tiểu')]}],
     ['dan', 'Đúng lúc Triệu Quý phi vào vườn. Nắm tuyết trúng cung nữ Mẫn Nhi, chồng kinh dâng Thái hậu rơi xuống tuyết.', 'ke', {'b': 6, 'sfx': [('sfx_dap', 'nắm')], 'k': [('📜 KINH DÂNG THÁI HẬU RƠI', D, 'chồng')]}],
     ['tqp', 'Kinh bổn cung chép dâng Thái hậu, ai dám ném? Quỳ xuống!', 'quat', {'b': 7}],
     ['van', 'Tần thiếp vụng tay, tội ở tần thiếp. Xin nương nương cho tần thiếp chép lại thay.', 'lanh', {'b': 9, 'k': [('🙇 NỮ CHÍNH NHẬN LỖI', V, 'tội')]}],
     ['tqp', 'Vương Quý phi đứng xem, hay chính ngươi xúi? Thẻ Vĩnh Thọ lật rồi đấy… tiếc chẳng phải thẻ của ngươi.', 'mia', {'b': 13, 'z': 1.08, 'k': [('🃏 THẺ LẬT LÀ CỦA HÁCH QUÝ NHÂN', T, 'thẻ')]}])
canh('S6', 'Tô Thường tại tới', 'L52',
     ['tqp', 'Sao, Vương Quý phi câm rồi à? Hay chột dạ?', 'mia', {'b': 2}],
     ['dan', 'Không ai đáp. Triệu Quý phi quay sang tát Mẫn Nhi.', 'ke', {'b': 4, 'sfx': [('sfx_tat_manh', 'tát')]}],
     ['tqp', 'Đồ vô dụng! Kinh dâng Thái hậu mà để rơi xuống tuyết!', 'quat', {'b': 5}],
     ['lan', 'Triệu Quý phi, người của nương nương thì nương nương dạy. Nhưng Lục Thường tại quỳ thêm nữa e phạm thân thể.', 'lanh', {'b': 7, 'k': [('🛡️ LAN PHI ĐỠ LỜI', L, 'người')]}],
     ['dan', 'Rồi Tô Thường tại tới, vừa đi vừa ho. Nàng quỳ xuống cạnh bạn, nhét lò sưởi tay vào tay Tiểu Vân.', 'ke', {'b': 10, 'k': [('🔥 NHƯỜNG LÒ SƯỞI CHO BẠN', V, 'nhét')]}],
     ['ham', 'Tần thiếp đến muộn. Kinh rơi xuống tuyết là tội chung của Diên Hy và Hàm Phúc.', 'lanh', {'b': 11, 'z': 1.08, 'k': [('🤝 CÙNG CHỊU TỘI', L, 'tội')]}],
     ['tqp', 'Một kẻ ném kinh, một kẻ ho trước mặt bổn cung. Diên Hy toàn là hạng…', 'quat', {'b': 14}],
     ['phung', 'Khẩu dụ: Triệu Quý phi để kinh rơi, tự tay chép lại một bộ. Tô Thường tại ban yến sào, truyền thái y bắt mạch. Vương Quý phi đến Dưỡng Tâm điện nghe Quốc sư giảng sách.', 'xuong', {'b': 16, 'tag': ['phung'], 'sfx': [('sfx_trong', 0)], 'k': [('📜 TRIỆU QUÝ PHI CHÉP LẠI KINH', T, 'triệu'), ('🎁 TÔ THƯỜNG TẠI ĐƯỢC THƯỞNG', L, 'tô')]}],
     ['dan', 'Kết quả: Triệu Quý phi bị phạt trước mặt mọi người, càng thêm hận. Tô Thường tại được thưởng vì biết lo cho bạn.', 'ke', {'b': 17, 'k': [('📌 KẾT QUẢ', V, 'kết')]}])
canh('S7', 'Hàm Phúc · khói hương', 'L52.0',
     ['dan', 'Còn vì sao Tô Thường tại đến muộn? Trước đó ít phút, Quách Thường tại ghé Hàm Phúc cung.', 'ke', {'cung': '⏪ TRƯỚC ĐÓ ÍT PHÚT', 'b': 3, 'tag': ['mainhi', 'oanhnhi']}],
     ['nguyet', 'Tô tỷ tỷ chép kinh cầu cho ai thế?', 'mia', {'b': 4}],
     ['ham', 'Chép cho chính mình. Muội muội trả giấy lại.', 'lanh', {'b': 6}],
     ['dan', 'Oanh Nhi đặt lò hương sát bàn, khói cuộn thẳng vào mặt Tô Thường tại. Nàng ho không dứt.', 'ke', {'b': 7, 'k': [('💨 CỐ Ý HUN KHÓI', D, 'khói')]}],
     ['dan', 'Tờ kinh nàng chép, đầu trang ghi hai chữ… Tiểu Vân.', 'sau', {'b': 14, 'k': [('🤍 CHÉP KINH CẦU CHO TIỂU VÂN', L, 'tiểu')]}])

# ======================= CHƯƠNG 2 · ÁO CHOÀNG CỦA LƯU TẦN =======================
canh('S8', 'Hồ sen', 'L53.0',
     ['dan', 'Chương hai. Áo choàng của Lưu tần.', 'kephim', {'b': 0, 'z': 1.0, 'chuong': (2, 'ÁO CHOÀNG CỦA LƯU TẦN', 'Giờ Tỵ · hồ sen, Ngự Hoa Viên'), 'nghi': 0.4}],
     ['dan', 'Bên hồ sen đóng băng, Quách Thường tại khoác chiếc áo choàng lông cáo… vốn là của Lưu tần.', 'ke', {'b': 1, 'k': [('🦊 ÁO CỦA LƯU TẦN', V, 'áo')]}],
     ['nguyet', 'Lưu tần nương nương lạnh lắm sao? Tần thiếp thấy áo này ấm lắm.', 'mia', {'b': 1}],
     ['luu', 'Trả thư lại cho ta. Đó là thư gửi cha ta.', 'so', {'b': 3, 'k': [('✉️ THƯ GỬI CHA', X, 'thư')]}],
     ['dan', 'Quách Thường tại ném lá thư ra giữa mặt băng. Xuân Đào bò ra nhặt, băng vỡ, nàng rơi xuống nước.', 'ke', {'b': 7, 'sfx': [('sfx_vo', 'băng')], 'k': [('🧊 BĂNG VỠ', D, 'băng')]}],
     ['luu', 'Xuân Đào! Người đâu, mau kéo nó lên!', 'khoc', {'b': 8}],
     ['sat', 'Hồ sâu thế này, chết người thì Kính Sự Phòng ghi vào sổ ai? Oanh Nhi, kéo nó lên.', 'lanh', {'b': 9, 'k': [('🛟 HÁCH QUÝ NHÂN RA LỆNH CỨU', L, 'kéo')]}])
canh('S9', 'Áo choàng của ai', 'L53',
     ['dan', 'Lưu tần ôm lá thư ướt vào vườn mai, quỳ lết tới níu gấu áo choàng của Vương Quý phi.', 'ke', {'b': 16, 'k': [('🙏 CẦU CỨU QUÝ PHI', V, 'níu')]}],
     ['phung', 'Hoàng thượng giá đáo!', 'xuong', {'b': 18, 'sfx': [('sfx_trong', 0)]}],
     ['ht', 'Quách Lạc La, áo choàng trên người ngươi là của ai?', 'lanh', {'b': 20, 'z': 1.08, 'k': [('❓ ÁO CỦA AI?', H, 'áo')]}],
     ['nguyet', 'Thần thiếp… Lưu tần nương nương cho thần thiếp mượn che tuyết.', 'so', {'b': 21}],
     ['xuandao', 'Nô tỳ không dám nói dối! Choàng mất khỏi giá từ tối qua!', 'khoc', {'b': 22, 'k': [('🗣️ XUÂN ĐÀO NÓI THẬT', L, 'nô')]}],
     ['phung', 'Quách Thường tại cướp áo choàng của chủ vị, giáng làm Đáp ứng, cấm túc bảy ngày. Lưu tần chịu nhục không oán, ban áo choàng hồ ly trắng.', 'xuong', {'b': 25, 'k': [('⬇️ QUÁCH → ĐÁP ỨNG', D, 'giáng'), ('🤍 LƯU TẦN ĐƯỢC THƯỞNG', L, 'ban')]}],
     ['ht', 'Quý phi, theo trẫm đến Dưỡng Tâm điện. Quốc sư đã chờ.', 'lanh', {'b': 27}],
     ['phung', 'Còn lá thư của nương nương, Hoàng thượng đã giữ. Nương nương xin chờ ngự chỉ.', 'lanh', {'n': 'L55', 'b': 5, 'k': [('✉️ THƯ BỊ HOÀNG THƯỢNG GIỮ', T, 'thư')]}])
canh('S10', 'Ngọn đèn Hàm Phúc', 'L54',
     ['dan', 'Cùng lúc ấy, ngay cổng vườn, Tô Thường tại khuỵu xuống. Chiếc khăn trên môi nàng loang đỏ.', 'sau', {'b': 11, 'k': [('🩸 HO RA MÁU', D, 'khăn')]}],
     ['van', 'Đưa tay đây. Muội còn giấu tỷ cái gì nữa?', 'khoc', {'b': 13}],
     ['ham', 'Chỉ ho dữ một chút. Tỷ đừng khóc, tuyết đóng băng lên mặt bây giờ.', 'sau', {'b': 14}],
     ['dan', 'Tiểu Vân cởi áo choàng quấn cho bạn, chỉ còn lớp áo mỏng giữa tuyết, rồi quỳ xin Phùng công công.', 'ke', {'b': 15, 'k': [('🧥 NHƯỜNG ÁO CHO BẠN', L, 'cởi')]}],
     ['van', 'Phùng công công, xin cho mượn ghế mềm. Tô Thường tại còn chưa kịp dùng yến sào Hoàng thượng ban.', 'khoc', {'b': 16, 'k': [('🙏 NỮ CHÍNH XIN GHẾ MỀM', V, 'ghế')]}],
     ['luu', 'Thường tại dùng cái này. Ta chịu lạnh quen rồi.', 'sau', {'b': 20, 'k': [('🧣 LƯU TẦN TẶNG KHĂN', L, 'dùng')]}],
     ['ham', 'Tiểu Vân, nếu một ngày tỷ phải leo cao… đừng quên Hàm Phúc còn một ngọn đèn chờ.', 'sau', {'b': 22, 'z': 1.1, 'k': [('🏮 "MỘT NGỌN ĐÈN CHỜ"', V, 'ngọn')]}],
     ['van', 'Muội nói gở gì thế. Tỷ ngồi bên giường muội cho đến khi muội ngán thì thôi.', 'khoc', {'b': 23}],
     ['dan', 'Kết quả: Quách bị giáng, Lưu tần được thưởng, Tô Thường tại đổ bệnh. Còn Vương Quý phi theo giá đến Dưỡng Tâm điện, nơi cha nàng đang đợi.', 'ke', {'b': 26, 'k': [('📌 KẾT QUẢ', V, 'kết')]}])
canh('S11', 'Từ Ninh · lời khai', 'L52.3',
     ['dan', 'Trong lúc đó, ở Từ Ninh cung, Hoàng hậu xin Thái hậu cho kiểm sổ chi tiêu của Vĩnh Thọ.', 'ke', {'cung': 1, 'b': 2, 'tag': ['hh']}],
     ['thaihau', 'Ba ngày kiểm sổ thì được, nhưng Khang ma ma ngồi bên mà xem.', 'lanh', {'b': 12, 'k': [('📒 KIỂM SỔ VĨNH THỌ 3 NGÀY', T, 'ba')]}],
     ['hh', 'Thần thiếp xin trình lời khai Hồng Lăng đã điểm chỉ.', 'lanh', {'n': 'L55.1', 'b': 2, 'k': [('📝 LỜI KHAI NHẮM VĨNH THỌ', D, 'lời')]}],
     ['thaihau', 'Giờ Dậu ai gia triệu Vương Quý phi một mình. Lời khai này để lại, ai gia tự đọc.', 'lanh', {'b': 11, 'z': 1.08, 'k': [('⏰ GIỜ DẬU · TRIỆU QUÝ PHI', D, 'giờ')]}])

# ======================= CHƯƠNG 3 · QUỐC SƯ QUỲ TRONG TUYẾT =======================
canh('S12', 'Hiên Dưỡng Tâm', 'L56',
     ['dan', 'Chương ba. Quốc sư quỳ trong tuyết.', 'kephim', {'b': 0, 'z': 1.0, 'chuong': (3, 'QUỐC SƯ QUỲ TRONG TUYẾT', 'Giờ Ngọ · hiên Dưỡng Tâm điện'), 'nghi': 0.4}],
     ['dan', 'Trước hiên Dưỡng Tâm điện, Quốc sư, cha của Vương Quý phi, quỳ giữa tuyết chờ con gái.', 'ke', {'b': 2, 'tag': ['quangia']}],
     ['quocsu', 'Lão thần khấu kiến Quý phi nương nương. Trời giá, xin nương nương giữ ngọc thể.', 'lanh', {'b': 4, 'k': [('🧎 CHA QUỲ TRƯỚC CON', X, 'lão')]}],
     ['dan', 'Quản gia ôm hộp áo bông Vương phu nhân may cho con gái. Phùng công công đòi khám.', 'ke', {'b': 14}],
     ['quangia', 'Là áo bông phu nhân may cho Quý phi, công công đừng làm bẩn.', 'so', {'b': 15}],
     ['phung', 'Vật vào nội cung đều phải qua tay nô tài. Quản gia cứ coi như nô tài giữ giùm.', 'lanh', {'b': 16, 'k': [('🔍 KHÁM HỘP ÁO BÔNG', T, 'vật')]}],
     ['phung', 'Còn lời Quốc sư dặn Quý phi, xin cứ nói, nô tài sẽ ghi.', 'lanh', {'b': 22, 'k': [('📒 PHÙNG GHI LẠI MỌI LỜI', D, 'ghi')]}],
     ['quocsu', 'Công công cứ ghi: binh phù thuộc triều đình, Vương Chiêu Liệt chỉ là thần tử trấn biên.', 'lanh', {'b': 23, 'z': 1.08, 'k': [('⚔️ "BINH PHÙ THUỘC TRIỀU ĐÌNH"', V, 'binh')]}],
     ['dan', 'Vương Chiêu Liệt là anh trai Quý phi, đang cầm quân ở biên ải. Ý Quốc sư: binh quyền nhà họ Vương là của triều đình, không phải của riêng ai.', 'ke', {'b': 24}],
     ['vqp', 'Dạo này có những kẻ lộng hành, nhất là Triệu thị… gia tộc ả đang lên. Phụ thân nhớ cẩn thận. Con biết mình phải làm gì. Thôi, nữ nhi về trước. A Trúc, hồi cung.', 'lanh', {'n': 'L57', 'b': 0, 'k': [('🔥 "NHẤT LÀ TRIỆU THỊ"', H, 'triệu')]}],
     ['quocsu', 'Lão thần xin vâng. Nương nương về đi, trời sắp đổ tuyết nặng.', 'sau', {'b': 3}])
canh('S13', 'Thái hậu tới', 'L57',
     ['dan', 'Kiệu phượng dừng trước bậc đá. Thái hậu tới.', 'ke', {'b': 5, 'sfx': [('sfx_trong', 0)]}],
     ['thaihau', 'Quốc sư tóc bạc rồi còn quỳ giữa tuyết, Phùng Bảo An không biết sai người dìu sao?', 'lanh', {'b': 7}],
     ['thaihau', 'Về bảo Thôi thị, ngày hai mươi vào cung thăm con gái cho ấm lòng.', 'lanh', {'b': 15, 'k': [('🎁 MẸ QUÝ PHI ĐƯỢC VÀO CUNG', L, 'ngày')]}],
     ['thaihau', 'Phùng Bảo An, cuốn sổ trong tay áo, đưa ai gia xem.', 'lanh', {'b': 19}],
     ['dan', 'Trang sổ… trắng tinh. Phùng chưa ghi một chữ.', 'ke', {'b': 21, 'k': [('📄 SỔ TRẮNG', X, 'trắng')]}],
     ['thaihau', 'Lần sau đứng nghe cha con người ta nói chuyện thì lùi xa thêm.', 'lanh', {'b': 22, 'k': [('⚠️ PHÙNG BỊ CẢNH CÁO', H, 'lần')]}],
     ['thaihau', 'Quý phi, giờ Dậu đến Từ Ninh một mình, ai gia có lời muốn hỏi.', 'lanh', {'b': 23, 'z': 1.1, 'k': [('⏰ GIỜ DẬU · MỘT MÌNH', D, 'giờ')]}],
     ['vqp', 'Thần thiếp thỉnh an Thái hậu. Thái hậu vào bên trong… cho đỡ cảm lạnh.', 'sau', {'n': 'L58', 'b': 0}],
     ['thaihau', 'Ho thì về Vĩnh Thọ mà sắc thuốc, đừng đứng đó khom người diễn cho ai gia xem.', 'lanh', {'b': 3, 'k': [('🧊 "ĐỪNG DIỄN CHO AI GIA XEM"', H, 'diễn')]}],
     ['khangmama', 'Giờ Dậu, Từ Ninh, xin nương nương nhớ.', 'lanh', {'b': 19}])
canh('S14', 'Dưỡng Tâm · thẻ giả', 'L57.1',
     ['dan', 'Trong lúc đó, trong Dưỡng Tâm điện, Hoàng thượng cho đối nét chữ trên tấm thẻ giả của Vĩnh Thọ.', 'ke', {'cung': 1, 'b': 1, 'tag': ['ht', 'thive', 'tieulotu']}],
     ['thive', 'Bẩm, khớp nét tay một cung nữ của Diên Hy.', 'lanh', {'b': 3, 'k': [('✍️ NÉT CHỮ KHỚP CUNG NỮ DIÊN HY', T, 'khớp')]}],
     ['tieulotu', 'Nô tài tạ ơn Hoàng thượng. Tiểu Bảo ở Vĩnh Thọ không liên quan.', 'so', {'b': 10}],
     ['ht', 'Trẫm biết. Cung nữ ấy giữ ở Kính Sự Phòng ba ngày tra hỏi.', 'lanh', {'b': 11, 'k': [('✅ TIỂU BẢO VÔ CAN', L, 'trẫm')]}],
     ['dan', 'Tiểu Bảo được gỡ tội. Nhưng ai đứng sau tấm thẻ giả… vẫn chưa ai biết.', 'kephim', {'b': 12}])
canh('S15', 'Kết', 'L58',
     ['dan', 'Lời khai của Hồng Lăng đang nằm trên kỷ Từ Ninh. Giờ Dậu, Vương Quý phi phải vào đó… một mình.', 'kephim', {'b': 18, 'k': [('📝', D, 'lời'), ('⏰', V, 'giờ')]}],
     ['dan', 'Còn ngọn đèn Hàm Phúc… sẽ chờ Tiểu Vân được bao lâu?', 'kephim', {'n': 'L54', 'b': 24, 'k': [('🏮', V, 'ngọn')], 'nghi': 0.4}],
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
    # vai mới Tập 3
    'ham': {'ten': 'Tô Thường tại', 'voice': 'Thùy Dung', 'pitch': 1.5, 'tempo': 0.95},
    'xuandao': {'ten': 'Xuân Đào', 'voice': 'Thục Đoan', 'pitch': 6},
    'quangia': {'ten': 'Vương quản gia', 'voice': 'Đức Trí', 'pitch': -2},
    'thive': {'ten': 'Nạp Lan thị vệ', 'voice': 'Minh Triết'},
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
    kb = {'ten': 'Phượng Khuyết Ký · Tập 3 · Ngọn đèn Hàm Phúc', 'canh': [], 'bo_giong': BO_GIONG,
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
            if o.get('cung'): CUNG.append({'key': key, 'chu': o['cung'] if isinstance(o['cung'], str) else '⏱️ TRONG LÚC ĐÓ'})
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
    main(sys.argv[1] if len(sys.argv) > 1 else '/tmp/claude-0/s/510861199362/scratchpad/tap3/luot.jsonl')
