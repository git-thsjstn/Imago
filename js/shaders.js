/* Imago: GLSL sources.
   Every body part is a family of strands. One vertex shader draws any family; the
   strand() function that gives a strand its path is swapped in per part type.
   There are no vertex buffers: gl_InstanceID is the strand, gl_VertexID the step along it. */
'use strict';
window.IM = window.IM || {};

IM.GL_HEAD = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
#define TAU 6.28318530718
#define PI 3.14159265359
`;

/* ---------- strand paths, one per part type ---------- */
/* In scope: s 0..1 along the strand, K strand index, U = K/count, H and G random vec4s,
   uA(x y w h) uB(depth shape twist spin) uC(bend spread gather drive) uD(count seed delay lengthVariation)
   uG(parts arc _ _), E(f, age) = spectrum ripple at frequency f. */
IM.PATHS = {
  vessel: `
  float len=mix(1.,.22+.78*H.x,uD.w),v=(1.-len)*H.y+len*s;
  float a=TAU*fract(K*.61803398875);
  a+=uC.z*sin(a*max(1.,uG.x))/max(1.,uG.x)*1.0;
  a+=uB.z*TAU*(v-.5)+uB.w;
  float R=prof(v)*mix(1.,sqrt(.06+.94*H.z),uC.y);
  R*=1.+uC.w*.26*(.4+.6*sin(v*PI))+E(v,abs(v-.5)*.5+G.z*.02)*.8;
  return vec3(uA.x+uA.z*R*cos(a)+uC.x*.3*sin(v*PI),uA.y+uA.w*(.5-v),uA.z*uB.x*R*sin(a));`,

  nest: `
  float dir=H.w>.5?1.:-1.;
  float a=TAU*(s*mix(1.,.3+.7*H.x,uD.w)+H.y)+uB.w*(.4+1.4*H.z)*dir;
  float r=(.22+.78*pow(H.x,.75))*(1.+uC.x*.22*sin(a*(2.+floor(H.z*4.))+uClock.x*.7*dir+H.w*TAU));
  r*=1.+uC.w*.38+E(fract(H.z*3.1),.04)*.55;
  vec3 q=vec3(cos(a),0.,sin(a))*r;
  float tx=(G.x-.5)*PI*uC.y+uB.z*.5,tz=(G.y-.5)*PI*uC.y*.7;
  q.yz=mat2(cos(tx),sin(tx),-sin(tx),cos(tx))*q.yz;
  q.xy=mat2(cos(tz),sin(tz),-sin(tz),cos(tz))*q.xy;
  q.y+=(G.z-.5)*(1.-uC.y)*1.4*(1.-H.x);
  return vec3(uA.x,uA.y,0.)+q*vec3(uA.z,uA.w*.5,uA.z*uB.x);`,

  plume: `
  float L=mix(1.,.35+.65*H.y,uD.w)*(1.+uC.w*.45+E(H.x,.05)*.6);
  float e=pow(max(s,1e-4),max(.12,uC.x));
  float sw=sin(uClock.x*.6+H.x*3.+s*2.5)*.035*s;
  float x=uA.x+uA.z*mix(1.-uC.y,1.,H.x)*e+uB.z*.14*sin(s*PI*1.5+H.w*2.)*s+sw;
  float y=uA.y+uA.w*L*(s*(1.+uG.y)-uG.y*1.75*s*s);
  return vec3(x,y,uA.z*uB.x*sin(H.z*TAU)*e*.6);`,

  halo: `
  float m=floor(uG.x+.5),k=m<1.?U:(floor(H.x*m)+.5)/m;
  float dir=(m>0.&&mod(floor(H.x*m),2.)<.5)?1.:-1.;
  float a=TAU*(s*mix(1.,.2+.8*H.z,uD.w)+H.y)+uB.w*dir;
  float f=abs(fract(a/TAU+.25)*2.-1.);
  float r=m<1.?mix(1.-uC.y,1.,k):1.+uC.y*(k-.5)*.6+(uC.z>0.?sin((G.x*2.-1.)*PI*.5)*.5*(.012+uC.z*.12):(G.x-.5)*.022);
  r*=1.+uC.w*.12+E(f,k*.35)*.42;
  float yy=r*sin(a)*uA.w*.5,b=uC.x*PI*.5;
  return vec3(uA.x+uA.z*r*cos(a),uA.y+yy*cos(b)+(m<1.?0.:(k-.5)*uB.z*.3),yy*sin(b)*uB.x*uA.z/max(.01,uA.w*.5)+(k-.5)*uB.x*.12);`,

  petal: `
  float m=max(1.,floor(uG.x+.5)),i=mod(K,m),c=m<2.?0.:(uC.y>.98?i/m:(i+.5)/m-.5);
  float side=sin((fract(H.x*7.13+K*.61803)*2.-1.)*PI*.5);
  float L=uA.w*mix(1.,.72+.28*H.z,uD.w)*(1.+uC.w*.28);
  float R=prof(s)*(1.+E(s,s*.3)*.9);
  vec2 q=vec2(side*uA.z*R*.5,L*s);
  float b=uC.x*s*s+uC.z*side*.5*s;
  q=mat2(cos(b),-sin(b),sin(b),cos(b))*q;
  float an=(uG.y+c*uC.y)*TAU+uB.w+uB.z*.35*s+uC.w*.10*(c<0.?-1.:1.)+sin(uClock.x*.45+i*1.7)*.03;
  q=mat2(cos(an),-sin(an),sin(an),cos(an))*q;
  return vec3(uA.x+q.x,uA.y+q.y,uA.z*uB.x*R*sqrt(max(0.,1.-side*side))*(G.x<.5?.5:-.5));`,

  web: `
  float a=TAU*U+uB.w,M=uB.z+uC.w*.10+.02*sin(uClock.x*.21);
  float b=a*M;
  float f1=abs(fract(a/TAU)*2.-1.),f2=abs(fract(b/TAU)*2.-1.);
  vec2 p1=vec2(sin(a),cos(a))*(1.+E(f1,.02)*.35),p2=vec2(sin(b),cos(b))*(1.+E(f2,.02)*.35);
  vec2 q=mix(p1,p2,s);
  q*=1.-uC.x*sin(PI*s);
  q+=vec2(-(p2-p1).y,(p2-p1).x)*uC.z*.35*sin(PI*s)*(H.x-.5);
  return vec3(uA.x+q.x*uA.z,uA.y+q.y*uA.w*.5,uB.x*uA.z*(H.y-.5+uC.y)*sin(PI*s));`,

  strata: `
  float row=U,x=uFold.y>.5?s:s*2.-1.,ax=abs(x);
  float v=mix(spec(ax,row),memo(ax,row),uGrow.w);
  float hump=.16*sin(ax*7.+row*9.+uClock.x*.25)*sin(ax*3.-row*5.)+.12;
  float win=smoothstep(1.02,.55,ax);
  float y=(v*(1.+uC.w*.6)*1.25*uNoise.w+hump*uC.z)*uC.x*win;
  return vec3(uA.x+x*uA.z*(1.+.12*(row-.5)*uC.y),uA.y+y,(.5-row)*uA.w+uB.x*0.);`,

  helix: `
  float m=max(1.,floor(uG.x+.5)),j=mod(K,m),v=(1.-mix(1.,.3+.7*H.x,uD.w))*H.y+mix(1.,.3+.7*H.x,uD.w)*s;
  float a=TAU*j/m+uB.z*TAU*v+uB.w,b=TAU*G.x+v*TAU*(2.+uC.x*4.)+uB.w*1.5;
  float R=prof(v)*(1.+uC.w*.3+E(v,abs(v-.5)*.5)*.7),tr=uC.y*.45*sqrt(G.y)*(.4+.6*R);
  vec3 q=vec3(cos(a)*R+cos(b)*tr,0.,sin(a)*R+sin(b)*tr);
  return vec3(uA.x+q.x*uA.z,uA.y+uA.w*(.5-v),q.z*uA.z*uB.x);`,

  knot: `
  float p=max(1.,floor(uG.x+.5)),q=floor(uB.z+.5);
  float t=TAU*(s*mix(1.,.15+.85*H.x,uD.w)+H.y);
  float r=1.+.42*cos(q*t)*(1.+uC.w*.35),o=uC.y*.34*sqrt(G.y),b=G.x*TAU+t*(1.+uC.x*3.);
  r+=E(abs(fract(q*t/TAU)*2.-1.),.05)*.45;
  float an=p*t+uB.w;
  vec3 k=vec3((r+cos(b)*o)*cos(an),.55*sin(q*t)*(1.+uC.w*.35)+sin(b)*o,(r+cos(b)*o)*sin(an));
  return vec3(uA.x,uA.y,0.)+k*vec3(uA.z,uA.w*.5,uA.z*uB.x)*.72;`,

  tendril: `
  float a=TAU*fract(K*.61803398875)+uB.w,r=mix(1.,sqrt(H.y),uC.y);
  float L=uA.w*mix(1.,.3+.7*H.z,uD.w)*(1.+uC.w*.22);
  float ph=s*TAU*1.15-uClock.x*1.7+floor(a*2.)*.9+H.w*.8;
  float wv=uC.x*.16*s*(sin(ph)+.4*sin(ph*2.3+G.x*TAU))*(1.+uC.w)+E(s,s*.4)*.12*s;
  float rr=r*(1.-uB.z*.8*s);
  return vec3(uA.x+uA.z*rr*cos(a)+wv,uA.y-L*s,uA.z*uB.x*rr*sin(a)+wv*.7);`,

  ray: `
  float z=1.-2.*U,a=TAU*fract(K*.61803398875)+uB.w,q=sqrt(max(0.,1.-z*z));
  vec3 d=vec3(q*cos(a),z,q*sin(a));
  if(uC.y<.5){float an=TAU*fract(K*.61803398875);d=vec3(sin(an),cos(an),(H.z-.5)*uC.y);}
  float f=abs(fract(atan(d.x,d.y)/TAU)*2.-1.);
  float L=uA.w*mix(1.,.18+.82*H.x*H.x,uD.w)*(.42+uC.w*.8+E(f,s*.12)*1.5);
  float t=uA.z*(1.+uC.w*.12)+L*s,b=uC.x*s*s*1.2+uB.z*.5*s;
  vec3 p=d*t;p.xy=mat2(cos(b),-sin(b),sin(b),cos(b))*p.xy;
  p.z*=uB.x;
  return vec3(uA.x,uA.y,0.)+p;`
};

IM.strandVS = path => IM.GL_HEAD + `
uniform sampler2D uHist,uImp,uProf,uPal;
uniform vec4 uView,uRot,uClock,uGrow,uNoise,uFold,uPx,uLook,uCol,uBeat,uTouch;
uniform vec4 uPtr[4],uShock[3];
uniform vec4 uA,uB,uC,uD,uE,uG,uI;
uniform int uMode,uSeg;
out vec3 vCol;out float vSide;
vec4 H,G;float K,U;
uvec4 pcg(uvec4 v){v=v*1664525u+1013904223u;v.x+=v.y*v.w;v.y+=v.z*v.x;v.z+=v.x*v.y;v.w+=v.y*v.z;v^=v>>16u;v.x+=v.y*v.w;v.y+=v.z*v.x;v.z+=v.x*v.y;v.w+=v.y*v.z;return v;}
vec4 rnd(float a,float b,float c){return vec4(pcg(uvec4(uint(a),uint(b),uint(c),7u)))/4294967295.;}
float prof(float v){return texture(uProf,vec2(clamp(v,0.,1.)*.9921875+.00390625,(uB.y+.5)/16.)).r;}
float spec(float f,float age){return texture(uHist,vec2(f*.97+.015,uClock.z-age*.96)).r;}
float memo(float f,float m){return texture(uImp,vec2(f*.97+.015,m)).r;}
float E(float f,float age){return (mix(.4*spec(f,age)+.3*spec(abs(f-.05),age)+.3*spec(min(1.,f+.05),age),memo(f,U),uGrow.w)-.12)*uNoise.w*.5;}
vec3 strand(float s){${path}
}
vec3 body(float s){
  vec3 p=strand(s);
  vec3 q=p*uNoise.z;float t=uNoise.y;
  vec3 d=vec3(sin(q.y*1.7+t+1.2*sin(q.z*1.3-t*.7+H.x*.6)),.6*sin(q.x*1.9-t*.8+sin(q.y*1.1+t*.5)),sin(q.x*1.3+q.y*1.5+t*.6));
  p+=d*(uNoise.x*(.10+.10*H.y)+pow(G.w,14.)*uLook.w*.5*(.3+s));
  p.xz=vec2(p.x*uRot.x+p.z*uRot.y,p.z*uRot.x-p.x*uRot.y);
  p.yz=vec2(p.y*uRot.z-p.z*uRot.w,p.z*uRot.z+p.y*uRot.w);
  float ad=length(p.xy-vec2(0.,uGrow.y));
  float pw=exp(-pow((ad-uBeat.y*1.5)*5.,2.))*uBeat.z;
  p.xy+=(p.xy-vec2(0.,uGrow.y))*pw*.06;
  for(int i=0;i<3;i++){vec4 k=uShock[i];if(k.w>.001){vec2 v=p.xy-k.xy;float l=length(v)+1e-4,g=exp(-pow((l-k.z)*6.,2.))*k.w;p.xy+=v/l*g*.22;p.z+=g*.12*(H.x-.5);}}
  for(int i=0;i<4;i++){vec4 k=uPtr[i];if(abs(k.z)>.002){vec2 v=p.xy-k.xy;float l=length(v)+1e-4,g=exp(-l*l/(uTouch.x*uTouch.x))*k.z;
    if(k.w<1.5)p.xy-=v*g*.78;
    else if(k.w<2.5)p.xy+=v/l*g*uTouch.x*.75;
    else if(k.w<3.5){float an=g*2.4;p.xy=k.xy+mat2(cos(an),-sin(an),sin(an),cos(an))*v;}
    else p.xy+=vec2(sin(uClock.x*46.+s*24.+H.x*6.),cos(uClock.x*39.+s*17.))*g*.035;}}
  return p;
}
vec2 proj(vec3 p,int c){
  vec2 q=p.xy/max(.25,1.-p.z*uFold.w*.5);
  int r=c;if(uFold.y>.5){if((c&1)==1)q.x=-q.x;r=c>>1;}
  float a=float(r)*TAU/max(1.,uFold.x)+uFold.z;
  q=vec2(q.x*cos(a)-q.y*sin(a),q.x*sin(a)+q.y*cos(a));
  return q*uView.xy+uView.zw;
}
void main(){
  int copies=max(1,int(uFold.x))*(uFold.y>.5?2:1);
  int c=gl_InstanceID%copies;K=float(gl_InstanceID/copies);
  float n=max(1.,floor(uD.x/float(copies)));
  float s=0.,tail=1.,live=1.;
  if(uMode==2){
    vec4 r=rnd(K,uD.y,91.);float ph=uClock.w*(.35+.65*r.x)+r.y,cy=floor(ph);
    vec4 r2=rnd(K,cy,uD.y+17.);K=floor(r2.x*n);
    float j=float(gl_VertexID);s=fract(ph)*1.12-.06;if(r2.y>.5)s=1.-s;s+=(r2.y>.5?1.:-1.)*j*.0105*(1.+j*.05);
    tail=pow(1.-j/15.,3.2)*(j<.5?1.:.6);if(s<0.||s>1.)tail=0.;
    tail*=smoothstep(0.,.08,fract(ph))*smoothstep(1.,.85,fract(ph));
  }
  U=(K+.5)/n;H=rnd(K,uD.y,1.);G=rnd(K,uD.y,2.);
  live=mix(1.,texture(uImp,vec2(.5,U)).g,uGrow.w);
  float g=clamp((uGrow.x-uD.z*.68)/.32,0.,1.);
  float shade=1.;
  if(uMode==0){
    int i=gl_VertexID>>1;vSide=float(gl_VertexID&1)*2.-1.;
    s=float(i)/float(uSeg);
    vec3 p=body(s),p2=body(s+.4/float(uSeg));
    vec2 a=proj(p,c),d=(proj(p2,c)-a)*uPx.xy;
    vec2 nr=vec2(-d.y,d.x)/max(1e-5,length(d));
    float w=uE.w*uLook.x*(.45+1.1*G.x*G.x)*uPx.z,hw=max(w,.85);
    gl_Position=vec4(a+nr*vSide*hw/uPx.xy,0.,1.);
    float sd=uI.x>.5?1.-s:s;
    float vis=smoothstep(G.y*.72,G.y*.72+.28,g)*(1.-smoothstep(g*1.35-.35,g*1.35,sd));
    float glint=pow(.5+.5*sin(TAU*(s*(1.+2.*H.z)-uClock.x*.16*(.5+H.x)+H.y)),6.);
    shade=(.16+1.7*H.w*H.w*H.w*H.w)*(.62+1.1*glint)*vis*(w/hw)*uLook.y;
    shade*=smoothstep(0.,.03,s)*smoothstep(1.,.97,s);
    float ad=length(p.xy-vec2(0.,uGrow.y));
    shade*=1.+uI.z*2.6*exp(-pow((ad-uBeat.y*1.5)*4.,2.))*uBeat.z;
    shade*=mix(1.,smoothstep(-.6,.5,p.z/max(.05,uA.z*uB.x)),uLook.z);
  }else{
    float sz;vec4 r=rnd(K*31.+float(gl_VertexID),uD.y,5.);
    if(uMode==1){
      s=fract((float(gl_VertexID)+r.x*.35)/float(uSeg)+uTouch.y*(.3+.9*H.z)+H.y);
      if(uD.w>0.)s=clamp(s,.004,.996);
    }
    vec3 p=body(clamp(s,0.,1.));
    float sg=clamp((uGrow.x-uD.z*.68+.30)/.34,0.,1.);
    vec2 a=proj(p,c);
    float ad=length(p.xy-vec2(0.,uGrow.y));
    float hot=1.+uI.z*2.2*exp(-pow((ad-uBeat.y*1.5)*4.,2.))*uBeat.z;
    if(uMode==1){
      float big=pow(r.y,18.);
      float tw=mix(1.,.25+1.9*pow(.5+.5*sin(uClock.x*(3.+14.*r.z)+r.w*TAU),3.),clamp(uI.w*(.35+uBeat.w),0.,1.));
      sz=uTouch.z*(1.12+.8*r.z+5.4*big)*uPx.z;
      shade=uI.y*(.13+1.1*r.w*r.w*r.w+2.8*big)*tw*smoothstep(G.y*.7,G.y*.7+.3,sg)*hot;
      p.xy+=(1.-sg)*(r.xy-.5)*.25;a=proj(p,c);
    }else{
      sz=uTouch.w*(10.*pow(tail,.8)+2.)*uPx.z;shade=4.6*tail*sg*(.55+uBeat.w*.5)*hot;
    }
    float px=max(sz,1.6);shade*=min(1.,(sz*sz)/(px*px));
    gl_PointSize=min(px*2.2,220.);gl_Position=vec4(a,0.,1.);vSide=0.;
  }
  float ct=mix(uE.y,uE.z,mix(s,U,uCol.w))+(H.y-.5)*uCol.y+uCol.x;
  vec3 col=pow(texture(uPal,vec2(ct,.5)).rgb,vec3(2.2));
  if(uMode==2)col=mix(col,vec3(1.,.96,.9),.45);
  vCol=col*shade*uE.x*live*uCol.z*(uMode==0?uPx.w:mix(1.,uPx.w,.35));
}`;

IM.strandFS = IM.GL_HEAD + `
uniform int uMode;in vec3 vCol;in float vSide;out vec4 o;
void main(){
  float a;
  if(uMode==0)a=exp(-vSide*vSide*2.6);
  else{vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;a=(exp(-r*14.)+.22*exp(-r*3.2))*(1.-r);}
  o=vec4(vCol*a,1.);
}`;

/* ---------- free dust and engraved words ---------- */
IM.dustVS = IM.GL_HEAD + `
uniform vec4 uView,uRot,uClock,uPx,uBeat,uDust,uDust2;uniform vec4 uShock[3];uniform sampler2D uPal;
out vec3 vCol;out float vSoft;
uvec4 pcg(uvec4 v){v=v*1664525u+1013904223u;v.x+=v.y*v.w;v.y+=v.z*v.x;v.z+=v.x*v.y;v.w+=v.y*v.z;v^=v>>16u;v.x+=v.y*v.w;v.y+=v.z*v.x;v.z+=v.x*v.y;v.w+=v.y*v.z;return v;}
void main(){
  vec4 r=vec4(pcg(uvec4(uint(gl_VertexID),3u,11u,29u)))/4294967295.;
  vec4 q=vec4(pcg(uvec4(uint(gl_VertexID),5u,71u,9u)))/4294967295.;
  vec3 p=vec3(r.x*2.-1.,fract(r.y+uDust.z*(.3+.7*q.x))*2.-1.,r.z*2.-1.);
  p.xy*=uDust2.xy;p.x+=.05*sin(uClock.x*.2+r.w*TAU+p.y*3.);
  p.x+=uRot.y*p.z*.7;p.y+=uRot.w*p.z*.5;
  for(int i=0;i<3;i++){vec4 k=uShock[i];if(k.w>.001){vec2 v=p.xy-k.xy;float l=length(v)+1e-4;p.xy+=v/l*exp(-pow((l-k.z)*4.,2.))*k.w*.2;}}
  float bk=step(1.-.035*uDust.y,q.w)*step(.001,uDust.y);
  float sz=mix(1.1+2.2*q.y*q.y,(16.+30.*q.y)*uDust2.z,bk)*uPx.z;
  float tw=.4+.6*sin(uClock.x*(.6+3.*q.z)+r.w*TAU)+uBeat.w*q.z*1.2;
  float b=mix(.34*q.x*q.x*q.x+.03,.021*(.4+q.x),bk)*max(0.,tw)*uDust.w;
  float px=max(sz,1.6);b*=min(1.,sz*sz/(px*px));
  if(r.w>uDust.x&&bk<.5)b=0.;
  vCol=mix(vec3(1.,.95,.88),pow(texture(uPal,vec2(q.y,.5)).rgb,vec3(2.2)),mix(.55,.9,bk))*b*3.;vSoft=bk;
  gl_PointSize=min(px*2.2,160.);gl_Position=vec4(p.xy*uView.xy+uView.zw,0.,1.);
}`;
IM.wordVS = IM.GL_HEAD + `
layout(location=0) in vec2 aP;
uniform vec4 uView,uClock,uPx,uBeat,uWord,uWord2;uniform vec4 uShock[3];uniform sampler2D uPal;
out vec3 vCol;out float vSoft;
uvec4 pcg(uvec4 v){v=v*1664525u+1013904223u;v.x+=v.y*v.w;v.y+=v.z*v.x;v.z+=v.x*v.y;v.w+=v.y*v.z;v^=v>>16u;v.x+=v.y*v.w;v.y+=v.z*v.x;v.z+=v.x*v.y;v.w+=v.y*v.z;return v;}
void main(){
  vec4 r=vec4(pcg(uvec4(uint(gl_VertexID),13u,7u,2u)))/4294967295.;
  float t=uClock.x,sc=uWord.w*(.004+.10*r.w*r.w*uBeat.x)+(1.-uWord2.x)*.5*(.2+r.w);
  vec2 p=aP*uWord.z+uWord.xy+vec2(sin(t*.7+r.x*TAU),cos(t*.9+r.y*TAU))*sc;
  for(int i=0;i<3;i++){vec4 k=uShock[i];if(k.w>.001){vec2 v=p-k.xy;float l=length(v)+1e-4;p+=v/l*exp(-pow((l-k.z)*6.,2.))*k.w*.2;}}
  float sz=(1.2+1.6*r.z+4.*pow(r.x,24.))*uPx.z*uWord2.y;
  float b=(.25+.9*r.y*r.y)*(.6+.4*sin(t*(2.+6.*r.z)+r.w*TAU)+uBeat.w*.6)*uWord2.x;
  float px=max(sz,1.6);b*=min(1.,sz*sz/(px*px));
  vCol=mix(vec3(1.,.96,.9),pow(texture(uPal,vec2(uWord2.z+(r.x-.5)*.2,.5)).rgb,vec3(2.2)),.6)*b*uWord2.w;vSoft=0.;
  gl_PointSize=min(px*2.2,60.);gl_Position=vec4(p*uView.xy+uView.zw,0.,1.);
}`;
IM.dustFS = IM.GL_HEAD + `
in vec3 vCol;in float vSoft;out vec4 o;
void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;
  float a=mix(exp(-r*12.)+.15*exp(-r*3.),pow(1.-r,1.6)*.9,vSoft)*(1.-r*r);o=vec4(vCol*a,1.);}`;

/* ---------- screen passes ---------- */
IM.quadVS = IM.GL_HEAD + `out vec2 v;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);v=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
IM.memFS = IM.GL_HEAD + `
in vec2 v;out vec4 o;uniform sampler2D uNow,uPrev;uniform vec4 uM,uN;
void main(){
  vec2 c=uN.xy,q=(v-c)*vec2(uN.z,1.);float a=uM.w;
  q=vec2(q.x*cos(a)-q.y*sin(a),q.x*sin(a)+q.y*cos(a))*(1.-uM.z);
  vec2 u=q/vec2(uN.z,1.)+c;
  vec3 p=texture(uPrev,u).rgb*step(0.,u.x)*step(u.x,1.)*step(0.,u.y)*step(u.y,1.);
  o=vec4(min(texture(uNow,v).rgb*uM.y+p*uM.x,vec3(400.)),1.);
}`;
IM.downFS = IM.GL_HEAD + `
in vec2 v;out vec4 o;uniform sampler2D uT;uniform vec4 uP;
void main(){vec2 d=uP.xy;vec3 c=texture(uT,v).rgb*4.;
  c+=texture(uT,v+d).rgb+texture(uT,v-d).rgb+texture(uT,v+vec2(d.x,-d.y)).rgb+texture(uT,v+vec2(-d.x,d.y)).rgb;c/=8.;
  if(uP.z>.5)c=c/(1.+max(c.r,max(c.g,c.b))*.045);
  o=vec4(c,1.);}`;
IM.upFS = IM.GL_HEAD + `
in vec2 v;out vec4 o;uniform sampler2D uT;uniform vec4 uP;
void main(){vec2 d=uP.xy;
  vec3 c=(texture(uT,v+vec2(-d.x,0)*2.).rgb+texture(uT,v+vec2(d.x,0)*2.).rgb+texture(uT,v+vec2(0,-d.y)*2.).rgb+texture(uT,v+vec2(0,d.y)*2.).rgb);
  c+=2.*(texture(uT,v+d).rgb+texture(uT,v-d).rgb+texture(uT,v+vec2(d.x,-d.y)).rgb+texture(uT,v+vec2(-d.x,d.y)).rgb);
  o=vec4(c/12.*uP.z,1.);}`;
IM.finFS = IM.GL_HEAD + `
in vec2 v;out vec4 o;
uniform sampler2D uT,uBl,uBl2;uniform vec4 uL1,uL2,uL3,uL4,uFl;uniform vec3 uBg,uHz;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 light(vec2 u){
  vec2 d=(u-.5)*uL2.x*.012;
  vec3 a=vec3(texture(uT,u-d).r,texture(uT,u).g,texture(uT,u+d).b);
  vec3 b=vec3(texture(uBl,u-d*2.).r,texture(uBl,u).g,texture(uBl,u+d*2.).b);
  return a+b*uL1.y;
}
void main(){
  vec2 u=v;vec3 c;
  float yf=uFl.y,below=step(u.y,yf);
  if(uFl.x>.001&&below>.5){
    float k=(yf-u.y);
    vec2 r=vec2(u.x+(sin(u.y*220.+uFl.w*1.3)*.0016*(1.+k*10.)+sin(u.y*71.-uFl.w)*.001)*uL3.z,yf+k*1.06);
    float fd=exp(-k*uFl.z);
    vec3 m=light(r)*.42+texture(uBl,r).rgb*(.35+.6*uL1.y);
    c=mix(light(u),m*fd,uFl.x);
  }else c=light(u);
  float hy=(u.y-yf)/uL3.x;
  c+=uHz*(exp(-pow((hy+.02)*9.,2.))*(1.-.75*pow(abs(u.x-.5)*2.,2.))*.9+.25*exp(-pow(hy*3.,2.)));
  c*=uL1.x;
  c*=vec3(1.+uL3.y*.35,1.,1.-uL3.y*.45);
  float l=dot(c,vec3(.2126,.7152,.0722));
  c=max(vec3(0.),mix(vec3(l),c,uL1.w));
  c=1.-exp(-c);
  c=pow(c,vec3(1./2.2));
  c=mix(vec3(.5),c,uL1.z);c=max(c,vec3(0.));
  float vg=smoothstep(.35,1.15,length((v-.5)*vec2(1.,1.12))*1.5);
  c*=1.-vg*uL2.z;
  c=c+uBg*(1.-c)*(1.-vg*.5*uL2.z);
  float g=h(gl_FragCoord.xy+fract(uFl.w)*vec2(431.,177.))-.5;
  c+=g*(uL2.y*.13*(.25+c)+1./255.);
  o=vec4(c*uL2.w,1.);
}`;
