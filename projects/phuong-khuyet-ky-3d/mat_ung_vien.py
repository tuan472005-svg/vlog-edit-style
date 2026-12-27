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
       'jewelry, earrings, (hair ornaments, hairpin, flowers in hair:1.3), headdress, crown, deformed, asymmetrical eyes, '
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
    ('hh', 'Hoàng hậu', 28, 'nu', 'elegant composed and cold', [
        'long oval face, narrow phoenix eyes, thin straight eyebrows, thin lips, a small mole under the left eye, cold reserved look',
        'refined long face, calm almond eyes, high flat cheekbones, perfectly straight posture, gentle polite smile that hides coldness',
        'oval face, elegant upturned eyes, delicate arched brows, small firm mouth, dignified distant look',
        'slender face, serene heavy-lidded eyes, straight nose, pale pink lips, quiet controlled look']),
    ('vqp', 'Vương Quý phi', 24, 'nu', 'strikingly beautiful proud and commanding', [
        'heart-shaped face with a pointed chin, large bright double-lidded almond eyes, sharply arched dark eyebrows, full red lips, proud half smile',
        'striking oval face, long upswept fox eyes, high cheekbones, bold brows, full lips, confident piercing gaze',
        'glamorous face, wide bright eyes with long lashes, straight high nose, defined lips, radiant self-assured look',
        'sharp V-shaped face, intense dark eyes, elegant brows, a beauty mark above the lip, regal challenging look']),
    ('tqp', 'Triệu Quý phi', 27, 'nu', 'exotic northern steppe beauty, fierce', [
        'wide face, very high prominent cheekbones, slightly tanned skin, strong jaw, fierce upturned monolid eyes, thick straight eyebrows',
        'broad face, sun-kissed skin, bold hooded eyes, strong straight nose, full lips, defiant gaze',
        'angular face, golden tan skin, sharp narrow eyes, high cheekbones, wild thick brows, proud smirk',
        'oval face with strong cheekbones, light tan skin, large dark eyes, rosy wind-touched cheeks, bold open look']),
    ('lan', 'Lan phi', 30, 'nu', 'gentle serene and graceful', [
        'soft long face, gentle downturned eyes, soft rounded eyebrows, small calm smile, slightly plump cheeks',
        'oval face, kind almond eyes, gentle arched brows, soft lips, serene motherly look',
        'graceful slender face, calm hooded eyes, straight nose, soft faint smile, peaceful look',
        'soft heart-shaped face, warm smiling eyes, light dimples, gentle tender look']),
    ('dao', 'Dao tần', 26, 'nu', 'lively charming, of southwestern tribal origin', [
        'small diamond-shaped face, sun-kissed skin, big lively round eyes, light freckles on the nose, playful grin',
        'round face, warm golden skin, bright sparkling eyes, wide joyful smile, cheeky look',
        'small oval face, tan skin, upturned mischievous eyes, button nose, teasing smile',
        'heart-shaped face, honey skin, big expressive eyes, full lips, flirtatious lively look']),
    ('luu', 'Lưu tần', 25, 'nu', 'soft gentle and modest', [
        'round soft face, small nose, small gentle eyes, faint eyebrows, shy closed-mouth smile',
        'oval face, gentle drooping eyes, soft straight brows, small mouth, modest downcast look',
        'soft face, calm quiet eyes, rounded chin, faint smile, humble look',
        'small face, tender almond eyes, delicate nose, pale lips, timid polite look']),
    ('sat', 'Hách Quý nhân', 18, 'nu', 'pretty proud and haughty Manchu noble girl', [
        'angular face, thin high-bridged nose, sharp upturned cat eyes, thick dark sharp eyebrows, haughty pout',
        'oval face, sharp almond eyes, high arched brows, small proud mouth, disdainful look',
        'heart-shaped face, bold bright eyes, arched brows, upturned nose, spoiled arrogant look',
        'slender face, narrow cold eyes, straight sharp brows, thin lips, superior look']),
    ('ma', 'Mã Quý nhân', 22, 'nu', 'plain kind young mother', [
        'plain round face, chubby cheeks, wide nose, kind small eyes, warm motherly smile',
        'soft round face, gentle eyes, small mouth, rosy cheeks, homely sweet look',
        'full face, kind crescent eyes, soft brows, simple warm smile',
        'round face, calm tired eyes, soft features, gentle patient look']),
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
    ('thuy', 'Hà Đáp ứng', 17, 'nu', 'timid shy and innocent', [
        'small round face, big timid eyes, downcast gaze, tiny mouth, nervous expression',
        'soft oval face, gentle frightened eyes, faint brows, small lips, shy look',
        'small heart-shaped face, wide innocent eyes, button nose, hesitant look',
        'round face, soft sad eyes, small chin, quiet anxious look']),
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
    ('trieusu', 'Triệu sứ thần', 35, 'nam', 'bold steppe envoy', [
        'broad weathered face, wind-burnt cheeks, thick moustache and chin beard, bold smirk',
        'angular tan face, sharp eyes, braided moustache, sly confident look',
        'wide face, high cheekbones, short beard, shrewd smile',
        'rugged face, deep-set eyes, full black beard, proud look']),
    ('khahan', 'Đồ Lỗ Khả hãn', 45, 'nam', 'fierce steppe khan', [
        'broad fierce face, scar across the cheek, thick black beard, burning eyes',
        'square weathered face, heavy brows, long moustache, menacing glare',
        'wide face, high cheekbones, grey-streaked beard, cruel smile',
        'rugged scarred face, deep-set eyes, thick braided beard, commanding look']),
]
TOC = {'trieusu': TOC_THAO, 'khahan': TOC_THAO}
AO = {'trieusu': 'dark felt', 'khahan': 'dark felt'}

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
            tu = f'({tuoi} year old elderly person:1.3)' if tuoi >= 45 else f'{tuoi} years old'
            neg = NEG + (', (young, youthful, smooth young skin, jet black hair:1.3)' if tuoi >= 45 else '')
            if gioi == 'nu':
                p = NU.format(tuoi=tu, net=f'{khi}, {net}', trang=TRANG_GIA if tuoi >= 45 else TRANG)
                neg += ', hat'
            else:
                p = NAM.format(tuoi=tu, net=f'{khi}, {net}', toc=TOC.get(ma, TOC_MAN), ao=AO.get(ma, 'white silk'))
                neg += ', (modern hairstyle, slicked back hair, undercut:1.3)'
                if ma not in TOC:
                    neg += ', (hat, cap, tassel, headband, hair bun:1.3)'
                if 'clean shaven' in net:
                    neg += ', (moustache, beard, goatee, stubble:1.4)'
            t = time.time()
            gen(p, neg, 576, 720, 3000 + si * 101 + j * 17, out, steps=6)
            print('uv', ma, j, round(time.time() - t), flush=True)
        print('XONG_UV', ma, flush=True)
    print('HET_UV', flush=True)
