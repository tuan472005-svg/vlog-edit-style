#!/usr/bin/env python3
"""Seed content for the Tour guide + MC modules.

Writes build/talks.json (talk docs keyed by id) and build/procards.json (cards m:'tour'/'mc').
Facts were checked against the sources listed in each talk (Dec 2026).
[...] marks a slot the learner fills with their own words (name, time, personal story).
"""
import json, os, re, unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TODAY = '2026-12-17'


def talk(tid, kind, title, typ, secs, phrases=(), notes=(), sources=()):
    return tid, {
        'kind': kind, 'title': title, 'type': typ,
        'secs': {k: {'s': s, 'n': n} for k, (s, n) in secs.items()},
        'notes': [dict(t=t, d=TODAY, **({'src': src} if src else {})) for t, src in notes],
        'phrases': [{'x': x, 'v': v} for x, v in phrases],
        'sources': [{'url': u, 'title': t} for u, t in sources],
        'st': 0, 'h': [], 'ca': TODAY, 'seed': 1,
    }


def sit(tid, title, sign, steps, lines, avoid, phrases=()):
    return talk(tid, 'mcsit', title, '', {
        'sign': (sign, ''), 'steps': (steps, ''), 'lines': (lines, ''), 'avoid': (avoid, ''),
    }, phrases)


TALKS = dict([
    # ---------------------------------------------------------------- TOUR
    talk('tvm01', 'tour', 'Văn Miếu – Quốc Tử Giám', 'site', {
        'open': ("Good morning, everyone, and welcome to the Temple of Literature! My name is [tên], and I'll be your guide for the next hour. Before we start, a little question: how old do you think Vietnam's first university is? Keep your guess in mind—you'll find out in a moment.",
                 'Chào đoàn, giới thiệu bản thân, thời lượng 1 tiếng. Câu "móc": trường đại học đầu tiên của VN bao nhiêu tuổi?'),
        'info': ("The Temple of Literature was built in 1070, under King Lý Thánh Tông, to honour Confucius. In 1076, King Lý Nhân Tông founded the Imperial Academy here—Quốc Tử Giám—often called Vietnam's first university. The pavilion ahead is Khuê Văn Các, the Constellation of Literature Pavilion, built in 1805; today it's the symbol of Hanoi. And these are the real treasures: 82 stone steles on the backs of stone turtles. They record the doctoral laureates of the royal exams held from 1442 to 1779, and UNESCO has listed them as world documentary heritage.",
                 '1070 Lý Thánh Tông lập Văn Miếu thờ Khổng Tử · 1076 Lý Nhân Tông lập Quốc Tử Giám · Khuê Văn Các 1805 = biểu tượng Hà Nội · 82 bia tiến sĩ trên lưng rùa, khoa thi 1442–1779 · UNESCO: di sản tư liệu (khu vực 2010, thế giới 2011).'),
        'compare': ("To put that in perspective: Harvard, the oldest university in the United States, was founded in 1636—more than 550 years after our Imperial Academy. Oxford says teaching existed there in some form by 1096, so we belong to the same era as Oxford's very beginnings. One big difference: here you couldn't pay your way in—you had to pass extremely tough royal exams, and only a handful of candidates became doctors in each round.",
                    'So sánh: Harvard 1636 → QTG sớm hơn hơn 550 năm; Oxford có giảng dạy từ ~1096 → cùng thời kỳ. Khác biệt: đỗ đạt nhờ thi cử khắc nghiệt, mỗi khoa chỉ vài người đỗ tiến sĩ.'),
        'story': ("[Thay bằng chuyện thật của bạn] Every year before big exams, students in Hanoi still come here to pray for good luck. I did the same before my university entrance exam—I can't promise it works, but I passed!",
                  'Trải nghiệm cá nhân: học sinh đến cầu may trước kỳ thi — kể lần của chính bạn.'),
        'interact': ("Quick question for you: why do you think the steles stand on turtles? … Exactly—the turtle is a symbol of longevity and wisdom, so the names would last forever. One small request: please don't touch the steles or the turtles' heads—they're protected heritage now.",
                     'Hỏi khách: vì sao bia đặt trên rùa? → rùa = trường tồn, trí tuệ. Nhắc: không chạm vào bia/đầu rùa.'),
        'close': ("So, in a nutshell: this is where Vietnam began to honour learning almost a thousand years ago. You have 15 minutes to explore on your own—let's meet back at the main gate at [giờ]. Our next stop is [điểm tiếp theo].",
                  'Tóm 1 câu: nơi tôn vinh việc học gần 1000 năm · 15 phút tự do · hẹn ở cổng chính · điểm tiếp theo.'),
    }, phrases=[
        ("It dates back to 1070.", "Nó có từ năm 1070."),
        ("It's often called Vietnam's first university.", "Nơi này thường được gọi là trường đại học đầu tiên của Việt Nam."),
        ("These steles stand on the backs of stone turtles.", "Những tấm bia này đặt trên lưng rùa đá."),
        ("The turtle is a symbol of longevity and wisdom.", "Rùa là biểu tượng của sự trường tồn và trí tuệ."),
        ("To put that in perspective, …", "Để dễ hình dung thì…"),
        ("Please don't touch the steles—they're protected heritage.", "Xin đừng chạm vào bia—đây là di sản được bảo vệ."),
    ], notes=[
        ("1070: Lý Thánh Tông lập Văn Miếu; 1076: Lý Nhân Tông lập Quốc Tử Giám.", 'https://en.wikipedia.org/wiki/Temple_of_Literature,_Hanoi'),
        ("82 bia tiến sĩ ghi các khoa thi 1442–1779; UNESCO công nhận di sản tư liệu khu vực châu Á–TBD (3/2010) và thế giới (2011).", 'https://en.baochinhphu.vn/doctoral-steles-recognized-as-world-documentary-heritage-1116279.htm'),
        ("Harvard thành lập 1636; Oxford: có giảng dạy dưới hình thức nào đó từ năm 1096.", 'https://www.ox.ac.uk/about/organisation/history'),
    ], sources=[
        ('https://en.wikipedia.org/wiki/Temple_of_Literature,_Hanoi', 'Temple of Literature, Hanoi – Wikipedia'),
        ('https://en.baochinhphu.vn/doctoral-steles-recognized-as-world-documentary-heritage-1116279.htm', 'Doctoral steles recognized as world documentary heritage'),
        ('https://media.unesco.org/sites/default/files/webform/mow001/vietnam_stone_stele_records_royal_examinations_le_mac_dynasties.pdf', 'UNESCO Memory of the World – stone stele records'),
    ]),

    talk('tpc02', 'tour', 'Phố cổ Hà Nội · 36 phố phường & hồ Hoàn Kiếm', 'city', {
        'open': ("Hello everyone, and welcome to Hanoi's Old Quarter! I'm [tên], your guide today. We'll walk for about two hours, so please keep your bags in front of you and stay close—the motorbikes here have their own rules! Ready to see a thousand years of city life in one walk?",
                 'Chào; 2 tiếng đi bộ; dặn an toàn (túi đeo phía trước, đi sát nhau, xe máy). Câu móc: nghìn năm phố thị trong một lần dạo.'),
        'info': ("Hanoi became the capital in 1010, and this area grew into its trading quarter—people call it the '36 streets'. Many street names start with 'Hàng', which means 'goods': Hàng Bạc was the silver street, Hàng Mã sells paper offerings, Hàng Đường was famous for sugar. Notice the tube houses—narrow at the front and very deep—because street frontage was precious for shops. At the north end is Đồng Xuân Market, built by the French in 1889. And in the heart of it all is Hoàn Kiếm, the 'Lake of the Returned Sword': legend says that after King Lê Lợi defeated the Ming army in the 15th century, a golden turtle rose from the lake and took back his magic sword. The red Thê Húc Bridge, built in 1865, leads to Ngọc Sơn Temple; its name means 'where the morning sunlight rests'.",
                 '1010: Thăng Long thành kinh đô · "36 phố phường" · tên "Hàng" + mặt hàng (Hàng Bạc, Hàng Mã, Hàng Đường) · nhà ống: mặt tiền hẹp, sâu · chợ Đồng Xuân do Pháp xây 1889 · truyền thuyết Lê Lợi trả gươm rùa vàng · cầu Thê Húc 1865 → đền Ngọc Sơn ("nơi đậu ánh nắng ban mai").'),
        'compare': ("If you've been to York in England, this may remind you of The Shambles—a medieval street named after the butchers' meat benches. In Europe, guilds gathered on one street; here, craft villages around Hanoi sent their artisans to the same street, so the street itself became the shop sign. Even today, you'll find whole streets selling just one thing.",
                    'So sánh The Shambles (York): phố trung cổ của hàng thịt. Châu Âu có phường hội; Hà Nội có làng nghề kéo về cùng một phố → phố thành biển hiệu. Ngày nay vẫn có phố chuyên một mặt hàng.'),
        'story': ("[Thay bằng chuyện thật của bạn] My favourite time here is early morning around the lake: grandparents doing tai chi, people dancing to music, and the city slowly waking up. If you're jet-lagged tomorrow, come at 6 a.m.—it's the best free show in town.",
                  'Trải nghiệm: buổi sáng sớm quanh hồ (dưỡng sinh, nhảy, phố thức dậy) — gợi ý khách đến lúc 6 giờ.'),
        'interact': ("Quick question: if a street were named after something you sell, what would it be? … Here we'd call it 'Hàng [câu trả lời]'! Now, who's brave enough to cross the street the local way? Walk slowly and steadily—don't run—and the motorbikes will flow around you.",
                     'Hỏi vui: tên phố theo mặt hàng của bạn? Dạy qua đường: đi chậm, đều, không chạy.'),
        'close': ("So, the Old Quarter in one sentence: one street, one trade, a thousand years of business. We have 20 minutes of free time—please meet me back at the red bridge at [giờ]. Next, we'll try a coffee with a twist!",
                  'Tóm 1 câu: mỗi phố một nghề, nghìn năm buôn bán · 20 phút tự do · tập trung ở cầu Thê Húc · tiếp: cà phê trứng.'),
    }, phrases=[
        ("Many street names start with 'Hàng', which means 'goods'.", 'Nhiều tên phố bắt đầu bằng "Hàng", nghĩa là hàng hoá.'),
        ("The street itself became the shop sign.", 'Chính con phố trở thành tấm biển hiệu.'),
        ("Please keep your bags in front of you.", 'Vui lòng đeo túi phía trước.'),
        ("Walk slowly and steadily—don't run.", 'Đi chậm và đều—đừng chạy.'),
        ("According to legend, …", 'Theo truyền thuyết thì…'),
        ("Let's meet back at the red bridge at [giờ].", 'Mình tập trung lại ở cây cầu đỏ lúc…'),
    ], notes=[
        ("Chợ Đồng Xuân do chính quyền Pháp xây năm 1889; cháy năm 1994 rồi xây lại.", 'https://en.wikipedia.org/wiki/%C4%90%E1%BB%93ng_Xu%C3%A2n_Market'),
        ("Cầu Thê Húc xây năm 1865 khi Nguyễn Văn Siêu trùng tu đền Ngọc Sơn.", 'https://vinwonders.com/en/news/the-huc-bridge-in-hanoi/'),
        ("Đền Bạch Mã (Hàng Buồm): truyền thuyết ngựa trắng chỉ đường cho Lý Thái Tổ đắp thành; một trong Thăng Long tứ trấn.", ''),
        ("The Shambles (York): phố thời trung cổ, tên gọi gắn với bàn bày thịt của hàng thịt.", ''),
    ], sources=[
        ('https://en.wikipedia.org/wiki/%C4%90%E1%BB%93ng_Xu%C3%A2n_Market', 'Đồng Xuân Market – Wikipedia'),
        ('https://vinwonders.com/en/news/the-huc-bridge-in-hanoi/', 'The Huc Bridge in Hanoi'),
    ]),

    talk('tfd03', 'tour', 'Food tour Phố cổ: phở – bún chả – cà phê trứng', 'food', {
        'open': ("Hi everyone, welcome to the tastiest part of the day! I'm [tên], and tonight we'll eat our way through the Old Quarter: three stops, from light to rich, and we'll finish with dessert in a cup. Before we start: does anyone have allergies, or anything you don't eat—peanuts, seafood, pork?",
                 'Chào; 3 điểm từ nhẹ đến đậm; hỏi dị ứng/kiêng (lạc, hải sản, thịt lợn) TRƯỚC khi ăn.'),
        'info': ("First stop: phở. It took shape in northern Vietnam in the early 20th century—many historians point to Nam Định, south of Hanoi—and vendors carried it to Hanoi's streets. The secret is the broth: beef bones simmered for hours with charred onion, ginger, star anise and cinnamon. Second stop: bún chả—grilled pork patties and slices in a sweet-and-sour fish-sauce broth, with rice noodles and fresh herbs. Last stop: egg coffee. The family story goes that in 1946, Nguyễn Văn Giảng, a bartender at the Metropole hotel, ran short of milk and whipped egg yolk with sugar instead. His family still runs Café Giảng today.",
                 'Phở: hình thành đầu TK20 ở miền Bắc, nhiều ý kiến cho là từ Nam Định; nước dùng xương bò hầm nhiều giờ + hành nướng, gừng, hoa hồi, quế. Bún chả: chả miếng + chả viên, nước chấm chua ngọt, bún, rau thơm. Cà phê trứng: theo gia đình, ông Giảng (pha chế ở Metropole) sáng tạo năm 1946 khi thiếu sữa.'),
        'compare': ("If you love ramen, phở is its lighter cousin: the broth is clear rather than creamy, and you season it yourself at the table with lime, chili and garlic vinegar. Bún chả even has a famous fan club: in May 2016, President Obama and Anthony Bourdain shared bún chả and beer at Bún chả Hương Liên—the bill was just six dollars! And egg coffee? Think of it as tiramisu you can drink.",
                    'Phở vs ramen: nước trong, tự nêm (chanh, ớt, giấm tỏi). 5/2016 Obama & Bourdain ăn bún chả ở Hương Liên, hoá đơn 6 USD. Cà phê trứng ≈ tiramisu dạng uống.'),
        'story': ("[Thay bằng chuyện thật của bạn] My grandmother always said you can judge a phở shop by the first spoonful of broth—no need to read the menu. So here's my tip: taste the broth before you add anything, then make it your own.",
                  'Kỷ niệm về món ăn (thay bằng chuyện của bạn): nếm nước dùng trước khi nêm.'),
        'interact': ("Let me show you the local way to eat bún chả: take some noodles, dip them in the broth with a piece of pork and some herbs, and eat it all in one bite. Who wants to try first? And for the phở—chopsticks in one hand, spoon in the other!",
                     'Hướng dẫn cách ăn (bún nhúng nước chấm + thịt + rau, ăn gọn 1 miếng; phở: đũa một tay, thìa một tay). Mời khách thử trước.'),
        'close': ("So tonight we tasted a century of Hanoi in three bowls and a cup. Thank you for being such adventurous eaters! I'll send you a map with all three addresses in case you want to come back. Have a lovely evening!",
                  'Tóm: trăm năm Hà Nội trong 3 món · cảm ơn · gửi bản đồ địa chỉ · chào.'),
    }, phrases=[
        ("Does anyone have allergies or dietary restrictions?", 'Có ai bị dị ứng hay kiêng ăn gì không ạ?'),
        ("The broth is simmered for hours.", 'Nước dùng được hầm trong nhiều giờ.'),
        ("You season it yourself with lime and chili.", 'Bạn tự nêm thêm chanh và ớt.'),
        ("Think of it as tiramisu you can drink.", 'Hãy hình dung nó như tiramisu dạng uống.'),
        ("Eat it all in one bite.", 'Ăn gọn trong một miếng.'),
        ("We'll go from light to rich.", 'Chúng ta sẽ ăn từ nhẹ đến đậm vị.'),
    ], notes=[
        ("Phở hình thành khoảng 1900–1907 ở miền Bắc; nhiều nguồn chỉ Nam Định (làng Vân Cù), sau lan ra Hà Nội.", 'https://en.wikipedia.org/wiki/Pho'),
        ("23/5/2016: Obama và Anthony Bourdain ăn bún chả ở Bún chả Hương Liên, hoá đơn 6 USD; quán có suất \"Combo Obama\".", 'https://e.vnexpress.net/news/news/a-regular-monday-night-and-bun-cha-with-obama-3408047.html'),
        ("Cà phê trứng: theo lời gia đình, ông Nguyễn Văn Giảng (pha chế ở khách sạn Metropole) sáng tạo năm 1946 khi thiếu sữa — nên nói \"the story goes\".", 'https://en.wikipedia.org/wiki/Egg_coffee'),
    ], sources=[
        ('https://en.wikipedia.org/wiki/Pho', 'Pho – Wikipedia'),
        ('https://e.vnexpress.net/news/news/a-regular-monday-night-and-bun-cha-with-obama-3408047.html', 'A regular Monday night and bun cha with Obama – VnExpress'),
        ('https://en.wikipedia.org/wiki/Egg_coffee', 'Egg coffee – Wikipedia'),
    ]),

    talk('tvq04', 'tour', 'Lễ vu quy & của hồi môn', 'culture', {
        'open': ("Good afternoon, everyone! If you see a red-and-gold gate covered in flowers in front of a house in Vietnam, there's probably a wedding inside. I'm [tên], and today I'll walk you through one of the most emotional moments of a Vietnamese wedding: lễ vu quy. Quick guess first: does a Vietnamese wedding happen at the bride's house or the groom's house?",
                 'Mở: cổng hoa đỏ–vàng = có đám cưới; giới thiệu lễ vu quy. Câu hỏi đoán: cưới ở nhà gái hay nhà trai?'),
        'info': ("The answer is: both! First comes the engagement, lễ ăn hỏi, when the groom's family brings round trays covered in red cloth—betel and areca nuts, tea, cakes and fruit—usually in odd numbers like five, seven or nine. Then, on the wedding day, lễ vu quy takes place at the bride's home: she says goodbye to her parents and bows to her ancestors before leaving with the groom's family. The word 'vu quy' comes from the Chinese Book of Songs and means 'a girl going to her husband's home'. Her parents often give her của hồi môn—gold, jewellery or money that belongs to her—to help the couple start their new life. After that, the celebration continues at the groom's home.",
                 'Cả hai! Ăn hỏi: tráp phủ khăn đỏ (trầu cau, chè, bánh, trái cây), số lẻ 5–7–9. Ngày cưới: lễ vu quy ở nhà gái — cô dâu từ biệt bố mẹ, lạy gia tiên. "Vu quy" 于归 (Kinh Thi): con gái về nhà chồng. Của hồi môn: vàng, trang sức, tiền bố mẹ cho con gái. Sau đó làm lễ ở nhà trai.'),
        'compare': ("Many cultures have something similar. In China, the bride's family prepares 嫁妆, a dowry, while the groom's family gives 彩礼, a bride price. In Europe, dowries were common for centuries and have mostly disappeared. In India, giving or taking a dowry has been illegal since the Dowry Prohibition Act of 1961, because dowry demands led to serious abuse. In Vietnam today, của hồi môn is seen as a voluntary gift of love from the bride's parents, and it's traditionally the bride's own property.",
                    'TQ: 嫁妆 (nhà gái chuẩn bị) vs 彩礼 (nhà trai đưa). Châu Âu: của hồi môn phổ biến nhiều thế kỷ, nay gần như không còn. Ấn Độ: cấm từ luật 1961 vì đòi hỏi của hồi môn gây bạo hành. VN: quà tự nguyện của bố mẹ, theo truyền thống là tài sản riêng của cô dâu.'),
        'story': ("[Thay bằng chuyện thật của bạn] At my cousin's vu quy, the moment I remember most was when she bowed to her parents. Everyone was smiling, but her father was quietly wiping his eyes. That's the feeling of vu quy: happy, but a little bit sad, because a daughter is leaving home.",
                  'Chuyện thật của bạn: khoảnh khắc cô dâu lạy bố mẹ — vui mà rưng rưng.'),
        'interact': ("Now I'm curious: in your country, who pays for the wedding, and do parents give the couple a special gift? … Interesting—so that's [giống/khác] from Vietnam. And if you're ever invited to a Vietnamese wedding, the custom is to give money in an envelope—no need to buy a present.",
                     'Hỏi khách: ở nước bạn ai trả tiền cưới, bố mẹ tặng gì? → so sánh. Mẹo: đi đám cưới VN thường mừng phong bì.'),
        'close': ("So, vu quy in one sentence: it's the moment a daughter says thank you and goodbye to the home that raised her. Thank you for listening—and if you're ever invited to a Vietnamese wedding, now you'll know exactly what's going on!",
                  'Tóm 1 câu: lời cảm ơn & từ biệt mái nhà đã nuôi lớn · cảm ơn khách.'),
    }, phrases=[
        ("It's the moment a daughter says goodbye to her family.", 'Đó là khoảnh khắc người con gái từ biệt gia đình.'),
        ("The groom's family brings round trays covered in red cloth.", 'Nhà trai mang các tráp tròn phủ khăn đỏ.'),
        ("a voluntary gift of love from the bride's parents", 'món quà tự nguyện, đầy yêu thương của bố mẹ cô dâu'),
        ("It's traditionally the bride's own property.", 'Theo truyền thống, đó là tài sản riêng của cô dâu.'),
        ("Many cultures have something similar.", 'Nhiều nền văn hoá có phong tục tương tự.'),
        ("Happy, but a little bit sad.", 'Vui, nhưng cũng hơi buồn.'),
        ("The custom is to give money in an envelope.", 'Phong tục là mừng tiền trong phong bì.'),
    ], notes=[
        ('"Vu quy" (于归) lấy từ Kinh Thi, bài Đào yêu: "之子于归，宜其室家" — cô gái về nhà chồng.', ''),
        ("Ấn Độ: Dowry Prohibition Act 1961 cấm cho/nhận của hồi môn.", 'https://www.indiacode.nic.in/handle/123456789/1679'),
        ("Tráp ăn hỏi thường là số lẻ (5, 7, 9…); mỗi vùng có khác biệt — hỏi gia đình để nói đúng.", ''),
    ], sources=[
        ('https://www.indiacode.nic.in/handle/123456789/1679', 'The Dowry Prohibition Act, 1961 – India Code'),
    ]),

    # ---------------------------------------------------------------- MC SCRIPTS
    talk('mhs01', 'mcscript', 'Hội thảo doanh nghiệp (song ngữ)', 'Hội thảo / Hội nghị', {
        'open': ("Good morning, ladies and gentlemen, and welcome to [tên hội thảo]. My name is [tên], and it's my pleasure to be your MC today. Before we begin, may I kindly ask you to switch your phones to silent mode. Thank you.",
                 'Chào mừng, giới thiệu MC, nhắc để điện thoại ở chế độ im lặng.'),
        'vip': ("Please allow me to introduce our distinguished guests. We are honoured to have with us Mr. [tên], [chức danh] of [đơn vị], and Ms. [tên], [chức danh]. Please join me in giving them a warm welcome.",
                'Giới thiệu đại biểu theo thứ tự chức vụ từ cao xuống; mời vỗ tay.'),
        'agenda': ("Today's programme has three parts: opening remarks, two keynote presentations, and a panel discussion followed by a Q&A session. We'll have a 15-minute coffee break at [giờ], and we'll close at [giờ].",
                   'Chương trình: khai mạc, 2 tham luận, toạ đàm + hỏi đáp; giải lao 15 phút; giờ kết thúc.'),
        'trans': ("Thank you, Mr. [tên], for those inspiring remarks. Moving on to our first keynote: please welcome [tên], who will talk about [chủ đề]. The floor is yours.",
                  'Cảm ơn người vừa nói → chuyển phần: "Moving on to…", "The floor is yours".'),
        'interact': ("We now have about ten minutes for questions. If you'd like to ask one, please raise your hand, wait for the microphone, and briefly introduce yourself. Yes—the gentleman in the third row, please.",
                     'Điều phối hỏi đáp: giơ tay, chờ micro, tự giới thiệu ngắn.'),
        'fix': ("It seems we're having a small technical issue with the slides. While our team fixes it, let me share a quick fact about today's topic… Thank you for your patience.",
                'Sự cố máy chiếu: bình tĩnh, lấp thời gian bằng thông tin phụ, cảm ơn sự kiên nhẫn.'),
        'close': ("That brings us to the end of today's conference. On behalf of the organisers, I'd like to thank our speakers, our sponsors, and all of you for being here. Please remember to take your belongings, and have a safe trip home.",
                  'Bế mạc: cảm ơn diễn giả, nhà tài trợ, khách; nhắc mang theo đồ; chúc về an toàn.'),
    }, phrases=[
        ("May I kindly ask you to switch your phones to silent mode?", 'Xin quý vị vui lòng để điện thoại ở chế độ im lặng.'),
        ("We are honoured to have with us…", 'Chúng tôi vinh dự được đón tiếp…'),
        ("Please join me in giving them a warm welcome.", 'Xin quý vị cùng tôi chào đón nồng nhiệt.'),
        ("The floor is yours.", 'Xin mời anh/chị (bắt đầu phần trình bày).'),
        ("That brings us to the end of…", 'Đến đây là kết thúc…'),
        ("On behalf of the organisers, …", 'Thay mặt ban tổ chức, …'),
    ]),

    talk('mdc02', 'mcscript', 'Tiệc cưới (MC song ngữ)', 'Đám cưới', {
        'open': ("Good evening, ladies and gentlemen, and welcome to the wedding celebration of [chú rể] and [cô dâu]. I'm [tên], and I'm honoured to be your MC tonight. Thank you all for being here to share this special day.",
                 'Chào mừng đến tiệc cưới của…; giới thiệu MC; cảm ơn khách đến chung vui.'),
        'vip': ("Please give a warm welcome to the parents of the groom, Mr. and Mrs. [tên], and the parents of the bride, Mr. and Mrs. [tên].",
                'Giới thiệu bố mẹ hai bên.'),
        'agenda': ("Tonight we'll begin with the entrance of the bride and groom, followed by a few words from the families, the cake cutting and the champagne toast, and then dinner and music. Please enjoy yourselves!",
                   'Trình tự: cô dâu chú rể vào, đại diện gia đình phát biểu, cắt bánh – rót rượu, tiệc & văn nghệ.'),
        'trans': ("And now, the moment we've all been waiting for. Ladies and gentlemen, please rise and welcome the newlyweds, [chú rể] and [cô dâu]!",
                  'Dẫn vào khoảnh khắc chính: mời khách đứng dậy chào đón cô dâu chú rể.'),
        'interact': ("Before we raise our glasses, I'd love to know: who here has known the groom since primary school? … Then you must have a story for us later!",
                     'Tương tác: hỏi ai quen chú rể từ nhỏ → tạo không khí thân mật.'),
        'fix': ("Well, it seems the music has a mind of its own tonight! While our DJ sorts it out, let's give the couple another big round of applause.",
                'Sự cố âm nhạc: đùa nhẹ, mời vỗ tay để lấp khoảng trống.'),
        'close': ("Once again, thank you all for coming to celebrate with [chú rể] and [cô dâu]. Let's wish them a lifetime of love and happiness. Enjoy the rest of your evening!",
                  'Cảm ơn khách; chúc trăm năm hạnh phúc; mời tiếp tục bữa tiệc.'),
    }, phrases=[
        ("Thank you all for being here to share this special day.", 'Cảm ơn mọi người đã đến chung vui trong ngày đặc biệt này.'),
        ("Please rise and welcome the newlyweds.", 'Xin mời quý vị đứng dậy chào đón đôi vợ chồng mới.'),
        ("Let's raise our glasses to the happy couple!", 'Xin mời nâng ly chúc mừng đôi uyên ương!'),
        ("We wish them a lifetime of love and happiness.", 'Chúc hai bạn trăm năm hạnh phúc.'),
        ("Let's give them another big round of applause.", 'Xin thêm một tràng pháo tay thật lớn.'),
    ]),

    talk('mgl03', 'mcscript', 'Gala tất niên công ty', 'Gala / Tất niên', {
        'open': ("Good evening, everyone, and welcome to [tên công ty]'s Year-End Gala! What a year it has been. I'm [tên], your host tonight, and I promise you an evening full of music, awards and surprises.",
                 'Chào mừng gala tất niên; giới thiệu MC; hứa hẹn âm nhạc, giải thưởng, bất ngờ.'),
        'vip': ("To open our evening, please welcome our CEO, Mr. [tên], to the stage for a few words.",
                'Mời Tổng giám đốc phát biểu khai mạc.'),
        'agenda': ("Tonight's programme: the opening speech, the Employee of the Year awards, performances from our very own teams, and of course the lucky draw at the end—so keep your tickets safe!",
                   'Chương trình: phát biểu, vinh danh nhân viên xuất sắc, văn nghệ nội bộ, bốc thăm may mắn cuối chương trình.'),
        'trans': ("Wow, what a performance! Give it up for the Marketing team! Now let's move on to the moment everyone has been waiting for: our awards.",
                  'Khen tiết mục → chuyển sang phần trao giải.'),
        'interact': ("Let's get the energy up! When I say 'Team', you say 'Spirit'! Team! … Spirit! Team! … Spirit! That's the energy I want to hear all night!",
                     'Hô khẩu hiệu đối đáp để khuấy động không khí.'),
        'fix': ("Our next performers need a couple more minutes to get ready, so let's play a quick game: the first table to show me a photo of the whole table smiling wins a bottle of wine!",
                'Lấp thời gian khi tiết mục chậm: mini game ngay tại bàn.'),
        'close': ("That's all for tonight! Thank you for an amazing year and an amazing evening. Get home safely—and see you next year for an even bigger celebration!",
                  'Kết: cảm ơn một năm & buổi tối; về an toàn; hẹn năm sau.'),
    }, phrases=[
        ("What a year it has been!", 'Thật là một năm đáng nhớ!'),
        ("Give it up for the Marketing team!", 'Xin một tràng pháo tay cho đội Marketing!'),
        ("Let's move on to the moment everyone has been waiting for.", 'Chúng ta cùng đến với khoảnh khắc được mong chờ nhất.'),
        ("Keep your tickets safe!", 'Hãy giữ kỹ phiếu bốc thăm nhé!'),
        ("Get home safely!", 'Mọi người về nhà an toàn nhé!'),
    ]),

    # ---------------------------------------------------------------- MC SITUATIONS
    sit('ms01', 'Micro mất tiếng giữa chừng',
        'Đang phát biểu thì micro mất tiếng; khán giả bắt đầu xì xào, kỹ thuật chưa xử lý kịp.',
        '1. Giữ nụ cười, không gõ hay thổi vào micro.\n2. Nói to, rõ bằng giọng thật; ra hiệu cho kỹ thuật.\n3. Đổi sang micro dự phòng nếu có.\n4. Có tiếng lại → nhắc lại ý đang nói dở rồi tiếp tục.',
        "It seems our microphone needs a little break. Can everyone at the back hear me? — Có vẻ micro cần nghỉ một chút. Phía sau có nghe rõ không ạ?\nPlease bear with us for a moment. — Xin quý vị chờ trong giây lát.\nAnd we're back! As I was saying… — Và chúng ta đã trở lại! Như tôi vừa nói…",
        '- Gõ/thổi vào micro, than phiền kỹ thuật trước khán giả\n- Im lặng đứng chờ\n- Tỏ ra hoảng hốt',
        [("Please bear with us for a moment.", 'Xin quý vị chờ trong giây lát.'), ("And we're back! As I was saying…", 'Và chúng ta đã trở lại! Như tôi vừa nói…')]),
    sit('ms02', 'Chương trình phải bắt đầu trễ',
        'Đã đến giờ khai mạc nhưng mới có một nửa khách; ban tổ chức yêu cầu chờ thêm 15 phút.',
        '1. Thông báo ngắn, lịch sự, nêu thời gian cụ thể.\n2. Cảm ơn khách đến đúng giờ.\n3. Lấp thời gian: nhạc, video giới thiệu, mời trà nước.\n4. Bắt đầu đúng giờ mới đã thông báo.',
        "We'll be starting in about 15 minutes, as some of our guests are still on their way. — Chương trình sẽ bắt đầu sau khoảng 15 phút vì một số khách đang trên đường đến.\nThank you for being on time. — Cảm ơn quý vị đã đến đúng giờ.\nIn the meantime, please help yourselves to some tea and coffee. — Trong lúc chờ, mời quý vị dùng trà và cà phê.",
        '- Đổ lỗi cho khách đến muộn\n- Không nêu thời gian cụ thể\n- Hoãn đi hoãn lại nhiều lần',
        [("We'll be starting in about 15 minutes.", 'Chương trình sẽ bắt đầu sau khoảng 15 phút.'), ("In the meantime, please help yourselves to some tea and coffee.", 'Trong lúc chờ, mời quý vị dùng trà và cà phê.')]),
    sit('ms03', 'Diễn giả nói quá giờ',
        'Diễn giả đã vượt 10 phút, các phần sau bị dồn; ban tổ chức ra hiệu cần dừng.',
        '1. Dùng tín hiệu đã thống nhất (giơ thẻ "còn 2 phút").\n2. Nếu vẫn tiếp tục: bước lại gần sân khấu, chờ lúc ngắt câu.\n3. Cảm ơn lịch sự, tóm 1 ý hay, chuyển phần.\n4. Báo lại thời gian cho các phần sau.',
        "Thank you so much, Dr. [tên]. I'm afraid we're running a little short on time. — Cảm ơn TS…, e là chúng ta sắp hết thời gian.\nPerhaps we can continue this conversation during the coffee break. — Có lẽ ta có thể trao đổi tiếp trong giờ giải lao.\nLet's give a big round of applause to [tên]! — Xin một tràng pháo tay cho…!",
        '- Ngắt lời thô bạo giữa câu\n- Nói thẳng "Anh nói dài quá rồi"\n- Để chương trình trễ mà không xử lý',
        [("I'm afraid we're running a little short on time.", 'E là chúng ta sắp hết thời gian.'), ("Perhaps we can continue this conversation during the coffee break.", 'Có lẽ ta có thể trao đổi tiếp trong giờ giải lao.')]),
    sit('ms04', 'Khách VIP đến muộn',
        'Đang ở phần văn nghệ thì một vị lãnh đạo đến; ban tổ chức nhắn MC giới thiệu.',
        '1. Chờ hết tiết mục, không cắt ngang.\n2. Giới thiệu ngắn, trang trọng, đúng chức danh (đã xác nhận).\n3. Mời vỗ tay chào mừng.\n4. Tiếp tục chương trình; điều chỉnh thứ tự phát biểu nếu cần.',
        "Ladies and gentlemen, we are honoured to welcome Mr. [tên], [chức danh], who has just joined us. — Thưa quý vị, chúng tôi hân hạnh chào đón ông…, … vừa đến dự.\nPlease join me in welcoming him. — Xin mời quý vị cùng chào đón.\nLet's continue with our programme. — Xin mời tiếp tục chương trình.",
        '- Cắt ngang tiết mục đang diễn\n- Đoán hoặc nói sai chức danh\n- Nhắc đến chuyện khách đến muộn',
        [("We are honoured to welcome Mr. [tên], who has just joined us.", 'Chúng tôi hân hạnh chào đón ông… vừa đến dự.'), ("Let's continue with our programme.", 'Xin mời tiếp tục chương trình.')]),
    sit('ms05', 'Đọc sai tên khách mời',
        'MC đọc sai tên/chức danh một đại biểu; khán giả cười nhẹ, người được giới thiệu ra hiệu sửa.',
        '1. Xin lỗi ngắn gọn, ngay lập tức.\n2. Đọc lại đúng tên + chức danh.\n3. Không biện minh dài; giữ thái độ bình thường.\n4. Sau chương trình: xin lỗi riêng người đó.',
        "My apologies—that's Mr. [tên đúng], [chức danh]. — Tôi xin lỗi, đó là ông…\nThank you for correcting me. — Cảm ơn ông đã chỉnh giúp.\nLet's welcome him once again. — Xin một lần nữa chào đón ông.",
        '- Đùa về tên của khách\n- Xin lỗi quá dài, khiến mọi người chú ý thêm\n- Lờ đi như không có gì',
        [("My apologies—that's Mr. [tên đúng].", 'Tôi xin lỗi, đó là ông…'), ("Thank you for correcting me.", 'Cảm ơn ông đã chỉnh giúp.')]),
    sit('ms06', 'Khán giả im lặng, không hưởng ứng',
        'MC đặt câu hỏi tương tác nhưng không ai giơ tay, không khí trùng xuống.',
        '1. Không chờ lâu (tối đa 3–5 giây).\n2. Hạ độ khó: câu hỏi có/không, giơ tay, vỗ tay.\n3. Mời một người cụ thể (đã nhờ trước) hoặc tự trả lời vui.\n4. Có quà nhỏ cho người tham gia đầu tiên.',
        "Okay, let me make it easier: raise your hand if you had coffee this morning! — Câu dễ hơn nhé: ai sáng nay đã uống cà phê thì giơ tay!\nI see some shy faces—that's okay! — Tôi thấy vài gương mặt ngại ngùng—không sao cả!\nThe first person to answer gets a small gift! — Người trả lời đầu tiên sẽ nhận một món quà nhỏ!",
        '- Trách khán giả ("Sao im lặng thế?")\n- Hỏi câu quá khó hoặc quá mở\n- Đứng chờ quá lâu',
        [("Let me make it easier: raise your hand if…", 'Câu dễ hơn nhé: ai… thì giơ tay!'), ("The first person to answer gets a small gift!", 'Người trả lời đầu tiên sẽ nhận một món quà nhỏ!')]),
    sit('ms07', 'Video/trình chiếu không chạy',
        'Đến phần chiếu video giới thiệu nhưng màn hình đen; kỹ thuật đang xử lý.',
        '1. Thông báo ngắn, giữ giọng nhẹ nhàng.\n2. Ra hiệu cho kỹ thuật, hỏi thời gian dự kiến.\n3. Tóm tắt nội dung video hoặc chuyển sang phần kế tiếp.\n4. Quay lại video khi đã sẵn sàng.',
        "It looks like our video is taking a little break. — Có vẻ video đang \"nghỉ giải lao\" một chút.\nWhile our technical team works on it, let me tell you what you're about to see. — Trong lúc kỹ thuật xử lý, để tôi kể quý vị nghe sắp xem gì.\nWe'll come back to the video in a moment. — Chúng ta sẽ quay lại video sau ít phút.",
        '- Quay lưng nhìn màn hình chờ\n- Gọi tên trách bộ phận kỹ thuật\n- Im lặng quá 10 giây',
        [("While our technical team works on it, …", 'Trong lúc đội kỹ thuật xử lý, …'), ("We'll come back to the video in a moment.", 'Chúng ta sẽ quay lại video sau ít phút.')]),
    sit('ms08', 'Khách say giành micro',
        'Ở tiệc cưới/gala, một vị khách đã say lên sân khấu giành micro và nói to.',
        '1. Bình tĩnh, mỉm cười, không đối đầu.\n2. Cảm ơn sự nhiệt tình, chủ động xin lại micro.\n3. Ra hiệu cho người nhà/bảo vệ hỗ trợ nhẹ nhàng.\n4. Chuyển ngay sang tiết mục kế tiếp để lấy lại nhịp.',
        "Thank you so much for your enthusiasm! Let's give him a round of applause. — Cảm ơn anh vì sự nhiệt tình! Xin một tràng pháo tay.\nMay I have the microphone back? We have a special performance coming up. — Cho tôi xin lại micro nhé, sắp có tiết mục đặc biệt.\nAnd now, let's welcome… — Và bây giờ, xin mời…",
        '- Tranh cãi, giằng co micro\n- Chế giễu người say\n- Để tình huống kéo dài',
        [("Thank you so much for your enthusiasm!", 'Cảm ơn anh vì sự nhiệt tình!'), ("May I have the microphone back?", 'Cho tôi xin lại micro nhé?')]),
    sit('ms09', 'Mưa lớn ở sự kiện ngoài trời',
        'Sự kiện ngoài trời, trời đột ngột mưa to; khán giả bắt đầu tản ra.',
        '1. Ưu tiên an toàn: chỉ rõ chỗ trú, lối đi.\n2. Thông báo phương án (tạm dừng bao lâu / chuyển vào trong).\n3. Giữ không khí: đùa nhẹ về thời tiết.\n4. Cập nhật thông tin thường xuyên.',
        "For your safety, please move to the covered area on your left. — Vì an toàn, xin mời quý vị di chuyển vào khu có mái che bên trái.\nWe'll pause for about 15 minutes and continue as soon as the rain stops. — Chúng ta tạm dừng khoảng 15 phút và tiếp tục khi tạnh mưa.\nThey say rain brings good luck! — Người ta nói mưa mang lại may mắn đấy!",
        '- Cứ tiếp tục khi không an toàn\n- Thông báo mơ hồ\n- Bỏ mặc khán giả',
        [("For your safety, please move to the covered area.", 'Vì an toàn, xin mời quý vị vào khu có mái che.'), ("We'll continue as soon as the rain stops.", 'Chúng ta sẽ tiếp tục ngay khi tạnh mưa.')]),
    sit('ms10', 'Trao giải nhầm người',
        'MC đọc nhầm tên người nhận giải; người bị nhầm đã bước lên sân khấu.',
        '1. Dừng lại, xác nhận với ban tổ chức.\n2. Xin lỗi chân thành, công khai, ngắn gọn.\n3. Tôn trọng người bị nhầm: cảm ơn, mời một tràng pháo tay.\n4. Công bố đúng người và tiếp tục trang trọng.',
        "Ladies and gentlemen, I sincerely apologise—there has been a mistake. — Thưa quý vị, tôi thành thật xin lỗi, đã có sự nhầm lẫn.\nThe correct winner is [tên]. — Người thắng giải chính xác là…\nPlease give a big round of applause to both of them for their grace. — Xin một tràng pháo tay cho cả hai vì sự lịch thiệp.",
        '- Che giấu sai sót\n- Đổ lỗi cho người khác trên sân khấu\n- Để người bị nhầm đứng một mình khó xử',
        [("I sincerely apologise—there has been a mistake.", 'Tôi thành thật xin lỗi, đã có sự nhầm lẫn.'), ("The correct winner is…", 'Người thắng giải chính xác là…')]),
])

# ---------------------------------------------------------------- cards (m:'tour' / m:'mc')
# c = situation code in the 16-topic taxonomy (12xx = Tour guide Hà Nội).
TOUR_CARDS = [
    ("I'll be your guide for the next hour.", 'Tôi sẽ là hướng dẫn viên của quý khách trong một giờ tới.', 1201, "Hi everyone, I'm Lan, and I'll be your guide for the next hour."),
    ("Before we start, a little question: …", 'Trước khi bắt đầu, một câu hỏi nhỏ: …', 1201, "Before we start, a little question: how old do you think this temple is?"),
    ("It dates back to 1070.", 'Nó có từ năm 1070.', 1202, "The Temple of Literature dates back to 1070."),
    ("It's often called Vietnam's first university.", 'Nơi này thường được gọi là trường đại học đầu tiên của Việt Nam.', 1202, "Quốc Tử Giám is often called Vietnam's first university."),
    ("To put that in perspective, …", 'Để dễ hình dung thì…', 1202, "To put that in perspective, Harvard was founded in 1636."),
    ("According to legend, …", 'Theo truyền thuyết thì…', 1202, "According to legend, a golden turtle took back the king's sword."),
    ("Many street names start with 'Hàng', which means 'goods'.", 'Nhiều tên phố bắt đầu bằng "Hàng", nghĩa là hàng hoá.', 1202, "Hàng Bạc was the silver street—many street names start with 'Hàng'."),
    ("Think of it as tiramisu you can drink.", 'Hãy hình dung nó như tiramisu dạng uống.', 1203, "Egg coffee? Think of it as tiramisu you can drink."),
    ("Does anyone have allergies or dietary restrictions?", 'Có ai bị dị ứng hay kiêng ăn gì không ạ?', 1203, "Before we order, does anyone have allergies or dietary restrictions?"),
    ("Many cultures have something similar.", 'Nhiều nền văn hoá có phong tục tương tự.', 1203, "Many cultures have something similar—in China it's called 嫁妆."),
    ("Please keep your bags in front of you.", 'Vui lòng đeo túi phía trước.', 1204, "The market is crowded, so please keep your bags in front of you."),
    ("Walk slowly and steadily—don't run.", 'Đi chậm và đều—đừng chạy.', 1204, "When you cross the street, walk slowly and steadily—don't run."),
    ("You have 15 minutes to explore on your own.", 'Quý khách có 15 phút tự do tham quan.', 1204, "You have 15 minutes to explore on your own—see you at the gate."),
    ("Please don't touch the steles—they're protected heritage.", 'Xin đừng chạm vào bia—đây là di sản được bảo vệ.', 1204, "Please don't touch the steles—they're protected heritage."),
    ("Our next stop is …", 'Điểm dừng tiếp theo của chúng ta là…', 1203, "Our next stop is Đồng Xuân Market, just five minutes away."),
]
MC_CARDS = [
    ("Ladies and gentlemen, welcome to …", 'Thưa quý vị, chào mừng quý vị đến với…', 101, "Ladies and gentlemen, welcome to our annual conference."),
    ("It's my pleasure to be your MC today.", 'Tôi rất vinh hạnh được làm MC hôm nay.', 101, "My name is Minh, and it's my pleasure to be your MC today."),
    ("May I kindly ask you to switch your phones to silent mode?", 'Xin quý vị vui lòng để điện thoại ở chế độ im lặng.', 1001, "Before we begin, may I kindly ask you to switch your phones to silent mode?"),
    ("We are honoured to have with us …", 'Chúng tôi vinh dự được đón tiếp…', 101, "We are honoured to have with us the Director of the Hanoi Tourism Department."),
    ("Please join me in giving them a warm welcome.", 'Xin quý vị cùng tôi chào đón nồng nhiệt.', 1102, "Please join me in giving our speakers a warm welcome."),
    ("Moving on to …", 'Chuyển sang phần tiếp theo…', 102, "Moving on to our next session: the panel discussion."),
    ("The floor is yours.", 'Xin mời anh/chị bắt đầu.', 102, "Thank you for joining us, Dr. Hoa. The floor is yours."),
    ("Give it up for …!", 'Xin một tràng pháo tay cho…!', 1102, "Give it up for the Marketing team!"),
    ("Let's give them a big round of applause.", 'Xin một tràng pháo tay thật lớn.', 1102, "What a performance! Let's give them a big round of applause."),
    ("Please bear with us for a moment.", 'Xin quý vị chờ trong giây lát.', 105, "We're fixing the sound—please bear with us for a moment."),
    ("I'm afraid we're running a little short on time.", 'E là chúng ta sắp hết thời gian.', 105, "Thank you, Dr. Nam. I'm afraid we're running a little short on time."),
    ("In the meantime, …", 'Trong lúc chờ đợi thì…', 102, "In the meantime, please help yourselves to some tea and coffee."),
    ("And we're back! As I was saying…", 'Và chúng ta đã trở lại! Như tôi vừa nói…', 105, "And we're back! As I was saying, this year was our best yet."),
    ("My apologies—that's Mr. …", 'Tôi xin lỗi, đó là ông…', 403, "My apologies—that's Mr. Tran, our Head of Sales."),
    ("Thank you for your patience.", 'Cảm ơn quý vị đã kiên nhẫn.', 403, "The slides are working again—thank you for your patience."),
    ("Let me make it easier: raise your hand if …", 'Câu dễ hơn nhé: ai… thì giơ tay!', 1102, "Let me make it easier: raise your hand if you came by motorbike!"),
    ("That brings us to the end of …", 'Đến đây là kết thúc…', 104, "That brings us to the end of today's conference."),
    ("On behalf of the organisers, …", 'Thay mặt ban tổ chức, …', 104, "On behalf of the organisers, thank you all for coming."),
    ("Please rise and welcome the newlyweds.", 'Xin mời quý vị đứng dậy chào đón đôi vợ chồng mới.', 402, "Ladies and gentlemen, please rise and welcome the newlyweds!"),
    ("Let's raise our glasses to …", 'Xin mời nâng ly chúc mừng…', 402, "Let's raise our glasses to the happy couple!"),
    ("We wish them a lifetime of love and happiness.", 'Chúc hai bạn trăm năm hạnh phúc.', 402, "We wish Linh and Duc a lifetime of love and happiness."),
    ("For your safety, please move to the covered area.", 'Vì an toàn, xin mời quý vị vào khu có mái che.', 904, "It's starting to rain—for your safety, please move to the covered area."),
    ("I sincerely apologise—there has been a mistake.", 'Tôi thành thật xin lỗi, đã có sự nhầm lẫn.', 403, "I sincerely apologise—there has been a mistake. The correct winner is Ms. Thu."),
    ("Get home safely!", 'Mọi người về nhà an toàn nhé!', 104, "That's all for tonight—get home safely!"),
]

SIT_TOPIC = {}


def clean(s):
    s = unicodedata.normalize('NFC', s).lower()
    s = re.sub(r'\[.*?\]', ' ', s)
    s = re.sub(r"[^\w\s']", ' ', s)
    return re.sub(r'\s+', ' ', s).strip()


def main():
    tax = json.load(open(os.path.join(ROOT, 'build/taxonomy.json')))
    sits = {int(s['c']): int(s['t']) for s in tax['sits']}
    if not sits:  # fall back to data.js SITS
        txt = open(os.path.join(ROOT, 'app/js/data.js')).read()
        for code, t in re.findall(r'\[(\d{3,4}), (\d{1,2}), "', txt):
            sits[int(code)] = int(t)
    existing = {clean(c['x']) for c in json.load(open(os.path.join(ROOT, 'build/cards.json')))}
    cards, n = [], 0
    for mod, rows, src in (('tour', TOUR_CARDS, 'Tour guide (mẫu)'), ('mc', MC_CARDS, 'MC (mẫu)')):
        for x, v, c, e1 in rows:
            if clean(x) in existing:
                continue
            n += 1
            existing.add(clean(x))
            cards.append({'id': 'p%04d' % n, 'm': mod, 'l': 'EN', 'x': x, 'v': v, 'e1': e1, 's': src,
                          't': sits[c], 'c': c, 'cf': 'Tay', 'st': 0, 'ca': TODAY})
    json.dump(TALKS, open(os.path.join(ROOT, 'build/talks.json'), 'w'), ensure_ascii=False, indent=1)
    json.dump(cards, open(os.path.join(ROOT, 'build/procards.json'), 'w'), ensure_ascii=False, indent=1)
    kinds = {}
    for t in TALKS.values():
        kinds[t['kind']] = kinds.get(t['kind'], 0) + 1
    print('talks', kinds, 'cards', len(cards), {m: sum(1 for c in cards if c['m'] == m) for m in ('tour', 'mc')})
    for t in TALKS.values():
        for s in t['sources']:
            assert s['url'].startswith('https://'), s
        for nt in t['notes']:
            assert not nt.get('src') or nt['src'].startswith('https://'), nt


if __name__ == '__main__':
    main()
