"""Merangkum hasil peluang.sh: malam jatuh tiap permainan dan peluang masih bertahan setelah malam ke-n. Pakai: python peluang.py <folder>"""
import re,sys,glob,os,collections
G=collections.defaultdict(list)
for f in sorted(glob.glob(sys.argv[1]+'/*.txt')):
    t=open(f,encoding='utf8',errors='replace').read();g=os.path.basename(f).split('-')[0]
    F=[int(x) for x in re.findall(r'fajar (\d+) ',t)];k='KALAH' in t;m=re.search(r'KAMU jatuh m(\d+)',t);e=re.search(r'error: (\d+)',t)
    if not e or e[1]!='0': print('periksa',f,t[-300:]);
    if not F and not k: continue
    G[g].append((max(F or [0]),(int(m[1]) if m else max(F or [0])+1) if k else None))
for g,L in G.items():
    print(g,len(L),'permainan, jatuh di malam',sorted(b for a,b in L if b),'belum jatuh',[a for a,b in L if not b])
    p=1;o=[]
    for n in range(1,21):
        ikut=[x for x in L if (x[1] or 0)>=n or (x[1] is None and x[0]>=n)]
        if not ikut: break
        j=sum(x[1]==n for x in ikut);p*=1-j/len(ikut);o.append(f'{n}: jatuh {j}/{len(ikut)}, masih hidup {p:.0%}')
    print('  '+'\n  '.join(o))
