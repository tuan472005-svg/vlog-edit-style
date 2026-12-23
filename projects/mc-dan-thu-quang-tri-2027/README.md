# MC dẫn thử: Lễ khai mạc Năm Du lịch quốc gia – Quảng Trị 2027 (idea 2, mockup)

Đây là storyboard và 2 ảnh mockup ghép người vào sân khấu ảo. Video chưa quay.

- `storyboard_y2.html`: trang storyboard tự chứa (ảnh nhúng sẵn), gồm timeline 6 cảnh, lời dẫn mẫu và lưu ý khi quay.
- `mock/A.jpg`: cảnh rộng (hook). `mock/B.jpg`: cảnh trung (đang dẫn).
- `mock/led.html`: màn LED tự vẽ. Mặc định là bố cục giữa (1600×560); dùng `#left` cho cảnh trung (1920×1080).
- `mock/a.html`, `mock/b.html`: ghép sân khấu, bục, khán giả, nhãn MÔ PHỎNG, hook, lower-third, phụ đề karaoke.

## Dựng lại

```bash
pip3 install rembg onnxruntime
python3 tools/cut.py <frame.png> cut/b.png        # model birefnet-portrait, ~25–35 s/khung trên CPU
python3 tools/get_fonts.py mock                    # font offline
NODE_PATH=$(npm root -g) node mock/shot.js mock/led.html 1600 560 mock/led_wide.png 2
NODE_PATH=$(npm root -g) node mock/shot.js "mock/led.html#left" 1920 1080 mock/led_med.png 1
NODE_PATH=$(npm root -g) node mock/shot.js mock/a.html 1920 1080 mock/A.png 2
```

`a.html` và `b.html` đọc ảnh tách nền ở `../cut/a.png` và `../cut/b.png`, lấy từ khung `project4/up/p00` (1.6 s) và `p01` (1.0 s).

## Quy tắc đã chốt

- Luôn có nhãn "MÔ PHỎNG · BÀI TẬP DẪN". Không dùng logo cơ quan nhà nước hay logo chính thức của sự kiện. Backdrop tự vẽ.
- Tỉ lệ người và bục: mép trên bục nằm khoảng 1,8 lần chiều cao đầu tính từ đỉnh đầu. Bục cao khoảng 5 lần đầu, rộng khoảng 1,3 lần vai.
- Phần mô phỏng dùng lower-third kiểu truyền hình (navy + vàng). Sticker màu chỉ dùng ở hook và phần bóc tách.
- Khi dựng video: BiRefNet quá chậm (~30 s/khung). Dùng model tách nền cho video (RobustVideoMatting) rồi tinh chỉnh viền.

## Bản 2: "thật hơn" (real/)

Đây là nền chụp thật do AI tạo, ghép theo lớp và chỉnh ánh sáng kiểu phim.

1. **Nền:** `gen_plate.py` dùng RealVisXL V5.0 Lightning (CPU bf16, 6 bước, CFG 1.5, ~75–110 s/ảnh).
   - `s_21.png` là sân khấu có LED lớn, `p_33.png` là bục gỗ.
   - Prompt nằm trong lịch sử commit và README này. Nên tạo sân khấu trống và bục riêng, vì bục do AI vẽ chung với sân khấu hay bị méo.
2. **Nâng nét:** `esr_img.py` (ESRGAN x4). Ảnh nền trộn 45% ESRGAN + 55% Lanczos, vì ESRGAN thuần làm vân gỗ và giàn đèn trông như tranh vẽ.
3. **Bục:** tách bằng rembg `birefnet-general`, lấy alpha từ bản ESRGAN và màu từ bản Lanczos.
4. **Ghép:** `compose_real.py A|B` ghép theo thứ tự: nền (crop như ống tele) → LED đồ họa → người → bục → micro cổ ngỗng vẽ tay → hậu kỳ.
   - **LED:** warp phối cảnh vào 4 góc màn, thêm khói phủ và mối ghép module.
   - **Người:** khử màu tường dính ở mép, thêm đèn spot giảm dần từ trên xuống, hai bên tối hơn, ánh LED hắt màu, viền sáng lấy màu LED phía sau, light wrap.
   - **Hậu kỳ:** bloom, vignette, hạt film.
5. **Overlay chữ:** `real/ov.html#A|#B`, render nền trong suốt bằng `shot_t.js`.

Lỗi đã gặp và cách sửa:
- Viền trắng quanh người: dùng `decontam()` và viền sáng mảnh lấy màu nền.
- Bục bị đặt sai chỗ: cần `crop_top` để bỏ micro cũ.
- Bokeh trông như bong bóng: giảm viền đốm, tô màu đèn.
