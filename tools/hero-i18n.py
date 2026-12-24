#!/usr/bin/env python3
"""첫 화면 그림(assets/img/hero/*.svg)의 글자 패스를 일본어 · 영어로 바꾼 -ja / -en 판을 만듦. 필요: fontTools, Noto Sans CJK (/usr/share/fonts/opentype/noto). 실행: python3 tools/hero-i18n.py"""
import re,sys,math
def paths(svg):
    return [(m.start(),m.end(),m.group(0)) for m in re.finditer(r'<path[^>]*>',svg)]
def pts_of(d):
    subs=[];cur=None
    for cmd,args in re.findall(r'([MLZ])([^MLZ]*)',d):
        nums=[float(x) for x in re.findall(r'-?\d*\.?\d+(?:e-?\d+)?',args)]
        if cmd=='M': cur=[(nums[0],nums[1])]; subs.append(cur); nums=nums[2:]; 
        if cmd in 'ML':
            for i in range(0,len(nums),2): cur.append((nums[i],nums[i+1]))
    return subs
def frame(base_d):
    P=[p for s in pts_of(base_d) for p in s]
    L=min(P,key=lambda p:p[0]);R=max(P,key=lambda p:p[0]);B=max(P,key=lambda p:p[1]);T=min(P,key=lambda p:p[1])
    def n(v):l=math.hypot(*v);return (v[0]/l,v[1]/l)
    u=n((B[0]-L[0],B[1]-L[1]));v=n((R[0]-B[0],R[1]-B[1]))
    return u,v
def to_plane(p,u,v):
    # p = x*u + y*(-v)  -> solve
    a,b,c,d=u[0],-v[0],u[1],-v[1];det=a*d-b*c
    return ((d*p[0]-b*p[1])/det,(-c*p[0]+a*p[1])/det)
def from_plane(x,y,u,v): return (x*u[0]-y*v[0], x*u[1]-y*v[1])
import re,sys,math,json

from fontTools.ttLib import TTCollection
from fontTools.pens.recordingPen import RecordingPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.boundsPen import BoundsPen
FONTS={}
def font(w):
    if w not in FONTS:
        c=TTCollection('/usr/share/fonts/opentype/noto/NotoSansCJK-%s.ttc'%w); FONTS[w]=c.fonts[0]
    return FONTS[w]
def shape(text,w,track=0):
    f=font(w);cmap=f.getBestCmap();gs=f.getGlyphSet();hm=f['hmtx']
    rec=RecordingPen();x=0;upm=f['head'].unitsPerEm
    for ch in text:
        g=cmap.get(ord(ch))
        if g is None: g=cmap.get(ord(' '))
        tp=TransformPen(rec,(1,0,0,-1,x,0))  # y down
        gs[g].draw(tp); x+=hm[g][0]+track*upm
    bp=BoundsPen(gs);rec.replay(bp)
    return rec,bp.bounds,upm
def build(svgfile,repl,out):
    s=open(svgfile).read();ps=paths(s)
    base=re.search(r'\sd="([^"]*)"',ps[0][2]).group(1);u,v=frame(base)
    edits=[]
    for idx,(text,w,maxw) in repl.items():
        a,b,tag=ps[idx];d=re.search(r'\sd="([^"]*)"',tag).group(1)
        q=[to_plane(p,u,v) for sp in pts_of(d) for p in sp]
        x0=min(x for x,_ in q);x1=max(x for x,_ in q);y0=min(y for _,y in q);y1=max(y for _,y in q)
        h=y1-y0;rec,(bx0,by0,bx1,by1),upm=shape(text,w)
        k=h/(by1-by0)
        width=(bx1-bx0)*k;lim=(x1-x0)*maxw
        if width>lim: k*=lim/width
        # place: ink left at x0, ink bottom at y1 (baseline-ish alignment)
        ox=x0-bx0*k; oy=y1-by1*k
        # plane -> svg affine: X = x*u - y*v ; x=ox+k*gx, y=oy+k*gy
        A=(k*u[0],k*u[1],-k*v[0],-k*v[1],ox*u[0]-oy*v[0],ox*u[1]-oy*v[1])
        sp=SVGPathPen(None,ntos=lambda n:('%.1f'%n).rstrip('0').rstrip('.'))
        rec.replay(TransformPen(sp,A))
        nd=sp.getCommands()
        newtag=re.sub(r'\sd="[^"]*"',' d="'+nd+'"',tag)
        edits.append((a,b,newtag))
    for a,b,t in sorted(edits,reverse=True): s=s[:a]+t+s[b:]
    open(out,'w').write(s)
CFG={
 'books':{1:('トークの文字量','Bold',1.3),2:('星の王子さま 2.3冊','Black',0.98),3:('合計 115,077字','Medium',1.3)},
 'bubbles':{1:('トークの吹き出し','Bold',1.3),2:('15,101件','Black',1.1),3:('積むとマンション約46階分','Medium',1.15)},
 'chicken':{1:('トークの割り勘','Bold',1.3),2:('チキン 173羽','Black',1.1),3:('割り勘の推定額 約45万円','Medium',1.15)},
 'graph':{1:('トークの気分グラフ','Bold',1.3),2:('12月','Black',1.2),3:('いちばん楽しかった月','Medium',1.3),6:('1月','Medium',1.3),7:('5月','Medium',1.3),8:('9月','Medium',1.3),9:('12月','Bold',1.3)},
 'talker':{1:('おしゃべり王','Bold',1.3),2:('ゆうき','Black',1.4),3:('39,767字 · 34.6%','Medium',1.3),15:('はると','Medium',1.4),16:('ゆうき','Bold',1.4),17:('みお','Medium',1.4)},
}
EN={
 'books':{1:('Our chat, in words','Bold',1.3),2:('2.3 Little Princes','Black',0.98),3:('115,077 characters','Medium',1.3)},
 'bubbles':{1:('Our chat bubbles','Bold',1.3),2:('15,101','Black',1.1),3:('Stacked: a 46-floor tower','Medium',1.15)},
 'chicken':{1:('Our chat, settled up','Bold',1.3),2:('173 chickens','Black',1.1),3:('About $3,400 split','Medium',1.15)},
 'graph':{1:('Our mood graph','Bold',1.3),2:('Dec','Black',1.2),3:('Our happiest month','Medium',1.3),6:('Jan','Medium',1.3),7:('May','Medium',1.3),8:('Sep','Medium',1.3),9:('Dec','Bold',1.3)},
 'talker':{1:('Top talker','Bold',1.3),2:('Jamie','Black',1.4),3:('39,767 chars · 34.6%','Medium',1.3),15:('Alex','Medium',1.4),16:('Jamie','Bold',1.4),17:('Sam','Medium',1.4)},
}
if __name__=='__main__':
    import os
    H=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','assets','img','hero')+'/'
    for f,r in CFG.items(): build(H+f+'.svg',r,H+f+'-ja.svg')
    for f,r in EN.items(): build(H+f+'.svg',r,H+f+'-en.svg')
