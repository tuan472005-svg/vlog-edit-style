# khung storyboard: ảnh ghép thật + lớp chữ -> PNG 1920x1080
import base64,cv2,numpy as np,subprocess,json
def b(p): return "data:image/png;base64,"+base64.b64encode(open(p,"rb").read()).decode()
def cut(n):
    k=cv2.imread(f"k_{n}.png");m=cv2.imread(f"m_{n}.png",0);cv2.imwrite(f"c_{n}.png",np.dstack([k,m]));return b(f"c_{n}.png")
CSS=open("fonts/f.css").read()+"""*{box-sizing:border-box;margin:0}body{width:1920px;height:1080px;position:relative;overflow:hidden;background:#000;color:#fff;font-family:'Be Vietnam Pro'}
img.f{position:absolute;inset:0;width:1920px;height:1080px}.bar{position:absolute;left:0;right:0;height:138px;background:#000}.sub{position:absolute;left:0;right:0;bottom:0;height:138px;display:flex;align-items:center;justify-content:center;font-size:52px;white-space:nowrap}
.sub i,.big,.nm{font-family:'Cormorant Garamond';}.sub i{font-style:italic;font-weight:600;font-size:66px;padding:0 .12em;line-height:1}
.free{background:linear-gradient(transparent,rgba(0,0,0,.55) 45%,rgba(0,0,0,.82));height:300px;align-items:flex-end;padding-bottom:40px}
.big{position:absolute;font-weight:600;line-height:.95;white-space:nowrap;text-shadow:0 4px 40px rgba(0,20,60,.45)}
.lab{position:absolute;left:64px;top:46px;font-size:28px;font-weight:500;letter-spacing:.02em;opacity:.92}
.lt{position:absolute;left:72px;bottom:190px;padding-left:26px;border-left:3px solid #fff}.nm{font-weight:600;font-size:76px;line-height:1}.ro{font-size:32px;margin-top:10px}
.ins{position:absolute;right:86px;top:150px;width:560px}.ins img{width:560px;display:block;border:3px solid #fff}.ins p{font-size:27px;margin-top:14px;text-shadow:0 1px 8px rgba(0,0,0,.6);color:#fff}"""
L='<div class="lab">Mô phỏng · Bài tập dẫn</div>';BAR='<div class="bar" style="top:0"></div><div class="bar" style="bottom:0"></div>'
sub=lambda t:f'<div class="sub"><span>{t}</span></div>';fr=lambda t:f'<div class="sub free"><span>{t}</span></div>'
im=lambda n:f'<img class="f" src="{b(f"k_{n}.png")}">';top=lambda n:f'<img class="f" src="{cut(n)}">'
big=lambda t,st:f'<div class="big" style="{st}">{t}</div>'
SH='<div style="position:absolute;inset:0;background:linear-gradient(90deg,transparent 52%,rgba(18,14,16,.58) 78%)"></div>'
P={
"h1":im("h1")+big("Nếu được","left:64px;top:318px;font-size:176px")+big("giao mic…","right:64px;top:318px;font-size:176px")+top("h1")+BAR+L+sub("đến những <i>nụ cười</i> của người Quảng Trị"),
"i1":im("i1")+SH+f'<div class="ins"><img src="{b("khang.png")}"><p>MC Châu Khang · Bế mạc Gia Lai 2026</p></div>'+fr("shadow lại video mà anh <i>Châu Khang</i> đã dẫn"),
"i2":im("i2")+SH+big('<span style="font-size:76px;font-weight:500">Gia Lai 2026</span><br>Quảng Trị 2027',"right:84px;top:300px;font-size:112px;text-align:right")+top("i2")+fr("chúng ta sẽ <i>mô phỏng lại</i> chương trình đó"),
"t1":im("t1"),"t2":im("t2"),
"a1":im("a1")+BAR+L+'<div class="lt"><div class="nm">Anh Quân</div><div class="ro">Người dẫn chương trình</div></div>'+sub("<i>Nhiệt liệt chào mừng</i> các đồng chí đại biểu"),
"a2":im("a2")+BAR+L+sub("Quảng Trị hai nghìn không trăm <i>hai mươi bảy</i>"),
"b1":im("b1")+BAR+L+sub("Bộ Văn hoá, Thể thao và Du lịch"),
"b2":im("b2")+BAR+L+sub("lễ bế mạc <i>Năm Du lịch quốc gia</i>"),
"c1":im("c1")+BAR+L+sub("Kính thưa quý vị, <i>Quảng Trị</i>"),
"d":im("d")+big("mùa lễ hội","left:84px;top:236px;font-size:150px;opacity:.55")+big("đêm nghệ thuật","left:84px;top:400px;font-size:112px;opacity:.95")+top("d")+BAR+L+sub("từ những mùa lễ hội"),
"c2":im("c2")+big("ở lại","left:120px;top:330px;font-size:270px")+big("mãi","right:200px;top:330px;font-size:270px")+top("c2")+BAR+L+sub("trong lòng bạn bè trong nước và <i>quốc tế</i>"),
"e":'<div style="position:absolute;inset:0;filter:brightness(.62)">'+im("e")+"</div>"+big("Bạn giao mic","left:60px;top:326px;font-size:128px")+big("cho tôi chứ?","right:60px;top:326px;font-size:128px")+top("e")+BAR+L+sub("Nhận dẫn sự kiện · nhắn tin cho tôi"),
}
P["d"]=im("d")+big("mùa lễ hội","left:84px;top:330px;font-size:138px")+big("đêm nghệ thuật","right:60px;top:330px;font-size:118px")+top("d")+BAR+L+sub("từ những mùa lễ hội, <i>những đêm nghệ thuật</i>")
json.dump({k:f"<!doctype html><meta charset=utf-8><style>{CSS}</style>{v}" for k,v in P.items()},open("ov.json","w"))
