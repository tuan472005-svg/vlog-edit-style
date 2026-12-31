# dòng thời gian chung cho hình và tiếng (30 khung/giây)
import numpy as np
FPS=30
def ramp(t0,marks,speed=2.5):   # đoạn liên tục có tua nhanh khoảng lặng
    out=[];t=t0;end=marks[-1]
    gaps=marks[:-1]
    while t<end-1e-6:
        out.append(t);t+=(speed if any(a<=t<b for a,b in gaps) else 1)/FPS
    return out
lin=lambda a,b:[a+i/FPS for i in range(round((b-a)*FPS))]
G=[(11.60,11.86),(12.60,13.00),(13.36,13.78)]
# quãng nghỉ cần rút: (đầu, cuối, giữ lại bao nhiêu giây, True = nhảy cắt ở giữa / False = lướt nhanh qua)
GAP={"t2":[(33.59,34.26,.36,True)],"t3":[(227.78,228.27,.30,False),(233.22,233.92,.36,True),(234.86,235.25,.24,False)],"t4":[(295.96,296.39,.27,False)]};GAP["hook"]=GAP["t4"]
RNG={"hook":(294.30,299.63),"t1":(6.42,17.65),"t2":(27.23,43.70),"t3":(226.97,239.14),"t4":(294.30,302.18)}
def warp(k):
    a,b=RNG[k];X=[0.];Y=[a];x=0.;p=a
    for g0,g1,kp,jump in GAP.get(k,[]):
        x+=g0-p;X.append(x);Y.append(g0)
        if jump:X+=[x+kp/2-1e-6,x+kp/2];Y+=[g0+kp/2,g1-kp/2]
        x+=kp;X.append(x);Y.append(g1);p=g1
    x+=b-p;X.append(x);Y.append(b);return [float(np.interp(i/FPS,X,Y)) for i in range(round(x*FPS))]
S=[("hook","hook",warp("hook")),
("r1","room",lin(.78,2.40)),("r2","room",lin(3.14,5.90)),
("khang","khang",lin(25.40,27.97)),
("r3","room",ramp(5.90,G+[14.70])),
("wipe","wipe",lin(.80,1.70)),
("t1","t1",warp("t1")),("t2","t2",warp("t2")),("t3","t3b",warp("t3")),("t4","hook",warp("t4"))]
n=sum(len(s[2]) for s in S);END=83
S.append(("end","end",list(353.20+.66*(1-(1-np.linspace(0,1,END))**1.6))))
T={};k=0
for a,_,l in S:T[a]=(k,len(l));k+=len(l)
N=k
if __name__=="__main__":
    for a in T:print(a,round(T[a][0]/30,2),T[a][1],round(T[a][1]/30,2))
    print(N,N/30)
