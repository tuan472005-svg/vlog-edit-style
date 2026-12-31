# Đưa thoại Tập 1 vào Phòng biên kịch: kichban.json + out/moc.json -> out/tap_01.json (tài liệu tap/01 của trang).
# Giữ nguyên góp ý cũ của người dùng (đọc từ bản đang có trong kho, tệp $CU), gắn vào cảnh mới tương ứng.
#   CU=<tệp tap_01 hiện tại.json> python3 lam_bk.py
import json, os, re
kb = json.load(open('kichban.json')); M = json.load(open('out/moc.json'))['moc']
cu = json.load(open(os.environ['CU'])) if os.environ.get('CU') else {}
gcu = [c.get('gopY', '') for c in cu.get('canh', [])]

# cảnh truyện: id kịch bản -> (nơi, giờ, vai {id: ô}, chuyện, kết quả, góp ý cũ ở cảnh số mấy của dàn ý cũ)
CANH = {
 'S5': ('vinh-tho', 'Đêm mùng 7', {'sat': 'giua-3', 'thuylieu': 'giua-5', 'tieulotu': 'truoc-phai'},
        'Đêm trước thỉnh an. Hách Quý nhân ướm áo mới ở thiên điện Vĩnh Thọ, cười mãi không thôi; Tiểu Lộ Tử tới báo Hoàng thượng lật thẻ nàng.',
        'Người thấy vui — và được sủng trước cả chủ vị.', None),
 'S6': ('tru-tu', 'Đêm mùng 7', {'thuy': 'giua-2', 'tieuthat': 'giua-4', 'dao': 'truoc-phai'},
        'Hà Đáp ứng ôm gói áo mẹ khâu, khóc nhớ nhà. Dao tần đứng ngoài cửa nghe hết, mỉm cười rồi quay đi.',
        'Người nhớ nhà. Dao tần biết ai yếu, ai dễ dùng.', None),
 'S7': ('dien-hy', 'Canh ba → giờ Mão', {'van': 'giua-2', 'ham': 'giua-3', 'lan': 'giua-4', 'tocam': 'truoc-trai'},
        'Tiểu Vân thức trắng bên cửa sổ, tự hỏi không tranh thì sống bằng gì. Tô Mặc Hàm mang lò sưởi sang. Giờ Mão, Lan phi rút cây trâm ngọc trai: "Hoa đừng nở trước tuyết."',
        'Người đăm chiêu. Hai tỷ muội hứa đi sát nhau; nữ chính được dặn phải giấu mình.', 0),
 'S8': ('khon-ninh', 'Đầu giờ Thìn', {'thamle': 'truoc-trai', 'giangphuc': 'phai-2', 'van': 'giua-4', 'ham': 'giua-5'},
        'Thẩm Lệ tự tay dời chậu than sát ghế đầu. Tiểu Vân thấy vệt tro trên tay áo nàng ta, rồi giả vờ không thấy.',
        'Tiểu Vân giữ bí mật đầu tiên.', 1),
 'S9': ('khon-ninh', 'Giờ Thìn', {'hh': 'chu-toa', 'tqp': 'trai-1', 'dao': 'trai-2', 'vqp': 'phai-1', 'van': 'truoc-giua', 'ham': 'giua-3', 'sat': 'giua-5', 'nguyet': 'giua-2', 'thuy': 'giua-4'},
        'Triệu Quý phi chiếm ghế có than. Vương Quý phi: nhờ ngoại tộc mới có ghế, có mấy ai kính trọng ngươi. Triệu: ta do Hoàng thượng đích thân sắc phong. Vương: "Sắc phong… thì sao?" Hoàng hậu quát ra uy, cho Vương thêm ghế; năm tân nhân dập đầu, được ban về cung chủ vị.',
        'Vương Quý phi mất ghế đầu; năm tân nhân biết mình thuộc cung nào.', 2),
 'S10': ('khon-ninh', 'Giờ Thìn', {'hh': 'chu-toa', 'vqp': 'phai-1', 'sat': 'giua-5', 'atruc': 'truoc-phai', 'tqp': 'trai-1'},
        'Hoàng hậu nhắc đêm qua Hách được lật thẻ. Cả sảnh chờ Vương Quý phi nổi giận; nàng chỉ cười nhếch mép, ban Hách đôi vòng ngọc.',
        'Quý phi không mắc bẫy nhưng mất chiếc ghế; Hoàng hậu vẫn đứng trên tất cả.', 3),
 'S11': ('tay-truong-nhai', 'Cuối giờ Thìn', {'van': 'giua-1', 'ham': 'giua-2', 'dao': 'giua-4', 'bichha': 'giua-5', 'vqp': 'truoc-phai', 'atruc': 'phai-2', 'nguyet': 'truoc-trai', 'thuy': 'truoc-giua'},
        'Tiểu Vân và Tô Mặc Hàm đi sát nhau. Dao tần lôi kéo tân nhân, chê Vĩnh Thọ không giữ nổi ghế; kiệu Vương Quý phi tới, bắt Dao tần quỳ trong tuyết. Quý phi hỏi Tiểu Vân nhìn gì: "Chỉ nhìn tuyết." — "Biết giữ miệng thì sống lâu."',
        'Dao tần thêm thù Vĩnh Thọ; Quý phi nhớ mặt nữ chính.', 4),
 'S12': ('duc-khon', 'Canh hai', {'tqp': 'chu-toa', 'dao': 'trai-1', 'manhi': 'giua-3', 'honglang': 'giua-5', 'bichha': 'truoc-phai'},
        'Dực Khôn hết than, Tam a ca ho. Dao tần tới "an ủi". Hồng Lăng bưng bát yến, trâm bạc của Mẫn Nhi hóa đen. Triệu thề sáng mai đến Vĩnh Thọ hỏi tội. Sau tấm rèm, Bích Hà đưa túi bạc cho Hồng Lăng.',
        'Triệu tin Vĩnh Thọ cắt than và hạ độc; khán giả biết kẻ đứng sau là Trữ Tú.', 5),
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
giay = {'hook': dai('S1'), 'tenTap': dai('S2') + dai('S3'), 'truoc': 0, 'gioiThieu': dai('S4')}
mo = dict(cu.get('mo', {}))
mo.update({'hook': 'Cãi nhau vì chiếc ghế đầu ("Sắc phong… thì sao?") + trâm bạc hóa đen; chỉ một Thường tại mới vào cung thấy kẻ dời than.',
           'gioiThieu': ['van', 'ham', 'lan', 'hh', 'vqp', 'tqp', 'dao', 'thaihau', 'ht'], 'giay': giay,
           'thoai': [x for cid in mo_ids for x in thoai(cid)]})
doc = dict(cu)
doc.update({'so': 1, 'ten': 'Chậu than', 'cum': 1, 'ngay': 'Đêm mùng 7 → mùng 8 tháng Mười, Cảnh Hòa năm thứ 5',
            'tinhHuong': 'Đêm trước buổi thỉnh an đầu tiên, năm tân nhân năm tâm trạng. Sáng ra ở Khôn Ninh, một chậu than bị dời làm hai Quý phi cắn nhau, Hoàng hậu ra uy. Đêm đó bát yến của Triệu Quý phi có độc. Chỉ Lục Tiểu Vân thấy vệt tro trên tay áo Thẩm Lệ.',
            'mo': mo, 'canh': canh, 'mocKet': 'Sáng mai, Triệu Quý phi kéo người tới Vĩnh Thọ hỏi tội cắt than và hạ độc. TẬP 2 · THAN CỦA AI?',
            'thoaiBan': 1})
json.dump(doc, open('out/tap_01.json', 'w'), ensure_ascii=False, indent=1)
print('cảnh', len(canh), 'truyện', sum(c['giay'] for c in canh), 'giây; mở', sum(giay.values()), 'giây; góp ý giữ', sum(1 for c in canh if c['gopY']))
