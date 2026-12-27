"""Bộ ảnh từng nhân vật (kiểu Chân Hoàn / Như Ý, màu kiểu Hoàn Châu).

Nữ 5 ảnh: thường ngày 1, thường ngày 2, đại lễ, mang thai, thất sủng
  (Thái hậu: tang + lâm bệnh thay 2 ảnh cuối; Vương phu nhân: vào cung chầu + gia tộc gặp nạn).
Nam 3 ảnh. Thứ tự theo cấp bậc. Dùng: python3 chay_bo.py nv:<ma> mat_goc/<ma>.png
"""
from thang_van import NEG as NEG_NU

CHUNG_NU = ("photo, Chinese Qing dynasty palace TV drama costume in the style of Empresses in the Palace and Ruyi's Royal Love, three-quarter shot, "
            "(long white silk neck scarf hanging down the front of the robe:1.2), straight loose Manchu robe with round neckline, "
            "(wide layered embroidered trim borders along the curved right opening:1.15), horse-hoof cuffs with layered sleeve bands, "
            "pearl drop earrings, cinematic warm light, rich saturated colors, highly detailed silk embroidery, 85mm photo, sharp focus")
CHUNG_NAM = ("photo, Chinese Qing dynasty palace TV drama costume in the style of Empresses in the Palace and Ruyi's Royal Love, three-quarter shot, "
             "Manchu man with (shaved front of the head and a long braided queue:1.1), straight Manchu robe with horse-hoof cuffs, "
             "cinematic warm light, rich colors, highly detailed embroidery, 85mm photo, sharp focus")
NEG = NEG_NU + ", (belt, waistband, girdle, belt buckle, sash, obi, cummerbund, waist tie:1.6), (bird, birds, statue:1.3)"
NEG_NAM = NEG + ", woman, female, earrings, makeup, (white face, pale skin, powdered face, heavy makeup:1.35)"
NEN = {'phong': "palace interior with carved lattice windows, hanging lanterns and silk curtains",
       'vuon': "imperial garden with red palace wall, yellow glazed tiles and plum blossoms",
       'dien': "grand throne hall with gold screen and red pillars",
       'lanh': "cold palace, bare grey walls, torn paper window, cold blue light",
       'tuyet': "snowy courtyard with red palace walls, falling snow",
       'dem': "dim chamber at night, candle light",
       'doanh': "military camp with tents and red banners",
       'thao': "steppe grassland with mountains and a white yurt"}
TOC = {'canh': "(wide flat horizontal black hair wings headdress on top of the head:1.25)",
       'ban': "(tall flat black satin board headdress, dalachi, decorated with flowers and blue kingfisher feather hairpins and tassels:1.25)",
       'phuong': "(ornate blue kingfisher feather phoenix crown with dangling pearl tassels:1.3)",
       'trieu': "(round red fur court crown topped with stacked gold phoenixes:1.3)",
       'tron': "plain low black bun with no ornaments, a few loose strands of hair"}
# phẩm cấp -> (bản đầu thường ngày, bản đầu đại lễ, có triều phục khi đại lễ)
CAP = {'du': ('canh', 'canh', False), 'tt': ('canh', 'ban', False), 'qn': ('canh', 'ban', False),
       'tan': ('ban', 'trieu', True), 'phi': ('ban', 'trieu', True), 'qp': ('ban', 'trieu', True),
       'hh': ('ban', 'trieu', True), 'th': ('ban', 'trieu', True), 'mp': ('ban', 'ban', False)}
TRIEU_MAU = {'tan': ('#b8862e', 'incense ochre'), 'phi': ('#e9a92a', 'golden apricot yellow'), 'qp': ('#e9a92a', 'golden apricot yellow'),
             'hh': ('#f4cf1f', 'bright imperial yellow'), 'th': ('#f4cf1f', 'bright imperial yellow')}

# ---- NỮ --------------------------------------------------------------------------------------------
# ma, tên, phẩm cấp, mô tả người (EN), (áo1, viền1, màu1 EN, hoa1), (áo2, viền2, màu2 EN, hoa2)
NU = [
    ('thaihau', 'Thái hậu', 'th', "a fictional 55 year old empress dowager, dignified wise stern face, faint wrinkles",
     ('#b8862e', '#4b2470', "deep old gold robe with purple trim and longevity character embroidery", ('#f3d36b', '#7b3fa0', '#ffffff')),
     ('#4b2470', '#c79a2a', "dark plum purple robe with old gold trim and chrysanthemum embroidery", ('#f3d36b', '#ffffff'))),
    ('hh', 'Hoàng hậu', 'hh', "a fictional 28 year old empress, elegant composed face, cold dignified gaze",
     ('#8c1a1a', '#e1b443', "deep crimson robe with gold phoenix and peony embroidery, gold trim", ('#f0c24b', '#ffffff', '#e05050')),
     ('#f4cf1f', '#8c1a1a', "bright imperial yellow robe with crimson trim and phoenix roundels", ('#e05050', '#ffffff'))),
    ('vqp', 'Vương Quý phi', 'qp', "a fictional 24 year old noble consort, strikingly beautiful sharp commanding face, proud confident gaze",
     ('#1d3a86', '#cfd6e0', "royal sapphire blue robe with silver and white magnolia embroidery, silver trim", ('#dfe6ee', '#5b8fd6', '#ffffff')),
     ('#e9a92a', '#1d3a86', "golden apricot yellow robe with sapphire blue trim and peony embroidery", ('#1d3a86', '#ffffff', '#d8344a'))),
    ('tqp', 'Triệu Quý phi', 'qp', "a fictional 27 year old noble consort from a northern tribe, exotic beauty with high cheekbones, fierce eyes",
     ('#c4361c', '#f6f0e4', "vermilion red robe with turquoise and gold embroidery, cream trim, white fur cuffs", ('#e2573a', '#2fb5a5', '#f4c542')),
     ('#2fb5a5', '#c4361c', "turquoise robe with vermilion trim and gold pomegranate embroidery", ('#c4361c', '#f4c542'))),
    ('lan', 'Lan phi', 'phi', "a fictional 30 year old consort, gentle serene graceful face, calm kind eyes",
     ('#2c877b', '#eef4f0', "teal green robe with white orchid embroidery, ivory trim", ('#ffffff', '#bfe3da')),
     ('#efe4c8', '#2c877b', "ivory cream robe with teal trim and green bamboo embroidery", ('#2c877b', '#ffffff'))),
    ('dao', 'Dao tần', 'tan', "a fictional 26 year old consort of foreign tribal origin, lively charming face, bright eyes",
     ('#ef8fae', '#f7eddd', "rose pink robe with peach blossom embroidery, cream trim", ('#f6d1db', '#ffffff', '#d77a92')),
     ('#7fc4e8', '#d77a92', "sky blue robe with pink trim and butterfly embroidery", ('#ffffff', '#d77a92'))),
    ('luu', 'Lưu tần', 'tan', "a fictional 25 year old consort, soft gentle modest face, quiet eyes",
     ('#a892d0', '#e6e3ea', "lilac purple robe with small silver flower embroidery, pale trim", ('#e6e3ea', '#ffffff')),
     ('#8fc7a3', '#5a7a68', "mint green robe with deep green trim and lotus embroidery", ('#ffffff', '#f2c6d0'))),
    ('sat', 'Hách Quý nhân', 'qn', "a fictional 17 year old consort, pretty proud haughty face, sharp eyebrows",
     ('#e5835f', '#f8e2c0', "coral orange robe with jade green and red flower embroidery", ('#3fa37a', '#f8e2c0', '#f05a5a')),
     ('#3fa37a', '#e5835f', "jade green robe with coral trim and gold embroidery", ('#e5835f', '#ffffff'))),
    ('ma', 'Mã Quý nhân', 'qn', "a fictional 22 year old consort and young mother, plain kind round face",
     ('#c9c25a', '#f5f2dc', "chartreuse olive robe with pale gold flower embroidery", ('#f5f2dc', '#e9c46a')),
     ('#e2a86a', '#8a5a2a', "apricot robe with brown trim and chrysanthemum embroidery", ('#ffffff', '#f5f2dc'))),
    ('ham', 'Tô Thường tại', 'tt', "a fictional 17 year old consort, scholar's daughter, quiet intelligent gentle face",
     ('#c3b0d8', '#f4f0f7', "lavender robe with white plum blossom embroidery", ('#ffffff', '#d9c8ea')),
     ('#bfe0e8', '#5a7a9a', "pale blue robe with slate blue trim and bamboo embroidery", ('#ffffff', '#5a7a9a'))),
    ('nguyet', 'Quách Thường tại', 'tt', "a fictional 17 year old consort, ambitious charming beauty, sly smile",
     ('#a274d6', '#f3eef8', "violet purple robe with pink flower embroidery", ('#ffffff', '#e3c9f2')),
     ('#f28aa0', '#a274d6', "hot pink robe with violet trim and swallow embroidery", ('#ffffff', '#a274d6'))),
    ('thuy', 'Hà Đáp ứng', 'du', "a fictional 16 year old consort, timid shy innocent face, downcast eyes",
     ('#e8d9a8', '#f5f0e4', "pale cream yellow robe with tiny flower embroidery, simple trim", ('#f5f0e4', '#f2c6d0')),
     ('#a8d0b8', '#5a8a6a', "sage green robe with simple green trim", ('#ffffff',))),
    ('vuongphunhan', 'Vương phu nhân', 'mp', "a fictional 50 year old noble lady, mother of a consort, dignified kind face, faint wrinkles",
     ('#6a4a7a', '#efe2d0', "plum purple robe with gold flower embroidery", ('#f2d36b', '#ffffff')),
     ('#3a6a6a', '#e0d0b0', "deep teal robe with beige trim and cloud embroidery", ('#ffffff', '#f2d36b'))),
]


# Biến thể riêng từng người để các bộ không trùng khung: (nền thường ngày 2, nền đại lễ, nền thất sủng, mô tả thất sủng)
BIEN = {
    'hh': ('vuon', 'dien', 'dem', "deposed empress alone at night in a dark empty hall, single candle, deep shadows, hollow stare"),
    'vqp': ('tuyet', 'phong', 'tuyet', "standing in heavy snow in a thin faded robe, snowflakes on her hair, red palace wall behind, proud but broken"),
    'tqp': ('vuon', 'vuon', 'lanh', "cold palace, bare grey walls, torn paper window, cold blue light, defiant glare"),
    'lan': ('phong', 'dien', 'vuon', "withered late autumn garden, bare branches, fallen leaves, quiet resignation"),
    'dao': ('tuyet', 'phong', 'dem', "dim locked chamber at night, single candle, tear streaks, frightened"),
    'luu': ('vuon', 'dien', 'lanh', "cold palace, bare grey walls, torn paper window, lonely and silent"),
    'sat': ('phong', 'dien', 'tuyet', "standing in falling snow outside a shut palace gate, thin robe, shivering, bitter"),
    'ma': ('vuon', 'phong', 'phong', "plain empty room stripped of furniture, holding back tears"),
    'ham': ('tuyet', 'vuon', 'lanh', "cold palace, bare grey walls, torn paper window, reading an old letter"),
    'nguyet': ('vuon', 'phong', 'dem', "dark room at night, single candle, smeared rouge, bitter smile"),
    'thuy': ('phong', 'vuon', 'tuyet', "kneeling-in-the-snow punishment, snow falling, red palace wall, crying"),
}
NEN.update({'vuon_tan': "withered late autumn imperial garden, bare branches, fallen leaves, red palace wall"})


def mo(h, t=0.6, x='#8a8a86'):
    """pha màu áo với xám: áo bạc màu nhưng còn nhận ra màu riêng"""
    a = [int(h[i:i + 2], 16) for i in (1, 3, 5)]
    b = [int(x[i:i + 2], 16) for i in (1, 3, 5)]
    return '#' + ''.join(f'{round(p * (1 - t) + q * t):02x}' for p, q in zip(a, b))


def bo_nu(ma, ten, cap, ai, m1, m2):
    t_ngay, t_le, trieuphuc = CAP[cap]
    gia = ma in ('thaihau', 'vuongphunhan')
    dau_thai = 'canh' if cap in ('du', 'tt', 'qn') else 'ban'

    def mk(hau, ten_anh, ghi, mota, k, seed):
        k = dict(k)
        st = 0.66 if k.get('bung') else 0.58
        k.setdefault('gia', gia)
        n = k.get('nen', 'phong')
        return dict(ma=f'{ma}_{hau}', ten=f'{ten} · {ten_anh}', ghi=ghi, seed=seed + 7 * len(ma), s=st,
                    p=f"{ai}, {TOC[k['dau_kieu']]}, {mota}, {NEN['vuon_tan'] if (hau == 'thatsung' and n == 'vuon') else NEN[n]}", k=k)

    a1, v1, d1, h1 = m1
    a2, v2, d2, h2 = m2
    n2, nle, nts, dts = BIEN.get(ma, ('vuon', 'dien', 'lanh', "cold palace, bare grey walls, torn paper window, cold blue light"))
    L = [mk('ngay1', 'Thường ngày 1', 'Trang phục thường ngày, màu nhận diện.', d1 + ", hands clasped in front",
            dict(ao=a1, vien=v1, hoa=h1, dau_kieu=t_ngay), 101),
         mk('ngay2', 'Thường ngày 2', 'Bộ thường ngày thứ hai' + (', khoác áo lông giữa tuyết.' if n2 == 'tuyet' else '.'),
            d2 + (", under a long winter cloak with a (thick fluffy white fur collar:1.4)" if n2 == 'tuyet' else (", strolling" if n2 == 'vuon' else ", standing gracefully")),
            dict(ao=a2, vien=v2, hoa=h2, dau_kieu=t_ngay, nen=n2, long=(n2 == 'tuyet')), 202)]
    if trieuphuc:
        am, dm = TRIEU_MAU[cap]
        L.append(mk('daile', 'Đại lễ', 'Triều phục: mũ triều, phi lĩnh trên vai, ba chuỗi triều châu.',
                    f"(Qing court ceremonial dress:1.2), {dm} court robe with dragons, pointed embroidered cape collar over the shoulders, three thin strings of red coral and amber court beads",
                    dict(ao=am, vien='#1b1b1b', hoa=('#d8344a', '#2a7fc4'), dau_kieu='trieu', trieuphuc=True, nen=nle), 303))
    else:
        L.append(mk('daile', 'Đại lễ', 'Lễ phục ngày hội: áo đỏ thêu kim tuyến, bản đầu cài nhiều trâm.',
                    "festive crimson red robe embroidered with gold thread, gold medallions on the white neck scarf, many jeweled hairpins",
                    dict(ao='#c8283a', vien='#e1b443', hoa=('#f0c24b', '#ffffff'), dau_kieu=t_le, huy=True, nen=nle), 303))
    if ma == 'thaihau':
        L.append(mk('tang', 'Để tang', 'Áo tang trắng, không trang sức.', "(white hemp mourning robe:1.3), no jewelry, white flowers in hair, sorrowful",
                    dict(ao='#efece4', vien='#d8d2c4', hoa=('#ffffff',), dau_kieu='tron', thatsung=True, tay='xuoi'), 404))
        L.append(mk('benh', 'Lâm bệnh', 'Ốm nặng, khoác áo lông, sắc mặt nhợt.', "ill and frail, pale tired face, dark robe with a fur-collared cloak",
                    dict(ao='#4b2470', vien='#c79a2a', hoa=('#f3d36b',), dau_kieu='tron', long=True, nen='dem'), 505))
    elif ma == 'vuongphunhan':
        L.append(mk('chau', 'Vào cung chầu', 'Lễ phục cáo mệnh phu nhân khi vào cung thăm con.', "noblewoman's ceremonial robe, gold embroidery, respectful bow",
                    dict(ao='#7a3a5a', vien='#e1b443', hoa=('#f2d36b', '#ffffff'), dau_kieu='ban', huy=True, nen='dien'), 404))
        L.append(mk('nan', 'Gia tộc gặp nạn', 'Áo tối giản dị, lo âu, nước mắt.', "plain dark robe, distressed tearful face, no jewelry",
                    dict(ao='#3a3440', vien='#5a5060', hoa=('#ffffff',), dau_kieu='tron', thatsung=True, tay='xuoi', nen='dem'), 505))
    else:
        L.append(mk('thai', 'Mang thai', 'Áo rộng, bụng bầu, tay đỡ bụng, ít trang sức.', f"(heavily pregnant woman with a large round pregnant belly:1.45), both hands resting on top of the round belly, body turned slightly sideways, loose soft {d1.split(' robe')[0]} robe",
                    dict(ao=a1, vien=v1, hoa=h1, dau_kieu=dau_thai, bung=True, tay='bung'), 404))
        L.append(mk('thatsung', 'Thất sủng', 'Thất sủng: áo vải bạc màu, tóc búi trơn, không trang sức.',
                    f"(disgraced:1.2), faded plain cotton robe in washed-out {d1.split(' robe')[0]}, no jewelry, {dts}",
                    dict(ao=mo(a1), vien=mo(v1, .7), hoa=('#ffffff',), dau_kieu='tron', thatsung=True, tay='xuoi', nen=nts), 505))
    return L


# ---- NAM -------------------------------------------------------------------------------------------
NAM = [
    ('ht', 'Hoàng thượng', "a fictional 28 year old emperor, handsome authoritative face, sharp eyes", [
        ('thuong', 'Thường phục', 'Áo thường phục thêu rồng tròn, mũ hè.', "imperial casual robe in deep blue with golden dragon roundels, summer conical hat with red fringe",
         dict(ao='#2a4a8a', vien='#e2b322', mu='he', rong=True)),
        ('longbao', 'Long bào', 'Long bào vàng, khăn choàng vai, triều châu, mũ đông lông đỏ.', "bright yellow dragon robe densely embroidered with five-colored dragons and sea waves at the hem, black satin collar, a long string of amber court beads, winter hat with upturned black brim and red silk tassel top",
         dict(ao='#f2c21c', vien='#1b1b1b', mu='dong', rong=True, philinh=True, chau=True), 'neg_them', "(fur, black fur, fur trim, long hair, hair strands, wig:1.5)"),
        ('trieu', 'Triều phục đại lễ', 'Triều phục, mũ triều đỉnh vàng nhiều tầng, ngồi trên ngai.', "emperor court ceremonial robe in bright yellow with dragons, pointed cape collar, court beads, tall gold finial court hat, throne hall",
         dict(ao='#f4cf1f', vien='#1d3a86', mu='trieu', rong=True, philinh=True, chau=True, nen='dien'))]),
    ('quocsu', 'Vương Quốc sư', "a fictional 58 year old senior minister, shrewd stern face, long grey beard", [
        ('trieu', 'Triều phục', 'Bổ tử hạc nhất phẩm, triều châu, mũ đông đỉnh đỏ.', "dark navy official court robe with a square crane rank badge on the chest, court beads, winter official hat with red finial",
         dict(ao='#1a2438', vien='#c9a24a', mu='dong', bo='#f4efe6', chau=True, rau=True, gia=True)),
        ('thuong', 'Ở phủ', 'Áo lụa ở nhà, mũ quả dưa.', "brown silk house robe with a dark short jacket, small black skullcap, study room with books",
         dict(ao='#5a3a2a', vien='#2a1a12', mu='chop', rau=True, gia=True)),
        ('thatthe', 'Thất thế', 'Bị cách chức: áo vải xám, đầu trần, tóc bạc rối.', "stripped of rank, plain grey cotton robe, bareheaded, dishevelled grey queue, despair",
         dict(ao='#7a7a76', vien='#5a5a56', mu='khong', rau=True, gia=True, thatthe=True, nen='lanh'))]),
    ('vuongtuong', 'Vương Đại tướng quân', "a fictional 32 year old general, rugged brave face, short beard", [
        ('giap', 'Giáp trận', 'Giáp đinh tán, mũ trụ tua đỏ, ở doanh trại.', "Qing general in studded armor, helmet with tall spike and red plume, sword, military camp",
         dict(ao='#6a1f1a', vien='#c9a24a', mu='giap', giap='#9aa0a8', rau=True, kiem=True, nen='doanh')),
        ('trieu', 'Triều phục', 'Bổ tử kỳ lân võ quan, triều châu.', "military official court robe with a square qilin rank badge, court beads, winter hat with red finial",
         dict(ao='#1f2a3a', vien='#c9a24a', mu='dong', bo='#c9a24a', chau=True, rau=True)),
        ('thuong', 'Thường phục', 'Áo cưỡi ngựa ngắn, đeo kiếm.', "dark riding jacket over a blue robe, sword at the waist, courtyard",
         dict(ao='#2a3a5a', vien='#1a1a1a', mu='chop', rau=True, kiem=True, nen='vuon'))]),
    ('dongngac', 'Đổng Ngạc Thượng thư', "a fictional 55 year old minister, cautious calculating face, grey beard", [
        ('trieu', 'Triều phục', 'Bổ tử cẩm kê nhị phẩm, triều châu.', "official court robe with a golden pheasant rank badge, court beads, winter hat with red finial",
         dict(ao='#24202e', vien='#9a8a5a', mu='dong', bo='#e1b443', chau=True, rau=True, gia=True)),
        ('thuong', 'Ở phủ', 'Áo lụa ở nhà, mũ quả dưa.', "dark blue silk house robe, small black skullcap, study room",
         dict(ao='#2a3a5a', vien='#1a1a1a', mu='chop', rau=True, gia=True)),
        ('thatthe', 'Thất thế', 'Bị giáng chức: áo vải, đầu trần.', "demoted, plain grey cotton robe, bareheaded, worried",
         dict(ao='#7a7a76', vien='#5a5a56', mu='khong', rau=True, gia=True, thatthe=True, nen='lanh'))]),
    ('luulangtrung', 'Nữu Hỗ Lộc Lang trung', "a fictional 48 year old mid-rank official, honest tired face, thin moustache", [
        ('trieu', 'Quan phục', 'Bổ tử ngũ phẩm, mũ hè đỉnh pha lê.', "official robe with a silver pheasant rank badge, summer conical official hat with red fringe",
         dict(ao='#2a2a3e', vien='#a89a6a', mu='he', bo='#cfd6e0', rau=True)),
        ('thuong', 'Ở nhà', 'Áo vải xanh giản dị.', "plain blue cotton robe, small skullcap, modest home",
         dict(ao='#3a5a7a', vien='#1a1a1a', mu='chop', rau=True)),
        ('thatthe', 'Bị liên lụy', 'Đầu trần, áo bạc màu, quỳ chờ tội.', "bareheaded, faded robe, kneeling awaiting punishment, fear",
         dict(ao='#7a7a76', vien='#5a5a56', mu='khong', rau=True, thatthe=True, nen='lanh'))]),
    ('thive', 'Nạp Lan thị vệ', "a fictional 22 year old imperial bodyguard, handsome resolute face", [
        ('thivi', 'Ngự tiền thị vệ', 'Áo thị vệ, mũ có lông công (hoa linh), đeo kiếm.', "imperial guard uniform, dark blue robe, official hat with a peacock feather plume, sword",
         dict(ao='#3a4a6a', vien='#c9b26a', mu='dong', bo='#c9b26a', kiem=True)),
        ('giap', 'Giáp hộ giá', 'Giáp đinh tán, mũ trụ.', "light studded armor, helmet with red plume, sword, palace gate",
         dict(ao='#1f3a5a', vien='#b9a46a', mu='giap', giap='#8a8f96', kiem=True, nen='vuon')),
        ('thuong', 'Thường phục', 'Áo dài xanh nhạt, đầu trần.', "plain light blue robe, bareheaded with queue, gentle expression",
         dict(ao='#6a8ab0', vien='#2a3a5a', mu='khong'))]),
    ('trieusu', 'Triệu sứ thần', "a fictional 34 year old envoy of a northern tribe, bold weathered face, beard", [
        ('le', 'Lễ phục bộ tộc', 'Áo bộ tộc viền lông, mũ lông, vào triều.', "northern tribal envoy in brown brocade robe with fur trim, fur hat, throne hall",
         dict(ao='#5a3a24', vien='#d9c8a0', mu='long', long='#cdb48a', rau=True, nen='dien')),
        ('thuong', 'Ở sứ quán', 'Áo ngắn bộ tộc, đầu trần.', "tribal robe with sash-less tunic, bareheaded with braids, guest house",
         dict(ao='#6a4a2a', vien='#cdb48a', mu='khong', rau=True)),
        ('dong', 'Mùa đông', 'Áo choàng lông dày giữa tuyết.', "thick fur cloak, fur hat, snowy courtyard",
         dict(ao='#4a3a2a', vien='#e0d0b0', mu='long', long='#e0d0b0', rau=True, nen='tuyet'))]),
    ('khahan', 'Đồ Lỗ Khả hãn', "a fictional 45 year old steppe khan, fierce scarred face, thick beard", [
        ('giap', 'Chiến bào', 'Giáp da lông, mũ lông, trên thảo nguyên.', "steppe khan in leather and fur armor, fur hat, sabre, grassland",
         dict(ao='#3a1a1a', vien='#c9a24a', mu='long', giap='#5a4a3a', long='#e0d0b0', rau=True, kiem=True, nen='thao')),
        ('le', 'Lễ phục Khả hãn', 'Áo gấm đỏ thêu vàng, viền lông, trong lều lớn.', "khan's ceremonial red brocade robe with gold embroidery and fur trim, fur hat with gold ornament",
         dict(ao='#8a1a1a', vien='#c9a24a', mu='long', long='#e0d0b0', rau=True, nen='thao')),
        ('thuong', 'Thường ngày', 'Áo da, đầu trần tết tóc.', "leather robe, bareheaded with braids, campfire",
         dict(ao='#5a3a2a', vien='#3a2a1a', mu='khong', rau=True, nen='thao'))]),
]


def bo_nam(ma, ten, ai, ds):
    L = []
    for i, it in enumerate(ds):
        h, t, g, mota, k = it[:5]
        d = dict(ma=f'{ma}_{h}', ten=f'{ten} · {t}', ghi=g, seed=600 + i * 101,
                 p=f"{ai}, natural skin tone, {mota}, {NEN[k.get('nen', 'phong')]}", k=dict(k, gioi='nam'), nam=True)
        if len(it) > 5:  # ('neg_them', "...")
            d['neg'] = it[6]
            d['seed'] += 37
        L.append(d)
    return L


# ---- Thêm cho Lục Tiểu Vân -------------------------------------------------------------------------
VAN = "a fictional 17 year old consort, gentle delicate face"
VAN_THEM = [
    dict(ma='van_thai', ten='Lục Tiểu Vân · Mang thai', ghi='Áo rộng xanh ngọc, bụng bầu, tay đỡ bụng.', seed=414, s=0.66,
         p=f"{VAN}, {TOC['canh']} with blue kingfisher hairpins, (heavily pregnant woman with a large round pregnant belly:1.45), both hands resting on top of the round belly, body turned slightly sideways, loose soft aqua turquoise robe, {NEN['phong']}",
         k=dict(ao='#6fc9cc', vien='#1f6f78', hoa=('#ffffff', '#f4c6d0'), dau_kieu='canh', bung=True, tay='bung')),
    dict(ma='van_thatsung', ten='Lục Tiểu Vân · Thất sủng', ghi='Lãnh cung: áo vải bạc màu, tóc búi trơn.', seed=515,
         p=f"{VAN}, {TOC['tron']}, (disgraced:1.2), faded plain cotton robe, no jewelry, tearful, {NEN['lanh']}",
         k=dict(ao='#9a9a94', vien='#7a7a74', hoa=('#ffffff',), dau_kieu='tron', thatsung=True, tay='xuoi', nen='lanh')),
    dict(ma='van_dong', ten='Lục Tiểu Vân · Mùa đông', ghi='Áo choàng cổ lông trắng giữa tuyết.', seed=606,
         p=f"{VAN}, {TOC['canh']} with velvet flowers, aqua turquoise robe under a long winter cloak with a (thick fluffy white fur collar:1.45), {NEN['tuyet']}",
         k=dict(ao='#6fc9cc', vien='#1f6f78', hoa=('#ffffff', '#f4c6d0'), dau_kieu='canh', long=True, nen='tuyet')),
]

BO = {r[0]: bo_nu(*r) for r in NU}
BO.update({r[0]: bo_nam(*r) for r in NAM})
BO['van'] = VAN_THEM
# ảnh làm lại: đổi seed
SEED_THEM = {'hh_ngay1': 23}
for _ds in BO.values():
    for _b in _ds:
        _b['seed'] += SEED_THEM.get(_b['ma'], 0)
TEN = {r[0]: r[1] for r in NU + NAM}
TEN['van'] = 'Lục Tiểu Vân'
# thứ tự chạy theo cấp bậc
THU_TU = ['van', 'thaihau', 'ht', 'hh', 'vqp', 'tqp', 'lan', 'dao', 'luu', 'sat', 'ma', 'ham', 'nguyet', 'thuy', 'vuongphunhan',
          'quocsu', 'vuongtuong', 'dongngac', 'luulangtrung', 'thive', 'trieusu', 'khahan']
