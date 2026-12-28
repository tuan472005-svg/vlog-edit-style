"""Bước 1 làm lại: 4 khuôn mặt ứng viên cho mỗi nhân vật (người dùng chọn 1 làm mặt gốc).

    python3 mat_ung_vien.py [ma1,ma2,...]     # mặc định: cả dàn theo cấp bậc

Chuẩn đã duyệt: đẹp kiểu diễn viên cổ trang nhưng là mặt hư cấu (không giống người thật nào),
phi tần trẻ nhất trông 17–18 tuổi, tóc búi đơn giản, trang điểm nhẹ, chưa đội đầu, áo lót trắng trơn.
Ra: mat_goc/ung_vien/<ma>_<1..4>.png
"""
import os
import sys
import time

from gen import gen

NEG = ('cartoon, anime, illustration, painting, 3d render, cgi, plastic skin, doll, airbrushed, blurry, lowres, text, '
       'watermark, western, caucasian, celebrity, famous person, heavy makeup, (pale white powdered skin:1.2), '
       'jewelry, earrings, (hair ornaments, hairpin, flowers in hair:1.3), (headscarf, turban, head covering, hood, veil:1.4), (japanese, geisha, kimono, obi belt, kanzashi:1.4), (nurse, nurse cap, uniform, qipao, frog buttons:1.3), (earrings, hair ornaments, hair flowers, headband, tiara:1.3), headdress, crown, deformed, asymmetrical eyes, '
       'cross-eyed, bad teeth, double chin, standing collar, qipao, (blue eyes, grey eyes, light eyes, colored contacts:1.4), '
       '(messy hair, flyaway hair, loose strands, wet hair, slicked back gel hair:1.3), tank top, t-shirt, modern clothes, bare shoulders')
NU = ('beautiful close-up portrait photo of a fictional Chinese woman, {tuoi}, {net}, refined elegant features, '
      'smooth natural skin with fine real skin texture, bright soulful dark brown eyes, {trang}, soft natural black hair parted in the middle and '
      'combed smoothly back into a neat simple low bun with no ornaments, wearing a plain white silk Qing dynasty inner robe with a round collar '
      'and a side fastening, head and shoulders, looking at the camera, Chinese historical costume drama still, '
      'soft cinematic studio light, plain warm grey background, 85mm lens, sharp focus, photorealistic')
NAM = ('handsome close-up portrait photo of a fictional Chinese man, {tuoi}, {net}, refined strong features, natural healthy '
       'warm skin tone with real skin texture, dark brown eyes, {toc}, plain {ao} Qing dynasty robe with a round collar, head and shoulders, '
       'looking at the camera, Chinese historical costume drama still, soft cinematic studio light, plain warm grey background, 85mm lens, sharp focus, photorealistic')
TRANG = 'light natural makeup, soft rosy lips'
TRANG_GIA = ('very light natural makeup, (visible signs of age:1.3), fine wrinkles around the eyes and mouth, nasolabial folds, '
             '(salt-and-pepper hair with grey streaks:1.25)')
TOC_MAN = '(extreme close-up of the face framed from the forehead to the chin, top of the head cropped out of the frame:1.3)'
TOC_THAO = 'steppe hairstyle with long braids, a few beads in the braids'

# ma, tên, tuổi, giới, khí chất chung, [4 nét mặt khác nhau]
DAN = [
    ('van', 'Lục Tiểu Vân', 17, 'nu', 'innocent yet quietly resilient', [
        'oval face, large clear doe eyes with double eyelids, soft straight eyebrows, small delicate nose, gentle innocent look',
        'small heart-shaped face, bright almond eyes with slightly lifted outer corners, natural arched eyebrows, a faint dimple, warm hopeful look',
        'soft round face, gentle eyes with a delicate inner fold, small pointed chin, small cherry lips, calm determined look',
        'slim oval face, clear bright eyes, a tiny beauty mark near the right eye, straight soft brows, quiet resilient look']),
    ('thaihau', 'Thái hậu', 55, 'nu', 'dignified wise and stern', [
        'long face, deep-set wise eyes, fine crow\'s feet, thin firm lips, high forehead, composed look',
        'square face, heavy-lidded calm eyes, soft laugh lines, stern closed mouth, commanding look',
        'oval face, sharp observant narrow eyes, faint wrinkles, a thin smile that does not reach the eyes',
        'full round face, kind yet piercing eyes, soft jowls, gentle wrinkles, serene authoritative look']),
    ('ht', 'Hoàng thượng', 28, 'nam', 'authoritative imperial, handsome Chinese costume drama leading man, fair smooth skin, sword-like straight eyebrows, long narrow phoenix eyes', [
        'long face, strong straight high nose, deep-set sharp eyes, clean defined jawline, clean shaven, calm commanding gaze',
        'chiseled angular face, sharp upturned eyes, thick straight eyebrows, firm lips, clean shaven, aloof cold gaze',
        'oval face, deep calm eyes with double eyelids, high nose bridge, gentle full lips, clean shaven, warm but guarded gaze',
        'broad forehead, intense hooded eyes, prominent cheekbones, square chin, thin neat moustache, stern unreadable gaze']),
    ('hh', 'Hoàng hậu Qua Nhĩ Giai Nghi', 34, 'nu', 'mature dignified noblewoman, outwardly gentle and patient, secretly ruthless, bare head with neatly combed black hair', [
        'long oval face, calm slightly heavy-lidded eyes, thin straight eyebrows, thin pale lips, a small mole under the left eye, gentle smile that does not reach the eyes',
        'refined long face, high forehead, narrow serene eyes, flat high cheekbones, small closed mouth, soft polite expression with cold eyes',
        'slightly square face with a firm jaw, deep-set patient eyes, straight brows, straight nose, composed motherly smile, faint laugh lines',
        'slender face with hollow cheeks, heavy-lidded watchful eyes, thin arched brows, thin lips pressed together, quiet controlled look']),
    ('vqp', 'Vương phi', 27, 'nu', 'arrogant glamorous noblewoman of the most powerful family, domineering', [
        'sharp V-shaped face, long upswept phoenix eyes, high cheekbones, pointed chin, chin lifted, disdainful half smile',
        'striking heart-shaped face, large bright double-lidded eyes, straight high nose, full lips, proud piercing gaze',
        'oval face with strong cheekbones, narrow fox eyes, thin high-arched brows, a beauty mark above the lip, mocking smirk',
        'angular glamorous face, intense dark eyes under heavy brows, wide full mouth, cold imperious stare']),
    ('tqp', 'Triệu phi', 26, 'nu', 'arrogant hot-tempered steppe noblewoman, spoiled daughter of a powerful father', [
        'wide face, very high prominent cheekbones, wind-touched tanned skin, fierce upturned monolid eyes, thick straight eyebrows, haughty pout',
        'broad face, strong jaw, bold hooded eyes, strong straight nose, full lips, contemptuous stare',
        'angular face, golden tan skin, sharp narrow eyes, high cheekbones, wild thick brows, scornful smirk',
        'oval face with strong cheekbones, light tan skin, large dark eyes under heavy brows, rosy wind-burnt cheeks, chin lifted in pride']),
    ('lan', 'Lan phi (Qua Nhĩ Giai Lan Ý)', 29, 'nu', 'fragile graceful noblewoman, wronged and grieving, hiding deep resentment', [
        'delicate slim face, sorrowful downturned eyes, thin willow eyebrows, small pale lips, slightly gaunt cheeks, melancholy look',
        'soft oval face, misty sad eyes, gently furrowed brows, faint bitter smile, weary graceful look',
        'long narrow face, large dark mournful eyes, straight thin nose, thin lips, quiet resentful gaze',
        'small pointed face, hooded tired eyes, faint frown lines between the brows, pale thin lips, cold lonely look']),
    ('dao', 'Dao thị', 22, 'nu', 'ambitious sensual young steppe woman, sweet on the surface and scheming underneath, younger sister of a proud consort', [
        'heart-shaped face with high cheekbones, light tan skin, large sparkling upturned eyes, full lips, sweet knowing smile',
        'small round face, honey skin, narrow sly eyes, soft round cheeks, coy closed-mouth smile',
        'oval face, sun-kissed skin, long-lashed almond eyes, small nose, playful calculating look',
        'soft wide face, high cheekbones, dimples, bright eager eyes, flattering smile with cold eyes']),
    ('luu', 'Lưu tần', 27, 'nu', 'quiet enduring consort with hidden steel, bears grudges', [
        'squarish face with a firm jaw, deep-set dark eyes, strong straight eyebrows, thin lips, serious guarded look',
        'long face, low heavy brows, narrow watchful eyes, straight nose, lips pressed in a thin line, stoic look',
        'oval face with prominent cheekbones, calm cold eyes, thick natural brows, unreadable expression',
        'broad forehead, almond eyes with a steady stare, flat brows, wide mouth, patient but resentful look']),
    ('sat', 'Hách thị', 23, 'nu', 'proud cunning Manchu noblewoman, loyal henchwoman who will betray her mistress to save her child', [
        'angular face, thin high-bridged nose, sharp upturned cat eyes, thick dark sharp eyebrows, sly half smile',
        'long face, narrow watchful eyes, high arched brows, small tight mouth, calculating look',
        'square-jawed face, bold dark eyes, straight heavy brows, thin lips, defiant look',
        'slender face, heavy-lidded cold eyes, straight sharp brows, beauty mark on the cheek, superior look']),
    ('ma', 'Mã Quý nhân', 25, 'nu', '(plain ordinary-looking humble woman, not a beauty:1.3), simple and earnest, anxious young mother', [
        'round full face, small single-lidded eyes, broad flat nose, chubby cheeks, small mole on the chin, shy anxious smile',
        'wide square face, small kind eyes, thick short eyebrows, plain thick lips, worried earnest look',
        'plump round face, puffy eyelids, low nose bridge, timid uncertain expression',
        'flat broad face, narrow eyes, sparse eyebrows, small mouth, tired patient look']),
    ('ham', 'Tô Thường tại', 18, 'nu', 'quiet intelligent scholar\'s daughter', [
        'slender long face, thoughtful eyes, straight soft eyebrows, thin lips, quiet intelligent expression',
        'oval face, clear calm eyes, delicate brows, small nose, reserved scholarly look',
        'narrow face, deep thoughtful eyes, high forehead, faint smile, wise quiet look',
        'soft oval face, gentle intelligent eyes, straight brows, composed serious look']),
    ('nguyet', 'Quách Thường tại', 18, 'nu', 'ambitious charming beauty with a sly smile', [
        'sweet face, dimples on both cheeks, sly narrow fox eyes, small pointed chin, mischievous smile',
        'heart-shaped face, bright calculating eyes, arched brows, playful smile',
        'oval face, upturned seductive eyes, full lips, coy sideways look',
        'small face, sparkling sharp eyes, small nose, knowing smile']),
    ('thuy', 'Hà Đáp ứng', 17, 'nu', 'spoiled arrogant young girl, petty and loud', [
        'round face with chubby cheeks, small upturned nose, narrow sly eyes, pouting lips, chin raised in contempt',
        'small heart-shaped face, sharp thin arched brows, upturned eyes, small mouth twisted in a sneer',
        'plump oval face, big bold eyes, high arched brows, full pouty lips, smug look',
        'small triangular face, pointed chin, narrow eyes, thin lips, haughty condescending stare']),
    ('vuongphunhan', 'Vương phu nhân', 50, 'nu', 'dignified kind noble lady, mother of a consort', [
        'oval face, kind wise eyes, gentle wrinkles, soft smile, graceful aged beauty',
        'round face, warm calm eyes, laugh lines, firm dignified mouth',
        'long face, sharp but gentle eyes, fine wrinkles, composed noble look',
        'full face, soft eyes, gentle jowls, serene caring look']),
    ('quocsu', 'Vương Quốc sư', 58, 'nam', 'shrewd stern senior minister', [
        'long face, shrewd narrow eyes, deep wrinkles, long grey beard, stern mouth',
        'square face, heavy brows, piercing eyes, grey goatee, calculating look',
        'gaunt face, sharp eyes, hollow cheeks, long thin grey beard, cold look',
        'broad face, hooded eyes, thick grey beard and moustache, authoritative look']),
    ('vuongtuong', 'Vương Đại tướng quân', 33, 'nam', 'brave stern general', [
        'square rugged face, sunburnt skin, thick eyebrows, short black stubble beard, small scar on the eyebrow, brave stern look',
        'strong angular face, tanned skin, deep-set fierce eyes, short beard, battle-hardened look',
        'broad face, weathered skin, bold eyes, thick moustache, steady fearless look',
        'long rugged face, sharp hawk eyes, strong jaw, stubble, determined look']),
    ('dongngac', 'Đổng Ngạc Thượng thư', 55, 'nam', 'cautious calculating minister', [
        'round face, cautious narrow eyes, grey beard, faint polite smile',
        'long face, wary hooded eyes, thin grey moustache and goatee, careful look',
        'square face, sharp small eyes, short grey beard, calculating look',
        'oval face, tired shrewd eyes, wrinkles, neat grey beard, guarded look']),
    ('luulangtrung', 'Nữu Hỗ Lộc Lang trung', 48, 'nam', 'honest tired mid-rank official', [
        'long face, honest tired eyes, thin moustache, slight wrinkles, earnest look',
        'round face, kind weary eyes, short thin beard, humble look',
        'thin face, sincere eyes, sparse moustache, worried brow',
        'square face, steady honest eyes, short moustache, plain decent look']),
    ('thive', 'Nạp Lan thị vệ', 22, 'nam', 'loyal handsome imperial guard, handsome Chinese costume drama young hero, sword-like eyebrows', [
        'lean handsome face, sharp jawline, clean shaven, thick straight eyebrows, resolute calm eyes',
        'angular face, bright clear eyes, high nose, firm lips, loyal earnest look',
        'oval face, gentle deep eyes, straight brows, clean shaven, warm steady look',
        'chiseled face, alert hawk eyes, strong brows, serious composed look']),
    ('trieusu', 'Sứ thần Đa Cát Nhĩ Mộc', 35, 'nam', 'bold steppe envoy', [
        'broad weathered face, wind-burnt cheeks, thick moustache and chin beard, bold smirk',
        'angular tan face, sharp eyes, braided moustache, sly confident look',
        'wide face, high cheekbones, short beard, shrewd smile',
        'rugged face, deep-set eyes, full black beard, proud look']),
    ('khahan', 'Đồ Lỗ Khả hãn (cha Tiểu Minh)', 45, 'nam', 'fierce steppe khan', [
        'broad fierce face, scar across the cheek, thick black beard, burning eyes',
        'square weathered face, heavy brows, long moustache, menacing glare',
        'wide face, high cheekbones, grey-streaked beard, cruel smile',
        'rugged scarred face, deep-set eyes, thick braided beard, commanding look']),
    # --- nhân vật mới theo tuyến truyện 28/12 (thêm vào cuối để giữ nguyên seed của dàn cũ) ---
    ('thanhieutrang', 'Thân Hiếu Trang Hoàng hậu', 56, 'nu', 'proud fallen empress of the previous emperor, ambitious, bitter after years of house arrest', [
        'long gaunt face, sharp hawk-like eyes, deep frown lines, thin downturned lips, bitter proud look',
        'square face, heavy-lidded cold eyes, prominent cheekbones, stern mouth, imperious look',
        'oval face, sunken tired eyes, sagging cheeks, faint cruel smile',
        'narrow face, high thin arched brows, piercing eyes, deep wrinkles, contemptuous look']),
    ('luudoc', 'Lưu Đốc thái giám', 50, 'nam', 'cunning powerful chief palace eunuch, (completely beardless smooth face, no facial hair:1.3)', [
        'soft puffy round face, small narrow scheming eyes, thin high eyebrows, faint oily smile',
        'long pale face, drooping eyelids, thin pursed lips, sly look',
        'plump face with heavy jowls, sharp little eyes, ingratiating smile',
        'gaunt face, hollow cheeks, cold calculating eyes, thin smile']),
    ('thanvuong', 'Thân vương', 34, 'nam', 'ambitious arrogant prince, resentful rival for the throne', [
        'long face, heavy-lidded arrogant eyes, thin moustache, sneering mouth',
        'square face, thick brows, tired bloodshot eyes, short beard, bitter look',
        'handsome but dissipated face, puffy eyes, faint stubble, cynical smile',
        'angular face, sharp eyes, thin lips, clean shaven, cold ambitious stare']),
    ('tieuminh', 'Tiểu Minh (thái tử Đa Cát Nhĩ Mộc)', 21, 'nam', 'warm bold handsome young steppe prince, sun-tanned skin, handsome Chinese costume drama young hero', [
        'lean tanned face, bright warm eyes, thick straight brows, frank wide smile, clean shaven',
        'angular face with high cheekbones, sharp hawk eyes softened with tenderness, clean shaven',
        'broad open face, wind-burnt cheeks, deep-set honest eyes, light stubble, easy smile',
        'chiseled face, narrow bold eyes, straight nose, clean shaven, faint confident smile']),
    ('aini', 'Ái Nhi (cung nữ của Tô thị)', 17, 'nu', 'meek-looking young palace maid hiding envy and ambition', [
        'small round face, downcast eyes, timid smile, a flicker of envy in the eyes',
        'narrow face, small watchful eyes, thin lips, obedient but calculating look',
        'soft oval face, big innocent-looking eyes, small mouth, sweet but sly look',
        'thin face, pointed chin, quick darting eyes, tight polite smile']),
    ('tiende', 'Tiên đế', 60, 'nam', 'old weary emperor, suspicious and cold', [
        'long lined face, tired suspicious eyes, thin grey moustache, downturned mouth',
        'square face, heavy brows, deep wrinkles, grey goatee, stern cold look',
        'gaunt face, sunken eyes, sparse grey beard, sickly pale skin, wary look',
        'broad face, hooded eyes, thick grey moustache, unreadable imperial gaze']),
]
TOC = {'trieusu': TOC_THAO, 'khahan': TOC_THAO, 'tieuminh': TOC_THAO}
AO = {'trieusu': 'dark felt', 'khahan': 'dark felt', 'tieuminh': 'deep blue felt', 'luudoc': 'dark grey silk',
      'tiende': 'plain golden yellow silk', 'thanvuong': 'plain dark blue silk'}

# Đợt 2 (28/12): người dùng chê các mặt "quá giống nhau". Trừ 5 tú nữ mới nhập cung, ai cũng phải
# già dặn hơn và hợp tính cách -> mỗi người có trang điểm + màu áo riêng, tuổi rõ hơn, seed mới.
PHIEN = {'luudoc': 3, 'sat': 2, 'hh': 3, 'vqp': 2, 'lan': 2, 'luu': 2, 'ma': 2, 'thuy': 2, 'tqp': 3, 'dao': 2}
TRANG_RIENG = {
    'hh': 'minimal makeup, pale muted lips, faint tired lines under the eyes',
    'vqp': 'bold crimson red lips, sharp winged dark eyebrows, defined eyeliner, rouge on the cheeks',
    'lan': 'no makeup, pale lips, pale wan complexion, faint dark circles under the eyes',
    'luu': 'light makeup, muted rose lips',
    'ma': 'bare face with no makeup, slightly sun-tanned skin, a few freckles',
    'thuy': 'light makeup, glossy pink lips',
    'aini': 'bare face with no makeup',
    'tqp': '(no lipstick, natural unpainted lips:1.2), rosy wind-burnt cheeks, sun-tanned skin, thick natural untamed eyebrows',
    'dao': 'soft peach blush, glossy coral lips',
    'sat': 'light makeup, dark red lips',
}
AO_NU = {
    'hh': 'plain ivory silk', 'vqp': 'rich crimson red silk', 'lan': 'pale lavender silk', 'luu': 'dark teal silk',
    'ma': 'plain dull olive-brown cotton', 'thuy': 'pale pink silk', 'thanhieutrang': 'faded dark brown silk',
    'aini': 'plain light blue cotton maid', 'sat': 'deep green silk', 'tqp': 'royal purple silk', 'dao': 'peach pink silk',
}
THUONG = {'ma', 'luudoc', 'tiende'}
RAU_SACH = {'luudoc'}  # thái giám: không râu
CFG_RIENG = {'luudoc': 2.6}  # cfg cao hơn để lệnh chặn râu có tác dụng
SEED_RIENG = {('hh', 1): 7919}  # hạt giống cũ của hh_1 cứ ra mũ, đổi hạt
DAN_TOC = {'tqp': 'Mongolian', 'dao': 'Mongolian', 'tieuminh': 'Mongolian', 'khahan': 'Mongolian', 'trieusu': 'Mongolian'}  # không ép "đẹp" (mặt bình thường / thái giám / vua già)

if __name__ == '__main__':
    chi = sys.argv[1].split(',') if len(sys.argv) > 1 else None
    os.makedirs('mat_goc/ung_vien', exist_ok=True)
    for si, (ma, ten, tuoi, gioi, khi, nets) in enumerate(DAN):
        if chi and ma not in chi:
            continue
        for j, net in enumerate(nets, 1):
            out = f'mat_goc/ung_vien/{ma}_{j}.png'
            if os.path.exists(out):
                continue
            neg = NEG
            if tuoi >= 45 and ma in RAU_SACH:
                tu = f'({tuoi} years old:1.2), middle-aged'
            elif tuoi >= 45:
                tu = f'({tuoi} year old elderly person:1.3)'
                neg += ', (young, youthful, smooth young skin, jet black hair:1.3)'
            elif tuoi >= 24 and PHIEN.get(ma, 1) >= 2:
                tu = f'(mature {"woman" if gioi == "nu" else "man"}, {tuoi} years old:1.25)'
                if tuoi >= 28:
                    tu += ', (subtle signs of maturity:1.2), faint nasolabial folds, fuller mature facial structure'
                neg += ', (teenager, young girl, baby face, childlike:1.3)'
            else:
                tu = f'{tuoi} years old'
            if ma in TRANG_RIENG:
                neg = neg.replace('heavy makeup, ', '') if 'bold' in TRANG_RIENG[ma] else neg
            if gioi == 'nu':
                p = NU.format(tuoi=tu, net=f'{khi}, {net}',
                              trang=TRANG_RIENG.get(ma, TRANG_GIA if tuoi >= 45 else TRANG))
                p = p.replace('plain white silk', AO_NU.get(ma, 'plain white silk'))
                if ma in DAN_TOC:
                    p = p.replace('fictional Chinese woman', f'fictional {DAN_TOC[ma]} woman')
                if ma in THUONG:
                    p = p.replace('beautiful close-up', 'close-up').replace('refined elegant features, ', '')
                    neg += ', (beautiful, glamorous, model, flawless skin:1.2)'
                neg += ', hat'
            else:
                p = NAM.format(tuoi=tu, net=f'{khi}, {net}', toc=TOC.get(ma, TOC_MAN), ao=AO.get(ma, 'white silk'))
                if ma in DAN_TOC:
                    p = p.replace('fictional Chinese man', f'fictional {DAN_TOC[ma]} man')
                if ma in THUONG:
                    p = p.replace('handsome close-up', 'close-up')
                neg += ', (modern hairstyle, slicked back hair, undercut:1.3)'
                if ma not in TOC:
                    neg += ', (hat, cap, tassel, headband, hair bun:1.3)'
                if 'clean shaven' in net or 'beardless' in khi:
                    neg += ', (moustache, beard, goatee, stubble:1.4)'
                if ma in RAU_SACH:
                    p = p.replace('fictional Chinese man, ', 'fictional Chinese palace eunuch, (completely clean-shaven beardless face, smooth hairless chin and upper lip:1.6), ')
                    neg += ', (beard, goatee, moustache, chin beard, facial hair, stubble, five o clock shadow:1.8), (skullcap, kufi, prayer cap, bald head:1.4)'
            t = time.time()
            gen(p, neg, 576, 720, 3000 + si * 101 + j * 17 + (PHIEN.get(ma, 1) - 1) * 50000 + SEED_RIENG.get((ma, j), 0), out, steps=6,
                cfg=CFG_RIENG.get(ma, 2.0))
            print('uv', ma, j, round(time.time() - t), flush=True)
        print('XONG_UV', ma, flush=True)
    print('HET_UV', flush=True)
