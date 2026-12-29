"""Ghép timing.json vào page.html -> <thư mục xuất>/index.html. Dùng: build.py <thư mục xuất> [page.html]"""
import sys, pathlib
out = pathlib.Path(sys.argv[1]); page = pathlib.Path(sys.argv[2]) if len(sys.argv) > 2 else pathlib.Path(__file__).parent / "page.html"
(out / "index.html").write_text(page.read_text("utf8").replace("/*LINES*/", (out / "timing.json").read_text("utf8")), "utf8")
