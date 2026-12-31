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
S=[("hook","hook",lin(294.30,299.63)),
("r1","room",lin(.78,2.40)),("r2","room",lin(3.14,5.90)),
("khang","khang",lin(25.40,27.97)),
("r3","room",ramp(5.90,G+[14.70])),
("wipe","wipe",lin(.80,1.70)),
("t1","t1",lin(6.42,17.65)),("t2","t2",lin(27.23,43.70)),("t3","t3",lin(334.13,346.44)),("t4","hook",lin(294.30,302.18))]
n=sum(len(s[2]) for s in S);END=2160-n
S.append(("end","end",list(353.20+.66*(1-(1-np.linspace(0,1,END))**1.6))))
T={};k=0
for a,_,l in S:T[a]=(k,len(l));k+=len(l)
N=k
if __name__=="__main__":
    for a in T:print(a,round(T[a][0]/30,2),T[a][1],round(T[a][1]/30,2))
    print(N,N/30)
