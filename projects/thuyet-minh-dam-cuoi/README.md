# Dạy xây bài thuyết minh: Chọn, So sánh, Chốt (tập đám cưới)

Video ngang, ~76 s, cho người học nghề hướng dẫn viên. Tiếng Anh để diễn (~66%), tiếng Việt để dạy (~34%). **Đã quay (31/12/2026), storyboard dựng đang chờ duyệt, chưa dựng bản cuối.**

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

Lưu ý khi dựng bản cuối: **KHÔNG lật ngang hình người** (người dùng chê nhìn không quen mặt), người đứng trái, chữ bên phải, khách nhảy bên phải; video 3 chỉ 826×464; cắt chữ "are" ở "You (are) married a person, we (are) married a family"; "bride" và "God" phát âm dễ nghe nhầm, đã đề nghị quay lại 5 câu; bàn thờ Việt đang là hình tạm. Ảnh nhà thờ: Chad Kainz, CC BY 2.0 (Open Images 460c06d61714369d).
