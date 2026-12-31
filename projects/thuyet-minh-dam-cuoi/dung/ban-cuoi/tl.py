# Khung thời gian chung cho hình + tiếng. R: (cảnh, video, vào, ra, nghỉ sau)
from seg import SEG
R=[("b1",2,4.93,7.25,.14),
("c1",2,7.98,9.44,0),("c1",2,10.93,17.42,.16),
("c2",3,1.18,7.66,.30),
("d1",2,17.86,18.82,0),("d1",2,20.02,22.52,.24),
("d2",3,40.88,45.86,.12),("d3",3,46.08,47.9,.04),("d3",3,48.38,51.02,0),("d3",3,51.36,52.4,.34),
("d4",2,22.62,24.14,.45),
("e1",3,59.68,59.86,0),("e1",3,59.94,61.14,.18),("e1",3,61.33,61.44,0),("e1",3,61.53,62.64,.66),
("f1",3,81.56,82.62,.30),("f1",3,104.28,108.86,.22),("f2",3,110.37,112.03,.22),("f3",3,112.22,113.96,0),("f3",3,114.32,115.56,.14),("f3",3,118.62,120.62,.30),("f4",3,132.74,138.52,.42),
("f5",3,68.0,68.16,0),("f5",3,68.24,69.26,.20),("f5",3,69.52,69.68,0),("f5",3,69.86,71.06,.62),
("g1",2,24.27,25.12,0)]
H0=9.80                      # hết đoạn mở đầu
rows=[("h",1,2.25,10.13,.25)] # giọng đoạn mở đầu, bắt đầu ở 0,25 s
t=H0
for f,v,a,b,g in R: rows.append((f,v,a,b,round(t,3))); t+=b-a+g
G=rows[-1][4]; WIPE=round(G+(25.57-24.27),3); END=round(WIPE+5.1,3)   # tay che ống kính -> thẻ kết
at=lambda v,x:(lambda r:r[4]+x-r[2])(max((r for r in rows[1:] if r[1]==v and r[2]-.021<=x),key=lambda r:r[2]))   # giây nguồn -> giây phim
# hình: (từ, đến, video, giây nguồn tại 'từ', kiểu đứng, zoom vào, zoom ra)
V=[(0,1.60,1,14.9,"G",1,1.03),(1.60,3.21,1,3.60,"A",1,1.015),(3.21,6.41,1,16.1,"G",1,1.05),(6.41,8.88,1,11.8,"G",1,1.0)]
Z={"b1":(1,1.05),"c1":(1,1.03),"c2":(1,1.05),"d1":(1.0,1.03),"d2":(1,1.04),"d3":(1.03,1.07),"d4":(1,1.06),"e1":(1,1.06),"f1":(1,1.04),"f2":(1.05,1.07),"f3":(1.07,1.10),"f4":(1.04,1.12),"f5":(1,1.05),"g1":(1,1.0)}
P={"b1":"B","c1":"B","d1":"B","d4":"B","g1":"B","c2":"C","e1":"C"}
rr=rows[1:]
for i,r in enumerate(rr):
    e=rr[i+1][4] if i+1<len(rr) else WIPE
    same=[q for q in rr if q[0]==r[0]]; s0=same[0][4]; j=rr.index(same[-1]); s1=rr[j+1][4] if j+1<len(rr) else WIPE
    za,zb=Z[r[0]]; z=lambda x:za+(zb-za)*(x-s0)/(s1-s0); k=same.index(r); bump=.045 if (r[0]in("c1","d1","d3") and k%2==1) else 0
    V.append((r[4],e,r[1],r[2],P.get(r[0],"D"),z(r[4])+bump,z(e)+bump))
# chữ: (mã, từ, đến, kiểu hiện, html, x, y, cỡ, lớp)  x<0: neo phải. kiểu: hit (đập), up (trồi), item, line
a=at; T=[]
def add(i,t0,t1,k,h,x,y,s=0,c="se"): T.append(dict(i=i,t0=round(t0,3),t1=round(t1,3),k=k,h=h,x=x,y=y,s=s,c=c))
def CH(f): return next(r[4] for r in rows[1:] if r[0]==f)
add("h0k",0,1.60,"none","Khách của bạn",112,300,0,"ka"); add("h0",0,1.60,"none","giây đầu",104,335,124)
add("h1k",1.62,3.21,"up","Vu quy",1214,300,0,"ka"); add("h1a",1.68,3.21,"up","a traditional ceremony",1210,340,66); add("h1b",2.12,3.21,"up","<span style='opacity:.6'>the bride’s house</span>",1210,430,66); add("h1c",2.56,3.21,"up","<span style='opacity:.32'>betel, tea, cakes…</span>",1210,520,66)
add("h2k",3.21,6.41,"none","Khách của bạn",112,300,0,"ka"); add("h2",3.21,6.41,"hit","giây thứ ba",104,335,124); add("h2l",3.45,6.0,"line","",700,402,330)
add("h3k",6.41,H0,"none","Khách của bạn",112,300,0,"ka"); add("h3",6.41,H0,"hit","giây thứ sáu",104,335,124)
add("b1",a(2,5.84),CH("c1"),"hit","Đừng lướt",-80,330,230)
W8=["Váy cưới","Mâm quả","Trầu cau","Giờ lành","Của hồi môn","Bánh phu thê","Áo dài","Rước dâu"]; C0=CH("c1")
for q,w in enumerate(W8): add(f"w{q}",C0+.35+q*.40,a(2,15.02),"item",w,1225 if q%2==0 else 1560,225+(q//2)*145+(q%2)*46,60)
add("c1k",a(2,15.02),CH("c2"),"up","Bước một",1260,330,0,"ka"); add("c1",a(2,15.02),CH("c2"),"hit","Chọn",1250,360,250); add("c1s",a(2,15.50),CH("c2"),"up","<i>một điểm chung với khách</i>",1260,640,54)
L5=[("The dress",1.40),("The gift",2.04),("The betel",2.64),("The cake",3.32),("The lucky hour",4.02)]
for q,(w,x) in enumerate(L5): add(f"l{q}",a(3,x),a(3,6.90),"item",w,1310,270+100*q,82); add(f"s{q}",a(3,5.46)+q*.15,a(3,6.90),"strike",w,1310,270+100*q,82,"st")
add("c3",a(3,6.90),CH("d1"),"hit","The altar",-70,350,260)
add("d1k",CH("d1")+.05,CH("d2"),"up","Bước hai",1200,330,0,"ka"); add("d1",CH("d1")+.05,CH("d2"),"hit","So sánh",1190,360,220); add("d1s",a(2,20.06),CH("d2"),"up","<i>phương Tây và Việt Nam</i>",1352,628,54)
add("d4k",a(2,22.96),CH("e1"),"up","Điểm khác chính là",1200,330,0,"ka"); add("d4",a(2,23.64),CH("e1"),"hit","câu chuyện",-86,365,210)
add("e1k",CH("e1"),CH("f1"),"up","Bước ba, chốt",1250,240,0,"ka"); add("e1a",a(3,60.0),CH("f1"),"hit","You marry<br>a person.",1240,300,136); add("e1b",a(3,61.36),CH("f1"),"hit","<i>We marry<br>a family.</i>",1240,610,136)
add("f5a",a(3,68.02),CH("g1"),"hit","You marry<br>a person.",80,330,120,"se wh"); add("f5b",a(3,69.54),CH("g1"),"hit","<i>We marry<br>a family.</i>",1430,330,120,"se wh")
add("g1",CH("g1")+.02,WIPE,"hit","Đến lượt<br>bạn",1262,340,158)
add("z1",WIPE+.10,END,"hit","Chọn",150,380,210); add("z2",WIPE+.50,END,"hit","So sánh",675,380,210); add("z3",WIPE+.90,END,"hit","Chốt",1385,380,210); add("z4",WIPE+1.35,END,"up","Bài tập: chọn “trầu cau”, viết câu chốt của bạn ở bình luận.",158,690,0,"bt")
CHAP=[(0,"Bản chán"),(H0,"Dừng lại"),(CH("c1"),"Chọn"),(CH("d1"),"So sánh"),(CH("e1"),"Chốt"),(CH("f1"),"Diễn lại bản hay"),(CH("g1"),"Đến lượt bạn"),(END,"")]
SUB=[(.25,2.66,"Vu Quy is a traditional Vietnamese ceremony","Vu Quy là một nghi lễ truyền thống của Việt Nam"),(2.68,4.22,"held at the bride’s house,","được tổ chức tại nhà cô dâu,"),(4.24,8.3,"where the family prepares the betel, tea, cakes.","nơi gia đình chuẩn bị trầu cau, trà, bánh."),
(H0,a(2,6.36),"Các bạn vừa định <em>lướt</em>, đúng không?",""),(a(2,6.38),CH("c1")-.03,"Khách của bạn cũng thế.",""),
(CH("c1"),a(2,9.44),"Rõ ràng là chúng ta không thể nào",""),(a(2,10.93),a(2,13.40),"nói tất cả những gì chúng ta có cho khách được.",""),(a(2,13.52),a(2,14.98),"Vậy thì rõ ràng chúng ta cần phải",""),(a(2,15.0),CH("c2")-.03,"giữ lại một <em>điểm chung</em> giữa chúng ta và khách.",""),
(CH("c2"),a(3,5.2),"The dress, the gift, the betel, the cake, the lucky hour.","Váy cưới, quà, trầu cau, bánh, giờ lành."),(a(3,5.38),CH("d1")-.05,"I will keep this one: <em>the altar</em>.","Tôi giữ lại thứ này: bàn thờ."),
(CH("d1"),CH("d2")-.05,"Đám cưới giữa Việt Nam và phương Tây <em>khác nhau</em> ở điểm nào?",""),
(CH("d2"),CH("d3")-.03,"In a church wedding, the bride stands before an altar and faces <em>God</em>.","Trong đám cưới ở nhà thờ, cô dâu đứng trước bàn thờ và hướng về Chúa."),(CH("d3"),CH("d4")-.05,"In the north of Vietnam, the bride stands before an altar and faces <em>her ancestors</em>.","Ở miền Bắc Việt Nam, cô dâu đứng trước bàn thờ và hướng về tổ tiên."),
(CH("d4"),CH("e1")-.05,"Và điểm khác chính là <em>câu chuyện</em>.",""),
(CH("e1"),a(3,61.32),"You marry a person.","Các bạn cưới một người."),(a(3,61.34),CH("f1")-.05,"We marry <em>a family</em>.","Chúng tôi cưới cả một gia đình."),
(CH("f1"),a(3,82.6),"Everyone, <em>come closer</em>.","Cả đoàn lại gần đây."),(a(3,104.28),CH("f2")-.05,"Today, let me show you two brides, both standing before an altar.","Hôm nay tôi cho mọi người xem hai cô dâu, cả hai đều đứng trước bàn thờ."),
(CH("f2"),CH("f3")-.05,"This bride is facing <em>God</em>.","Cô dâu này hướng về Chúa."),(CH("f3"),a(3,115.56),"This bride is facing <em>her ancestors</em>,","Cô dâu này hướng về tổ tiên,"),(a(3,118.62),CH("f4")-.05,"the people who came before her.","những người đi trước cô."),
(CH("f4"),a(3,135.45),"Her family lights incense and tells them:","Gia đình cô thắp hương và thưa:"),(a(3,135.5),CH("f5")-.08,"<em>our girl today is getting married.</em>","hôm nay con gái nhà mình đi lấy chồng."),
(CH("f5"),a(3,69.26),"You marry a person.","Các bạn cưới một người."),(a(3,69.52),CH("g1")-.05,"We marry <em>a family</em>.","Chúng tôi cưới cả một gia đình."),
(CH("g1"),WIPE,"Cùng nhau <em>luyện tập</em> nhé!","")]
if __name__=="__main__":
    for r in rows: print(r)
    print("WIPE",WIPE,"END",END)
    for x in V:   # kiểm nguồn hình có đủ không
        a=x[3]; b=a+x[1]-x[0]; ok=[s[0] for s in SEG if s[1]==x[2] and s[2]-.02<=a and b<=s[3]+.02]; 
        if not ok: print("THIEU",x,round(b,2))
