"""Mẫu trang phục theo PHẨM CẤP (29/12, làm lại sau khi soát 12 thư mục phẩm cấp người dùng gửi trên Drive).

    BO_MAU=<tệp JSON riêng> python3 trang_phuc_mau.py [ma1,ma2,...]

Tệp JSON riêng (ngoài repo vì gắn cốt truyện): {ma: [pham_cap, mo_ta_nguoi, mau_ao_hoac_them, seed]}.
Bản cũ (thu_trang_phuc.py) sai 5 điểm, nay sửa:
1. Thiếu LĨNH CÂN: dải lụa trắng quàng cổ, đuôi buông thẳng trước ngực (gần như mọi phi tần, phúc tấn, tú nữ đều có).
2. Bối đầu: BẢN ĐEN CÁNH RỘNG (kiểu Như Ý/Chân Hoàn), bè ngang, không cao; đồ cài theo cấp.
3. Đàn ông Thanh: CẠO NỬA ĐẦU TRƯỚC + một bím sau gáy (bản cũ vẽ tóc chải ngược).
4. Áo: tay rộng có cổ tay lật thêu, nẹp tương phản rộng ở cổ và vạt; hoàng tử có bổ tử rồng tròn + đai treo túi, ngọc bội.
5. Màu theo cấp: chỉ vua (và Hậu, Thái hậu khi lễ) dùng vàng chói; hoàng tử không mặc vàng chói.
Ra: mat_goc/trang_phuc_mau/<ma>_tho.png (máy vẽ) và <ma>.png (đã ghép mặt gốc đã chọn).
"""
import json
import os
import sys
import time

import mat
from gen import gen

CANH = ('photo, Chinese Qing dynasty imperial palace costume drama still, Forbidden City interior with red lacquered pillars and carved '
        'wooden lattice windows, soft cinematic light, photorealistic, 85mm lens, sharp focus, real fabric texture, '
        'three-quarter length shot from the head to the knees, standing, facing the camera')
LINH_CAN = ('(a long white silk neck scarf wrapped around the neck, its long end hanging straight down the front of the robe to the waist:1.4)')
AO_NU = ('(Manchu changyi robe:1.3) with a (round collar and a curved right-side opening:1.3), (very wide sleeves with turned-back '
         'embroidered cuffs:1.3), (wide contrasting embroidered borders along the collar and the side opening:1.3)')
BAN_DEN = ('(black satin liangbatou headdress: a wide flat black board sitting horizontally on top of the head, wider than the shoulders of '
           'the head, slightly curved up at both ends:1.4)')
DAU_NAM = '(shaved bald forehead and front half of the head:1.4), (the back hair braided into a single long queue:1.2)'
AO_NAM = ('(Manchu Qing robe:1.3) with a (round standing collar and a curved right-side opening:1.3), (horse-hoof shaped cuffs:1.3)')

# phẩm cấp -> (áo, đầu/mũ, phụ kiện). {mau} = màu/hoa văn riêng của từng người (cột thứ 3 trong JSON).
PHAM = {
    'vua': ('(bright yellow Qing emperor dragon robe:1.4) embroidered with golden five-clawed dragons and clouds, ' + AO_NAM +
            ', (wide embroidered shoulder cape collar:1.2), a long string of red coral court beads',
            '(Qing emperor winter hat with an upturned red fur brim, red silk fringe and a tall golden jewel finial:1.3)', ''),
    'hoangtu': ('{mau} silk ' + AO_NAM + ', (a large round embroidered golden dragon medallion on the chest:1.3), (a dark belt at the waist with '
                'small embroidered pouches and a jade pendant hanging from it:1.2)', DAU_NAM + ', bareheaded', ''),
    'quyphi': ('{mau} silk ' + AO_NU + ', ' + LINH_CAN.replace('to the waist', 'to the waist, decorated with three round gold buttons'),
               '(tall kingfisher-blue and gold phoenix diadem on top of the head with pearl tassels hanging at both sides:1.3)',
               ', long golden nail guards, three small earrings in each ear'),
    'phuctan': ('{mau} silk ' + AO_NU + ', ' + LINH_CAN + ', a red silk tassel pendant hanging from the collar button',
                BAN_DEN + ' decorated with pink silk flowers, kingfisher-blue hairpins and a golden tassel hanging on one side',
                ', three small earrings in each ear'),
    'tunu': ('{mau} silk Manchu robe with a round collar and narrow trims, (a sleeveless embroidered vest over the robe:1.3), ' + LINH_CAN,
             BAN_DEN.replace('a wide flat black board', 'a small wide flat black board') + ' with only two small pale silk flowers',
             ', simple, almost no jewelry'),
    'thaigiam': ('{mau} brocade ' + AO_NAM + ', holding a white horsetail fly whisk',
                 '(Qing dynasty summer official hat: a conical hat covered with red silk fringe:1.3)', ''),
    'quan': ('(dark navy blue surcoat with a large square embroidered crane rank badge on the chest:1.4) over a blue ' + AO_NAM +
             ', a long string of court beads',
             '(Qing official winter hat with an upturned black fur brim, red silk fringe, a red jewel finial and a peacock feather '
             'hanging at the back:1.3)', ''),
    'thaonguyen_nu': ('(Mongolian deel robe of {mau} silk with a high collar and gold brocade trims:1.3)',
                      '(Mongolian noblewoman headdress:1.4): a small black fur hat with silver plates, (long strands of red coral and '
                      'turquoise beads hanging down both sides of the face:1.4), two long black braids', ''),
}

NEG_CHUNG = ('cartoon, anime, illustration, painting, 3d render, cgi, plastic skin, doll, blurry, lowres, text, watermark, western, caucasian, '
             'celebrity, famous person, (hanbok, korean dress, jeogori, korean traditional clothing, korean hairstyle:1.6), '
             '(kimono, obi, japanese, geisha:1.6), (cross collar, v-neck wrap collar, crossed lapels:1.6), '
             '(hanfu, Ming dynasty, Tang dynasty:1.4), qipao, cheongsam, modern clothes, deformed hands, extra fingers, bad anatomy')
NEG_NU = ', (tiara, small crown, high topknot, tall bun, twin round buns:1.4), (sash, obi belt:1.3), bare neck'
NEG_NAM = ', (full head of hair, hair combed back, long loose hair, topknot, hair bun, ponytail:1.5), (gat, wide-brimmed black hat:1.4), woman'

BO = json.load(open(os.environ['BO_MAU'])) if os.environ.get('BO_MAU') else {}


def nhac(ma):
    pham, nguoi, mau, seed = BO[ma]
    ao, dau, them = PHAM[pham]
    p = f'{nguoi}, wearing {ao.format(mau=mau)}, {dau}{them}, {CANH}'
    nam = pham in ('vua', 'hoangtu', 'thaigiam', 'quan')
    return p, NEG_CHUNG + (NEG_NAM if nam else NEG_NU), int(seed)


def lam(ma, w=576, h=864):
    p, n, seed = nhac(ma)
    os.makedirs('mat_goc/trang_phuc_mau', exist_ok=True)
    tho, ra = f'mat_goc/trang_phuc_mau/{ma}_tho.png', f'mat_goc/trang_phuc_mau/{ma}.png'
    if not os.path.exists(tho):
        t = time.time()
        gen(p, n, w, h, seed, tho, steps=8, cfg=2.5)
        print('ve', ma, round(time.time() - t), flush=True)
    if not os.path.exists(ra):
        print('ghep', ma, mat.ghep(f'mat_goc/chon/{ma}.png', tho, ra), flush=True)


if __name__ == '__main__':
    mat.nap()
    for ma in (sys.argv[1].split(',') if len(sys.argv) > 1 else list(BO)):
        lam(ma)
        print('XONG', ma, flush=True)
    print('HET', flush=True)
