# Dựng video dẫn thử (bế mạc Quảng Trị 2027)

- `build.py` → `storyboard.html` (nguồn duy nhất: mốc cắt, lời, ghi chú từng cảnh).
- `tools/` (bản nháp làm khung mẫu, chạy trong thư mục tạm có sẵn clip và model):
  `tach_nen.py` tách nền video (RobustVideoMatting), `net_va_tach.py` nâng nét + tách nền ảnh,
  `nen_san_khau.py` vẽ nền sân khấu, `ghep.py` + `ghep_khung.py` ghép sân khấu / làm mờ phòng, `lop_chu.py` lớp chữ.
- Trạng thái: chờ duyệt storyboard, chưa render video.
