"""Bước 4 (làm sớm theo người dùng, 28/12): thử trang phục Mãn Thanh kiểu Chân Hoàn trên mặt đã chọn.

    python3 thu_trang_phuc.py [ma1,ma2,...]

Người dùng chê bản trước "từ đầu tóc đến trang phục giống Hàn Quốc" (cổ chéo chữ V, ruy băng, tua rua).
Chuẩn cần đạt:
- Áo kỳ trang (Mãn): áo dài liền thân, CỔ TRÒN, vạt cài lệch sang phải (đường cong từ cổ xuống nách phải),
  viền nẹp rộng thêu ở cổ, vạt và tay áo; tay thẳng. KHÔNG cổ chéo chữ V, không thắt đai/obi.
- Tóc lưỡng bả đầu kiểu Chân Hoàn: tóc chia đôi quấn quanh một thanh trâm dẹt dài nằm ngang (biển phương) thành
  búi dẹt bè ngang trên đỉnh đầu, cài hoa lụa và trâm; KHÔNG phải tấm "bản đen" cao (đại lạp sí, kiểu cuối Thanh).
- Phụ nữ Mãn đeo ba hoa tai nhỏ mỗi bên (nhất nhĩ tam hoàn): hoa tai ở bước này là ĐÚNG.
- Đàn ông Thanh: cạo nửa đầu trước, tết đuôi sam; áo cổ tròn cài bên, tay áo móng ngựa.
- Màu vàng sáng chỉ hoàng đế. Thường phục phi tần màu tự do; phẩm cấp thể hiện qua độ cầu kỳ của thêu, hoa, trâm.
Mỗi bộ vẽ 2 hạt giống, khung dọc 640×960 (thấy từ đầu tới gối), rồi ghép mặt đã chọn vào.
Bộ thử khác: BO_TP=<tệp JSON> python3 thu_trang_phuc.py (xem nap_bo).
Ra: mat_goc/trang_phuc_thu/<ma>_<j>.png (+ _tho.png là ảnh trước khi ghép mặt)
"""
import json
import os
import sys
import time

import cv2

import mat
from gen import gen

CHON = json.load(open('mat_goc/chon/da_chon.json'))
CHUNG = ('photo, Chinese historical costume drama still set in the Qing dynasty Forbidden City, palace interior with red lacquered '
         'pillars and carved wooden lattice windows, soft cinematic light, photorealistic, 85mm lens, sharp focus, '
         'three-quarter length shot from the head to the knees, standing, facing the camera')
AO_MAN = ('(Manchu qizhuang robe:1.3), long straight one-piece robe with a (round collar:1.4) and a (curved diagonal right-side opening '
          'from the collar to the right armpit:1.4), wide embroidered lace trim borders along the collar, the side opening and the straight cuffs')
TOC_MAN = ('(Manchu liangbatou hairstyle:1.3), (hair wound around a long flat golden hairpin lying horizontally across the top of the head, '
           'forming a wide flat double bun:1.3), decorated with silk flowers and jeweled hairpins, three small earrings in each ear')
BO = {
    # mã: (mô tả nhân vật, áo, tóc/mũ, phủ định riêng)
    'van': ('17 year old fictional Chinese girl, low-ranked young consort, gentle and simple',
            'pale blue silk ' + AO_MAN + ', with only a narrow plain trim', TOC_MAN.replace('silk flowers and jeweled hairpins', 'two small pale silk flowers'), ''),
    'vqp': ('27 year old fictional Chinese woman, arrogant favored high-ranking imperial consort, bold crimson red lips',
            'rich crimson red silk ' + AO_MAN + ', heavily embroidered with gold peonies, a sleeveless embroidered silk vest over the robe',
            TOC_MAN.replace('silk flowers and jeweled hairpins', 'many large red silk peonies, gold phoenix hairpins and pearl tassels'),
            ', golden nail guards on the fingers'),
    'ht': ('28 year old fictional Chinese man, Qing dynasty emperor, handsome, fair smooth skin, clean shaven',
           '(bright yellow silk Qing emperor daily robe:1.3) with a (round collar and right-side fastening:1.4), embroidered round dragon medallions, '
           '(horse-hoof shaped cuffs:1.3), a dark blue silk jacket over it',
           '(Qing dynasty summer hat: a conical woven hat covered with a red silk fringe and a pearl finial on top:1.3), '
           '(shaved forehead, long single braided queue down the back:1.2)', ''),
    'aini': ('17 year old fictional Chinese girl, palace maid, plain bare face',
             'plain light blue cotton ' + AO_MAN.replace('wide embroidered lace trim borders', 'narrow plain dark blue trim') + ', a plain sleeveless dark vest over it',
             '(simple small Manchu liangbatou hairstyle with a single small silk flower:1.3), one long braid down the back', ''),
}


def nap_bo(duong):
    """Bộ thử riêng (JSON ngoài repo, vì gắn với cốt truyện): {ma: [nguoi, ao, toc, them]}.
    Trong chuỗi: {AO_MAN} = áo Mãn chuẩn; {TOC_MAN|<đồ cài>} = lưỡng bả đầu cài <đồ cài>."""
    import re
    def thay(x):
        x = x.replace('{AO_MAN}', AO_MAN)
        return re.sub(r'\{TOC_MAN\|([^}]*)\}', lambda m: TOC_MAN.replace('silk flowers and jeweled hairpins', m.group(1)), x)
    return {ma: tuple(thay(x) for x in v) for ma, v in json.load(open(duong)).items()}


if os.environ.get('BO_TP'):
    BO = nap_bo(os.environ['BO_TP'])

NEG = ('cartoon, anime, illustration, painting, 3d render, cgi, plastic skin, doll, blurry, lowres, text, watermark, western, caucasian, '
       'celebrity, famous person, (hanbok, korean dress, jeogori, korean traditional clothing:1.6), (kimono, obi belt, japanese, geisha:1.6), '
       '(cross collar, v-neck wrap collar, crossed lapels:1.6), (gat, wide-brimmed black horsehair hat:1.4), (hanfu, wide flowing sleeves, Ming dynasty, Tang dynasty:1.4), '
       '(tall black headboard, large black fan-shaped headdress, dalachi, phoenix crown:1.4), (red ribbon, sash, belt:1.3), '
       'qipao, cheongsam, modern clothes, deformed hands, extra fingers, bad anatomy')


def lam(ma):
    nguoi, ao, toc, them = BO[ma]
    p = f'{nguoi}, wearing {ao}, {toc}{them}, {CHUNG}'
    os.makedirs('mat_goc/trang_phuc_thu', exist_ok=True)
    for j, seed in enumerate((4100, 4271), 1):
        tho, ra = f'mat_goc/trang_phuc_thu/{ma}_{j}_tho.png', f'mat_goc/trang_phuc_thu/{ma}_{j}.png'
        if not os.path.exists(tho):
            t = time.time()
            gen(p, NEG, 640, 960, seed, tho, steps=8, cfg=2.5)
            print('tp', ma, j, round(time.time() - t), flush=True)
        if not os.path.exists(ra):
            print('ghep', ma, j, mat.ghep(f'mat_goc/chon/{ma}.png', tho, ra), flush=True)


if __name__ == '__main__':
    mat.nap()
    for ma in (sys.argv[1].split(',') if len(sys.argv) > 1 else list(BO)):
        lam(ma)
        print('XONG_TP', ma, flush=True)
    print('HET_TP', flush=True)
