---
name: phim-cung-dau
description: Dựng từng tập video "Phượng Khuyết Ký" (phim cung đấu 90 tập) từ lượt chơi thật của game cung đấu — sân khấu 2D của game, người kể ngôi thứ ba, lồng tiếng giọng Nam theo vai, nhạc cổ trang đổi theo cảnh, sticker màu, phụ đề karaoke, SFX tát/khóc/chén vỡ. Dùng khi người dùng nhờ làm tập mới (Tập 2, 3… 90), sửa một tập, đổi giọng/nhạc/nhịp, hoặc nói "làm tiếp phim cung đấu".
---

# Phim cung đấu "Phượng Khuyết Ký" — quy trình cho cả 90 tập

Dự án mẫu đã giao: `projects/phuong-khuyet-ky-tap-1/` (Tập 1, lượt 1–27, ~5 phút).
Mọi công cụ nằm trong `projects/phuong-khuyet-ky-tap-1/tools/`. **Tập mới = chép thư mục dự án Tập 1 → `projects/phuong-khuyet-ky-tap-N/`**, thay `kichban.json`, `nhac.json`, `src/daodien.ts`, giữ nguyên phần còn lại.
Phong cách chữ/âm thanh chung (sticker Baloo 2, karaoke Montserrat, chống ồm, master −14,5 LUFS) theo skill `vlog-edit-style`.

## 0. Quy tắc bắt buộc với người dùng
- **"Trước khi đưa bản final, hãy hỏi thật kỹ, tuyệt đối không cho bản final khi chưa hỏi hết và được duyệt."** Hỏi bằng AskUserQuestion (có phương án "Đề xuất" kèm lý do), hỏi xong thì làm luôn.
- Người dùng là đạo diễn cùng Claude; khán giả lướt TikTok/YouTube **không biết nhân vật** → phải có intro giới thiệu.
- Đây là phim **90 tập**, không phải một video lẻ: mỗi tập phải nối mạch, kết bằng móc sang tập sau, và nhắc "90 tập" trong intro.
- Kể như **xem phim** (người kể ngôi thứ ba), **không** kiểu xuyên không/"tôi".
- **Bí mật của GM** trong game không bao giờ lộ trong video; chỉ được gợi mơ hồ ("có kẻ mượn danh nàng", "bạn hay thù?").
  - Ví dụ Tập 1: Thái hậu + Hoàng thượng gây vô sinh bằng trà Tuyết Sơn; Dao tần mua chuộc Tiền quản sự cắt than; Hoàng hậu gài bẫy chậu than.
- Không nhân bản giọng diễn viên lồng tiếng có thật.
- Độ dài: Tập 1 ~5:00. Tập 2: 14–15 phút. **Từ Tập 3: ~7 phút** (người dùng: "cho 7-8' thôi, làm cho khoa học, logic… đẩy mạnh nhân vật chính và phụ liên quan", rồi chọn cắt tiếp còn ~7 phút; 20/12/2026). Tập 2: (bản 9:25 bị chê "xem chả hiểu gì" → người dùng đòi "cho hẳn lên 14 15 phút", 20/12/2026), cắt ít, mỗi lượt đủ keytext, vai phụ nào cũng có ít nhất một câu tự nói để khán giả hiểu tính cách. YouTube Shorts tối đa 3 phút → trên YouTube đăng video thường.
- Người dùng có thể tự đặt nội dung hook (Tập 2: "Quý phi dám thăng vị, giáng cả chủ vị — hoang đường — Lục Tiểu Vân lâm nguy") và bảo "xuất final luôn" → coi là duyệt; điểm chưa trả lời làm theo đề xuất trong storyboard và nói rõ khi giao.
- Nói "đã tạo/cập nhật artifact", không nói "published".

## 0b. Chế độ đồng đạo diễn (từ 20/12/2026, làm lại phim từ Tập 1) — ƯU TIÊN HƠN mục 1
Người dùng ra lệnh: "làm lại từ đầu… tôi với bạn là đạo diễn cùng nhau… bạn là người viết thoại… tôi không đóng vai Vương Quý phi nữa". Từ đây:
- **Nguồn truyện không còn là lượt game** mà là **Phòng biên kịch** (artifact slug `4cf4378d-38ec-4365-ab8d-2855894177f8`, repo cục bộ `/home/user/phuong-khuyet-ky`, nhánh `nang-cap-90-tap`, không có remote → chỉ commit cục bộ).
- **BẮT BUỘC trước mỗi bước (storyboard, lồng, final): đọc lại `tap/NN` trong db.** Xem `gopY` của tập và của từng cảnh (`canh[i].gopY`), cùng `trangThai`. Có góp ý chưa xử lý → viết lại thoại theo góp ý, gửi duyệt, **không dựng tiếp**. Bài học 20/12/2026: Tập 2 đã render final trong khi người dùng để lại 6 góp ý trong Phòng biên kịch và bấm nhầm "duyệt" → bản final bỏ đi. Bấm duyệt trong app (hoặc chọn "Duyệt" trong câu hỏi) mà còn góp ý chưa xử lý thì coi như CHƯA duyệt, hỏi lại.
  - db: `bk/xuongsong` (xương sống 90 tập), `bk/hoso` (`nv` hồ sơ nhân vật + `biMat` bảng bí mật), `cum/01..18` (cụm 5 tập), `tap/NN` (dàn ý từng tập: `mo{hook,truoc,gioiThieu,giay,thoai}`, `canh[{noi,gio,giay,vai,chuyen,ketQua,thoai,gopY}]`, `mocKet`, `trangThai`, `gopY`).
  - **db là nguồn sự thật** (người dùng sửa và góp ý trực tiếp trong trang). `bien-kich/noi_dung.py` chỉ là bản sinh ban đầu, đừng chạy lại đè lên db. Ghi bằng `db_write` có `ifVersion` sau khi `db_get`.
  - Tải tệp lên artifact: chép vào `/home/user/vlog-edit-style/.pk_up/` (đã loại khỏi git qua `.git/info/exclude`) rồi `publish_files` — tệp ngoài thư mục làm việc bị từ chối.
- **Claude viết toàn bộ truyện và thoại, cả lời Vương Quý phi.** Vương Quý phi = "Quý phi quyền khuynh", không phải phản diện.
- Bí mật mở hết cho người dùng (xem `bk/hoso.biMat`); trong video chỉ gợi. Riêng việc **Dao tần đứng sau vụ than + bát yến độc là cố ý cho khán giả biết từ T1** (dramatic irony).
- 90 tập, **cụm 5 tập**. Mỗi tập ~7 phút = mở ~2' (hook, tên tập, "Tập trước", giới thiệu nhân vật) + truyện ~5'. Tập 1 chốt 7:20.
- Vòng làm một tập:
  1. Duyệt dàn ý cụm (trang `cum/NN`) → 2. Claude viết thoại tập, đưa vào `tap/NN.thoai` (trang hiện thoại theo cảnh) → 3. Đọc **góp ý** người dùng ghi trong trang (`gopY` của tập/cảnh) và làm theo → 4. Storyboard artifact (ảnh từng shot + giọng mẫu + nhạc + điểm duyệt) → 5. AskUserQuestion chốt → 6. Final.
- Dự án video mẫu của chế độ này: `projects/phuong-khuyet-ky-moi-tap-01/` (Tập 1 "Chậu than").
  - `tap01.py` viết cảnh **gốc** (không từ lượt game): `SAN` = bối cảnh (nhãn nơi, `NEN(...)`, đồ vật, vai mặc định); `P(vt,tt,bc,h,cam,an)` = một trạng thái vai; mỗi câu kèm `doi` → sinh `kichban.json` + `src/canh.json` (đối tượng nguồn giả lập tương thích `daodien.ts`/`SanKhau.ts`). Khúc: `hook`, `truoc` (T1 = "Bối cảnh" trên bản đồ, không hồi tưởng sepia), `tuade`, `gioithieu`, các cảnh truyện, `ket`. Chia **chương** ("Chương một…") bằng câu `kephim` của người kể.
  - Công cụ storyboard: `tools/loi_uoc.py` (ước lượng `src/loi.json` trước khi lồng), `tools/moc2.py`, `node stills.mjs`, `tools/lam_sb.py` + `tools/sb.html`. `lam_bk.py` đẩy thoại + thời lượng thật ngược vào `tap/NN`.
  - Tập N: chép thư mục này → `projects/phuong-khuyet-ky-moi-tap-NN/`, viết `tapNN.py` mới, sửa `TAP/TEN_TAP` + thẻ kết trong `src/Tap2.tsx` (composition vẫn tên `Tap2`).
- Lồng tiếng: **chỉ lồng câu mẫu thì phải đặt `CHI_DUNG=1`**, nếu không `long_tieng.py` lồng cả tập (~1–1,5 phút/câu). `loi.json` chỉ ghi khi xong toàn bộ.
- Vai mới thêm trong `giong.py`: `manhi` (Mỹ Duyên +3,5), `bichha` (Thục Đoan +2,5), `thuylieu` (Mỹ Duyên +4,5).

## 1. Lấy dữ liệu tập từ game (chế độ cũ, Tập 1–3 bản game)
- Game: artifact "Phượng Khuyết Ký" (repo `phuong-khuyet-ky`), dữ liệu lượt ở collection `luot` (`db_list`).
- Trường cần dùng: `san` (`buoc` = nhịp diễn ai/dien/thoai/doi, `vai` = vị trí), `songHanh` (cảnh song hành), `tenCanh`, `gio`, `nen`, `bienNien`.
- Mỗi tập = một khoảng lượt (Tập 1 = lượt 1–27). Hỏi người dùng tập này đến lượt nào.
- Vị trí/tư thế/biểu cảm trong video **chép đúng như app**: SLOT chu-toa, canh-toa, giua-1..5, truoc-*, ngoai-*; tư thế TT; biểu cảm bc.
- **Game đã nâng cấp 90 tập (19/12/2026), áp dụng từ lượt 43; lượt 1–42 giữ nguyên:**
  - Lịch: Tập 1 = 8/10, Tập 2 = 9/10 năm Cảnh Hòa thứ 5; lượt mới có `lich` {nam, thang, ngay}; `ngay` = số tập. Giữa hai tập có thể tua nhiều ngày.
  - Lượt `moTap: true` là lượt mở tập: `tomTatNgay` = đoạn "Trong những ngày qua…" (công khai) → dùng cho intro "Tập trước…".
  - `nguoiChoi.boQua: true` = người chơi bấm "Tôi không cần diễn": nhịp đầu là lời kể "Mọi chuyện cứ thế trôi đi." → bỏ khi dựng; cảnh chính có thể không có Quý phi.
  - `doi` có thêm `cam` (đồ cầm tay: khăn, quạt, thư, bút, dao, kiếm, thuốc, bát, chén rượu, lá, cành, hoa, gương, chuỗi hạt, chim, mèo…; `bo` = buông). 82 tư thế (khoc-lon, gao-khoc, an-va, ngoi-bet, quy-om, om, vuot-ve, om-meo, xe-thu, dot-thu, uong-thuoc, ke-dao, ban-cung…), 19 biểu cảm (thêm buon, vui, thuong, nghi, dau, xauho, tuyetvong, dien, met, hiem, say).
  - `san.vat` có đồ vật và con vật (mèo, chó, thỏ, chim, quạ, bướm, hạc, cá, ngựa, rắn, khay ban chết, quan tài, linh vị, cờ trận…). Bối cảnh mới `quandoanh` (biên ải), `pho` (phố kinh thành); nhân vật ngoài cung: Quốc sư, Vương Đại tướng quân, Vương phu nhân, Đổng Ngạc Thượng thư, Lang trung Nữu Hỗ Lộc, Nạp Lan thị vệ, Triệu sứ thần, Đồ Lỗ Khả hãn.
  - `ghiSo` của lượt = sổ sách công khai (thăng giáng, phạt, thưởng, chỉ dụ) → hợp làm sticker. SFX gợi ý: tiếng mèo, chim, ngựa hí, trống trận theo `vat`.
  - Dựng Tập 2 trở đi: chép `app/the-gioi.js`, `app/dong-co.js` mới vào `src/engine/` của dự án tập đó và lấy lại `defs` từ thẻ `<svg class="defs">` của `app/index.html`. Không sửa engine của Tập 1.
  - **Tuyệt đối không dùng trong video:** `ban/giaidoan` (kế hoạch ngầm 90 tập), `G.mat` (sổ mưu, vụ án, sủng ẩn, lịch ngầm, điều chỉnh kế hoạch), dòng `M`, `KH`, `MUU`, `AN`, `SU`.

## 2. Kịch bản (`kichban.json`)
- Cấu trúc đã duyệt:
  1. **Hook** 5–12 s: tua nhanh khoảnh khắc mạnh nhất, kèm câu hỏi treo. Mẫu Tập 2: lời Quý phi (rút từ lời người chơi) → người kể bình ("Hoang đường!") → người kể báo nữ chính lâm nguy, máy quay + vòng sáng vào đúng người được nhắc (`nhin`).
  0. **BÀI HỌC LỚN (góp ý Tập 2 bản 9:25, 20/12/2026): "zoom tùm lum… cảnh một phim chưa xong đã đến cảnh khác, một cảnh cho xong một cảnh đi rồi hẵng sang cảnh khác".** Từ nay:
     - **Kể theo CHƯƠNG** (Tập 2: 4 chương theo buổi — sáng Khôn Ninh / trưa Từ Ninh–Dưỡng Tâm / giờ Dậu Từ Ninh / đêm Vĩnh Thọ). Mỗi chương mở bằng thẻ chương lớn (chiêng) + người kể "Chương một. …". Cảnh chính kể TRỌN rồi mới sang cảnh khác; các cảnh "trong lúc đó" **gom ở cuối chương**, mỗi nơi một cảnh trọn (không xen vào giữa cảnh chính). Mỗi cảnh mở bằng một câu người kể dẫn: ở đâu, ai, chuyện gì.
     - **Giới thiệu theo phe ~1,5–2 phút** sau tên tập (Vĩnh Thọ, Khôn Ninh, Dực Khôn, Trữ Tú, Diên Hy, Chung Túy·Cảnh Dương, Từ Ninh·Dưỡng Tâm): người kể nói tên + quan hệ + chuyện tập trước, máy đẩy chậm vào từng người (`z` 1.22, `nhin`), thẻ tên lâu hơn (≤4,2 s). Thẻ tên hiện lại lần đầu vào truyện. Nhãn góc "👥 GIỚI THIỆU NHÂN VẬT", rồi "TẬP N · CHƯƠNG k".
     - **Máy quay đứng yên toàn cảnh**, KHÔNG đuổi theo người nói (người nói đã sáng + có nhãn tên + chip tên ở phụ đề). Chỉ 1–2 câu cao trào mỗi cảnh có `z` (≤1,10, đẩy chậm 1,2–2,2 s) rồi giữ tới hết shot.
  1b. **Tập trước** (từ Tập 2): 4 câu người kể, hình hồi tưởng ngả nâu (sepia), rồi thẻ tên tập (vd. "MƯỢN DANH 🖋️"). Không giới thiệu lại cả dàn nhân vật; mỗi người có thẻ tên + vòng sáng ở lần đầu xuất hiện.
  2. **Intro phim**: bản đồ Tử Cấm Thành → "Triều Đại Khải · Cảnh Hòa năm thứ 5" → thẻ tên phim "PHƯỢNG KHUYẾT KÝ · 90 TẬP · TẬP N" → zoom từng nhân vật (thẻ tên + trống), nữ chính có sticker "⭐ NỮ CHÍNH".
     - Tập 1: giới thiệu cả 14 người.
     - Tập sau: đề xuất intro ngắn (tên phim + "Tập trước…" + chỉ giới thiệu nhân vật mới hoặc nhân vật chính của tập), **hỏi người dùng trước**.
  3. **Truyện**: lượt chính, cắt chi tiết không giúp mạch.
  4. **3–4 cảnh song hành** ngắn ("⏱️ CÙNG LÚC ĐÓ").
  5. **Kết**: móc sang tập sau ("TẬP N+1: … 👇", "COMMENT DỰ ĐOÁN 👇").
- Nhân vật chính:
  - Nữ chính: Lục Thường tại · Lục Tiểu Vân.
  - Vương Quý phi: là vai người chơi điều khiển; trình bày là **"Quý phi quyền khuynh"**, không gắn nhãn phản diện.
  - AI không bao giờ tự viết quyết định của Quý phi.
- Câu: `[vai, lời, cảm xúc]`. Chữ cần nhấn đánh dấu `*` (vd. `"Hoàng hậu *già *yếu rồi"`): to thêm 5 dB, phụ đề tô hồng, Quý phi được ngừng + kéo chữ trước cụm nhấn.
- Điểm nhấn của Quý phi = **dấu "…" trước chữ nhấn** trong lời (vd. `"chỉ là… *tiện *tỳ ngoại lai!"`) để máy tự ngừng lúc lồng; KHÔNG cắt ghép sau.
- Tránh từ máy đọc sai giọng Nam: "Câm mồm!" bị đọc thành "Cám ơn" → dùng "Ngươi câm miệng cho ta!". Câu cảm thán quá ngắn (≤2 chữ) dễ hỏng → kéo dài thành 4–5 chữ.

## 3. Giọng (đã duyệt: **giọng Nam cho mọi vai**)

### 3a. Giọng v2 bốn tầng: mặc định từ Tập 2 (duyệt 20/12/2026)
Góp ý sau Tập 1: "giọng quá yếu, lúc cao trào phải nhanh và gấp gáp hơn, SFX rõ hơn, giọng rõ hơn, lúc bình thường theo tâm trạng, nhớ là con người".
- **Nguyên nhân đo được ở Tập 1:**
  - câu quát 3,6 chữ/giây, chỉ to hơn câu thường 2,3 dB;
  - mọi câu đều chờ 0,24 s mới đáp.
- **Bốn tầng** (`cam` → tầng; bảng tầng nằm trong `tools/lam_sb.py` và `tools/do_tang.py`):

  | Tầng | cam | Số đo Tập 2 |
  |---|---|---|
  | CAO | `het`, `khocgap`, `quat`, `danh` | 4,5 chữ/giây, −12,7 LUFS |
  | GẤP | `gap`, `kegap`, `lanhgap` | 3,8 chữ/giây, −14,3 LUFS |
  | BÌNH | các cam còn lại | 3,15 chữ/giây, −16,9 LUFS |
  | TRẦM | `thi`, `sau`, `buon`, `so`, `khoc`, `doa` | 3,05 chữ/giây, −17 LUFS |

- **Preset (trong `tapNN.py`):**
  - `het`: tempo 1,25, pitch +2, lufs −12,5, `gat` + `hot`.
  - `gap`: tempo 1,2. `kegap`: tempo 1,12. `lanhgap` (Quý phi): tempo 1,08, `hot`.
  - Mọi cam: `vang` ×0,7.
  - `hot` thêm EQ 1,8 kHz, nén 4,5:1 và `asoftclip` (trong `long_tieng.py`), cho giọng gắt có lực.
- **Nhịp (`rut_nhip.py`):**
  - Mục tiêu tốc độ: het 4,5, gap 4,2, kegap 4,0, lanhgap 3,7; Quý phi: het 3,9, lanhgap 3,55.
  - Câu GẤP: trần ×1,35 (Quý phi ×1,3), nén lặng trong câu còn 0,28 s.
- **Chen lời:** câu GẤP nối câu trước của cùng cảnh với `nghi −0,18`, tức chờ 0,06 s. Sau cú tát thì `nghi 0,55`.
- **Vương Quý phi:** chậm hơn Triệu Quý phi một bậc. Người hét là kẻ yếu thế, Quý phi thắng bằng sự lạnh (người dùng đã duyệt).
- **Chữ rõ:** CHUOI dùng EQ +3,5 dB ở 3,2 kHz, −4 dB ở 250 Hz.
- **Lồng lại khi Whisper nghe dưới 0,7:** dùng `SO_BAN=8 NGUONG=0.02`. Hook là cảnh tua trước thì **dùng lại đúng bản lồng của câu trong truyện** (hai câu cùng chữ).
- **Storyboard luôn có mục "Giọng mới: nghe trước tiên":**
  - Video xem thử `tools/xem2.sh public/a_mau_f`: hook + một cảnh cao trào đã lồng, câu chưa lồng thì im.
  - Hai đoạn so sánh tập trước / tập này.
  - Thẻ bốn tầng kèm số đo (`python3 tools/do_tang.py <dir>`).
- **SFX v2:**
  - `sfx_tat_manh` 1,0 + `sfx_impact` 0,55.
  - `sfx_tram`: trâm bạc rơi.
  - Tiếng nền theo shot (`amb` trong shot: `amb_gio` gió tuyết, `amb_lua` lửa than, CC0 FSD50K), mức 0,55 − 0,25 × nhường lời.
  - Pop sticker 0,42.
  - Không dùng tiếng ho: kho CC0 không có bản sạch; người dùng chọn bỏ.
- Bộ `bo_giong.nam` (VieNeu-TTS preset), cao độ tính bằng semitone:

  | Vai | Giọng | Cao độ |
  |---|---|---|
  | Người kể (dan) | Thái Sơn | |
  | Vương Quý phi (vqp) | Thùy Dung | (tempo ×0,84, nhiệt 0,85, gian +0,5) |
  | Triệu Quý phi (tqp) | Kim Thanh | |
  | Hoàng hậu (hh) | Thục Đoan | −1 |
  | Lan phi (lan) | Mỹ Duyên | −1,5 |
  | Dao tần (dao) | Kim Thanh | +2 |
  | Lục Tiểu Vân (van) | Mỹ Duyên | |
  | Thẩm Lệ (thamle) | Thục Đoan | +1,5 |
  | Phùng (phung) | Đức Trí | +4 |
  | Giang Phúc (giangphuc) | Thái Sơn | +3 |
  | Hoàng thượng (ht) | Adam | −1 |
  | Ba Đức (badu) | Minh Triết | +3 |
  | Tiền quản sự (tienquansu) | Adam | +2 |
  | Tiểu Bảo (tieubao) | Đức Trí | +6 |

- `bo_giong` nhận chỉnh riêng theo vai: `tempo` (nhân thêm), `nhiet` (thay nhiệt độ TTS), `gian` (cộng thêm độ kéo chỗ ngắt).
- Lồng: `BO=nam SO_BAN=6 NGUONG=0.02 python3 tools/long_tieng.py kichban.json out/a_tho [S7_0,S4_0]` (ASR mặc định Whisper **medium**, chấm rõ chữ bỏ dấu thanh; NGUONG nhỏ = ưu tiên bản rõ chữ hơn bản "diễn").
  - Mỗi câu đọc K lần, chọn bản rõ chữ nhất, rồi bản lên xuống giọng nhiều nhất.
  - Whisper nghe giọng Nam sai ("tr" → "ch"), nên điểm rõ ~0,8 vẫn chấp nhận; dưới 0,6 thì đọc lại hoặc đổi chữ.
- **Nuốt chữ (góp ý 19/12/2026, lần 2):** người dùng nghe ra Quý phi bị nuốt chữ. Nguyên nhân:
  - cắt câu chèn ngừng, kéo chữ, rồi kéo chậm thêm ×0,8 sau khi lồng;
  - nhiệt TTS 1,0;
  - chọn bản "diễn nhất" thay vì bản rõ nhất;
  - Whisper small chấm sai giọng Nam.

  Cách làm đúng:
  - làm chậm ngay lúc lồng (rubberband giữ formant) qua `bo_giong`;
  - nhấn bằng "…";
  - chọn bằng Whisper medium;
  - **trước khi giao luôn chạy `python3 tools/soat.py <thư mục giọng>`** (Whisper medium, so từng chữ với kịch bản). Dưới 0,8 thì lồng lại; còn lệch do giọng Nam ("tr"→"ch", "d"→"y", "s"→"x") thì chấp nhận.
- **Cân nhịp (góp ý 19/12/2026):** Quý phi từng đọc 4,3 chữ/giây, "quá nhanh, chưa có điểm nhấn", trong khi vai khác 2,6–3,2 chữ/giây, "hơi chậm".
  - Bắt buộc chạy `python3 tools/rut_nhip.py out/a_tho public/a_final kichban.json`. Script đưa từng câu về tốc độ mục tiêu.
  - Quý phi: 2,75–3,25 chữ/giây, không nén lặng, **không cắt ghép**, chỉ chỉnh tốc độ nhẹ ×0,92–1,1.
  - Vai khác: 3,1–3,6 chữ/giây, nén lặng trong câu >0,5 s còn 0,4 s.
  - Giới hạn tăng tốc ×1,25 (câu khóc ×1,15) để tiếng không méo.
  - Sau khi chạy: đo lại chữ/giây theo vai. Không vai nào được lệch hẳn nhóm.
- Cảm xúc (`cam_xuc`): `danh`/`quat` (đanh đá, quát: nhanh, cao, to, nhiệt 1,0), `doa` (dọa: trầm, chậm), `mia`, `lanh`, `sau`, `khoc`, `thi` (thì thầm), `xuong` (thái giám xướng), `ke`/`kephim` (người kể).

## 4. Nhạc — **đổi theo cảnh, không một bản chạy suốt** (góp ý 19/12/2026)
- Chất nhạc đã duyệt: **cổ trang cung đấu**.
  - Ngũ cung D-F-G-A-C.
  - Nhạc cụ: đàn tranh, nhị, sáo, trống trận, mõ, chũm chọe, cồng, pad.
  - Gay cấn → nhịp nhanh, trống dồn; nhẹ nhàng → dịu, thưa; bình thường → đều.
- `nhac.json` của từng tập ghi đoạn nhạc theo mốc thoại: `{"tu": "T:S4_0:-0.6", "kieu": "cang", "a": 0.15, "b": 0.55}` (a→b là cường độ tăng dần).
- Các kiểu:

  | Kiểu | Nhịp | Dùng cho |
  |---|---|---|
  | `gaycan` | 138 BPM | hook, sau cú tát |
  | `hungtrang` | 80 | intro phim |
  | `cang` | 104, tăng dần | đối đầu dồn tới cao trào |
  | `trangnghiem` | 66 | khẩu dụ, nghi lễ |
  | `bian` | 88 | cảnh thường, hơi bí ẩn |
  | `utoi` | 96, dồn dần | âm mưu, đe dọa |
  | `diunhe` | 72, không trống | cảnh dịu, che chở |
  | `treo` | 70 | kết lửng lơ |

- **Nhạc lai (góp ý 19/12/2026, lần 2):** đoạn yên ả "chưa xảy ra chuyện gì" người dùng thích **nhạc bản đầu** (`am_thanh.py`, đỡ dồn dập) hơn; đoạn dồn dập/cao trào thì nhạc cổ trang mới hay hơn. Trong `nhac.json` dùng `{"kieu": "cu", "tep": "public/s/nhac_cu.wav"}` cho đoạn yên ả. Nhạc cũ giữ độ to gốc; các kiểu mới có sẵn mức LUFS cuối, không chuẩn hóa lại cả bài.
  - Tập 1:
    - nhạc cũ: intro, đầu Khôn Ninh, ba cảnh song hành, lúc Quý phi mới đến Trữ Tú, Diên Hy;
    - nhạc mới: hook, căng dần tới cú tát, sau tát, khẩu dụ, Trữ Tú từ "Lui hết", kết.
- Bảng Tập 1 bản 3 (trước khi lai): hook gaycan → intro hungtrang → Khôn Ninh cang tăng dần → tát → gaycan → khẩu dụ trangnghiem → song hành bian → Trữ Tú utoi dồn dần → Diên Hy diunhe → kết treo. **Tập mới: đề xuất bảng nhạc theo cảnh và hỏi duyệt.**
- Tạo nhạc:
  ```bash
  python3 tools/nhac_cung.py nhac.json src/loi.json src/thoigian.ts public/s/nhac_moi.wav
  ```
  Sau đó chỉnh về −16 LUFS với `alimiter=limit=0.89` → `public/s/nhac.wav`.
- Kiểm tra phổ chống ồm: dưới 150 Hz ≲ 15–20%, 2–6 kHz ≥ 12%. Bản đầu bị 43% trầm, 3% sáng → phải cắt trống, thêm chũm chọe, shelf +5 dB ở 3,5 kHz, −4,5 dB ở 250 Hz.
- Độ to trong video (`Tap1.tsx` → `amNhac`): hook 0,6; intro 0,5; thân bài 0,36; dưới lời còn 0,13–0,2. Lặng một nhịp sau cú tát, hạ sau chén vỡ, mờ dần 1,5 s cuối.

## 5. Hình (Remotion, 1080×1920, 30 fps)
- `src/thoigian.ts`: dòng thời gian bám độ dài thật của giọng.
  - Mốc: `T` = đầu câu, `E` = cuối câu, `W` = lúc nói tới một chữ.
  - `NGHI` = nghỉ thêm sau câu. Mặc định giữa câu 0,3 s, giữa cảnh 0,5 s; thẻ tên phim 1,8; sau cú tát 1,7; chén vỡ 1,3.
- `src/daodien.ts`: các shot.
  - Loại shot: `loai: 'bando'` cho bản đồ; `nen.loai: 'phong'` = phòng không có phượng tọa (Nội Vụ Phủ, Ngự Thiện Phòng).
  - Nhịp diễn `nhip` bám `T/E/W`; máy `cam` zoom ≤1,2.
  - Sticker 2–4 chữ + emoji, rung máy `LAC`, chớp trắng `CHOP`.
  - Thẻ nhân vật `THE_TEN`, thẻ tên phim `TUA_DE`.
- `src/Tap1.tsx`:
  - Nhãn "PHƯỢNG KHUYẾT KÝ · TẬP N" + 📍 địa điểm · giờ.
  - Phụ đề karaoke: chip tên vai, chữ đang nói vàng, chữ nhấn hồng.
- Kiểm tra trước khi render:
  - `node stills.mjs <khung…>` → ghép contact sheet, soát sticker đè mặt, thẻ chồng nhau, người chụm.
  - `W(...)` tìm chữ theo tiền tố có dấu, sai chữ là rơi về đầu câu → thẻ hiện sớm.
- Render: `npx remotion render … --concurrency=4` (máy 4 nhân, đặt cao hơn sẽ lỗi), khoảng 30 phút cho 5 phút video.
- Tập 2 bản 3 (14–15 phút): `canh(..., khuc='gioithieu')` cho phần giới thiệu; tuỳ chọn câu `chuong: (so, ten, phu)` → thẻ chương; `daodien.ts` xuất `GIOI_THIEU`, `CHUONG`; băng "⏱️ TRONG LÚC ĐÓ" giữ 2,6 s. Tái dùng giọng cũ khi đổi thứ tự cảnh: `tools/doi_khoa.py kb_cu.json kichban.json a_tho_cu a_tho_moi` (127/207 câu dùng lại) rồi `CHI_DUNG=1` lồng phần còn lại. Lồng ~1,5–2 phút/câu với 5 bản → người kể 2 bản, thoại 4 bản; chạy nền phải đặt timeout 7200000 (mặc định 30 phút sẽ bị giết).
- **Tập 3 (`projects/phuong-khuyet-ky-tap-3/`, lượt 50–58, ~7 phút, 79 câu) — cách làm cho dễ hiểu:**
  - 3 chương, mỗi chương một chuyện trọn vẹn; cuối chương một câu người kể "Kết quả: …" chốt ai được ai mất.
  - Câu người kể giải thích nhân vật lạ ngay khi nhắc tới (vd. "Vương Chiêu Liệt là anh trai Quý phi…").
  - Băng thời gian có chữ tuỳ chọn: câu `{'cung': '⏪ TRƯỚC ĐÓ ÍT PHÚT'}` (cảnh xảy ra trước, kể lùi) hoặc `{'cung': True}` → "⏱️ TRONG LÚC ĐÓ". `canh.json` lưu `cung` dạng `{key, chu}`.
  - Giới thiệu chỉ những người có mặt trong tập (~40 s, 6 câu).
  - Storyboard: `tools/lam_sb3.py` + `tools/sb3.html` — mỗi câu một ảnh, khối "Mạch nhân quả" (`storyboard/mach.json`, vì A → nên B), dòng "Kết quả" nền xanh, nghe thử giọng vai mới.
  - Dữ liệu game có thể mâu thuẫn (cùng sự việc kể ở hai lượt, nhân vật ở hai nơi cùng lúc): chọn một bản, bản kia kể thành "trước đó" hoặc bỏ; không ghép cả hai.
  - Cắt câu: đánh số lại khoá Sx_y → sửa mốc trong `nhac.json` và `hero`; câu bị bỏ mà là câu cuối của `canh(...)` thì dòng trước phải đóng `])`.
- **Từ Tập 2 dựng bằng đạo diễn tự động** (`projects/phuong-khuyet-ky-tap-2/`): chỉ viết `kichban_nguon.py` (câu `[vai, lời, cảm, {n, b, k, tag, sfx, nghi, cung, z, nhin}]`), chạy nó ra `kichban.json` + `src/canh.json`; `src/daodien.ts` tự sinh shot, máy quay toàn cảnh (chỉ đẩy ở câu có z), thẻ tên 2 ô, sticker né thẻ/băng, SFX.
  - `nhin: 'van'` ở câu người kể: máy quay nhìn vào nhân vật đó + vòng sáng.
  - `DOI_VT` trong `kichban_nguon.py`: dịch một nhân vật sang ô khác khi bị người đứng trước che hết (Tập 2: nữ chính quỳ `giua-3` ngay sau Quý phi `truoc-giua` ở lượt 35–36 → dời `giua-4`).
  - Thêm/bớt câu làm lệch khoá `S{n}_{j}` → `python3 tools/doi_khoa.py <kichban_cũ> <kichban_mới> <giọng_cũ> <giọng_mới>` chép giọng đã lồng sang khoá mới, in danh sách câu cần lồng; nhớ sửa mốc `T:Sx_y` trong `nhac.json`.
  - Lồng riêng vài câu: `CHI_DUNG=1 … long_tieng.py kichban.json <thư_mục> S1_0,S4_2` (chỉ lồng đúng danh sách, giữ câu cũ).
  - Ước tính độ dài trước khi lồng: `tools/loi_uoc.py` (Quý phi 2,9 chữ/giây, vai khác 3,25) + `tools/moc2.py` → `out/moc.json`; storyboard: `tools/lam_sb2.py`.

## 6. Âm thanh & master
- SFX:
  - Tát (`sfx_tat_manh`) và khóc thật (`sfx_khoc1-3`): CC0, FSD50K.
  - Trống, chén vỡ, hộp gỗ, bạc: `tools/sfx_moi.py`.
  - Pop/whoosh/sparkle/chiêng/cửa/bước chân/bút: các file sẵn trong `public/s`.
- Master:
  - Tách tiếng, tăng gain về −14,5 LUFS, dùng `alimiter=limit=0.72`.
  - Ghép lại AAC 192k, `+faststart`.
  - Kiểm tra: tích hợp −14,5 ±0,5 LUFS, đỉnh ≤ −1 dB.
  - Đo từng đoạn: hook, intro, thân bài lệch nhau ≤1,5 LU.
- Video ~100 MB, vượt giới hạn GitHub → không commit file mp4. Giao bằng SendUserFile từ `out/` (đã gitignore).

## 7. Lệnh nhanh (trong thư mục tập)
```bash
BO=nam SO_BAN=5 NGUONG=0.08 python3 tools/long_tieng.py kichban.json out/a_tho
python3 tools/rut_nhip.py out/a_tho public/a_final kichban.json
python3 tools/nhac_cung.py nhac.json src/loi.json src/thoigian.ts public/s/nhac_moi.wav
tools/dung.sh            # render + master -> out/tap1.mp4
```

## 8. Hình tả thực phải có chuyển động (góp ý 30/12/2026)
- Người dùng chê trailer chỉ ảnh tĩnh + Ken Burns: "sao không có chuyển động gì". Ảnh tả thực **luôn** phải "sống":
  - chớp mắt 2,2–3,8 s/lần, **môi mấp máy theo đường bao âm lượng** khi nhân vật trong shot đang nói;
  - đầu nghiêng ±1,1°, gật nhẹ theo tiếng, ngực thở 3–4 px, người lắc nhẹ, **thị sai theo độ sâu** (nền trượt ngược người);
  - máy luôn trôi (shot cùng cỡ cảnh vẫn đẩy ×1,08), rung tay máy 1–2 px, ánh nến chập chờn, bụi vàng bay.
- Công cụ: `projects/phuong-khuyet-ky-3d/song.py` (LivePortrait ONNX chỉ đổi biểu cảm + Depth Anything v2).
  - Mỗi ảnh tính sẵn 4 mức mắt + 3 mức môi (~1 phút), rồi cộng phần chênh vào ảnh gốc để giữ độ nét.
  - Vùng mắt/miệng bỏ dần chi tiết gốc khi nhắm/há (tránh bóng con ngươi, vệt môi). Mí mắt lấy sắc độ da quanh mắt (máy dựng hay tô cam).
  - Đầu/thân/thị sai làm bằng biến dạng 2D, mặt nạ người lấy từ độ sâu. Không xoay đầu bằng LivePortrait (bản đầu đen bị gãy).
- Mỗi shot xuất một clip 1234×1920 (`public/v/sNN.mp4`), Remotion phát bằng `OffthreadVideo` trong `Sequence from=đầu clip`, vẫn đẩy máy như cũ.

## 9. Hướng chốt: phim 2.5D cắt lớp nét CG cổ trang, không dịch vụ bên thứ ba (30/12/2026)
- Người dùng bác "ảnh sống" ở mục 8 (chỉ chớp mắt, nhép môi) vì không có chuyển động toàn thân và máy quay thật. Sau khi so chi phí video AI trả phí (90 tập ≈ 3.000–12.000 USD), người dùng **chọn 0 đồng và bỏ mọi dịch vụ bên thứ ba** (fal.ai, Kling, Kaggle…). Chỉ dùng mô hình mã nguồn mở chạy trên máy.
- Nét vẽ: **vẽ lại nhân vật theo kiểu hoạt hình CG cổ trang Trung Quốc (2.5D)**, rồi làm **chuyển động cắt lớp**: đi, quỳ, cúi, khóc, ngã; máy quay lia/đẩy/bám theo có thị sai nhiều lớp; mưa, chớp, đèn lồng.
- Giấy phép: chỉ dùng mô hình cho phép thương mại. DreamShaper XL Turbo (openrail++) dùng được. **Không dùng GuoFeng4 (CC BY-NC-SA)** dù đúng nét, vì người dùng có thể kiếm tiền từ kênh.
- Bài học khi vẽ lại:
  - img2img không khóa (strength 0,55) gần như không đổi nét, lại biến áo nhà Thanh thành áo Hán vạt chéo có thắt lưng, bản đầu bay khỏi đầu → phải khóa nét viền bằng ControlNet Union (canny, 0,85), strength 0,7.
  - Prompt luôn neo trang phục Thanh: cổ đứng tròn, vạt cong bên phải, áo thẳng không thắt lưng, bản đầu gắn trên búi. Negative: hanfu, cross collar, belt, sash, floating headdress.
- Công cụ:
  - `projects/phuong-khuyet-ky-3d/catlop.py`: dựng cảnh cắt lớp từ scene.json (camera thị sai, thở/nấc vai/cúi đầu/vạt áo khi bước, mưa, chớp, grade).
  - `projects/phuong-khuyet-ky-3d/tach_nen.py`: tách nền BiRefNet-lite (MIT). Bản đầu đen trước phông sáng hay bị mất; tốt nhất vẽ nhân vật trên nền xám trơn rồi mới tách.
- Video AI chạy trên máy (FastWan 2.2 TI2V 5B, 3 bước): 3 giây 480p mất khoảng 16 phút (dùng bộ giải mã nhỏ taew2_2; bộ giải mã đầy đủ mất thêm ~1,5 giờ trên CPU). Có chuyển động thật nhưng **mặt bị đổi sau ~1 giây** → chỉ dùng cho shot không rõ mặt.
- Tài liệu phân cảnh, ảnh nhân vật, prompt gắn với cốt truyện chỉ để ở scratchpad hoặc artifact riêng, không đưa lên repo.

## 10. Lễ nghi nhà Thanh: bắt buộc trong mọi tập, không chờ nhắc (30/12/2026)
Người dùng: "lễ nghi của nhà Thanh… làm chuẩn chỉ nhé, một lần thôi đừng để nhắc nhiều". Mỗi lần viết thoại hoặc hoạt cảnh, soát đủ bảng dưới. Câu chào và lễ là **cảnh có thật trong phim** (có hình, có tiếng), không chỉ ghi trong ghi chú.
- **Nữ chào (thỉnh an, vạn phúc, 蹲安):** hai tay chồng lên nhau đặt bên hông phải, khuỵu gối nhẹ, lưng thẳng, cúi đầu, mắt nhìn xuống. Giữ 1–1,5 giây rồi mới đứng lên sau khi được cho phép.
  - Với vua: "Thần thiếp thỉnh an Hoàng thượng, Hoàng thượng vạn phúc kim an". Với Hoàng hậu, Thái hậu: "…thỉnh an Hoàng hậu nương nương".
  - Với hoàng tử: "…thỉnh an Tứ a ca, Tứ a ca cát tường". Tiểu thư chưa gả tự xưng "thần nữ".
  - Người trên đáp "Đứng lên đi" hoặc "Miễn lễ". Người dưới chưa được đáp thì vẫn giữ tư thế.
- **Nam, thái giám, thị vệ:**
  - 打千 (đả thiên): khuỵu gối phải, tay phải buông thẳng xuống, tay trái đặt lên gối trái, cúi đầu.
  - Lễ lớn trước vua (lĩnh chỉ, nhận tội, xin tha): phủi hai tay áo móng ngựa (trái rồi phải), quỳ hai gối, đặt hai bàn tay xuống nền, dập đầu.
  - Hoàng tử vội vàng, hỗn hào thì bỏ bước phủi tay áo. Đây là chi tiết dùng để tả tính cách, không phải lỗi.
- **Xưng hô:**
  - Vua tự xưng "trẫm". Phi tần: "thần thiếp". Thái giám, cung nữ, nô bộc người Mãn: "nô tài". Cung nữ người Hán: "nô tỳ".
  - Hoàng tử với vua: "nhi thần", gọi vua là **"Hoàng a mã"** (không dùng "Phụ hoàng").
  - Hoàng tử gọi mẹ ruột là **"Ngạch nương"** (không dùng "Mẫu phi"), gọi Hoàng hậu là **"Hoàng ngạch nương"** (không dùng "Mẫu hậu"), kể cả khi Hoàng hậu là mẹ ruột.
  - Người hầu gọi phi tần là "nương nương" hoặc "chủ tử". Hoàng tử được gọi là "a ca" (Tứ a ca, Đại a ca). Con gái nhà quan được gọi là "tiểu thư".
  - Các phi gọi nhau "tỷ tỷ"/"muội muội" khi riêng tư. Trước mặt vua thì gọi đúng tước vị.
  - Lĩnh chỉ: "Nô tài tuân chỉ". Lui: "Thần thiếp cáo lui" hoặc "Nhi thần cáo lui".
  - Thái giám báo người đến: "Hoàng hậu nương nương giá đáo". Hoàng tử về phủ: "Tứ a ca hồi phủ".
- **Cử chỉ:**
  - Người hầu không nhìn thẳng mặt vua hay chủ tử. Đứng cúi đầu, tay buông hoặc chắp thấp trước bụng.
  - Lui ra khỏi chỗ vua: lùi 2–3 bước rồi mới quay lưng.
  - Dâng trà: hai tay nâng cả đĩa lót, hơi cúi người. Ra lệnh hay đuổi người thì người trên chỉ khoát tay.
- **Trang phục theo thân phận:**
  - Thiếu nữ Mãn chưa gả: tóc tết một bím sau lưng, cài hoa hoặc ngọc nhỏ. Đã gả hoặc đã vào cung: lưỡng bả đầu.
  - Thất thế, nhận tội: tháo trâm (thoát trâm thỉnh tội), mặt mộc.
  - Quốc tang: bỏ đỏ, bỏ hoa.
- Soát lại sau khi viết: tìm trong kịch bản các chữ "Phụ hoàng", "Mẫu hậu", "Mẫu phi", "hoàng tử" (trong lời thoại) và "ta" khi người dưới nói với vua. Gặp chữ nào phải sửa theo bảng trên.

## 11. Trước mỗi tập: đọc Sổ tay đạo diễn và các chỉnh sửa trong storyboard (30/12/2026)
- **Sổ tay đạo diễn** là artifact riêng (slug `6675c246-8987-41cf-8603-5aebf8bcf816`). Trước khi viết hoặc dựng, đọc lại bằng `read_artifact` và áp dụng hết.
  - Bối cảnh theo cụm: mã cảnh, không khí ánh sáng, góc máy chủ đạo.
  - Bảng màu theo giai đoạn: mỗi khung hình chỉ một màu chủ, một màu phụ và một điểm sáng.
  - Bộ diễn xuất từng nhân vật: biểu cảm, động tác riêng, nhịp, máy, **điều cấm**.
  - Trang điểm theo 3 trục địa vị, tính cách, thời thế. Không kẻ mắt đen kéo dài. Son chỉ tô lòng môi.
- **Storyboard của tập** là artifact có db. Trước khi dựng, đọc hết bằng `db_list`:
  - `sua/<shot>`: thoại, hoạt cảnh, chữ, âm thanh, số giây người dùng sửa. Chép **nguyên văn** chữ trên màn hình người dùng gõ.
  - `canh/<cảnh>`, `quyet/<điểm duyệt>`, `giong/<vai>`: ghi chú giọng như "ồm quá" hay "nhanh lên" phải sửa ngay trong lần lồng.
  - `chung/ghi`: ghi chú chung như độ dài hoặc cảnh cần thêm.
  - Người dùng sửa chữ trên màn hình mà lời kể còn dùng chữ cũ (ví dụ đổi tên triều đại) thì sửa luôn lời kể cho khớp, và báo lại khi giao.
- Độ dài chốt từ Tập 1 bản 2D: **phần chính ~5 phút + mở đầu 1:20–2:00** (hook, tên phim, thế cục hoặc "tập trước", thẻ nhân vật).
- Ghi chú giọng kiểu "ồm quá": nâng cao độ về gần 0 (chẳng hạn −3 thành −1), cắt 200–300 Hz mạnh hơn, high-pass 120 Hz. Ghi chú "nhanh lên": tăng tempo khi lồng ×1,08–1,12 và nâng mục tiêu rút nhịp của vai đó thêm 0,3 chữ/giây.

## 12. Dựng bản 2D (engine `projects/phuong-khuyet-ky-2d/engine/`), rút kinh nghiệm Tập 1 bản 2D (30/12/2026)
- **Vẽ theo đoạn 10 giây, không chạy một tiến trình node suốt cả phim.**
  - resvg-js giữ bộ nhớ ngoài V8: một tiến trình chạy 100 giây phim phình lên ~9 GB và bị hệ thống giết.
  - Mỗi đoạn làm 3 bước liền: vẽ khung → ghép khung dọc thành `doan/d_XXX.mp4` → xóa PNG. Mỗi PNG 1080×1242 nặng ~0,5 MB, nên không giữ cả phim.
  - Chạy 3 tiến trình song song (máy 4 nhân), mỗi đoạn ~95 giây.
  - Cuối cùng nối bằng `ffmpeg -f concat -c copy` rồi ghép tiếng.
- **Sticker chữ màu đặt ở dải trên** (tâm y≈232 trên khung 1920, ngay trên mép sân khấu).
  - Khi sticker hiện thì ẩn chip "PHƯỢNG KHUYẾT KÝ · TẬP N".
  - Emoji đơn đặt ở góc phải trên. **Không đặt sticker giữa sân khấu**, vì cận mặt sẽ bị che.
- **Không cận cực sát** (zoom > 3) và không dùng dải đen che nửa mặt khi nhân vật đang nói. Cận mặt dùng zoom 2,5–2,9 + viền tối mềm.
- **Giọng nam trầm bị ồm** dù đã qua chuỗi chống ồm: đo phổ từng vai trước khi trộn. Dưới 150 Hz > 25% hoặc 150–300 Hz > 45% thì thêm lọc riêng vai lúc trộn:
  - cắt trầm 130–150 Hz;
  - −3 đến −5 dB ở 230 Hz;
  - +3 đến +5 dB từ 3,2 kHz;
  - giữ nguyên độ to câu.
- Whisper luôn nghe sai "Tứ a ca" ("Đứng A ca", "Haka"), nên điểm rõ ~0,75 ở câu có cụm này là chấp nhận được.
  - Câu cảm thán ≤ 4 chữ (vd. "Lui ra.", "Thần thiếp bị oan!") hay hỏng: viết dài thêm 2–3 chữ ("Được rồi, Hoàng hậu lui ra đi.").
- Tiếng nền tự tổng hợp (gió, chim, nước, vó ngựa, tù và, lửa, chuông chùa, mõ, kiếm, cửa sầm, rót trà) đặt theo mốc shot/câu trong `tl.json`.
  - Tiếng nền vòng −18 đến −24 dB; tiếng động nhấn −6 đến −12 dB.
