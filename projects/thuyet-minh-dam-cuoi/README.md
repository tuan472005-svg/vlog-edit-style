# Dạy xây bài thuyết minh: Chọn, So sánh, Chốt (tập đám cưới)

Video ngang, ~76 s, cho người học nghề hướng dẫn viên. Tiếng Anh để diễn (~66%), tiếng Việt để dạy (~34%). **Đã quay và dựng xong bản 2 (31/12/2026): 76,6 s, 1920×1080, 30 fps, -16 LUFS.** File video không nằm trong kho này vì kho công khai.

- `storyboard/index.html` — bản chạy thử có tiếng (giọng máy tạm), phản biện, danh sách quay. Mở kèm `audio.mp3` cùng thư mục.
- `tools/lines.json` — lời thoại, nguồn chung. Sửa ở đây trước.
- `tools/make_audio.py` — đọc lời bằng Piper (vi_VN-vais1000-medium, en_US-ryan-high) → `audio.mp3` + `timing.json`.
- `tools/page.html` + `tools/build.py storyboard` — ghép thành trang.

## Dựng từ video thật (`dung/`)

Storyboard dựng (riêng tư, có hình và giọng thật): https://claude.ai/artifact/UAhh6iseDn1XWDUZsj1v49
Repo này công khai nên **không đưa video gốc, khung hình mặt, giọng hay bằng khen vào đây**.

- `edl.py` — danh sách cắt (cảnh, video, giây vào, giây ra, nghỉ) → `cut.mp3` + `edl.json`. 70,8 s, tiếng Anh 75%.
- `matte.py` — tách người bằng Robust Video Matting (`m/rvm.onnx`).
- `plate.py` — dựng tường trống từ màu tường thật (bỏ hết bằng khen theo góp ý).
- `comp.js` — ghép khung hình kiểu điện ảnh: `node comp.js [mã cảnh…]`.
- `storyboard_dung.html` — mẫu trang storyboard (`__EDL__` thay bằng `edl.json`).

Lưu ý khi dựng bản cuối: **KHÔNG lật ngang hình người** (người dùng chê nhìn không quen mặt), người đứng trái, chữ bên phải, khách nhảy bên phải; video 3 chỉ 826×464; cắt chữ "are" ở "You (are) married a person, we (are) married a family"; "bride" và "God" phát âm dễ nghe nhầm, đã đề nghị quay lại 5 câu; bàn thờ Việt dùng ảnh ban thờ đền ở Hà Nội, có ghi "Ảnh minh họa"; người dùng gửi ảnh bàn thờ gia tiên thì thay `R2.png`. Ảnh nhà thờ: Chad Kainz, CC BY 2.0 (Open Images 460c06d61714369d).


## Bản cuối (`dung/ban-cuoi/`)

Chạy theo thứ tự, tất cả trong một thư mục có `v1..v3.mp4`, `b1..b3.wav`, `plate.png`:

1. `seg.py` danh sách đoạn nguồn; `ext.py` tách người (RVM) → `sg/*.npz`; `esr.py` nâng nét vùng đầu (Real-ESRGAN, trộn 70%) → `up/`.
2. `clean.py h2|h4|h5` (chép đoạn vào `sg0/` trước), rồi `medal.py`, gỡ phần bằng khen còn dính ở tay và tóc trong đoạn khách nhảy (so với nền lấy trung vị).
3. `tl.py` là trục thời gian chung cho hình, chữ và tiếng; `dump.py` xuất `tl.json`; `lay.js` vẽ chữ thành PNG trong suốt → `ly/`.
4. `comp.py <khung đầu> <khung cuối> out.mp4` ghép hình (chia 4 phần chạy song song); `comp.py still 3.5,7.0` xem khung lẻ.
5. `mix.py` phối âm → `final.wav`.

**Bản 2, sửa theo góp ý "cắt đoạn đầu cuối đi, đừng cắt linh tinh":** 31 đoạn hình còn 13, trung bình 2,3 s lên 5,1 s, dài nhất 12,5 s. Mỗi ý là một mạch quay liền. Hình không bao giờ chạy quá điểm mắt rời ống kính; chỗ lời cần nối mà mắt đang cúi thì phủ thẻ chữ hoặc ảnh ban thờ toàn khung. Chỗ bỏ từ "are" thì tiếng cắt, còn hình lướt nhanh êm qua (`WP` trong `tl.py`). `medal.py` gỡ con dấu bằng khen dính cạnh cổ (đoạn h5). Kiểm bằng `cutsheet.py` (khung đầu, cuối từng cảnh) và `mid.py` (3 khung mỗi giây).

Bài học âm thanh: đòn đầu của tiếng va đập giữ 75 ms rồi **nhường lời khoảng 7 dB**, đặt sớm hơn chữ 45 ms; chuông và quẹt diêm đặt vào **khoảng nghỉ** trước câu, không chồng lên lời; nhạc thấp hơn lời 16 đến 20 dB ở thân bài, hook khoảng 12 dB; chữ kết phải đứng ít nhất 3,5 s.

### Tiêu đề và ảnh bìa

- Tiêu đề: **Vì sao khách chán từ giây thứ 6? 3 bước xây bài thuyết minh**
- Ảnh bìa: `bia_net.py` (nâng nét một khung, trộn 28% để da không bị mịn giả) → `bia.js` (chữ) → `bia.py` (ghép). Câu hook **chính giữa** theo góp ý, mặt ở trên, nền tối dần phía dưới cho chữ trắng. Không đưa ảnh bìa vào kho vì có mặt người.

### Nguồn

- Nhạc (FreePD, từng bài ghi CC0 trong siêu dữ liệu): Funkeriffic (Kevin MacLeod), Downtown Boogie (Bryan Teoh), Romantic Inspiration (Rafael Krux). Đã loại Fresh Focus vì không có giấy phép ghi rõ. Vẫn nên ghi tên tác giả khi đăng.
- Tiếng động (Freesound qua FSD50K, đều CC0): 373914, 369130, 164571, 45101, 98494, 430625, 335930, 335931, 335932, 388281, 372899, 154663, 268866, 248236, 219047, 28673. Chuông bát tự tổng hợp.
- Ảnh cần ghi nguồn khi đăng: nhà thờ của Chad Kainz (flickr.com/photos/smaedli/4776495435), ban thờ của samurai_dave (flickr.com/photos/88657298@N00/3100214818), cùng CC BY 2.0, đã cắt và nâng nét.
