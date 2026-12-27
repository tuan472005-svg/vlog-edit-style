# 3 hướng edit để chọn (27/12/2026)

Người dùng chê bản tối giản (thẻ kính tối + chữ mono gõ máy) là "vibe AI quá" → dựng 3 hướng khác hẳn, cùng 3 khoảnh khắc (hook · đếm số · mẹo nước nóng), shot đã qua bộ lọc làm đẹp.

1. `Cach1.jpg` — **MC truyền hình**: lower-third navy + vạch vàng, phụ đề trắng từ khóa chữ vàng (không ô), bảng đếm kiểu thể thao, bug kênh góc phải. Font Be Vietnam Pro + Barlow Condensed.
2. `Cach2.jpg` — **Vlog tay làm**: giấy note kem dán băng keo, chữ viết tay Patrick Hand (mực đen/đỏ), khoanh tròn/mũi tên/vạch đếm vẽ tay (SVG lệch ngẫu nhiên cố định), bút highlight vàng sau từ khóa, màu ấm + hạt film.
3. `Cach3.jpg` — **Điện ảnh / tài liệu**: viền đen 2.39:1, phụ đề trong viền đen, chữ serif Cormorant Garamond, small caps giãn chữ, gradient tối bên trái, màu trầm + teal nhẹ + hạt film.

`Looks.tsx`: composition `Look` (props `{look: 1|2|3, shot: 'hook'|'count'|'tip'}`), ảnh nền ở `public/looks/{hook,count,tip}.png`.
Render: `npx remotion still src/index.ts Look out/looks/L1_hook.png --props='{"look":1,"shot":"hook"}' --browser-executable=/opt/pw-browsers/chromium`
