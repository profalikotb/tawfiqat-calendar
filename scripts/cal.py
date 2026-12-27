# حساب جدولي للمقارنة
LEAP={2,5,7,10,13,16,18,21,24,26,29}
def h2j(y,m,d=1,L=LEAP):
    c,r=divmod(y-1,30); 
    return 1948440+c*10631+r*354+sum(1 for q in range(1,r+1) if q in L)+29*(m-1)+m//2+d-1
def j2jul(j):
    c=j+32082;d=(4*c+3)//1461;e=c-1461*d//4;m=(5*e+2)//153
    return d-4800+m//10,m+3-12*(m//10),e-(153*m+2)//5+1
def j2greg(j):
    a=j+32044;b=(4*a+3)//146097;c=a-146097*b//4;d=(4*c+3)//1461;e=c-1461*d//4;m=(5*e+2)//153
    return 100*b+d-4800+m//10,m+3-12*(m//10),e-(153*m+2)//5+1
def j2copt(j):
    n=j-1825030; y=(4*n+1463)//1461; doy=n-(365*(y-1)+y//4); return y,doy//30+1,doy%30+1
def wd(j): return (j+1)%7 # 0=احد
if __name__=='__main__':
    j=h2j(1,1);print(j,j2jul(j),j2copt(j),wd(j)); j=h2j(1,3);print(j2jul(j),j2copt(j),wd(j)); j=h2j(1477,1);print(j2greg(j),j2copt(j),wd(j))
