"""Ghép timing.json vào page.html -> <thư mục xuất>/index.html"""
import sys, pathlib
out = pathlib.Path(sys.argv[1]); h = pathlib.Path(__file__).parent
(out / "index.html").write_text((h / "page.html").read_text("utf8").replace("/*LINES*/", (out / "timing.json").read_text("utf8")), "utf8")
