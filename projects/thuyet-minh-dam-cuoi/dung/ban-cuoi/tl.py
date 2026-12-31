# Bản 2: ít nhát cắt, mỗi cảnh là một mạch quay liền; hình chỉ chạy khi mắt đang nhìn ống kính.
# SHOT: (mã, chỗ đứng, video, hình vào, hình ra, trái, zoom0, zoom1, giữ cuối, [tiếng (video, vào, ra)...], tiếng lùi)
from seg import SEG
rows=[("h",1,2.25,10.13,.25)]; V=[]; SH=[]; WP=[]; MK={}
def ss(x): x=min(1,max(0,x)); return x*x*(3-2*x)
t=0.0
def shot(c,k,v,a,b,L,z0,z1,hold=0,au=(),lag=0,warp=()):   # warp: (giây nguồn, đoạn bỏ) → hình lướt nhanh êm qua chỗ tiếng bị bỏ
    global t
    n=b-a-sum(d for _,d in warp)+hold; V.append((round(t,3),round(t+n,3),v,a,k,z0,z1,L,b-1/30)); off=0
    for x,d in warp: WP.append((round(t+x-a-off,3),d,round(t,3),round(t+n,3))); off+=d
    say(c,au,t+(au[0][1]-a if au else 0)+lag); MK[c]=round(t,3); SH.append((round(t,3),round(t+n,3),c)); t+=n
def say(c,au,q):
    for v,a,b in au: rows.append((c,v,a,b,round(q,3))); q+=b-a
def card(c,n,au=(),lag=.1):
    global t
    say(c,au,t+lag); MK[c]=round(t,3); SH.append((round(t,3),round(t+n,3),c)); t+=n
shot("h1","G",1,15.42,18.52,-153,1,1.03); shot("h2","A",1,5.10,7.75,-56,1,1.012); shot("h3","G",1,18.42,20.95,-153,1.0,1.03)
H0=round(t,3)
shot("b1","B",2,4.88,17.38,-134,1,1.05,0,[(2,4.95,17.36)])
shot("c2","C",3,1.12,7.93,-54.6,1,1.05,0,[(3,1.15,7.70)])
card("k1",1.14,[(2,17.84,18.82)],.16)
shot("d1","B",2,20.02,22.56,13.6,1,1.03,0,[(2,20.02,22.52)])
shot("d2","D",3,40.85,52.35,187,1,1.05,0,[(3,40.88,52.32)])
shot("d4","B",2,22.60,24.17,-134,1,1.03,0,[(2,22.62,24.14)])
shot("e1","C",3,59.68,62.56,-115,1,1.05,.34,[(3,59.68,59.86),(3,59.94,61.44),(3,61.53,62.64)],0,[(59.90,.08),(61.485,.09)])
_k=t; card("k2",.90,[(3,102.38,108.74)],.31)       # "Everyone," nằm dưới thẻ chữ vì lúc đó đang cúi xem kịch bản
shot("f1","D",3,102.97,108.76,187,1,1.03)
shot("f2","D",3,110.38,115.42,187,1.09,1.13,0,[(3,110.40,115.46)])
card("fb",2.18,[(3,118.66,120.58)],.16)             # ảnh ban thờ toàn màn hình, thay đoạn cúi đầu
shot("f4","D",3,132.74,138.78,187,1.0,1.06,0,[(3,132.76,138.54)])
shot("f5","D",3,67.98,70.94,187,1,1.03,.46,[(3,67.98,68.16),(3,68.24,69.68),(3,69.86,71.02)],0,[(68.20,.08),(69.77,.18)])
card("g1",1.20,[(2,24.22,25.12)],.12)
WIPE=round(t,3); END=round(WIPE+4.9,3)
at=lambda v,x:(lambda r:r[4]+x-r[2])(max((r for r in rows[1:] if r[1]==v and r[2]-.021<=x),key=lambda r:r[2]))   # giây nguồn -> giây phim
a=at; MK.update(c1=round(a(2,7.95),3),d3=round(a(3,46.05),3),f3=round(a(3,112.18),3))
CH=lambda f:MK[f]
# chữ: (mã, từ, đến, kiểu hiện, html, x, y, cỡ, lớp)  x<0: neo phải; x=None: giữa khung. kiểu: hit (đập), up (trồi), item, strike
T=[]
def add(i,t0,t1,k,h,x,y,s=0,c="se"): T.append(dict(i=i,t0=round(t0,3),t1=round(t1,3),k=k,h=h,x=x,y=y,s=s,c=c))
add("h0k",0,CH("h2"),"none","Khách của bạn",112,300,0,"ka"); add("h0",0,CH("h2"),"none","giây đầu",104,335,124)
q=CH("h2"); add("h1k",q+.02,CH("h3"),"up","Vu quy",1214,300,0,"ka"); add("h1a",q+.05,CH("h3"),"up","a traditional ceremony",1210,340,66); add("h1b",q+.30,CH("h3"),"up","<span style='opacity:.6'>the bride’s house</span>",1210,430,66); add("h1c",a(1,6.24) if 0 else 4.24,CH("h3"),"up","<span style='opacity:.36'>betel, tea, cakes…</span>",1210,520,66)
add("h3k",CH("h3"),H0,"none","Khách của bạn",112,300,0,"ka"); add("h3",CH("h3"),H0,"hit","giây thứ sáu",104,335,124)
add("b1",a(2,5.84),CH("c1"),"hit","Đừng lướt",-80,330,230)
W8=["Váy cưới","Mâm quả","Trầu cau","Giờ lành","Của hồi môn","Bánh phu thê","Áo dài","Rước dâu"]
for q,w in enumerate(W8): add(f"w{q}",a(2,9.10)+q*.48,a(2,15.02),"item",w,1225 if q%2==0 else 1560,225+(q//2)*145+(q%2)*46,60)
add("c1k",a(2,15.02),CH("c2"),"up","Bước một",1200,330,0,"ka"); add("c1",a(2,15.02),CH("c2"),"hit","Chọn",1190,360,250); add("c1s",a(2,15.50),CH("c2"),"up","<i>một điểm chung với khách</i>",1200,640,54)
L5=[("The dress",1.40),("The gift",2.04),("The betel",2.64),("The cake",3.32),("The lucky hour",4.02)]
for q,(w,x) in enumerate(L5): add(f"l{q}",a(3,x),a(3,6.90),"item",w,1310,270+100*q,82); add(f"s{q}",a(3,5.46)+q*.15,a(3,6.90),"strike",w,1310,270+100*q,82,"st")
add("c3",a(3,6.90),CH("k1"),"hit","The altar",-70,350,260)
add("k1k",CH("k1")+.03,CH("d1"),"none","Bước hai",None,352,0,"ka"); add("k1",CH("k1")+.03,CH("d1"),"hit","So sánh",None,380,290)
add("d1a",a(2,20.06),CH("d2"),"hit","Việt Nam",1190,320,170); add("d1b",a(2,21.16),CH("d2"),"hit","<i>phương Tây</i>",1190,500,150)
add("d4k",a(2,22.96),CH("e1"),"up","Điểm khác chính là",1200,330,0,"ka"); add("d4",a(2,23.64),CH("e1"),"hit","câu chuyện",-86,365,210)
add("e1k",CH("e1"),CH("k2"),"up","Bước ba, chốt",1250,240,0,"ka"); add("e1a",a(3,60.0),CH("k2"),"hit","You marry<br>a person.",1240,300,136); add("e1b",a(3,61.36),CH("k2"),"hit","<i>We marry<br>a family.</i>",1240,610,136)
add("k2k",CH("k2")+.03,CH("f1"),"none","Giờ ghép cả ba bước",None,352,0,"ka"); add("k2",CH("k2")+.03,CH("f1"),"hit","Diễn lại",None,380,290)
add("f5a",a(3,68.02),CH("g1"),"hit","You marry<br>a person.",80,330,120,"se wh"); add("f5b",a(3,69.54),CH("g1"),"hit","<i>We marry<br>a family.</i>",1430,330,120,"se wh")
add("g1",CH("g1")+.02,WIPE,"hit","Đến lượt bạn",None,370,270)
add("z1",WIPE+.03,END,"hit","Chọn",150,380,210); add("z2",WIPE+.43,END,"hit","So sánh",675,380,210); add("z3",WIPE+.83,END,"hit","Chốt",1385,380,210); add("z4",WIPE+1.25,END,"up","Bài tập: chọn “trầu cau”, viết câu chốt của bạn ở bình luận.",158,690,0,"bt")
CHAP=[(0,"Bản chán"),(H0,"Dừng lại"),(a(2,13.5),"Chọn"),(CH("k1"),"So sánh"),(CH("e1"),"Chốt"),(CH("k2"),"Diễn lại bản hay"),(CH("g1"),"Đến lượt bạn"),(END,"")]
SUB=[(.25,2.66,"Vu Quy is a traditional Vietnamese ceremony","Vu Quy là một nghi lễ truyền thống của Việt Nam"),(2.68,4.22,"held at the bride’s house,","được tổ chức tại nhà cô dâu,"),(4.24,8.2,"where the family prepares the betel, tea, cakes.","nơi gia đình chuẩn bị trầu cau, trà, bánh."),
(a(2,4.98),a(2,6.36),"Các bạn vừa định <em>lướt</em>, đúng không?",""),(a(2,6.38),a(2,7.55),"Khách của bạn cũng thế.",""),
(CH("c1"),a(2,10.96),"Và rõ ràng là chúng ta không thể nào nói <em>100%</em>,",""),(a(2,10.98),a(2,13.40),"nói tất cả những gì chúng ta có cho khách được.",""),(a(2,13.52),a(2,14.98),"Vậy thì rõ ràng chúng ta cần phải",""),(a(2,15.0),CH("c2")-.03,"giữ lại một <em>điểm chung</em> giữa chúng ta và khách.",""),
(CH("c2"),a(3,5.2),"The dress, the gift, the betel, the cake, the lucky hour.","Váy cưới, quà, trầu cau, bánh, giờ lành."),(a(3,5.38),a(3,7.85),"I will keep this one: <em>the altar</em>.","Tôi giữ lại thứ này: bàn thờ."),
(a(2,17.86),CH("d2")-.03,"Đám cưới giữa Việt Nam và phương Tây <em>khác nhau</em> ở điểm nào?",""),
(CH("d2"),CH("d3")-.03,"In a church wedding, the bride stands before an altar and faces <em>God</em>.","Trong đám cưới ở nhà thờ, cô dâu đứng trước bàn thờ và hướng về Chúa."),(CH("d3"),CH("d4")-.03,"In the north of Vietnam, the bride stands before an altar and faces <em>her ancestors</em>.","Ở miền Bắc Việt Nam, cô dâu đứng trước bàn thờ và hướng về tổ tiên."),
(CH("d4"),CH("e1")-.03,"Và điểm khác chính là <em>câu chuyện</em>.",""),
(CH("e1"),a(3,61.30),"You marry a person.","Các bạn cưới một người."),(a(3,61.32),CH("k2")-.03,"We marry <em>a family</em>.","Chúng tôi cưới cả một gia đình."),
(a(3,102.42),a(3,103.94),"Everyone, <em>come closer</em>.","Cả đoàn lại gần đây."),(a(3,103.96),CH("f2")-.03,"So today, let me show you two brides, both standing before an altar.","Hôm nay tôi cho mọi người xem hai cô dâu, cả hai đều đứng trước bàn thờ."),
(CH("f2"),CH("f3")-.03,"This bride is facing <em>God</em>.","Cô dâu này hướng về Chúa."),(CH("f3"),CH("fb")-.03,"This bride is facing <em>her ancestors</em>,","Cô dâu này hướng về tổ tiên,"),(CH("fb"),CH("f4")-.03,"the people who came before her.","những người đi trước cô."),
(CH("f4"),a(3,135.33),"Her family lights incense and tells them:","Gia đình cô thắp hương và thưa:"),(a(3,135.35),CH("f5")-.03,"<em>our girl today is getting married.</em>","hôm nay con gái nhà mình đi lấy chồng."),
(CH("f5"),a(3,69.30),"You marry a person.","Các bạn cưới một người."),(a(3,69.50),CH("g1")-.03,"We marry <em>a family</em>.","Chúng tôi cưới cả một gia đình."),
(CH("g1"),WIPE,"Cùng nhau <em>luyện tập</em> nhé!","")]
def src(x,tm):   # giây nguồn của khung hình lúc tm trong cảnh x
    s=x[3]+tm-x[0]
    for tc,d,p,q in WP:
        if p==x[0]: s+=d*ss((tm-tc+.22)/.44)
    return min(s,x[8])
if __name__=="__main__":
    for x in SH: print(x)
    print("H0",H0,"WIPE",WIPE,"END",END,"số cảnh",len(SH))
    for x in V:
        for tm in (x[0],x[1]-.02):
            s=src(x,tm); 
            if not [1 for g in SEG if g[1]==x[2] and g[2]-.02<=s<=g[3]+.001]: print("THIEU",x,round(s,2))
