/* Phượng Khuyết Ký — thiết lập công khai: phẩm cấp, nhân vật, hoàng tự, địa điểm, lịch, luật thưởng phạt. Không chứa bí mật. */
window.TG = {
  tieuDe: 'Phượng Khuyết Ký',
  dong: [
    'Triều Đại Khải · Niên hiệu Cảnh Hòa. Truyện mở vào năm thứ 5, đầu đông tháng Mười.',
    'Hoàng đế Tiêu Thừa Diễn, 28 tuổi. Chưa lập Thái tử.',
    'Tôn ti theo lệ nhà Thanh: Hoàng hậu › Hoàng quý phi › Quý phi › Phi › Tần › Quý nhân › Thường tại › Đáp ứng › Quan nữ tử.',
    'Mỗi sáng, phi tần từ Đáp ứng trở lên thỉnh an Hoàng hậu tại Khôn Ninh cung.',
    'Một tập là một ngày tiêu điểm trong cung, ít nhất 30 cảnh. Giữa hai tập có thể trôi qua vài ngày đến vài tuần. Cả truyện 90 tập, khoảng hai năm, đủ bốn mùa.'
  ],
  soTap: 90, canhMoiTap: 30,
  /* Mốc ngầm của Game Master. Tên các giai đoạn không hiện cho người chơi. */
  giaiDoan: [
    {tu:1, den:12, ten:'I'}, {tu:13, den:27, ten:'II'}, {tu:28, den:45, ten:'III'},
    {tu:46, den:60, ten:'IV'}, {tu:61, den:75, ten:'V'}, {tu:76, den:90, ten:'VI'}
  ],

  /* ---------- Phẩm cấp: hạn ngạch, bổng lộc một năm (lượng bạc), số người hầu theo lệ ---------- */
  capBac: [
    {ma:'hh',  ten:'Hoàng hậu',     bac:9, han:1, bong:1000, hau:10},
    {ma:'hqp', ten:'Hoàng quý phi', bac:8, han:1, bong:800,  hau:8},
    {ma:'qp',  ten:'Quý phi',       bac:7, han:2, bong:600,  hau:8},
    {ma:'phi', ten:'Phi',           bac:6, han:4, bong:300,  hau:6},
    {ma:'tan', ten:'Tần',           bac:5, han:6, bong:200,  hau:6},
    {ma:'qn',  ten:'Quý nhân',      bac:4, han:0, bong:100,  hau:4},
    {ma:'tt',  ten:'Thường tại',    bac:3, han:0, bong:50,   hau:3},
    {ma:'du',  ten:'Đáp ứng',       bac:2, han:0, bong:30,   hau:2},
    {ma:'qnt', ten:'Quan nữ tử',    bac:1, han:0, bong:20,   hau:1}
  ],
  luatCap: [
    'Chỉ Hoàng thượng (hoặc Thái hậu) mới được thăng, giáng, ban hay tước phong hiệu. Mọi thay đổi đọc bằng thánh chỉ.',
    'Hạn ngạch: 1 Hoàng hậu, 1 Hoàng quý phi, 2 Quý phi, 4 Phi, 6 Tần. Từ Quý nhân trở xuống không giới hạn. Muốn lên cấp đã đủ người thì phải có người rời ghế.',
    'Chưa có phong hiệu thì gọi bằng họ cộng cấp (Lục Thường tại → Lục Quý nhân). Được ban phong hiệu thì gọi bằng phong hiệu (Uyển Quý nhân → Uyển tần → Uyển phi). Bị tước phong hiệu thì quay về gọi bằng họ.',
    'Từ Tần trở lên mới được làm chủ vị một cung. Lên cấp thì Nội Vụ Phủ cấp thêm người hầu, bổng lộc theo lệ; giáng cấp thì bị cắt bớt.',
    'Trang phục đổi theo cấp: Đáp ứng chỉ trâm bạc, hoa giản dị; Quý nhân có trâm điểm thúy, hộ giáp bạc; Tần thêm tua rua, hộ giáp vàng, áo thêu; Phi và Quý phi đội đầu lớn có đông châu; Hoàng hậu đội phượng. Ngày lễ mặc triều phục: minh hoàng (Hoàng hậu, Hoàng quý phi), kim hoàng (Quý phi, Phi), hương sắc (Tần, Quý nhân).'
  ],

  /* ---------- Thưởng phạt và thẩm quyền ---------- */
  phat: {
    quy:{ten:'Phạt quỳ', muc:'nhe', don:'nén hương'},
    chep:{ten:'Chép kinh', muc:'nhe', don:'lần'},
    bong:{ten:'Phạt bổng lộc', muc:'nhe', don:'tháng'},
    canhcao:{ten:'Cảnh cáo', muc:'nhe', don:''},
    vamieng:{ten:'Vả miệng', muc:'nhe', don:'cái', hau:1},
    truong:{ten:'Đánh trượng', muc:'nhe', don:'trượng', hau:1},
    camtuc:{ten:'Cấm túc', muc:'vua', don:'ngày'},
    upthe:{ten:'Úp thẻ bài', muc:'vua', don:'ngày'},
    tuocquyen:{ten:'Tước quyền', muc:'vua', don:''},
    doatcon:{ten:'Đoạt quyền nuôi con', muc:'vua', don:''},
    giam:{ten:'Giam giữ tra hỏi', muc:'vua', don:'ngày'},
    thanhinh:{ten:'Giao Thận Hình Ty', muc:'nang', don:''},
    tangiakho:{ten:'Đày Tân Giả Khố', muc:'nang', don:''},
    lanhcung:{ten:'Đày Lãnh cung', muc:'nang', don:''},
    trucxuat:{ten:'Đuổi khỏi cung', muc:'nang', don:''},
    banchet:{ten:'Ban chết', muc:'nang', don:''}
  },
  luatPhat: [
    'Phạt nhẹ: phạt quỳ theo nén hương, chép kinh, phạt bổng lộc, cảnh cáo; vả miệng và đánh trượng chỉ dùng với người hầu.',
    'Phạt vừa: cấm túc, úp thẻ bài, tước quyền hiệp lý lục cung, đoạt quyền nuôi con, giam giữ tra hỏi, giáng một cấp, tước phong hiệu.',
    'Phạt nặng: giáng nhiều cấp, giao Thận Hình Ty, đày Tân Giả Khố, đày Lãnh cung, đuổi khỏi cung, ban chết (lụa trắng, rượu độc).',
    'Hoàng hậu và người giữ quyền Nhiếp lục cung sự chỉ được phạt nhẹ phi tần cấp dưới mình và trị người hầu. Chủ vị một cung được phạt nhẹ người hầu và phi tần cấp thấp ở cùng cung. Ai cũng được trị người hầu của chính mình, trừ ban chết.',
    'Giáng cấp, tước phong hiệu, Lãnh cung, Thận Hình Ty với phi tần, đuổi khỏi cung, ban chết phải có Hoàng thượng hoặc Thái hậu. Vượt quyền thì lệnh không có hiệu lực và người ra lệnh bị ghi tội.',
    'Thưởng: ban vật, tăng bổng lộc, thăng cấp, ban phong hiệu, cho dời cung hoặc làm chủ vị, cho nuôi a ca, cho theo giá đi Viên Minh Viên hay thu săn.'
  ],

  /* ---------- Lịch: tháng âm lịch 30 ngày, tuổi tính theo tuổi mụ, tăng khi qua Tết ---------- */
  lich0: {nam:5, thang:10, ngay:8},
  thang: ['Giêng','Hai','Ba','Tư','Năm','Sáu','Bảy','Tám','Chín','Mười','Mười Một','Chạp'],
  le: [
    {thang:1, ngay:1, ten:'Tết Nguyên đán', ghi:'gia yến, triều phục, mừng tuổi'},
    {thang:1, ngay:15, ten:'Tết Nguyên tiêu', ghi:'hội đèn, đoán câu đố'},
    {thang:3, ngay:3, ten:'Thượng tỵ', ghi:'du xuân bên nước'},
    {thang:3, ngay:12, ten:'Lễ Thân tằm', ghi:'Hoàng hậu dẫn phi tần tế Tiên tằm, hái dâu'},
    {thang:3, ngay:18, ten:'Vạn thọ Thái hậu', ghi:'yến mừng thọ ở Từ Ninh cung'},
    {thang:4, ngay:10, ten:'Dời giá Viên Minh Viên', ghi:'cả triều ra Viên Minh Viên tránh nóng; ai được theo giá là dấu hiệu sủng'},
    {thang:5, ngay:5, ten:'Tết Đoan ngọ', ghi:'đua thuyền rồng ở hồ Phúc Hải'},
    {thang:7, ngay:7, ten:'Thất tịch', ghi:'xâu kim khất xảo, cầu duyên'},
    {thang:8, ngay:13, ten:'Vạn thọ Hoàng thượng', ghi:'yến lớn, phi tần dâng lễ'},
    {thang:8, ngay:15, ten:'Tết Trung thu', ghi:'ngắm trăng, gia yến'},
    {thang:8, ngay:20, ten:'Hồi loan', ghi:'rời Viên Minh Viên về Tử Cấm Thành'},
    {thang:9, ngay:5, ten:'Thu săn Mộc Lan', ghi:'Hoàng thượng đi săn, vài phi tần được theo, ở ngự doanh'},
    {thang:9, ngay:9, ten:'Trùng cửu', ghi:'lên cao, rượu hoa cúc'},
    {thang:11, ngay:20, ten:'Đông chí', ghi:'Hoàng thượng tế trời ở Thiên Đàn'},
    {thang:12, ngay:8, ten:'Lạp bát', ghi:'ban cháo Lạp bát'},
    {thang:12, ngay:23, ten:'Tiễn Táo quân', ghi:'phong ấn, chuẩn bị Tết'},
    {thang:12, ngay:30, ten:'Trừ tịch', ghi:'gia yến đêm giao thừa'}
  ],
  mua: {xuan:'Xuân', ha:'Hạ', thu:'Thu', dong:'Đông'},

  phe: [
    {ten:'Trên cùng', mau:'#c79a2a', ghi:'Thái hậu (Từ Ninh cung) · Hoàng thượng (Dưỡng Tâm điện)'},
    {ten:'Trung cung', mau:'#8c1a1a', ghi:'Hoàng hậu · Thẩm Lệ · Giang Phúc · (Mã Quý nhân thân cận)'},
    {ten:'Vĩnh Thọ cung', mau:'#1d3a86', ghi:'Vương Quý phi · A Trúc · Tiểu Bảo · thiên điện: Hách Xá Lý Quý nhân'},
    {ten:'Ngoại tộc', mau:'#c4361c', ghi:'Triệu Quý phi · Dao tần — bề ngoài là người cùng quê nương tựa nhau'},
    {ten:'Diên Hy cung', mau:'#2c877b', ghi:'Lan phi · thiên điện: Lục Thường tại'},
    {ten:'Chưa rõ', mau:'#9f9ab2', ghi:'Lưu tần · Tô Thường tại · Hà Đáp ứng · Quách Lạc La Thường tại'},
    {ten:'Vương gia', mau:'#3a5a8a', ghi:'Quốc sư Vương Chiêu Mục · Đại tướng quân Vương Chiêu Liệt · Vương phu nhân — chỗ dựa ngoài triều của Vĩnh Thọ cung'},
    {ten:'Tiền triều', mau:'#5a5a6a', ghi:'Đổng Ngạc Thượng thư (cha Hoàng hậu) · Hộ bộ Lang trung Nữu Hỗ Lộc (cha Lưu tần) · Ngự tiền thị vệ'},
    {ten:'Ngoài biên', mau:'#7a4a2a', ghi:'Sứ thần bộ Triệu (anh Triệu Quý phi) · Bắc Nhung và Đồ Lỗ Khả hãn'}
  ],

  /* ---------- Bản đồ: ba vùng. x, y là tâm; nen là bối cảnh mặc định ---------- */
  vung: {
    tcth:{ten:'Tử Cấm Thành', w:400, h:760},
    vmv:{ten:'Viên Minh Viên', w:400, h:580},
    ngoai:{ten:'Ngoài thành', w:400, h:470}
  },
  cung: {
    /* Tử Cấm Thành — hậu cung */
    'kien-phuc':{ten:'Vườn Kiến Phúc', x:80, y:36, w:120, h:24, loai:'vuon', nen:'vuon'},
    'than-vu-mon':{ten:'Thần Vũ Môn', x:190, y:36, w:84, h:24, loai:'mon', nen:'cungdao'},
    'gieng-co':{ten:'Giếng cổ', x:268, y:36, w:64, h:24, nen:'gieng'},
    'lanh-cung':{ten:'Lãnh cung', x:346, y:36, w:76, h:24, nen:'lanhcung'},
    'ngu-hoa-vien':{ten:'Ngự Hoa Viên', x:200, y:98, w:112, h:60, loai:'vuon', nen:'vuon', nhanY:-17},
    'ho-sen':{ten:'Hồ sen', x:200, y:112, w:64, h:22, loai:'ho', nen:'ho'},
    'ham-phuc':{ten:'Hàm Phúc', x:50, y:96, w:50, h:40, nen:'san'},
    'tru-tu':{ten:'Trữ Tú', x:108, y:96, w:50, h:40, nen:'san'},
    'truong-xuan':{ten:'Trường Xuân', x:50, y:142, w:50, h:40, nen:'san'},
    'duc-khon':{ten:'Dực Khôn', x:108, y:142, w:50, h:40, nen:'san'},
    'thai-cuc':{ten:'Thái Cực', x:50, y:188, w:50, h:40, nen:'san'},
    'vinh-tho':{ten:'Vĩnh Thọ', x:108, y:188, w:50, h:40, nen:'san'},
    'tay-truong-nhai':{ten:'Tây trường nhai', x:79, y:226, w:116, h:18, loai:'duong', nen:'truongnhai'},
    'chung-tuy':{ten:'Chung Túy', x:292, y:96, w:50, h:40, nen:'san'},
    'canh-duong':{ten:'Cảnh Dương', x:350, y:96, w:50, h:40, nen:'san'},
    'thua-can':{ten:'Thừa Càn', x:292, y:142, w:50, h:40, nen:'san'},
    'vinh-hoa':{ten:'Vĩnh Hòa', x:350, y:142, w:50, h:40, nen:'san'},
    'canh-nhan':{ten:'Cảnh Nhân', x:292, y:188, w:50, h:40, nen:'san'},
    'dien-hy':{ten:'Diên Hy', x:350, y:188, w:50, h:40, nen:'san'},
    'dong-truong-nhai':{ten:'Đông trường nhai', x:321, y:226, w:116, h:18, loai:'duong', nen:'truongnhai'},
    'khon-ninh':{ten:'Khôn Ninh cung', x:200, y:150, w:92, h:32, nen:'dien'},
    'giao-thai':{ten:'Giao Thái điện', x:200, y:184, w:104, h:20, nen:'dien'},
    'can-thanh':{ten:'Càn Thanh cung', x:200, y:218, w:96, h:34, nen:'dien'},
    'hau-cung-mon':{ten:'Càn Thanh môn', x:200, y:256, w:104, h:20, loai:'mon', nen:'san'},
    'duong-tam':{ten:'Dưỡng Tâm điện', x:84, y:270, w:84, h:40, nen:'dien'},
    'kinh-su-phong':{ten:'Kính Sự Phòng', x:316, y:266, w:84, h:30, nen:'cungdao'},
    'ngu-thien-phong':{ten:'Ngự Thiện Phòng', x:200, y:300, w:100, h:26, nen:'cungdao'},
    'tho-khang':{ten:'Thọ Khang cung', x:84, y:318, w:84, h:34, nen:'san'},
    'thuong-thu-phong':{ten:'Thượng thư phòng', x:316, y:308, w:84, h:34, nen:'thuphong'},
    'a-ca-so':{ten:'A ca sở', x:316, y:350, w:84, h:28, nen:'san'},
    'tu-ninh':{ten:'Từ Ninh cung', x:60, y:376, w:76, h:46, nen:'dien'},
    'vuon-tu-ninh':{ten:'Vườn Từ Ninh', x:60, y:420, w:76, h:28, loai:'vuon', nen:'vuon'},
    'anh-hoa':{ten:'Anh Hoa điện', x:60, y:460, w:76, h:34, nen:'phatduong'},
    /* Tử Cấm Thành — tiền triều và nha môn */
    'thai-hoa':{ten:'Tam đại điện (Tiền triều)', x:200, y:500, w:120, h:140, nen:'san'},
    'phung-tien':{ten:'Phụng Tiên điện', x:340, y:470, w:76, h:34, nen:'dien'},
    'than-hinh-ty':{ten:'Thận Hình Ty', x:62, y:524, w:90, h:32, nen:'nguc'},
    'thai-y-vien':{ten:'Thái y viện', x:340, y:560, w:76, h:36, nen:'cungdao'},
    'noi-vu-phu':{ten:'Nội Vụ Phủ', x:62, y:578, w:80, h:36, nen:'cungdao'},
    'tan-gia-kho':{ten:'Tân Giả Khố', x:62, y:632, w:80, h:32, nen:'giat'},
    'kim-thuy':{ten:'Cầu Kim Thủy', x:200, y:646, w:130, h:20, loai:'ho', nen:'cau'},
    'ngo-mon':{ten:'Ngọ Môn', x:200, y:722, w:110, h:28, loai:'mon', nen:'cungdao'},
    /* Viên Minh Viên */
    'vmv-phuc-hai':{ten:'Hồ Phúc Hải', x:290, y:120, w:170, h:120, loai:'ho', nen:'ho', vung:'vmv', nhanY:-44},
    'vmv-bong-dao':{ten:'Bồng Đảo Dao Đài', x:290, y:128, w:84, h:30, nen:'vmv', vung:'vmv'},
    'vmv-hanh-hoa':{ten:'Hạnh Hoa Xuân Quán', x:92, y:110, w:110, h:34, nen:'vmv', vung:'vmv'},
    'vmv-thien-nhien':{ten:'Thiên Nhiên Đồ Họa', x:92, y:170, w:110, h:34, nen:'vmv', vung:'vmv'},
    'vmv-hau-ho':{ten:'Hậu Hồ', x:200, y:290, w:120, h:70, loai:'ho', nen:'ho', vung:'vmv'},
    'vmv-thien-dia':{ten:'Thiên Địa Nhất Gia Xuân', x:78, y:262, w:104, h:40, nen:'vmv', vung:'vmv'},
    'vmv-bich-dong':{ten:'Bích Đồng Thư Viện', x:322, y:262, w:104, h:40, nen:'thuphong', vung:'vmv'},
    'vmv-van-phuong':{ten:'Vạn Phương An Hòa', x:78, y:330, w:104, h:40, nen:'vmv', vung:'vmv'},
    'vmv-dong-lac':{ten:'Đồng Lạc Viên', x:322, y:330, w:104, h:40, nen:'vmv', vung:'vmv'},
    'vmv-cuu-chau':{ten:'Cửu Châu Thanh Yến', x:200, y:382, w:110, h:36, nen:'dien', vung:'vmv'},
    'vmv-truong-xuan':{ten:'Trường Xuân Tiên Quán', x:78, y:430, w:104, h:40, nen:'dien', vung:'vmv'},
    'vmv-chinh-dai':{ten:'Chính Đại Quang Minh', x:200, y:470, w:116, h:36, nen:'dien', vung:'vmv'},
    'vmv-cong':{ten:'Đại Cung Môn', x:200, y:540, w:100, h:24, loai:'mon', nen:'cungdao', vung:'vmv'},
    /* Ngoài thành */
    'vien-minh-vien':{ten:'Viên Minh Viên', x:70, y:46, w:110, h:36, loai:'vuon', vung:'ngoai', den:'vmv'},
    'moc-lan':{ten:'Vây trường Mộc Lan', x:316, y:46, w:136, h:36, loai:'vuon', nen:'thaonguyen', vung:'ngoai'},
    'moc-lan-trai':{ten:'Ngự doanh Mộc Lan', x:316, y:90, w:136, h:26, nen:'leu', vung:'ngoai'},
    'canh-son':{ten:'Cảnh Sơn', x:200, y:150, w:96, h:34, loai:'vuon', nen:'nui', vung:'ngoai'},
    'tu-cam-thanh':{ten:'Tử Cấm Thành', x:200, y:226, w:120, h:84, vung:'ngoai', den:'tcth'},
    'thai-dich-tri':{ten:'Thái Dịch Trì', x:62, y:232, w:84, h:120, loai:'ho', nen:'thuyen', vung:'ngoai'},
    'ho-quoc-tu':{ten:'Hộ Quốc tự', x:338, y:200, w:96, h:32, nen:'phatduong', vung:'ngoai'},
    'vuong-phu':{ten:'Phủ Quốc sư họ Vương', x:338, y:290, w:96, h:40, nen:'dien', vung:'ngoai'},
    'thien-dan':{ten:'Thiên Đàn', x:200, y:386, w:110, h:56, nen:'dan', vung:'ngoai'},
    'bien-ai':{ten:'Đại doanh biên ải', x:186, y:46, w:112, h:34, nen:'quandoanh', vung:'ngoai'},
    'bac-nhung':{ten:'Bắc Nhung', x:186, y:92, w:112, h:24, nen:'thaonguyen', vung:'ngoai'},
    'su-quan':{ten:'Tứ Di quán', x:340, y:243, w:92, h:28, nen:'dien', vung:'ngoai'},
    'tuong-quan-phu':{ten:'Phủ Đại tướng quân', x:340, y:336, w:92, h:30, nen:'dien', vung:'ngoai'},
    'phu-dai-than':{ten:'Phủ các đại thần', x:100, y:336, w:120, h:30, nen:'dien', vung:'ngoai'},
    'pho-kinh':{ten:'Phố kinh thành', x:70, y:386, w:110, h:36, nen:'pho', vung:'ngoai'},
    'hoang-lang':{ten:'Hoàng lăng', x:340, y:400, w:92, h:30, nen:'nui', vung:'ngoai'}
  },

  thuTu: ['vqp','atruc','tieubao','hh','thamle','giangphuc','thaihau','khangmama','ht','phung','tqp','manhi','honglang','badu','lan','thanhdai','dao','bichha','luu','xuandao','van','tocam','ham','mainhi','sat','thuylieu','thuy','tieuthat','nguyet','oanhnhi','ma','tuchau','nhiaca','tamaca','tuaca','congchua','nguaca','vunuoi','chuthaiy','lamvienphan','dothaiy','tienquansu','tieulotu','quocsu','vuongphunhan','vuongtuong','dongngac','luulangtrung','thive','trieusu','khahan'],
  /* pc: mã phẩm cấp · toc: họ dùng để gọi tên · ph: phong hiệu · chuc: chức kiêm nhiệm. Tên phi tần do trang tự tính từ ba trường này. */
  nv: {
    vqp:{ten:'Vương Quý phi', ho:'Vương Chiêu thị', phuc:'vuongqp', pc:'qp', toc:'Vương', chuc:'Nhiếp lục cung sự', cung:'vinh-tho', ghi:'24 tuổi, vào cung 7 năm. Cha: Quốc sư Vương Chiêu Mục. Anh: Đại tướng quân Vương Chiêu Liệt.'},
    atruc:{ten:'A Trúc', phuc:'cungnu', cap:'Cung nữ thân cận', cung:'vinh-tho', chu:'vqp', ghi:'Trung thành tuyệt đối.'},
    tieubao:{ten:'Tiểu Bảo', phuc:'thaigiam', cap:'Thái giám', cung:'vinh-tho', chu:'vqp', ghi:'Lanh lợi, quen biết rộng.'},
    hh:{ten:'Hoàng hậu', ho:'Đổng Ngạc thị · Tuệ Nghi', phuc:'hoanghau', pc:'hh', toc:'Đổng Ngạc', cung:'khon-ninh', ghi:'Do Thái hậu chọn. Chưa có con.'},
    thamle:{ten:'Thẩm Lệ', phuc:'thamle', cap:'Chưởng sự cung nữ', cung:'khon-ninh', chu:'hh'},
    giangphuc:{ten:'Giang Phúc', phuc:'thaigiam', cap:'Thái giám', cung:'khon-ninh', chu:'hh'},
    thaihau:{ten:'Thái hậu', phuc:'thaihau', cap:'Thái hậu', cung:'tu-ninh', ghi:'Mẹ ruột Hoàng thượng.'},
    khangmama:{ten:'Khang ma ma', phuc:'mama', cap:'Ma ma', cung:'tu-ninh', chu:'thaihau'},
    ht:{ten:'Hoàng thượng', ho:'Tiêu Thừa Diễn', phuc:'hoangthuong', cap:'Hoàng đế', cung:'duong-tam'},
    phung:{ten:'Phùng công công', ho:'Phùng Bảo An', phuc:'tongquan', cap:'Tổng quản thái giám', cung:'duong-tam', chu:'ht'},
    tqp:{ten:'Triệu Quý phi', ho:'Triệu thị · Vân Khê', phuc:'trieuqp', pc:'qp', toc:'Triệu', cung:'duc-khon', ghi:'Ngoại tộc. Mẹ của Tam a ca.'},
    manhi:{ten:'Mẫn Nhi', phuc:'manhi', cap:'Cung nữ thân cận', cung:'duc-khon', chu:'tqp'},
    honglang:{ten:'Hồng Lăng', phuc:'cungnu2', cap:'Cung nữ', cung:'duc-khon', chu:'tqp'},
    badu:{ten:'Ba Đồ', phuc:'thaigiam', cap:'Thái giám', cung:'duc-khon', chu:'tqp'},
    lan:{ten:'Lan phi', ho:'Hạ thị · Lan Nhược', phuc:'lanphi', pc:'phi', toc:'Hạ', ph:'Lan', cung:'dien-hy', ghi:'Ôn hòa, không tranh. Được Thái hậu kính nể.'},
    thanhdai:{ten:'Thanh Đại', phuc:'cungnu2', cap:'Cung nữ thân cận', cung:'dien-hy', chu:'lan'},
    dao:{ten:'Dao tần', ho:'Thác Bạt thị · Ngọc Dao', phuc:'daotan', pc:'tan', toc:'Thác Bạt', ph:'Dao', cung:'tru-tu', ghi:'Ngoại tộc. Mẹ của Nhị a ca, Tứ a ca và Đại công chúa.'},
    bichha:{ten:'Bích Hà', phuc:'cungnu3', cap:'Cung nữ thân cận', cung:'tru-tu', chu:'dao'},
    luu:{ten:'Lưu tần', ho:'Nữu Hỗ Lộc thị · Uyển Thanh', phuc:'luutan', pc:'tan', toc:'Nữu Hỗ Lộc', ph:'Lưu', cung:'chung-tuy', ghi:'Hiền lành, ít ai để ý.'},
    xuandao:{ten:'Xuân Đào', phuc:'cungnu', cap:'Cung nữ', cung:'chung-tuy', chu:'luu'},
    van:{ten:'Lục Thường tại', ho:'Lục thị · Tiểu Vân', phuc:'tieuvan', pc:'tt', toc:'Lục', cung:'dien-hy', chinh:1, ghi:'Tú nữ mới, ở thiên điện Diên Hy cung. Con gái một Biên tu Hàn lâm viện.'},
    tocam:{ten:'Tố Cầm', phuc:'cungnu2', cap:'Cung nữ', cung:'dien-hy', chu:'van'},
    ham:{ten:'Tô Thường tại', ho:'Tô thị · Mặc Hàm', phuc:'mecham', pc:'tt', toc:'Tô', cung:'ham-phuc', ghi:'Tú nữ mới. Con nhà nho, bạn sinh tử của Lục Thường tại.'},
    mainhi:{ten:'Mai Nhi', phuc:'cungnu', cap:'Cung nữ', cung:'ham-phuc', chu:'ham'},
    sat:{ten:'Hách Xá Lý Quý nhân', ngan:'Hách Quý nhân', ho:'Hách Xá Lý thị · Cẩm Sắt', phuc:'camsat', pc:'qn', toc:'Hách Xá Lý', tocNgan:'Hách', cung:'vinh-tho', ghi:'Tú nữ mới, ở thiên điện Vĩnh Thọ cung. Con gái Lễ bộ Thị lang.'},
    thuylieu:{ten:'Thúy Liễu', phuc:'cungnu3', cap:'Cung nữ', cung:'vinh-tho', chu:'sat'},
    thuy:{ten:'Hà Đáp ứng', ho:'Hà thị · Như Thủy', phuc:'nhuthuy', pc:'du', toc:'Hà', cung:'tru-tu', ghi:'Tú nữ mới, nhút nhát.'},
    tieuthat:{ten:'Tiểu Thất', phuc:'cungnu', cap:'Cung nữ', cung:'tru-tu', chu:'thuy'},
    nguyet:{ten:'Quách Lạc La Thường tại', ngan:'Quách Thường tại', ho:'Quách Lạc La thị · Minh Nguyệt', phuc:'minhnguyet', pc:'tt', toc:'Quách Lạc La', tocNgan:'Quách', cung:'chung-tuy', ghi:'Tú nữ mới, giọng hát hay.'},
    oanhnhi:{ten:'Oanh Nhi', phuc:'cungnu3', cap:'Cung nữ', cung:'chung-tuy', chu:'nguyet'},
    ma:{ten:'Mã Quý nhân', ho:'Mã Giai thị', phuc:'maquynhan', pc:'qn', toc:'Mã', cung:'canh-duong', ghi:'Mẹ ruột của Ngũ a ca. Thân cận Khôn Ninh cung.'},
    tuchau:{ten:'Tú Châu', phuc:'cungnu2', cap:'Cung nữ', cung:'canh-duong', chu:'ma'},
    /* Hoàng tự: namSinh tính theo năm Cảnh Hòa (tuổi mụ, tăng khi qua Tết) */
    nhiaca:{ten:'Nhị a ca', ho:'Tiêu Cảnh Hoằng', phuc:'aca1', tre:1, gioi:'nam', namSinh:-2, me:'dao', cung:'a-ca-so', ghi:'Học ở Thượng thư phòng. Hoàng tử lớn nhất còn sống.'},
    tamaca:{ten:'Tam a ca', ho:'Tiêu Cảnh Diệp', phuc:'aca2', tre:1, gioi:'nam', namSinh:0, me:'tqp', cung:'duc-khon', ghi:'Thể trạng yếu, được ở với mẹ.'},
    tuaca:{ten:'Tứ a ca', ho:'Tiêu Cảnh Ngạn', phuc:'aca3', tre:1, gioi:'nam', namSinh:3, me:'dao', cung:'tru-tu'},
    congchua:{ten:'Đại công chúa', ho:'Tiêu Minh Châu', phuc:'congchua', tre:1, gioi:'nu', namSinh:1, me:'dao', cung:'tru-tu'},
    nguaca:{ten:'Ngũ a ca', ho:'Tiêu Cảnh Duệ', phuc:'aca4', tre:1, gioi:'nam', namSinh:5, me:'ma', meNuoi:'thaihau', cung:'tu-ninh', ghi:'Thái hậu đón về Từ Ninh cung nuôi.'},
    vunuoi:{ten:'Vú nuôi Kiều thị', ngan:'Kiều vú nuôi', phuc:'mama', cap:'Vú nuôi', cung:'tu-ninh', chu:'nguaca'},
    chuthaiy:{ten:'Chu thái y', phuc:'thaiy', cap:'Thái y', cung:'thai-y-vien'},
    lamvienphan:{ten:'Lâm viện phán', phuc:'thaiy', cap:'Viện phán Thái y viện', cung:'thai-y-vien'},
    dothaiy:{ten:'Đỗ thái y', phuc:'thaiy', cap:'Thái y', cung:'thai-y-vien', ghi:'Trẻ tuổi.'},
    tienquansu:{ten:'Tiền quản sự', phuc:'tongquan', cap:'Quản sự Nội Vụ Phủ', cung:'noi-vu-phu'},
    tieulotu:{ten:'Tiểu Lộ Tử', phuc:'thaigiam', cap:'Thái giám Kính Sự Phòng', cung:'kinh-su-phong'},
    /* ngoài cung: gia tộc, tiền triều, biên ải, ngoại bang */
    quocsu:{ten:'Vương Quốc sư', ho:'Vương Chiêu Mục', phuc:'quocsu', cap:'Quốc sư · Thái tử Thái phó', cung:'vuong-phu', ghi:'Cha Vương Quý phi. Đứng đầu văn thần, môn sinh khắp triều.'},
    vuongphunhan:{ten:'Vương phu nhân', ho:'Thôi thị', phuc:'phunhan', cap:'Nhất phẩm Cáo mệnh phu nhân', cung:'vuong-phu', ghi:'Mẹ Vương Quý phi. Được vào cung thăm con vào dịp lễ hoặc khi có chỉ.'},
    vuongtuong:{ten:'Vương Đại tướng quân', ho:'Vương Chiêu Liệt', phuc:'tuongquan', cap:'Phiêu Kỵ Đại tướng quân', cung:'bien-ai', ghi:'Anh ruột Vương Quý phi. Trấn giữ biên ải phía bắc, nắm hai mươi vạn binh.'},
    dongngac:{ten:'Đổng Ngạc Thượng thư', ho:'Đổng Ngạc Minh An', phuc:'daithan', cap:'Lại bộ Thượng thư', cung:'phu-dai-than', ghi:'Cha Hoàng hậu. Nắm việc thăng giáng quan lại.'},
    luulangtrung:{ten:'Nữu Hỗ Lộc Lang trung', ho:'Nữu Hỗ Lộc Đức Toàn', phuc:'daithan2', cap:'Hộ bộ Lang trung', cung:'phu-dai-than', ghi:'Cha Lưu tần. Coi sổ lương thảo cho quân biên ải.'},
    thive:{ten:'Nạp Lan thị vệ', ho:'Nạp Lan Tĩnh', phuc:'thivi', cap:'Ngự tiền thị vệ', cung:'duong-tam', ghi:'22 tuổi, võ nghệ cao, con nhà thế gia sa sút.'},
    trieusu:{ten:'Triệu sứ thần', ho:'Triệu Mộc Đồ', phuc:'sugia', cap:'Sứ thần bộ Triệu', cung:'su-quan', ghi:'Anh trai Triệu Quý phi. Đang ở kinh bàn chuyện mậu dịch biên giới.'},
    khahan:{ten:'Đồ Lỗ Khả hãn', ho:'Đồ Lỗ', phuc:'khahan', cap:'Khả hãn Bắc Nhung', cung:'bac-nhung', ghi:'Thủ lĩnh Bắc Nhung, nhiều năm dòm ngó biên ải.'}
  }
};

/* ---------- Hàm dùng chung: phẩm cấp, tên gọi, lịch ---------- */
(() => {
  const TG = window.TG;
  const CAP = {}; TG.capBac.forEach(c => { CAP[c.ma] = c; });
  TG.CAP = CAP;
  const TEN_CAP = Object.fromEntries(TG.capBac.map(c => [c.ten.toLowerCase(), c.ma]));
  /* đọc mã cấp từ chữ: "Quý nhân", "qn", "Tần"… */
  TG.maCap = s => {
    s = String(s || '').trim(); if (!s) return '';
    if (CAP[s]) return s;
    const t = s.toLowerCase();
    if (TEN_CAP[t]) return TEN_CAP[t];
    for (const k of Object.keys(TEN_CAP).sort((a, b) => b.length - a.length)) if (t.includes(k)) return TEN_CAP[k];
    return '';
  };
  const duoi = pc => (pc === 'phi' || pc === 'tan') ? CAP[pc].ten.toLowerCase() : CAP[pc].ten;
  /* tên gọi đầy đủ và tên ngắn của một phi tần theo cấp, phong hiệu, họ */
  TG.tenGoi = n => {
    if (!n || !CAP[n.pc]) return {ten: n && n.ten, ngan: n && n.ngan};
    if (n.pc === 'hh') return {ten: 'Hoàng hậu', ngan: ''};
    const d = duoi(n.pc);
    if (n.ph) return {ten: `${n.ph} ${d}`, ngan: ''};
    const toc = n.toc || String(n.ho || '').split(' ')[0] || '';
    return {ten: `${toc} ${d}`.trim(), ngan: n.tocNgan ? `${n.tocNgan} ${d}` : ''};
  };
  TG.capHienThi = n => CAP[n.pc] ? CAP[n.pc].ten + (n.chuc ? ' · ' + n.chuc : '') : (n.cap || '');
  /* lịch: tháng 30 ngày */
  TG.soNgay = l => (l.nam * 12 + (l.thang - 1)) * 30 + (l.ngay - 1);
  TG.tuSo = n => ({nam: Math.floor(n / 360), thang: Math.floor((n % 360) / 30) + 1, ngay: (n % 30) + 1});
  TG.cong = (l, d) => TG.tuSo(TG.soNgay(l) + d);
  TG.muaCua = l => !l ? 'dong' : l.thang <= 3 ? 'xuan' : l.thang <= 6 ? 'ha' : l.thang <= 9 ? 'thu' : 'dong';
  TG.ngayNgan = l => l ? (l.ngay <= 10 ? 'mùng ' + l.ngay : 'ngày ' + l.ngay) + ' tháng ' + TG.thang[l.thang - 1] : '';
  TG.ngayChu = l => l ? `Cảnh Hòa năm ${l.nam} · ${TG.ngayNgan(l)} · ${TG.mua[TG.muaCua(l)]}` : '';
  /* các lễ tiết trong khoảng n ngày tới */
  TG.leSap = (l, n) => {
    const a = TG.soNgay(l), r = [];
    for (let nam = l.nam; nam <= l.nam + 1; nam++) for (const x of TG.le){
      const d = TG.soNgay({nam, thang: x.thang, ngay: x.ngay}) - a;
      if (d >= 0 && d <= n) r.push({...x, con: d});
    }
    return r.sort((p, q) => p.con - q.con);
  };
  TG.tuoi = (n, l) => n && n.namSinh != null && l ? Math.max(1, 1 + l.nam - n.namSinh) : null;
})();
