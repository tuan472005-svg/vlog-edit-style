"""Bậc thang trang phục 8 cấp của Lục Tiểu Vân (kiểu Chân Hoàn / Như Ý, màu tươi kiểu Hoàn Châu)."""

CHUNG = ("photo, Chinese Qing dynasty palace TV drama costume in the style of Empresses in the Palace and Ruyi's Royal Love, "
         "a fictional 17 year old imperial consort, gentle delicate face, three-quarter shot, "
         "(long white silk neck scarf hanging down the front of the robe:1.25), straight loose Manchu robe with round neckline, "
         "(very wide layered embroidered trim borders along the curved right opening:1.2), horse-hoof cuffs with layered sleeve bands, "
         "pearl drop earrings, hands clasped in front, cinematic warm lantern light, palace interior with carved lattice windows and silk curtains, "
         "rich saturated colors, highly detailed silk embroidery, 85mm photo, sharp focus")
NEG = ("cartoon, anime, illustration, painting, drawing, digital painting, vector art, flat colors, plastic skin, deformed hands, extra fingers, "
       "bad anatomy, blurry, lowres, text, watermark, qipao, cheongsam, standing mandarin collar, frog buttons, Republican era, Ming dynasty, "
       "hanfu, Tang dynasty, (cross collar, wrap collar, v-neck collar:1.35), (wide flowing sleeves, waist belt, waistband, sash:1.35), kimono, modern clothes, western clothes")

TOC_CANH = "(wide flat horizontal black hair wings headdress on top of the head:1.25)"
TOC_BAN = "(tall flat black satin board headdress, dalachi, decorated with flowers and blue kingfisher feather hairpins and tassels:1.25)"

BAC = [
    dict(ma='van_1_dapung', ten='Đáp ứng', ghi='Bậc thấp nhất. Lưỡng bả đầu nhỏ, 2–4 hoa nhung, áo hồng đào, viền đơn.',
         p=f"{TOC_CANH} with a few small pink velvet flowers, peach pink robe with small flower embroidery, simple trim",
         k=dict(ao='#f2a7b4', vien='#c2566e', hoa=('#ffffff', '#f7d0d8'), dau_kieu='canh')),
    dict(ma='van_2_thuongtai', ten='Thường tại', ghi='Lưỡng bả đầu thêm hoa, áo xanh ngọc (màu nhận diện của Vân).',
         p=f"{TOC_CANH} with velvet flowers and small pearl pins, bright aqua turquoise robe with white magnolia embroidery, teal trim",
         k=dict(ao='#6fc9cc', vien='#1f6f78', hoa=('#ffffff', '#f4c6d0'), dau_kieu='canh')),
    dict(ma='van_3_quynhan', ten='Quý nhân', ghi='Cánh tóc lớn hơn, có trâm điểm thuý, áo tím oải hương.',
         p=f"{TOC_CANH} with blue kingfisher hairpins and fresh flowers, a tassel on one side, lavender purple robe with wisteria embroidery, deep purple trim",
         k=dict(ao='#b58fd6', vien='#5a2d82', hoa=('#ffffff', '#e9c6f2', '#2a7fc4'), dau_kieu='canh')),
    dict(ma='van_4_tan', neg='(belt, waistband, girdle, belt buckle, waist sash, corset:1.5)', seed=4441, ten='Tần', ghi='Chủ vị một cung. Bản đầu satin đen (đại lạp sí) có hoa và tua, áo xanh lam ngọc bích.',
         p=f"{TOC_BAN}, sapphire blue robe with gold and pink peony embroidery, navy and gold layered trim",
         k=dict(ao='#2f6fc4', vien='#152f66', hoa=('#f4b6c8', '#ffffff', '#e8c45a'), dau_kieu='ban')),
    dict(ma='van_5_phi', neg='(belt, waistband, girdle, belt buckle, waist sash, corset:1.5)', seed=5551, ten='Phi', ghi='Bản đầu dày điểm thuý, áo đỏ son thêu mẫu đơn vàng, khăn cổ đính huy vàng.',
         p=f"{TOC_BAN} densely covered with blue kingfisher ornaments and pearls, vermilion rose red robe with gold peony embroidery, "
           "purple and gold trim, gold medallions on the white neck scarf",
         k=dict(ao='#d8344a', vien='#4a2370', hoa=('#e8c45a', '#ffffff', '#2a7fc4'), dau_kieu='ban', huy=True)),
    dict(ma='van_6_quyphi', ten='Quý phi', ghi='Mũ phượng điểm thuý xanh rủ tua ngọc (kiểu Hoàn Châu), áo kim hoàng.',
         p="(ornate blue kingfisher feather phoenix crown with dangling pearl tassels:1.3), golden apricot yellow robe with phoenix and peony embroidery, "
           "deep blue and gold trim, gold medallions on the white neck scarf",
         k=dict(ao='#e9a92a', vien='#1d3a86', hoa=('#d8344a', '#ffffff', '#2a7fc4'), dau_kieu='phuong', huy=True)),
    dict(ma='van_7_hoangquyphi', neg='(bird, birds, flying animal, statue:1.5), (belt, white sash, white belt, waistband, girdle:1.6)', seed=7919, ten='Hoàng quý phi', ghi='Dưới Hoàng hậu một bậc. Mũ phượng lớn, áo minh hoàng (vàng sáng).',
         p="(grand blue kingfisher phoenix crown with gold phoenixes and pearl tassels:1.3), bright imperial yellow robe with colorful phoenix embroidery, "
           "black and gold layered trim, gold medallions on the white neck scarf, three strings of court beads",
         k=dict(ao='#f4cf1f', vien='#1b1b1b', hoa=('#d8344a', '#2a7fc4', '#ffffff'), dau_kieu='phuong', huy=True)),
    dict(ma='van_8_hoanghau', neg='(black fur, fur trim, fur stole, feathers:1.5), (belt, waistband:1.4)', seed=8881, ten='Hoàng hậu', ghi='Triều phục lễ: mũ triều lông đỏ gắn phượng vàng, phi lĩnh trên vai, ba chuỗi triều châu, áo minh hoàng.',
         p="(Qing empress court ceremonial dress:1.2), (round red fur court crown topped with stacked gold phoenixes:1.3), pointed embroidered cape collar over the shoulders, "
           "three long thin strings of red coral and amber court beads hanging down the chest, bright imperial yellow robe embroidered with golden dragons, grand throne hall with gold screen",
         k=dict(ao='#f4cf1f', vien='#1b1b1b', hoa=('#d8344a', '#2a7fc4'), dau_kieu='trieu', trieuphuc=True, nen='dien')),
]
