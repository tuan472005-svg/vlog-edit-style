# Đưa thoại Tập 2 vào Phòng biên kịch: kichban.json + out/moc.json -> out/tap_02.json (tài liệu tap/02 của trang).
# Giữ nguyên góp ý cũ của người dùng (đọc từ bản đang có trong kho, tệp $CU), gắn vào cảnh mới tương ứng.
#   CU=<tệp tap_01 hiện tại.json> python3 lam_bk.py
import json, os, re
kb = json.load(open('kichban.json')); M = json.load(open('out/moc.json'))['moc']
cu = json.load(open(os.environ['CU'])) if os.environ.get('CU') else {}
gcu = [c.get('gopY', '') for c in cu.get('canh', [])]

# cảnh truyện: id kịch bản -> (nơi, giờ, vai {id: ô}, chuyện, kết quả, góp ý cũ ở cảnh số mấy của dàn ý cũ)
CANH = {
 'S5': ('vinh-tho', 'Giờ Mão', {'vqp': 'chu-toa', 'atruc': 'giua-3', 'tieubao': 'giua-4'},
        'Trời chưa sáng, Quý phi soát sổ than: ấn trên lệnh cắt than Dực Khôn lệch nửa phân — ấn giả. Sổ phần lệ không hề ghi bát yến nào. Tiểu Bảo báo Tiền quản sự ra vào cửa sau Trữ Tú.',
        'Quý phi biết có kẻ mượn ấn Vĩnh Thọ và bát yến được bưng ra từ trong Dực Khôn; nghi Trữ Tú.', 0),
 'S6': ('noi-vu-phu', 'Giờ Thìn', {'vqp': 'giua-2', 'tieubao': 'giua-1', 'tienquansu': 'giua-4', 'badu': 'truoc-phai', 'dao': 'chu-toa (Trữ Tú)', 'bichha': 'giua-3 (Trữ Tú)'},
        'Tiền quản sự khai "Tiểu Bảo truyền lệnh miệng" ngay trước mặt Ba Đồ của Dực Khôn. Quý phi: "Nhớ kỹ câu ngươi vừa nói… đừng khai lại." Cùng lúc ở Trữ Tú, Dao tần: "Một câu lệnh miệng, đổi lấy cả Vĩnh Thọ. Rẻ thật." và dặn cho Hồng Lăng thêm bạc để nó biết câm.',
        'Vĩnh Thọ bị đổ tội trước mặt người Dực Khôn; khán giả thấy rõ bàn tay Trữ Tú.', 1),
 'S7': ('vinh-tho', 'Giờ Tỵ', {'vqp': 'chu-toa', 'atruc': 'giua-2', 'tqp': 'giua-3', 'manhi': 'phai-2', 'sat': 'giua-2 (thiên điện)'},
        'Triệu Quý phi xông vào, ném trâm bạc đen, tát A Trúc. Vương: "Nếu là bổn cung hạ độc, trâm bạc đã không thử ra." Rồi "đánh người của ta, ta phạt người của ngươi": Mẫn Nhi quỳ tuyết hai canh giờ. Hách Quý nhân nhìn từ thiên điện: "Gần mặt trời… dễ bị thiêu."',
        'Thù chồng thù; Mẫn Nhi quỳ thay chủ; Hách bắt đầu sợ Vĩnh Thọ (mầm cho Tập 3).', 2),
 'S8': ('tu-ninh', 'Giờ Ngọ', {'thaihau': 'chu-toa', 'khangmama': 'canh-toa', 'hh': 'phai-1'},
        'Hoàng hậu tâu Vĩnh Thọ lạm quyền, dính chén độc. Thái hậu: "Hai đứa nó cắn nhau, Khôn Ninh chẳng phải được yên sao?" Rồi dặn Khang ma ma: "Mùng Một này, trà Tuyết Sơn vẫn gửi Vĩnh Thọ như cũ."',
        'Thái hậu nhìn thấu Hoàng hậu; gieo chén trà Tuyết Sơn (chỉ gợi).', 3),
 'S9': ('ham-phuc', 'Chiều', {'ham': 'giua-3', 'van': 'giua-2', 'tocam': 'giua-1', 'mainhi': 'giua-5'},
        'Hàm Phúc toàn than ẩm, Tô Mặc Hàm ho. Tiểu Vân đem hết phần than của mình sang, tự hỏi "than tốt của cả hậu cung đã đi đâu?". Hai người kết nghĩa tỷ muội bên ngọn đèn.',
        'Mở tuyến "ngọn đèn Hàm Phúc"; nữ chính bắt đầu nghi Nội Vụ Phủ.', 4),
 'S10': ('duong-tam', 'Canh một', {'ht': 'chu-toa', 'phung': 'giua-4'},
        'Phùng tâu chuyện Vĩnh Thọ. Hoàng thượng: "Cứ để họ cắn nhau, trẫm muốn xem Quốc sư lên tiếng thế nào." Rồi hỏi bài thơ trên quạt: "Tuyết phủ cành mai, hoa chưa nở. Chẳng vội tranh xuân… đợi gió về." — "Chưa lật thẻ. Hoa chưa nở, trẫm đợi."',
        'Hoàng thượng nhớ tên Lục Tiểu Vân. Móc sang Tập 3.', 5),
}
def thoai(cid):
    c = next(x for x in kb['canh'] if x['id'] == cid)
    return [{'ai': a, 'chu': chu, 'cx': cx} for a, chu, cx in c['loi']]
def dai(cid):
    ks = [k for k in M if k.split('_')[0] == cid]
    return round(max(M[k][1] for k in ks) - min(M[k][0] for k in ks) + 0.6)

canh = []
for cid, (noi, gio, vai, chuyen, kq, g) in CANH.items():
    canh.append({'id': cid, 'noi': noi, 'gio': gio, 'giay': dai(cid), 'vai': vai, 'chuyen': chuyen, 'ketQua': kq,
                 'gopY': gcu[g] if g is not None and g < len(gcu) else '', 'thoai': thoai(cid)})
mo_ids = ['S1', 'S2', 'S3', 'S4']
giay = {'hook': dai('S1'), 'tenTap': dai('S3'), 'truoc': dai('S2'), 'gioiThieu': dai('S4')}
mo = dict(cu.get('mo', {}))
mo.update({'hook': 'Triệu Quý phi ném trâm bạc đen, tát A Trúc; Vương Quý phi: "Nếu là bổn cung hạ độc… trâm bạc đã không thử ra." Lệnh cắt than mang dấu Vĩnh Thọ — nhưng Quý phi chưa từng ký.',
           'truoc': 'Tập trước: chậu than bị dời ở Khôn Ninh, Vương Quý phi mất ghế đầu; trâm bạc thử bát yến của Triệu Quý phi hóa đen; chỉ Tiểu Vân thấy vệt tro trên tay áo Thẩm Lệ và chọn im lặng.',
           'gioiThieu': ['atruc', 'tieubao', 'tienquansu', 'manhi', 'khangmama', 'phung'], 'giay': giay,
           'thoai': [x for cid in mo_ids for x in thoai(cid)]})
doc = dict(cu)
doc.update({'so': 2, 'ten': 'Than của ai', 'cum': 1, 'ngay': 'Mùng 9 tháng Mười, Cảnh Hòa năm thứ 5',
            'tinhHuong': 'Vương Quý phi tự tra vụ cắt than: ấn trên lệnh là ấn giả, bát yến không có trong sổ. Nhưng Tiền quản sự lại khai "theo lời Tiểu Bảo" trước mặt người Dực Khôn. Triệu Quý phi mang trâm bạc đen tới Vĩnh Thọ làm loạn, Mẫn Nhi quỳ tuyết thay chủ. Ở Từ Ninh, Thái hậu dặn một câu về trà Tuyết Sơn. Đêm đó, Hoàng thượng nhớ tới bài thơ trên quạt của Lục Tiểu Vân.',
            'mo': mo, 'canh': canh, 'mocKet': 'Hoàng thượng nhớ tên Lục Tiểu Vân. TẬP 3 · HỒNG LĂNG — AI LÀ NỘI GIÁN?',
            'trangThai': 'nhap', 'thoaiBan': 1})
json.dump(doc, open('out/tap_02.json', 'w'), ensure_ascii=False, indent=1)
print('cảnh', len(canh), 'truyện', sum(c['giay'] for c in canh), 'giây; mở', sum(giay.values()), 'giây; góp ý giữ', sum(1 for c in canh if c['gopY']))
