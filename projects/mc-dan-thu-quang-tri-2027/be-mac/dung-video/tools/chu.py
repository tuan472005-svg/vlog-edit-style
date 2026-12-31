# lớp chữ trong suốt -> tx/*.png
import json
CSS=open("fonts/f.css").read()+"""*{box-sizing:border-box;margin:0}body{width:1920px;height:1080px;position:relative;overflow:hidden;background:transparent;color:#fff;font-family:'Be Vietnam Pro'}
.sub{position:absolute;left:0;right:0;bottom:0;height:138px;display:flex;align-items:center;justify-content:center;font-size:52px;white-space:nowrap}
.sub i,.big,.nm{font-family:'Cormorant Garamond'}.sub i{font-style:italic;font-weight:600;font-size:66px;line-height:1}.free{height:150px;text-shadow:0 2px 14px rgba(0,0,0,.75)}
.big{position:absolute;font-weight:600;line-height:.95;white-space:nowrap;text-shadow:0 2px 5px rgba(30,12,0,.35),0 3px 34px rgba(30,12,0,.6)}
.lab{position:absolute;left:64px;top:46px;font-size:28px;font-weight:500;opacity:.92}
.lt{position:absolute;left:72px;bottom:190px;padding-left:26px;border-left:3px solid #fff;text-shadow:0 1px 3px rgba(20,8,0,.75),0 0 22px rgba(20,8,0,.85),0 0 46px rgba(20,8,0,.7)}.nm{font-weight:600;font-size:78px;line-height:1}.ro{font-size:33px;margin-top:10px}
.cap{position:absolute;left:0;top:0;font-size:30px;text-shadow:0 1px 10px rgba(0,0,0,.8);white-space:nowrap;padding:10px}"""
B={"hL":("Nếu được","left:64px;top:318px;font-size:176px"),"hR":("giao mic…","right:64px;top:318px;font-size:176px"),
"g1":("Gia Lai 2026","right:84px;top:300px;font-size:78px"),"g2":("Quảng Trị 2027","right:84px;top:384px;font-size:114px"),
"m1":("mùa lễ hội","left:84px;top:330px;font-size:138px"),"m2":("đêm nghệ thuật","right:60px;top:342px;font-size:118px"),
"o1":("ở lại","left:130px;top:330px;font-size:270px"),"o2":("mãi","right:210px;top:330px;font-size:270px"),
"e1":("Bạn giao mic","left:56px;top:330px;font-size:112px"),"e2":("cho tôi chứ?","right:56px;top:330px;font-size:112px")}
P={k:f'<div class="big" style="{s}">{t}</div>' for k,(t,s) in B.items()}
P["lab"]='<div class="lab">Mô phỏng · Bài tập dẫn</div>';P["lt"]='<div class="lt"><div class="nm">Anh Quân</div><div class="ro">Người dẫn chương trình</div></div>'
P["cap"]='<div class="cap">MC Châu Khang · Bế mạc Năm Du lịch quốc gia Gia Lai 2026</div>'
# phụ đề: đoạn, đầu, cuối (giây trong clip gốc), chữ
kq=[(294.34,296.25,"Từ ký ức <i>Hiền Lương, Bến Hải</i>"),(296.33,298.72,"đến những <i>nụ cười</i> của người Quảng Trị"),(298.86,299.64,"đã ở lại <i>mãi</i>")]
Q=[("hook",)+q for q in kq]+[("r1",.80,2.40,"Lần trước chúng ta đã cùng nhau"),("r2",3.14,5.90,"shadow lại cái video mà anh <i>Châu Khang</i> đã dẫn"),("khang",25.40,27.90,"Gia Lai hai nghìn không trăm <i>hai mươi sáu</i>"),
("r3",5.95,9.30,"Hôm nay chúng ta sẽ <i>mô phỏng lại</i> chương trình đó"),("r3",9.42,10.38,"và cùng nhau dẫn dắt"),("r3",10.40,13.40,"như một <i>người dẫn chương trình</i> thực sự"),("r3",13.80,14.45,"OK, <i>let’s go!</i>"),
("t1",6.44,8.08,"<i>Nhiệt liệt chào mừng</i> các đồng chí đại biểu"),("t1",8.10,9.08,"các vị khách quý"),("t1",9.10,11.62,"cùng đông đảo <i>nhân dân và du khách</i> gần xa"),("t1",11.82,13.38,"Chúng ta đang có mặt tại <i>lễ bế mạc</i>"),("t1",13.40,15.35,"Năm Du lịch quốc gia ở <i>Quảng Trị</i>"),("t1",15.55,17.60,"hai nghìn không trăm <i>hai mươi bảy</i>"),
("t2",27.27,28.36,"Kính thưa các đồng chí lãnh đạo"),("t2",28.38,29.86,"quý vị đại biểu, khách quý"),("t2",29.96,32.00,"Hôm nay, tại <i>Quảng trường Hồ Chí Minh</i>"),("t2",32.02,33.65,"phường Đồng Hới, tỉnh <i>Quảng Trị</i>"),("t2",34.22,36.08,"Bộ Văn hoá, Thể thao và Du lịch"),("t2",36.20,38.48,"phối hợp cùng Uỷ ban nhân dân tỉnh Quảng Trị"),("t2",38.70,39.84,"tổ chức <i>lễ bế mạc</i>"),("t2",39.86,41.76,"Năm Du lịch quốc gia <i>Quảng Trị</i>"),("t2",41.96,43.66,"hai nghìn không trăm <i>hai mươi bảy</i>"),
("t3",226.97,227.95,"Kính thưa quý vị"),("t3",228.22,229.44,"<i>Quảng Trị</i> đã đi qua năm"),("t3",229.46,230.96,"hai nghìn không trăm <i>hai mươi bảy</i>"),("t3",231.02,233.36,"với thật nhiều <i>sắc màu</i> và <i>cảm xúc</i>"),("t3",233.86,234.98,"từ những mùa lễ hội"),("t3",235.18,236.00,"những đêm nghệ thuật"),("t3",236.08,237.80,"đến hành trình khám phá vẻ đẹp"),("t3",237.82,239.14,"của <i>Phong Nha Kẻ Bàng</i>")]+[("t4",)+q for q in kq]+[("t4",299.68,302.10,"trong lòng bạn bè trong nước và <i>quốc tế</i>")]
for i,q in enumerate(Q): P[f"s{i:02d}"]=f'<div class="sub{" free" if q[0] in("r1","r2","r3","khang") else ""}"><span>{q[3]}</span></div>'
P["cta"]='<div class="sub"><span>Nhận dẫn sự kiện · nhắn tin cho tôi</span></div>'
if __name__=="__main__": json.dump({k:f"<!doctype html><meta charset=utf-8><style>{CSS}</style>{v}" for k,v in P.items()},open("chu.json","w"))
