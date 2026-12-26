import glob,os,time
def snap():
    r={}
    for f in glob.glob('/proc/[0-9]*/task/[0-9]*/stat'):
        try:
            s=open(f).read(); n=s[s.index('(')+1:s.rindex(')')]; v=s[s.rindex(')')+2:].split(); d=open(f[:-4]+'schedstat').read().split() if os.path.exists(f[:-4]+'schedstat') else [0,0,0]
            r[f.split('/')[4]]=(n,int(v[11]),int(v[12]),int(v[36]),int(v[16]),int(v[38]),int(d[0]),int(d[1]))
        except Exception: pass
    return r
def cpu(): return [list(map(int,l.split()[1:8])) for l in open('/proc/stat') if l[:4] in('cpu0','cpu1')]
def irq():
    o={}
    for l in open('/proc/interrupts'):
        w=l.split()
        if len(w)>3 and w[1].isdigit() and w[2].isdigit(): o[w[0]+' '+' '.join(w[3:])[-28:]]=(int(w[1]),int(w[2]))
    return o
a,c,q=snap(),cpu(),irq(); time.sleep(6); b,d,p=snap(),cpu(),irq()
for k in range(2): print('cpu%d user nice sys idle io irq soft'%k,[y-x for x,y in zip(c[k],d[k])])
l=[]
for t,v in b.items():
    o=a.get(t,(0,0,0,0,0,0,0,0)); l.append((v[1]+v[2]-o[1]-o[2],t,v[0],v[1]-o[1],v[2]-o[2],'core',v[3],'nice',v[4],'pol',v[5],'ran ms',(v[6]-o[6])//10**6,'waited ms',(v[7]-o[7])//10**6))
for x in sorted(l,reverse=True)[:14]: print(x)
print({k:(v[0]-q.get(k,(0,0))[0],v[1]-q.get(k,(0,0))[1]) for k,v in p.items() if sum(v)-sum(q.get(k,(0,0)))>200})
