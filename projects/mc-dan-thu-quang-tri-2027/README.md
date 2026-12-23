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
