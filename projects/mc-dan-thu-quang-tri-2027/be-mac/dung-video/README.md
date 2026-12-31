# Dựng video dẫn thử (bế mạc Quảng Trị 2027)

- `storyboard.html` (dựng bởi `build.py`): bản đã duyệt. Bản dựng cuối 72,0 giây, 1920x1080, 30 khung/giây, -16 LUFS.
- Thay đổi sau duyệt: nền sân khấu vẽ lại theo chất sân khấu Gia Lai (toàn cảnh LED xanh nước + mái đen vát chéo; cận cảnh xanh tím phẳng);
  ô Châu Khang có tiếng; bỏ tiếng "ờ" và một câu "Kính thưa quý vị" bị nói lặp.

Thứ tự chạy trong `tools/` (cùng một thư mục tạm, có clip gốc, `esr.onnx`, `rvmr.onnx`, phông chữ):
1. `tl.py` dòng thời gian chung (mốc cắt cho cả hình và tiếng).
2. `nang_net.py` nâng nét vùng người: độ sáng từ ESRGAN, màu giữ từ clip gốc.
3. `min_da_tach_nen.py` mịn da (không thon mặt) + tách nền; riêng cảnh bìa quét chạy ngược thời gian.
4. `nen.py` nền LED chuyển động; `chu.py` + `chu.js` lớp chữ; `khang.py` ô Châu Khang.
5. `dung.py <đoạn>` ghép hình; `tieng.py` giọng, nhạc, vỗ tay. Sau đó nối bằng ffmpeg.

Tên tệp trong mã là tên lúc chạy: `nang_net.py` = `up.py`, `min_da_tach_nen.py` = `tach.py`.
