// Bé mèo con 3D: vẽ bằng WebGL2 thuần. Lông là nhiều lớp vỏ mỏng chồng lên nhau, mỗi lớp giữ lại các sợi còn đủ dài.
import MESH from './kitten.js';

// ---------- toán ----------
const M = {
  mul(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; },
  id: () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]),
  T: (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]),
  S: (x, y = x, z = x) => new Float32Array([x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1]),
  X(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); },
  Y(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); },
  Z(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); },
  all: (...m) => m.reduce((a, b) => M.mul(a, b)),
  pt: (m, p) => [0, 1, 2].map(i => m[i] * p[0] + m[4 + i] * p[1] + m[8 + i] * p[2] + m[12 + i]),
  persp(f, a, n, z) { const t = 1 / Math.tan(f / 2); return new Float32Array([t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (z + n) / (n - z), -1, 0, 0, 2 * z * n / (n - z), 0]); },
  look(e, c) { const z = norm(sub(e, c)), x = norm(cross([0, 1, 0], z)), y = cross(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]); },
};
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mixn = (a, b, t) => a + (b - a) * t, sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const hex = h => [1, 3, 5].map(i => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2));

// ---------- bộ lông ngoài đời: gắn với giống trong game ----------
// b nền, d vằn/sẫm, w trắng, p điểm mút, a b hai màu mảng; k: [vằn, trắng, điểm mút, mảng a, mảng b]; e mắt, n mũi
export const COATS = { // tc: tai cụp, lim: mắt lim dim
  bacxiu: { b: '#c9c6c0', d: '#6a6763', w: '#ffffff', p: '#a39e97', a: '#000000', c: '#000000', k: [0.85, 1, 0.3, 0, 0], e: '#a9a24a', n: '#b57a70', tc: 1, lim: .16 },
  cacao: { b: '#dcc4a1', d: '#b08d6a', w: '#eddcc2', p: '#33221a', a: '#000000', c: '#000000', k: [0.14, 0.08, 1, 0, 0], e: '#8fbbdc', n: '#3a2822', tc: 1, lim: .2 },
  dau: { b: '#ecd2a6', d: '#d3ab75', w: '#fff7ea', p: '#e2bd8b', a: '#e9c998', c: '#e9c998', k: [0.45, 0.85, 0.2, 0, 0], e: '#7fb0c9', n: '#d98a86' },
  muop: { b: '#9a958c', d: '#2d2b2b', w: '#f3efe8', p: '#6f6a64', a: '#000000', c: '#000000', k: [0.95, 0.9, 0.15, 0, 0], e: '#93b55a', n: '#b8736c' },
  cam: { b: '#dd8a3f', d: '#a9541a', w: '#fff3e2', p: '#d17a30', a: '#000000', c: '#000000', k: [0.9, 0.92, 0.1, 0, 0], e: '#c99a3a', n: '#d8837a' },
  bo: { b: '#f6f3ee', d: '#efeae2', w: '#ffffff', p: '#f6f3ee', a: '#1e1b1f', c: '#1e1b1f', k: [0, 0.6, 0, 1, 1], e: '#a9b84e', n: '#d98d8c' },
  xiem: { b: '#ead9c2', d: '#cdb598', w: '#f8efe2', p: '#3a2822', a: '#000000', c: '#000000', k: [0.12, 0.25, 0.97, 0, 0], e: '#4f9fe0', n: '#4a332e' },
  tamthe: { b: '#f7f2ea', d: '#efe7da', w: '#ffffff', p: '#f7f2ea', a: '#d3782c', c: '#241f22', k: [0, 0.75, 0, 1, 1], e: '#a5b04a', n: '#dc9390' },
  xam: { b: '#747b88', d: '#5b616d', w: '#8d94a1', p: '#666d79', a: '#000000', c: '#000000', k: [0.25, 0.3, 0.2, 0, 0], e: '#d8912c', n: '#565b66' },
  bao: { b: '#c99a5b', d: '#33231a', w: '#f6e9d2', p: '#8f6538', a: '#33231a', c: '#7a4d28', k: [0.75, 0.85, 0.2, 0.55, 0.55], e: '#8fb84e', n: '#b06a58' },
  batu: { b: '#fbf6ee', d: '#efe2cf', w: '#ffffff', p: '#f3e4d0', a: '#000000', c: '#000000', k: [0.2, 0.6, 0.35, 0, 0], e: '#d08a35', n: '#e0a09a' },
  maine: { b: '#8a6446', d: '#2a1c15', w: '#f3e6d4', p: '#5b4030', a: '#000000', c: '#000000', k: [0.95, 0.85, 0.2, 0, 0], e: '#b9b84a', n: '#a4635a' },
  than: { b: '#262329', d: '#1a181d', w: '#312d35', p: '#201d23', a: '#000000', c: '#000000', k: [0.4, 0.3, 0.2, 0, 0], e: '#d99a2c', n: '#2c262b' },
  quy: { b: '#28252b', d: '#1c1a1f', w: '#fbf8f3', p: '#28252b', a: '#000000', c: '#000000', k: [0.3, 1, 0, 0, 0], e: '#9fbb52', n: '#d58c8b' },
  soco: { b: '#5e3b2a', d: '#3a2219', w: '#8d6248', p: '#4a2d20', a: '#000000', c: '#000000', k: [0.5, 0.4, 0.3, 0, 0], e: '#c79a35', n: '#6b4438' },
};

// ---------- chương trình đổ bóng ----------
const COMMON = `#version 300 es
precision highp float;precision highp sampler3D;
uniform vec3 uL,uLc,uSky,uGnd,uRim,uCam;
vec3 tone(vec3 c){c*=1.08;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}
`;
const FUR_V = `#version 300 es
precision highp float;
layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec3 aC;layout(location=3)in vec4 aA;layout(location=4)in vec4 aB;layout(location=5)in vec3 aR;
uniform mat4 uM,uVP;uniform float uN,uLen,uComb,uBend,uElbow,uBreath,uJaw,uT,uWet;uniform vec4 uTouch;uniform vec3 uTDir,uGrav;uniform float uFold;uniform highp int uAo;
out vec3 vR,vN,vC,vW;out vec4 vA,vB;out float vH,vS;
// vùng áo: dương là bên trong áo (1 thân ngồi, 2 chân trước, 3 thân nằm)
float ao(vec3 p){return uAo==1?min(p.y+.22*p.z-.325,.80-p.y-.34*p.z):uAo==2?min(p.y+.235,.2):min(p.z+.36,.185-p.z+.25*(p.y-.2));}
vec3 bend(vec3 p,float a){float s=smoothstep(.22,.85,p.y)*a,c=cos(s),k=sin(s);vec2 q=p.yz-vec2(.28,-.06);return vec3(p.x,vec2(c*q.x-k*q.y,k*q.x+c*q.y)+vec2(.28,-.06));}
vec3 bdir(vec3 d,float y,float a){float s=smoothstep(.22,.85,y)*a,c=cos(s),k=sin(s);return vec3(d.x,c*d.y-k*d.z,k*d.y+c*d.z);}
void main(){
  float h=(float(gl_InstanceID)+.5)/uN;if(gl_InstanceID==0)h=0.;vH=h;vA=aA;vB=aB;vR=aR;
  vec3 p=aP,n=normalize(aN),c=aC;
  vS=uAo>0?ao(aP):-1.;float am=smoothstep(-.012,.012,vS),as=smoothstep(-.034,-.002,vS);
  if(uFold>0.){p.z*=1.-.8*smoothstep(-.03,.06,p.y);float y0=.055,w0=.075,d=clamp(p.y-y0,0.,w0),e=max(p.y-y0-w0,0.),a=uFold*d/w0,r=w0/uFold,s=sin(a),k=cos(a);if(p.y>y0){p=vec3(p.x,y0+r*s+e*k-p.z*s,r*(1.-k)+e*s+p.z*k);}n=vec3(n.x,n.y*k-n.z*s,n.y*s+n.z*k);c=vec3(c.x,c.y*k-c.z*s,c.y*s+c.z*k);}
  p+=n*uBreath*smoothstep(.12,.4,aP.y)*.012+n*am*(uAo==2?.022:.036);
  if(uJaw>0.){float j=smoothstep(-.135,-.19,aP.y)*smoothstep(.12,.24,aP.z)*uJaw;p.y-=j*.038;p.z-=j*.012;}
  if(uElbow!=0.){float s=smoothstep(-.12,-.26,aP.y)*uElbow,k=cos(s),q=sin(s);vec2 o=vec2(-.19,.02),d=p.yz-o;p.yz=o+vec2(k*d.x-q*d.y,q*d.x+k*d.y);n.yz=vec2(k*n.y-q*n.z,q*n.y+k*n.z);c.yz=vec2(k*c.y-q*c.z,q*c.y+k*c.z);}
  if(uBend!=0.){float y=p.y;p=bend(p,uBend);n=bdir(n,y,uBend);c=bdir(c,y,uBend);}
  vec3 w=(uM*vec4(p,1.)).xyz,N=normalize(mat3(uM)*n),C=mat3(uM)*c;float L=mix(aA.x*.2*uLen,.013,as);
  float t=exp(-dot(w-uTouch.xyz,w-uTouch.xyz)*48.)*uTouch.w;
  float wob=sin(uT*1.7+w.x*7.+w.y*5.)*.06;
  vec3 lay=C*uComb*(h*.55+h*h*.75)+uGrav*h*h*.35+vec3(wob,0.,wob*.5)*h*h+uTDir*t*h*1.5;
  w+=(N*(1.-.45*t)*(1.-.25*uComb*h)*h+lay)*L;w-=N*t*.012;
  vN=N;vC=C;vW=w;gl_Position=uVP*vec4(w,1.);
}`;
const FUR_F = COMMON + `
in vec3 vR,vN,vC,vW;in vec4 vA,vB;in float vH,vS;out vec4 o;uniform vec3 cAo;uniform highp int uAo;
uniform sampler3D uS;uniform float uDens,uWet,uDirt,uInner,uMouth,uSpec,uFoam,uPlain;uniform vec3 cB,cD,cW,cP,cA,cC;uniform float k0,k1,k2,k3,k4;uniform vec4 uBlob;uniform float uLid,uOpen,uSmile,uLiner,uSide,uPads,uFloor;uniform vec3 cN;
void main(){
  if(vW.y<uFloor)discard;float ld=1.;if(uLid>.5){vec3 n=vR/.099;float x=n.x,cl=mix(-.14+.42*x*x,.16-.62*x*x,uSmile),up=mix(cl+.012,.76-.42*x*x-.12*x*uSide,uOpen),lo=mix(cl-.022,-.82+.36*x*x+.24*uSmile,uOpen);if(n.y<up&&n.y>lo)discard;ld=min(abs(n.y-up),abs(n.y-lo));}
  vec3 nz=texture(uS,vR*1.7).rgb-.5;
  vec3 q=vR+nz*vH*mix(.022,.05,uWet);
  vec4 s=texture(uS,q*uDens),s2=texture(uS,q*uDens*.47+.31);
  float st=max(s.r,s2.r*.86);if(uWet>0.)st=mix(st,s2.r*1.1,uWet*.7);
  float a=1.;if(vH>0.){float th=vH*vH*.35+vH*.65;a=smoothstep(th-.06,th+.17,st)*(1.-.45*vH*vH);if(uInner>.5)a*=mix(1.,step(.3,s.g)*.7*smoothstep(.12,.32,vA.x),vB.w);}
  {float g=clamp(dot(normalize(vN),normalize(uCam-vW)),0.,1.);a*=mix(1.,smoothstep(.0,.34,g+.06),vH);}if(a<.05)discard;
  bool vai=uAo>0&&vS>0.;if(vai)a=vH>0.?.55*smoothstep(vH*.8,vH*.8+.3,st):1.;
  float pad=0.;if(uPads>.5&&vR.y<-.455){vec2 e=vec2(abs(vR.x),vR.z);pad=smoothstep(1.12,.9,length((e-vec2(0.,.068))/vec2(.037,.029)));pad=max(pad,smoothstep(1.15,.88,length((e-vec2(.0165,.133))/vec2(.0135,.018))));pad=max(pad,smoothstep(1.15,.88,length((e-vec2(.047,.112))/vec2(.0125,.017))));pad*=smoothstep(-.455,-.475,vR.y);if(vH>0.&&pad>.35)discard;}
  float hv=nz.x*1.2+(s2.b-.5)*.35,W=clamp(vA.y*k1*1.05,0.,1.);
  vec3 c=cB*(1.+hv*.16);
  if(uPlain<.5){
    float sm=clamp((vA.z+hv*.22)*k0,0.,1.);c=mix(c,cD,sm*(.9-.25*vH));c=mix(c,cA,smoothstep(.35,.65,vB.x+hv*.3)*k3);c=mix(c,cC,smoothstep(.35,.65,vB.y+hv*.3)*k4*(1.-.6*smoothstep(.4,.6,vB.x)*k3));
    c=mix(c,cP,clamp(vA.w*1.15+hv*.12,0.,1.)*k2);c=mix(c,cW,smoothstep(.12,.88,W+hv*.25));
    c=mix(c,c*1.28+.012,vH*k0*.55*(1.-sm)*(.4+s.g));
  }else c=mix(c,cD,smoothstep(.3,.8,s2.b)*.35);
  c*=.80+.40*s.g;c=mix(c,cN*1.15,pad);
  if(vai){float hem=smoothstep(.034,.028,vS),rib=.5+.5*sin((uAo==3?vR.x+vR.y:atan(vR.x,vR.z+.02)*.22)*300.),kn=.5+.5*sin(vR.y*260.+sin(vR.x*300.)*1.2);c=cAo*(.50+.30*s2.b+.14*kn);c=mix(c,vec3(.86,.52,.09)*(.55+.45*rib),hem);
    if(uAo==1&&vR.z>.05){vec2 q=vR.xy-vec2(0.,.60);float r=9.;for(int i=0;i<5;i++){float t=float(i)*1.2566;r=min(r,length(q-.027*vec2(sin(t),cos(t))));}c=mix(c,vec3(.92,.56,.05),smoothstep(.0235,.019,r));c=mix(c,vec3(.62,.16,.02),smoothstep(.013,.009,length(q)));}}
  if(uDirt>0.&&!vai)c=mix(c,vec3(.105,.075,.05),uDirt*smoothstep(.02,.3,nz.y+nz.z*.7+.12)*.75);
  if(uInner>.5){vec3 sk=vec3(.80,.36,.33)*(.55+.55*vB.z);c=mix(c,vH==0.?sk:mix(sk,vec3(.95,.88,.8),.65),vB.w);}
  else if(uPlain<.5)c=mix(c,vec3(.028,.02,.02),vB.w*.92*uLiner);
  if(uLid>.5)c=mix(vec3(.022,.014,.014),c,smoothstep(.01,.085,ld));
  if(uMouth>.5&&vR.z>.24){float x=abs(vR.x),y=vR.y;float d=x<.006?max(-.085-y-.0,y+.122)+0.:1.;float l=smoothstep(.0055,.0015,x)*smoothstep(-.128,-.118,y)*smoothstep(-.078,-.088,y);float u=x/.056,yy=-.1275-.0125*sin(3.1416*clamp(u,0.,1.)*.92)+.011*u*u*u;l=max(l,smoothstep(.0058,.0018,abs(y-yy))*smoothstep(1.12,.8,u));c=mix(c,vec3(.05,.022,.02),l*.85);
    float dots=smoothstep(.0045,.002,length(vec2(mod(x,.019)-.0095,mod(y+.004,.017)-.0085)))*smoothstep(.034,.045,x)*smoothstep(.1,.085,x)*smoothstep(-.15,-.14,y)*smoothstep(-.092,-.102,y);c*=1.-.5*dots;}
  if(uFoam>0.){float f=smoothstep(uBlob.w,uBlob.w*.4,length(vW-uBlob.xyz));c=mix(c,vec3(.95),f*uFoam);}
  vec3 N=normalize(vN),V=normalize(uCam-vW),T=normalize(N*(1.-.4*vH)+vC*.9*vH+.001);
  float ao=mix(mix(vai?.86:.30,1.,pow(vH,.75)),1.,pad)*mix(.35,1.,max(vB.z,pad*.85)),nl=dot(N,uL),tl=dot(T,uL),wrap=clamp(nl*.62+.38,0.,1.),kk=sqrt(max(0.,1.-tl*tl))*clamp(nl*.7+.5,0.,1.),df=mix(wrap,kk,.45);
  vec3 amb=mix(uGnd,uSky,N.y*.5+.5);vec3 H=normalize(uL+V);float th=dot(T,H),sp=pow(sqrt(max(0.,1.-th*th)),mix(36.,90.,uWet))*vH*clamp(nl+.35,0.,1.)*uSpec*(1.+3.*uWet);
  float nv=clamp(dot(N,V),0.,1.),rm=pow(1.-nv,2.6)*vH*(.35+.65*clamp(dot(N,normalize(vec3(.5,.55,-.6)))+.35,0.,1.));
  vec3 col=c*(uLc*df+amb)*ao+uLc*sp*mix(vec3(1.),c*3.,.45)*.14+uRim*rm*(c*.8+.16)*mix(.6,1.,vB.z);
  col*=mix(1.,.62,uWet);
  o=vec4(tone(col)*a,a);
}`;
const OBJ_V = `#version 300 es
layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec4 aI;
uniform mat4 uM,uVP;uniform float uInst;out vec3 vN,vW,vL;out float vI;
void main(){vec3 p=aP;vL=aP;vI=0.;if(uInst>.5){p=p*aI.w+aI.xyz;vI=fract(sin(dot(aI.xyz,vec3(12.9,78.2,37.7)))*4375.5);}vec4 w=uM*vec4(p,1.);vW=w.xyz;vN=mat3(uM)*aN;gl_Position=uVP*w;}`;
// mắt, mí, mũi, miệng, bát, bồn, bọt, nước
const OBJ_F = COMMON + `
in vec3 vN,vW,vL;in float vI;out vec4 o;
uniform int uK,uTex;uniform vec3 cB,cD,uEV;uniform float uOpen,uPupil,uSmile,uA,uRough,uT;uniform vec2 uGaze;uniform sampler3D uS;
vec3 env(vec3 r){float y=r.y*.5+.5;vec3 c=mix(vec3(.16,.10,.08),mix(vec3(.55,.45,.40),vec3(.9,.86,.8),y),smoothstep(.3,.62,y))*.7;vec3 d=normalize(vec3(-.55,.55,.62)),u=normalize(cross(vec3(0,1,0),d)),v=cross(d,u);if(dot(r,d)>0.){vec2 p=vec2(dot(r,u),dot(r,v));vec2 b=smoothstep(vec2(.25,.30),vec2(.22,.27),abs(p));float bar=smoothstep(.012,.025,abs(p.x))*smoothstep(.012,.025,abs(p.y));c+=vec3(1.,.97,.92)*7.*b.x*b.y*bar;}vec3 e=normalize(vec3(.6,-.12,.7));c+=vec3(1.,.8,.6)*1.1*smoothstep(.955,.985,dot(r,e));return c;}
void main(){
  vec3 N=normalize(vN),V=normalize(uCam-vW);if(!gl_FrontFacing)N=-N;vec3 R=reflect(-V,N);float nl=dot(N,uL),nv=clamp(dot(N,V),0.,1.),fr=.04+.96*pow(1.-nv,5.);vec3 amb=mix(uGnd,uSky,N.y*.5+.5);vec3 col;float a=1.;
  if(uK==0){ // nhãn cầu
    vec3 n=normalize(vL),v=normalize(uEV);vec2 p=n.xy-v.xy/max(v.z,.35)*.20*(1.-dot(n.xy,n.xy)*.8)-uGaze;float r=length(p)/.97,an=atan(p.y,p.x);
    float f=texture(uS,vec3(an*.55,r*.22,.3)).b*.6+texture(uS,vec3(an*1.7,r*.12,.7)).g*.4;
    vec3 ir=mix(cB*.42,cB*1.35+.02,smoothstep(1.,.45,r))*(.62+.75*f);ir=mix(ir,cD*1.35,smoothstep(.62,.35,r)*.5);
    ir*=1.+1.5*smoothstep(-.1,.75,-dot(p,normalize(vec2(-.55,.7))))*smoothstep(1.,.5,r);ir*=smoothstep(1.02,.80,r)*.95+.05;
    vec2 q=p*vec2(mix(1.55,1.,smoothstep(.25,.6,uPupil)),1.);float pr=length(q)/.97;ir=mix(vec3(.004),ir,smoothstep(uPupil-.035,uPupil+.045,pr));
    ir=mix(ir,vec3(.10,.07,.06),smoothstep(.99,1.07,r));
    float sh=mix(.35,1.,smoothstep(.72,.15,n.y))*mix(.5,1.,smoothstep(.95,.6,length(n.xy)));
    col=ir*(uLc*clamp(nl*.5+.6,0.,1.)*.8+amb*1.1)*sh+env(R)*(fr+.035)*1.15*mix(.5,1.,sh);
  }else if(uK==2){ // mũi
    vec4 s=texture(uS,vL*9.);vec3 n=normalize(N+(s.rgb-.5)*.28);R=reflect(-V,n);float hole=smoothstep(.0125,.006,length((vec3(abs(vL.x),vL.yz)-vec3(.0205,-.008,.019))*vec3(1.,1.3,.6)));col=cB*(.85+.3*s.g)*(uLc*clamp(dot(n,uL)*.6+.42,0.,1.)+amb)*.95;col=mix(col,vec3(.03,.012,.012),hole*.92)+env(R)*(.03+fr*.5)*(1.-hole);
  }else if(uK==3){ // khoang miệng
    float tg=smoothstep(.1,-.25,vL.y+vL.x*vL.x*.6);col=mix(vec3(.10,.018,.022),vec3(.78,.27,.27),tg)*(.45+.55*clamp(nl*.5+.6,0.,1.));col+=env(R)*.03*tg;
  }else if(uK==4){ // vật dụng: gốm, hạt ăn, nhựa
    vec3 c=mix(cB,cD,uRough>.5?vI:0.);
    if(uTex==1){vec4 s=texture(uS,vL*1.3);c*=.86+.26*s.b+.05*sin(vL.x*210.+vL.z*210.);float e=smoothstep(.012,.0,abs(abs(vL.y-.215)-.215));c=mix(c,c*1.35,e*.6);if(!gl_FrontFacing)c*=.62;c*=mix(.55,1.,smoothstep(-.02,.16,vL.y));}
    if(uTex==2){vec3 d=normalize(vL),q=abs(d);vec3 ax=q.x>q.y&&q.x>q.z?normalize(vec3(.3,1.,.5)):q.y>q.z?normalize(vec3(1.,.35,-.4)):normalize(vec3(-.5,.6,1.));float u=acos(clamp(dot(d,ax),-1.,1.)),k=.5+.5*sin(u*74.);vec4 s=texture(uS,vL*2.);c*=(.45+.75*k)*(.8+.4*s.g);N=normalize(N+ax*cos(u*74.)*.5);nl=dot(N,uL);}
    if(uTex==3&&vL.y>.056){float an=atan(vL.x,vL.z),k=sin(vL.y*230.+an);vec4 s=texture(uS,vec3(an*.7,vL.y*3.,.2));c*=(.62+.38*k)*(.78+.45*s.g);N=normalize(N+vec3(0.,cos(vL.y*230.+an)*.55,0.));nl=dot(N,uL);}else if(uTex==3)c=vec3(.42,.62,.80)*.8;
    if(uTex==4){vec4 s=texture(uS,vec3(vL.x*.35,vL.y*2.,vL.z*3.));c*=.72+.5*s.b+.12*sin(vL.z*90.+s.b*9.);}
    col=c*(uLc*clamp(nl*.75+.25,0.,1.)+amb)*(uRough>.5?.85+.3*vI:1.)+env(R)*(uRough>.5?.02:.035+fr*.6)*(1.-uRough*.6);
  }else if(uK==5){ // bọt xà phòng
    float t=dot(N,V);vec3 ir=.5+.5*cos(6.28*(vec3(0.,.33,.67)+t*1.3+vI));col=mix(vec3(.93,.96,1.),ir,.16)*(uLc*clamp(nl*.4+.6,0.,1.)*.75+amb)*.95+env(R)*(.05+fr);a=mix(.66,1.,pow(1.-t,1.3))*uA;
  }else if(uK==6){ // mặt nước
    vec3 n=normalize(N+vec3(sin(vW.x*31.+uT*2.3),0.,cos(vW.z*27.-uT*1.9))*.07);R=reflect(-V,n);fr=.04+.96*pow(1.-clamp(dot(n,V),0.,1.),5.);col=vec3(.42,.70,.80)*(uLc*.35+amb*.6)+env(R)*(fr*.9+.05);a=.62;
  }else{ // phẳng phát sáng: tia nước, dây
    col=cB;a=uA;}
  o=vec4(tone(col)*a,a);
}`;
const WSK_V = `#version 300 es
layout(location=0)in vec3 aP;layout(location=1)in vec3 aT;layout(location=2)in vec2 aS;uniform mat4 uM,uVP;uniform vec3 uCam;uniform float uT,uDown;out float vS;
void main(){vec3 q=aP;float k=aS.y*aS.y;q.y-=k*(uDown+.012*sin(uT*2.1+aP.y*60.));q.z-=k*.03*sin(uT*1.3);vec3 w=(uM*vec4(q,1.)).xyz,t=normalize(mat3(uM)*aT),s=normalize(cross(t,uCam-w));w+=s*aS.x*mix(.0021,.0004,aS.y);vS=aS.y;gl_Position=uVP*vec4(w,1.);}`;
const WSK_F = `#version 300 es
precision mediump float;in float vS;uniform vec3 cB;out vec4 o;void main(){float a=mix(.95,.45,vS);o=vec4(cB*a,a);}`;
const BG_V = `#version 300 es
layout(location=0)in vec3 aP;out vec2 v;void main(){v=aP.xy*.5+.5;gl_Position=vec4(aP.xy,.9999,1.);}`;
const BG_F = `#version 300 es
precision highp float;in vec2 v;uniform sampler2D uB;uniform vec2 uO;uniform float uDark;out vec4 o;void main(){vec3 c=texture(uB,vec2(v.x*.86+.07+uO.x,1.-v.y*.94-.03+uO.y)).rgb;c*=1.-.35*dot(v-.5,v-.5)*2.;c*=mix(vec3(1.),vec3(.26,.27,.42),uDark);o=vec4(c+(fract(sin(dot(gl_FragCoord.xy,vec2(12.99,78.23)))*43758.5)-.5)/255.,1.);}`;

export class Kitten {
  constructor(canvas) {
    const g = this.g = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' }); if (!g) throw new Error('webgl2'); this.cv = canvas; this.q = 1; this.fps = 60;
    this.pf = this.prog(FUR_V, FUR_F); this.po = this.prog(OBJ_V, OBJ_F); this.pw = this.prog(WSK_V, WSK_F); this.pb = this.prog(BG_V, BG_F); this.strands(); this.part = {};
    for (const k in MESH) this.part[k] = this.load(MESH[k]); this.sphere = this.lathe(null, 28, 18); this.tail = this.mkTail(); this.whisk = this.mkWhisk(); this.quad = this.geo([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], null, [0, 1, 2, 2, 1, 3]);
    this.bowl = this.lathe([[0, .012], [.12, .012], [.15, .03], [.172, .10], [.18, .105], [.187, .10], [.18, .06], [.165, 0], [0, 0]], 40); this.tub = this.lathe([[.0, .05], [.5, .05], [.60, .12], [.64, .40], [.665, .425], [.69, .40], [.67, .2], [.62, .02], [0, 0]], 56); this.disc = this.lathe([[0, 0], [.3, 0], [.62, 0]], 48);
    this.bed = this.mkBed(); this.inst = g.createBuffer(); this.pom = this.furBall(); this.lidG = this.mkLid(); this.bell = this.sphere; this.ring = this.torus(.185, .021, 44, 10);
    const mk = i => ({ i, on: !i, x: 0, y: 0, z: 0, rot: 0, sc: 1, headPos: [0, .985, .115], touch: [0, 0, 0, 0], tdir: [0, 0, 0], acc: null, p: { yaw: 0, pitch: 0, roll: 0, bend: 0, open: 1, smile: 0, pupil: .66, gx: 0, gy: 0, jaw: 0, earL: 0, earR: 0, pawL: 0, pawR: 0, elL: 0, elR: 0, lie: 0, breath: 0, tail: 0, tailT: 0, wet: 0, dirt: 0, puff: 0, dark: 0, bob: 0, cam: 0, camP: 0, zoom: 1, foam: 0, whisk: 0 } }); this.cats = [mk(0), mk(1)];
    this.box = this.mkBox(); this.table = this.mkTable(); this.cup = this.lathe([[0, .012], [.05, .012], [.062, .05], [.068, .15], [.074, .155], [.079, .15], [.074, .05], [.058, 0], [0, 0]], 30); this.post = this.lathe([[.0, 0], [.2, 0], [.2, .035], [.19, .05], [.078, .055], [.078, .92], [0, .92]], 36);
    this.bubbles = []; this.props = {}; this.coat(COATS.cam, 0); this.coat(COATS.muop, 1); this.use(this.cats[0]); this.background(12);
  }
  prog(v, f) { const g = this.g, p = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]]) { const h = g.createShader(t); g.shaderSource(h, s); g.compileShader(h); if (!g.getShaderParameter(h, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(h)); g.attachShader(p, h); } g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(p)); const u = {}, n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = g.getActiveUniform(p, i); u[a.name] = [g.getUniformLocation(p, a.name), a.type]; } return { p, u }; }
  set(P, o) { const g = this.g; for (const k in o) { const u = P.u[k], v = o[k]; if (!u) continue; switch (u[1]) { case g.FLOAT: g.uniform1f(u[0], v); break; case g.INT: case g.SAMPLER_2D: case g.SAMPLER_3D: g.uniform1i(u[0], v); break; case g.FLOAT_VEC2: g.uniform2fv(u[0], v); break; case g.FLOAT_VEC3: g.uniform3fv(u[0], v); break; case g.FLOAT_VEC4: g.uniform4fv(u[0], v); break; case g.FLOAT_MAT4: g.uniformMatrix4fv(u[0], false, v); } } }
  strands() { // khối 3D chứa các sợi: r độ cao sợi, g sắc độ riêng từng sợi, b nhiễu mềm
    const g = this.g, S = 72, n = 23, d = new Uint8Array(S * S * S * 4), c = S / n; let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < S * S * S; i++) d[i * 4 + 3] = 255;
    const G = 9, L = new Float32Array(G * G * G).map(R), at = (x, y, z) => L[((x % G) * G + (y % G)) * G + (z % G)]; for (let z = 0, i = 0; z < S; z++) for (let y = 0; y < S; y++) for (let x = 0; x < S; x++, i++) { const f = v => { const q = v / S * G, a = q | 0, t = q - a; return [a, t * t * (3 - 2 * t)]; }, [X, u] = f(x), [Y, v] = f(y), [Z, w] = f(z); let o = 0; for (let k = 0; k < 8; k++) o += at(X + (k & 1), Y + (k >> 1 & 1), Z + (k >> 2)) * (k & 1 ? u : 1 - u) * (k & 2 ? v : 1 - v) * (k & 4 ? w : 1 - w); d[i * 4 + 2] = o * 255; }
    for (let i = 0; i < n * n * n * 1.25; i++) { const x = R() * S, y = R() * S, z = R() * S, r = c * (.62 + R() * .3), H = .62 + R() * .38, t = R() * 255, k = Math.ceil(r); for (let a = -k; a <= k; a++) for (let b = -k; b <= k; b++) for (let e = -k; e <= k; e++) { const X = Math.floor(x) + a, Y = Math.floor(y) + b, Z = Math.floor(z) + e, q = Math.hypot(X + .5 - x, Y + .5 - y, Z + .5 - z) / r; if (q >= 1) continue; const v = (1 - q * q) * H * 255, j = ((((Z + S) % S) * S + (Y + S) % S) * S + (X + S) % S) * 4; if (v > d[j]) { d[j] = v; d[j + 1] = t; } } }
    this.tex3 = g.createTexture(); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_3D, this.tex3); g.texImage3D(g.TEXTURE_3D, 0, g.RGBA8, S, S, S, 0, g.RGBA, g.UNSIGNED_BYTE, d); for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.REPEAT], [g.TEXTURE_WRAP_T, g.REPEAT], [g.TEXTURE_WRAP_R, g.REPEAT]]) g.texParameteri(g.TEXTURE_3D, k, v); g.generateMipmap(g.TEXTURE_3D);
  }
  load(m) { // giải nén lưới đã nặn sẵn
    const s = atob(m.d), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); const n = m.n, q = new Uint16Array(b.buffer, 0, n * 3), P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), i8 = new Int8Array(b.buffer, n * 6, n * 6), M8 = b.slice(n * 12, n * 20), I = new Uint16Array(b.slice(n * 20).buffer);
    for (let i = 0; i < n * 3; i++) { const a = i % 3; P[i] = m.lo[a] + q[i] / 65535 * (m.hi[a] - m.lo[a]); N[i] = i8[i] / 127; C[i] = i8[n * 3 + i] / 127; } const A = new Uint8Array(n * 4), B = new Uint8Array(n * 4); for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { A[i * 4 + k] = M8[i * 8 + k]; B[i * 4 + k] = M8[i * 8 + 4 + k]; } return this.furGeo(P, N, C, A, B, I);
  }
  vao(f) { const g = this.g, v = g.createVertexArray(); g.bindVertexArray(v); f(g); g.bindVertexArray(null); return v; }
  buf(d, dyn) { const g = this.g, b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, d, dyn ? g.DYNAMIC_DRAW : g.STATIC_DRAW); return b; }
  furGeo(P, N, C, A, B, I, dyn) { const o = { n: I.length, P, N, C }; const v = this.vao(g => { [P, N, C].forEach((d, i) => { o['b' + i] = this.buf(d, dyn); g.enableVertexAttribArray(i); g.vertexAttribPointer(i, 3, g.FLOAT, false, 0, 0); });[A, B].forEach((d, i) => { this.buf(d); g.enableVertexAttribArray(3 + i); g.vertexAttribPointer(3 + i, 4, g.UNSIGNED_BYTE, true, 0, 0); }); this.buf(o.R || P); g.enableVertexAttribArray(5); g.vertexAttribPointer(5, 3, g.FLOAT, false, 0, 0); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ELEMENT_ARRAY_BUFFER, I, g.STATIC_DRAW); }); o.v = v; return o; }
  geo(P, N, I) { const o = { n: I.length }; P = new Float32Array(P); N = N ? new Float32Array(N) : P; o.v = this.vao(g => { this.buf(P); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 3, g.FLOAT, false, 0, 0); this.buf(N); g.enableVertexAttribArray(1); g.vertexAttribPointer(1, 3, g.FLOAT, false, 0, 0); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ELEMENT_ARRAY_BUFFER, new Uint16Array(I), g.STATIC_DRAW); }); return o; }
  lathe(pr, seg, rows) { const P = [], N = [], I = []; if (!pr) { pr = []; for (let i = 0; i <= rows; i++) { const a = -Math.PI / 2 + i / rows * Math.PI; pr.push([Math.cos(a), Math.sin(a)]); } for (const [r, y] of pr) for (let j = 0; j <= seg; j++) { const a = j / seg * Math.PI * 2; P.push(r * Math.sin(a), y, r * Math.cos(a)); } N.push(...P); } else pr.forEach(([r, y], i) => { const a0 = pr[Math.max(0, i - 1)], b0 = pr[Math.min(pr.length - 1, i + 1)], tx = b0[0] - a0[0], ty = b0[1] - a0[1], l = Math.hypot(tx, ty) || 1; for (let j = 0; j <= seg; j++) { const a = j / seg * Math.PI * 2; P.push(r * Math.sin(a), y, r * Math.cos(a)); N.push(-ty / l * Math.sin(a), tx / l, -ty / l * Math.cos(a)); } }); const w = seg + 1; for (let i = 0; i < pr.length - 1; i++) for (let j = 0; j < seg; j++) { const a = i * w + j; I.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); } return this.geo(P, N, I); }
  torus(R, r, a, b) { const P = [], N = [], I = []; for (let i = 0; i <= a; i++) for (let j = 0; j <= b; j++) { const u = i / a * Math.PI * 2, v = j / b * Math.PI * 2; P.push((R + r * .55 * Math.cos(v)) * Math.sin(u), r * Math.sin(v), (R + r * .55 * Math.cos(v)) * Math.cos(u)); N.push(Math.cos(v) * Math.sin(u), Math.sin(v), Math.cos(v) * Math.cos(u)); } for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) { const k = i * (b + 1) + j; I.push(k, k + b + 1, k + 1, k + 1, k + b + 1, k + b + 2); } return this.geo(P, N, I); }
  mkTail() { const a = 34, b = 12, n = (a + 1) * (b + 1), P = new Float32Array(n * 3), A = new Uint8Array(n * 4), B = new Uint8Array(n * 4), I = [], R = new Float32Array(n * 3); for (let i = 0; i <= a; i++) for (let j = 0; j <= b; j++) { const k = i * (b + 1) + j, t = i / a, u = j / b * Math.PI * 2; R.set([Math.cos(u) * .06, Math.sin(u) * .06, t * .9], k * 3); A.set([Math.round((.062 + .035 * t) * (t > .97 ? .8 : 1) / .2 * 255), 0, Math.round(sst(.1, .7, Math.sin(t * 46)) * 255), 255 * sst(.1, .5, t)], k * 4); B.set([255 * (t > .25 && t < .6), 255 * (t >= .6), 255 * (.55 + .3 * Math.sin(u)), 0], k * 4); } for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) { const k = i * (b + 1) + j; I.push(k, k + 1, k + b + 1, k + 1, k + b + 2, k + b + 1); } P.set(R); const o = this.furGeo(P, new Float32Array(n * 3), new Float32Array(n * 3), A, B, new Uint16Array(I), true); o.a = a; o.b = b; return o; }
  updTail(c) { const { a, b, P, N, C } = this.tail, g = this.g, B = (t, i) => { const s = 1 - t; return s * s * s * c[0][i] + 3 * s * s * t * c[1][i] + 3 * s * t * t * c[2][i] + t * t * t * c[3][i]; }; let up = [0, 1, 0]; for (let i = 0; i <= a; i++) { const t = i / a, p = [0, 1, 2].map(k => B(t, k)), q = [0, 1, 2].map(k => B(t + .01, k)), T = norm(sub(q, p)), s = norm(cross(up, T)), u = cross(T, s), r = .052 * (1 - .35 * t) * (t > .9 ? Math.sqrt(Math.max(0, 1 - ((t - .9) / .1) ** 2)) : 1) * (t < .06 ? 1.15 : 1); for (let j = 0; j <= b; j++) { const k = (i * (b + 1) + j) * 3, w = j / b * Math.PI * 2, x = Math.cos(w), y = Math.sin(w); const cp = clamp((t - .9) / .1), sn = cp * cp, cs = Math.sqrt(Math.max(0, 1 - sn * sn)); for (let e = 0; e < 3; e++) { const n = s[e] * x + u[e] * y; P[k + e] = p[e] + n * r; N[k + e] = n * cs + T[e] * sn; C[k + e] = T[e] * (1 - sn); } } } [P, N, C].forEach((d, i) => { g.bindBuffer(g.ARRAY_BUFFER, this.tail['b' + i]); g.bufferSubData(g.ARRAY_BUFFER, 0, d); }); }
  mkBed() { const a = 40, b = 72, P = [], N = [], C = [], A = [], B = [], I = []; const pr = []; for (let i = 0; i <= a; i++) { const t = i / a; if (t < .45) pr.push([t / .45 * .86, .012 * Math.sin(t / .45 * 3) - .012]); else { const u = Math.PI * (1.05 - (t - .45) / .55 * 1.45); pr.push([1.02 + .165 * Math.cos(u), .005 + .095 * Math.sin(u)]); } } for (let i = 0; i <= a; i++) { const p = pr[Math.max(0, i - 1)], q = pr[Math.min(a, i + 1)], tx = q[0] - p[0], ty = q[1] - p[1], l = Math.hypot(tx, ty) || 1; for (let j = 0; j <= b; j++) { const u = j / b * Math.PI * 2, s = Math.sin(u), c = Math.cos(u), [r, y] = pr[i]; P.push(r * s, y, r * c); N.push(-ty / l * s, tx / l, -ty / l * c); C.push(tx / l * s * .4 + .2 * c, -.3, tx / l * c * .4 - .2 * s); const d = Math.hypot(r * s / .42, (r * c + .02) / .5), v = r < .9 ? .42 + .58 * sst(.6, 1.6, d) : 1 - .35 * sst(.0, -.12, y); A.push(Math.round(.052 / .2 * 255), 0, 0, 0); B.push(0, 0, Math.round(v * 255), 0); } } for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) { const k = i * (b + 1) + j; I.push(k, k + b + 1, k + 1, k + 1, k + b + 1, k + b + 2); } return this.furGeo(new Float32Array(P), new Float32Array(N), new Float32Array(C), new Uint8Array(A), new Uint8Array(B), new Uint16Array(I)); }
  furBall() { const P = [], A = [], B = [], C = [], I = [], a = 14, b = 20; for (let i = 0; i <= a; i++) for (let j = 0; j <= b; j++) { const u = i / a * Math.PI, v = j / b * Math.PI * 2; P.push(Math.sin(u) * Math.sin(v) * .06, Math.cos(u) * .06, Math.sin(u) * Math.cos(v) * .06); C.push(0, -.4, 0); A.push(120, 0, 0, 0); B.push(0, 0, 255, 0); } for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) { const k = i * (b + 1) + j; I.push(k, k + b + 1, k + 1, k + 1, k + b + 1, k + b + 2); } const N = P.map(v => v / .06); return this.furGeo(new Float32Array(P), new Float32Array(N), new Float32Array(C), new Uint8Array(A), new Uint8Array(B), new Uint16Array(I)); }
  mkLid() { const P = [], C = [], A = [], B = [], I = [], a = 14, b = 30, r = .099; for (let i = 0; i <= a; i++) for (let j = 0; j <= b; j++) { const u = i / a * 1.36, v = j / b * Math.PI * 2, x = Math.sin(u) * Math.cos(v), y = Math.sin(u) * Math.sin(v), z = Math.cos(u), s = y > -.1 ? 1 : -1; let c = [x * .5, s * .9, -.2]; const d = c[0] * x + c[1] * y + c[2] * z; c = norm([c[0] - d * x, c[1] - d * y, c[2] - d * z]); P.push(x * r, y * r, z * r); C.push(...c); A.push(Math.round((.012 + .012 * sst(.3, .9, Math.hypot(x, y))) / .2 * 255), 0, 0, 0); B.push(0, 0, 225, 0); } for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) { const k = i * (b + 1) + j; I.push(k, k + b + 1, k + 1, k + 1, k + b + 1, k + b + 2); } const N = P.map(v => v / r); return this.furGeo(new Float32Array(P), new Float32Array(N), new Float32Array(C), new Uint8Array(A), new Uint8Array(B), new Uint16Array(I)); }
  mkWhisk() { const P = [], T = [], S = [], I = []; const add = (p, d, len, cu) => { const K = 10; for (let i = 0; i <= K; i++) { const t = i / K, q = [p[0] + d[0] * len * t, p[1] + d[1] * len * t - cu * t * t * len, p[2] + d[2] * len * t - .32 * t * t * len], tg = [d[0], d[1] - 2 * cu * t, d[2] - .64 * t]; for (const s of [-1, 1]) { P.push(...q); T.push(...tg); S.push(s, t); } if (i < K) { const k = P.length / 3 - 2; I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } } }; for (const s of [-1, 1]) { [[.062, -.098, .345, .22, .40], [.07, -.108, .343, .10, .46], [.076, -.119, .338, .0, .46], [.072, -.129, .338, -.12, .42], [.06, -.137, .34, -.25, .34], [.084, -.11, .325, .05, .40], [.082, -.126, .325, -.09, .36]].forEach(([x, y, z, u, l]) => add([s * x, y, z], norm([s, u, .28]), l, .18));[[.112, .118, .288, 1.0, .15], [.128, .12, .28, .85, .18]].forEach(([x, y, z, u, l]) => add([s * x, y, z], norm([s * .55, u, .75]), l, .1)); } const o = { n: I.length }; o.v = this.vao(g => { [[P, 3], [T, 3], [S, 2]].forEach(([d, k], i) => { this.buf(new Float32Array(d)); g.enableVertexAttribArray(i); g.vertexAttribPointer(i, k, g.FLOAT, false, 0, 0); }); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ELEMENT_ARRAY_BUFFER, new Uint16Array(I), g.STATIC_DRAW); }); return o; }
  coat(c, i = 0) { const o = { c }, m = (a, b, t) => a.map((v, k) => mixn(v, b[k], t)), u = o.cu = { cB: hex(c.b), cD: hex(c.d), cW: hex(c.w), cP: hex(c.p), cA: hex(c.a), cC: hex(c.c), k0: c.k[0], k1: c.k[1], k2: c.k[2], k3: c.k[3], k4: c.k[4] }; o.eye = hex(c.e); o.nose = hex(c.n); o.lid = m(m(u.cB, u.cW, .04 * c.k[1]), u.cP, c.k[2] * .9); if (c.k[3] > .9) o.lid = u.cW; if (c.k[2] > .9) o.lid = u.cP.map(v => v * 1.35); o.darkFur = (u.cB[0] + u.cB[1]) < .25; this.cats[i].co = o; if (this.cur === this.cats[i]) this.use(this.cur); }
  use(c) { this.cur = c; this.p = c.p; this.touch = c.touch; this.tdir = c.tdir; this.acc = c.acc; Object.assign(this, c.co); }
  get headPos() { return this.cats[0].headPos; }
  quads(L) { const P = [], N = [], I = []; for (const q of L) { const n = norm(cross(sub(q[1], q[0]), sub(q[2], q[0]))), k = P.length / 3; q.forEach(v => { P.push(...v); N.push(...n); }); I.push(k, k + 1, k + 2, k, k + 2, k + 3); } return this.geo(P, N, I); }
  mkBox() { const a = .50, b = .53, h = .43, f = .24, e = .09, z = (x, y, w) => [x, y, w]; return this.quads([[z(-a, 0, b), z(a, 0, b), z(a, h, b), z(-a, h, b)], [z(a, 0, -b), z(-a, 0, -b), z(-a, h, -b), z(a, h, -b)], [z(a, 0, b), z(a, 0, -b), z(a, h, -b), z(a, h, b)], [z(-a, 0, -b), z(-a, 0, b), z(-a, h, b), z(-a, h, -b)], [z(-a, h, b), z(a, h, b), z(a - .03, h - .13, b + f), z(-a + .03, h - .13, b + f)], [z(a, h, b), z(a, h, -b), z(a + f, h + e, -b + .03), z(a + f, h + e, b - .03)], [z(-a, h, -b), z(-a, h, b), z(-a - f, h + e, b - .03), z(-a - f, h + e, -b + .03)], [z(a, h, -b), z(-a, h, -b), z(-a + .03, h + .2, -b - .12), z(a - .03, h + .2, -b - .12)]]); }
  mkTable() { const B = (x0, x1, y0, y1, z0, z1) => [[[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]]]; return this.quads([...B(-.34, .40, .30, .345, .52, .84), ...B(-.31, -.265, 0, .30, .76, .81), ...B(.325, .37, 0, .30, .76, .81), ...B(-.31, -.265, 0, .30, .55, .60), ...B(.325, .37, 0, .30, .55, .60)]); }
  background(h) { // phòng mờ hậu cảnh, vẽ nhỏ rồi phóng to cho nhòe mịn
    const night = h < 5.5 || h >= 18.5, W = 90, H = 160, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), G = (y0, y1, a, b) => { const q = x.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, a); q.addColorStop(1, b); return q; };
    x.fillStyle = night ? G(0, 105, '#4a3a44', '#6d5148') : G(0, 105, '#e9d8c4', '#d9bfa3'); x.fillRect(0, 0, W, 105); x.fillStyle = night ? G(100, 160, '#5b4034', '#3a2822') : G(100, 160, '#c39a72', '#8f6747'); x.fillRect(0, 103, W, 60); x.fillStyle = night ? '#7a6055' : '#f3e8da'; x.fillRect(0, 98, W, 6);
    x.fillStyle = night ? G(12, 74, '#1f2d5c', '#51507f') : G(12, 74, '#bfe4fb', '#fffbe8'); x.fillRect(5, 10, 34, 62); x.fillStyle = night ? '#8a7468' : '#fff'; x.fillRect(3, 8, 38, 3); x.fillRect(3, 71, 38, 4); x.fillRect(3, 8, 3, 65); x.fillRect(38, 8, 3, 65); x.fillRect(21, 8, 2, 65); x.fillRect(4, 38, 36, 2); if (!night) { x.fillStyle = 'rgba(120,175,95,.75)'; for (const [a, b, r] of [[10, 66, 9], [20, 69, 8], [33, 66, 9]]) { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); } }
    x.fillStyle = night ? '#8f5b52' : '#e7a08c'; x.fillRect(40, 4, 9, 88); x.fillRect(-3, 4, 7, 88); x.fillStyle = night ? '#4c5a40' : '#6f9a58'; for (const [a, b, r] of [[74, 58, 9], [82, 50, 9], [66, 66, 7], [80, 68, 9], [72, 46, 7]]) { x.beginPath(); x.ellipse(a, b, r, r * .7, a, 0, 7); x.fill(); } x.fillStyle = night ? '#a06a4c' : '#d98d5f'; x.fillRect(68, 74, 15, 18); x.fillStyle = night ? '#6a4a38' : '#b98458'; x.fillRect(58, 91, 34, 14);
    x.globalCompositeOperation = 'lighter'; for (let i = 0; i < 9; i++) { const a = 46 + i * 5.5, b = 14 + Math.sin(i * 1.3) * 4 + i * .9; x.fillStyle = night ? 'rgba(255,190,90,.75)' : 'rgba(255,220,150,.25)'; x.beginPath(); x.arc(a, b, 2.3, 0, 7); x.fill(); } if (night) { const q = x.createRadialGradient(66, 34, 2, 66, 34, 52); q.addColorStop(0, 'rgba(255,170,90,.42)'); q.addColorStop(1, 'rgba(255,170,90,0)'); x.fillStyle = q; x.fillRect(0, 0, W, H); } else { const q = x.createRadialGradient(22, 38, 5, 22, 38, 75); q.addColorStop(0, 'rgba(255,244,214,.5)'); q.addColorStop(1, 'rgba(255,244,214,0)'); x.fillStyle = q; x.fillRect(0, 0, W, H); } x.globalCompositeOperation = 'source-over';
    let s = c; for (const k of [.5, .25, .5, 1, 2.4]) { const d = document.createElement('canvas'); d.width = W * k; d.height = H * k; const y = d.getContext('2d'); y.imageSmoothingQuality = 'high'; y.drawImage(s, 0, 0, d.width, d.height); s = d; } const g = this.g; if (!this.bgT) this.bgT = g.createTexture(); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, this.bgT); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, s); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); g.activeTexture(g.TEXTURE0);
    this.night = night; this.li = night ? { uL: norm([.55, .62, .6]), uLc: [1.22, .92, .64], uSky: [.34, .30, .36], uGnd: [.20, .13, .10], uRim: [.75, .52, .36] } : { uL: norm([-.55, .72, .62]), uLc: [1.30, 1.18, 1.02], uSky: [.52, .53, .56], uGnd: [.27, .20, .15], uRim: [.85, .74, .60] };
  }
  resize(w, h, dpr) { const d = Math.min(dpr, 2) * this.q; this.w = w; this.h = h; const a = Math.round(w * d), b = Math.round(h * d); if (this.cv.width !== a || this.cv.height !== b) { this.cv.width = a; this.cv.height = b; } }
  bendPt(p, a) { const s = sst(.22, .85, p[1]) * a, c = Math.cos(s), k = Math.sin(s), y = p[1] - .28, z = p[2] + .06; return [p[0], .28 + c * y - k * z, -.06 + k * y + c * z]; }
  pose() { // ma trận từng bộ phận theo dáng hiện tại
    const p = this.p, c = this.cur, l = sst(0, 1, p.lie), HS = this.bendPt([0, .985, .115], p.bend), HL = [0, .352, .30], h = HS.map((v, i) => mixn(v, HL[i], l)); h[1] += p.bob; const tilt = p.bend * (1 - l) * .55 + l * .16;
    const R = this.root = M.all(M.T(c.x, c.y, c.z), M.Y(c.rot), M.S(c.sc)); this.head = M.all(R, M.T(...h), M.Y(p.yaw), M.X(tilt + p.pitch), M.Z(p.roll), M.S(1.07)); c.headPos = M.pt(R, h); c.head = this.head; c.root = R;
    this.leg = s => { const S = this.bendPt([s * .098, .52, .175], p.bend), a = s < 0 ? p.pawL : p.pawR, F = [s * .098, .02, .175]; const v = sub(F, S), len = Math.hypot(v[1], v[2]) / .5, an = Math.atan2(v[2], -v[1]) * (1 - clamp(a)); return M.all(R, M.T(...S), M.Z(s * -.05 * a + (p.side || 0) * a), M.X(-an - a * 1.75), M.S(s, mixn(len, 1, clamp(a)), 1)); };
  }
  dir(x, y) { const a = x / this.w * 2 - 1, b = 1 - y / this.h * 2, V = this.view, f = 1 / this.proj[5], as = 1 / this.proj[0]; return norm([0, 1, 2].map(i => V[i * 4] * a * as + V[i * 4 + 1] * b * f - V[i * 4 + 2])); }
  onFloor(x, y, h = .1) { const d = this.dir(x, y), e = this.eyeP, t = (h - e[1]) / Math.min(-.02, d[1]); return [e[0] + d[0] * t, h, e[2] + d[2] * t]; }
  ray(x, y) { // tia từ điểm chạm: trả về bé nào, vùng nào
    const e = this.eyeP, d = this.dir(x, y), hit = (o, k, c, r) => { o = sub(o, c).map((v, i) => v / r[i]); k = k.map((v, i) => v / r[i]); const A = dot(k, k), B = dot(o, k), C = dot(o, o) - 1, D = B * B - A * C; return D < 0 ? null : (-B - Math.sqrt(D)) / A; }, z = [];
    for (const c of this.cats) { if (!c.on || !c.root) continue; const ca = Math.cos(-c.rot), sa = Math.sin(-c.rot), inv = v => [(ca * v[0] + sa * v[2]) / c.sc, v[1] / c.sc, (-sa * v[0] + ca * v[2]) / c.sc], o = inv(sub(e, [c.x, c.y, c.z])), k = inv(d), H = inv(sub(c.headPos, [c.x, c.y, c.z])), L = c.p.lie > .5, h = hit(o, k, [H[0], H[1] + .02, H[2] + .02], [.38, .36, .36]), b = L ? hit(o, k, [0, .22, -.15], [.33, .28, .5]) : hit(o, k, [0, .42, 0], [.33, .5, .34]); if (h) z.push([h, 'head', c, H, o, k]); if (b) z.push([b, 'body', c, H, o, k]); }
    if (!z.length) { const t = ((this.plane || .55) - e[2]) / d[2]; return { zone: null, cat: -1, p: e.map((v, i) => v + d[i] * t), d }; } z.sort((p, q) => p[0] - q[0]); const [t, kind, c, H, o, k] = z[0], P = o.map((v, i) => v + k[i] * t); let zone; if (kind === 'head') { const q = sub(P, H); zone = q[1] > .13 ? 'head' : q[1] < -.15 ? 'chin' : Math.abs(q[0]) > .14 ? 'cheek' : 'nose'; } else zone = P[1] < .13 ? 'paw' : P[1] < .42 && c.p.lie < .5 ? 'belly' : 'body'; return { zone, cat: c.i, p: e.map((v, i) => v + d[i] * t), d, l: P };
  }
  project(p) { const v = M.pt(this.view, p), w = -v[2]; return [(v[0] * this.proj[0] / w * .5 + .5) * this.w, (.5 - v[1] * this.proj[5] / w * .5) * this.h]; }
  fur(part, m, o = {}) { const g = this.g, P = this.pf, N = Math.max(8, Math.round((o.n || 26) * (this.q > .8 ? 1 : .75))); this.set(P, { uM: m, uN: N, uLen: 1, uComb: .8, uBend: 0, uElbow: 0, uBreath: 0, uJaw: 0, uInner: 0, uMouth: 0, uPlain: 0, uLid: 0, uPads: 0, uFold: 0, uAo: 0, cN: this.nose, uLiner: .12 + .88 * clamp(this.p.open), uDens: 7.6, uSpec: 1, uDirt: this.p.dirt, uWet: this.p.wet, ...this.cu, ...o }); g.frontFace(o.flip ? g.CW : g.CCW); o.both ? g.disable(g.CULL_FACE) : g.enable(g.CULL_FACE); g.bindVertexArray(part.v); g.drawElementsInstanced(g.TRIANGLES, part.n, g.UNSIGNED_SHORT, 0, N); g.frontFace(g.CCW); }
  obj(geo, m, o) { const g = this.g; this.set(this.po, { uM: m, uInst: 0, uA: 1, uTex: 0, uRough: 0, cD: [0, 0, 0], ...o }); o.cull ? g.enable(g.CULL_FACE) : g.disable(g.CULL_FACE); g.bindVertexArray(geo.v); g.drawElements(g.TRIANGLES, geo.n, g.UNSIGNED_SHORT, 0); }
  many(list, m, o) { if (!list.length) return; const g = this.g, s = this.sphere, d = new Float32Array(list.flat()); this.set(this.po, { uM: m, uInst: 1, uA: 1, uTex: 0, uRough: 0, cD: [0, 0, 0], ...o }); g.enable(g.CULL_FACE); g.bindVertexArray(s.v); g.bindBuffer(g.ARRAY_BUFFER, this.inst); g.bufferData(g.ARRAY_BUFFER, d, g.DYNAMIC_DRAW); g.enableVertexAttribArray(2); g.vertexAttribPointer(2, 4, g.FLOAT, false, 0, 0); g.vertexAttribDivisor(2, 1); g.drawElementsInstanced(g.TRIANGLES, s.n, g.UNSIGNED_SHORT, 0, list.length); g.disableVertexAttribArray(2); g.vertexAttribDivisor(2, 0); }
  draw(t) {
    const g = this.g, p = this.cats[0].p, W = this.cv.width, H = this.cv.height, as = W / H, l = sst(0, 1, p.lie), low = p.bend * .32, fov = .44, need = 1.56 / p.zoom, dist = Math.max(need / (2 * Math.tan(fov / 2) * as), 1.95 / p.zoom / (2 * Math.tan(fov / 2))), tg = [0, mixn(.70, .34, l) - low * .55 - (this.drop || 0), .1 + low * .3], yaw = p.cam, pt = .16 + p.camP + .1 * l; this.eyeP = [tg[0] + Math.sin(yaw) * Math.cos(pt) * dist, tg[1] + Math.sin(pt) * dist + (this.lift || 0), tg[2] + Math.cos(yaw) * Math.cos(pt) * dist]; tg[1] += this.lift || 0;
    this.view = M.look(this.eyeP, tg); this.proj = M.persp(fov, as, .5, 14); const VP = M.mul(this.proj, this.view), tub = this.props.tub, C = this.cats.filter(c => c.on && (!tub || !c.i)); this.nc = C.length; for (const c of C) { this.use(c); this.pose(); } if (this.skip) { this.use(this.cats[0]); return; } /* chỉ tính tư thế, dùng khi thử nghiệm */
    const L = { ...this.li }; if (p.dark > 0) { L.uLc = L.uLc.map((v, i) => v * mixn(1, [.16, .18, .30][i], p.dark)); L.uSky = L.uSky.map((v, i) => v * mixn(1, [.30, .34, .55][i], p.dark)); L.uGnd = L.uGnd.map(v => v * mixn(1, .35, p.dark)); L.uRim = L.uRim.map((v, i) => v * mixn(1, [.35, .42, .8][i], p.dark)); }
    g.viewport(0, 0, W, H); g.disable(g.DEPTH_TEST); g.disable(g.BLEND); g.disable(g.CULL_FACE); g.clear(g.DEPTH_BUFFER_BIT); g.useProgram(this.pb.p); this.set(this.pb, { uB: 1, uO: [yaw * -.12, p.camP * .1], uDark: p.dark }); g.bindVertexArray(this.quad.v); g.drawElements(g.TRIANGLES, 6, g.UNSIGNED_SHORT, 0);
    g.enable(g.DEPTH_TEST); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); const O = { ...L, uVP: VP, uCam: this.eyeP, uS: 0, uT: t }; g.useProgram(this.po.p); this.set(this.po, O);
    for (const c of C) { this.use(c); this.pose(); this.eyes(); } // mắt trước, lông phủ lên sau
    g.useProgram(this.pf.p); this.set(this.pf, { ...L, uVP: VP, uCam: this.eyeP, uS: 0, uT: t, uTouch: [0, 0, 0, 0], uTDir: [0, 0, 0], uGrav: [0, -.5, 0], uFoam: 0, uFloor: -9 });
    if (!tub) this.fur(this.bed, M.T(0, 0, 0), { n: 15, uPlain: 1, uDens: 3.1, uWet: 0, uDirt: 0, uSpec: .3, cB: hex(this.night ? '#d9b7a6' : '#f0d3c4'), cD: hex('#d79f92'), uComb: .7 });
    if (this.props.box) { g.useProgram(this.po.p); this.obj(this.box, M.T(this.props.box.x || 0, 0, .03), { uK: 4, uTex: 1, cB: hex('#c08a55'), uRough: 1, cull: 0 }); g.useProgram(this.pf.p); }
    const V = c => { const q = sub(this.eyeP, [c.x, .5, c.z]); return dot(q, q); }; for (const c of C.slice().sort((a, b) => V(b) - V(a))) { this.use(c); this.pose(); this.furCat(tub); }
    if (this.props.pom) this.fur(this.pom, M.all(M.T(...this.props.pom), M.S(1.25)), { n: 20, uPlain: 1, uDens: 5.5, uWet: 0, uDirt: 0, cB: hex('#ff6f8f'), cD: hex('#ffd25e'), uComb: 1.4 });
    if (this.props.post) this.fur(this.pom, M.all(M.T(this.props.post[0], .97, this.props.post[1]), M.S(1.9, 1.2, 1.9)), { n: 16, uPlain: 1, uDens: 4, uWet: 0, uDirt: 0, uLen: .7, cB: hex('#8fc4e8'), cD: hex('#6aa7d2'), uComb: .8 });
    g.useProgram(this.po.p); for (const c of C) { this.use(c); this.pose(); this.obj(this.part.nose, M.mul(this.head, M.all(M.T(0, -.066, .345), M.X(-.12), M.S(1.02))), { uK: 2, cB: this.nose, cull: 1 }); if (this.acc) this.accessory(sst(0, 1, this.p.lie)); if (this.props.bowl) this.dish(this.props.bowl); }
    this.use(this.cats[0]); this.pose(); this.scene(t, l); g.useProgram(this.pw.p); g.disable(g.CULL_FACE); g.depthMask(false); g.bindVertexArray(this.whisk.v); for (const c of C) { this.use(c); this.set(this.pw, { uM: c.head, uVP: VP, uCam: this.eyeP, uT: t + c.i, uDown: .03 + this.p.whisk, cB: (this.darkFur ? [.86, .85, .84] : [1, .99, .97]).map(v => v * mixn(1, .45, p.dark)) }); g.drawElements(g.TRIANGLES, this.whisk.n, g.UNSIGNED_SHORT, 0); } g.depthMask(true); g.bindVertexArray(null); this.use(this.cats[0]);
  }
  eyes() {
    const p = this.p, he = this.head; this.lids = [];
    for (const s of [-1, 1]) { const E = M.all(he, M.T(s * .142, 0, .205 - .017 * (1 - clamp(p.open) * (1 - (this.c.lim || 0)))), M.Y(s * .13), M.X(-.02)), iv = sub(this.eyeP, M.pt(E, [0, 0, 0])), ev = [0, 1, 2].map(i => E[i * 4] * iv[0] + E[i * 4 + 1] * iv[1] + E[i * 4 + 2] * iv[2]); this.obj(this.sphere, M.mul(E, M.S(.098)), { uK: 0, cB: this.eye, cD: this.eye.map((v, i) => v * [.8, 1.15, .7][i]), uPupil: p.pupil, uGaze: [p.gx - s * .06, p.gy], uEV: ev, cull: 1 }); }
    if (p.jaw > .03) this.obj(this.sphere, M.all(he, M.T(0, -.150 - p.jaw * .012, .325), M.X(.1), M.S(.018 + .026 * p.jaw, .008 + .034 * p.jaw, .024)), { uK: 3, cull: 1 });
  }
  furCat(tub) {
    const p = this.p, he = this.head, R = this.root, l = sst(0, 1, p.lie), sc = this.cur.sc, len = (1 - .5 * p.wet) * (1 + .3 * p.puff) * sc, br = p.breath, k = this.nc > 1 ? .78 : 1; this.set(this.pf, { uTouch: this.touch, uTDir: this.tdir, uFloor: this.cur.y < -.03 ? .0 : -9 });
    const sw = p.tail, tt = p.tailT; this.updTail([[0, mixn(.10, .12, l), mixn(-.32, -.60, l)], [mixn(.52, .50, l), .07, mixn(-.42, -.78, l)], [.60 + sw * .05, .07 + Math.max(0, sw) * .05, mixn(.02, -.1, l)], [.42 + sw * .16, .075 + Math.abs(sw) * .13 + tt * .1, mixn(.34, .30, l)]]);
    const A = this.acc && this.acc.t === 'ao' && !tub, ao = k => A ? { uAo: k, cAo: hex(this.acc.c) } : 0;
    if (!tub && this.cur.y > -.2) this.fur(this.tail, this.cur.i ? R : M.mul(R, M.S(this.nc > 1 ? -1 : 1, 1, 1)), { n: 22 * k, uLen: len, uComb: .75, flip: !this.cur.i && this.nc > 1 });
    if (l < .5) this.fur(this.part.sit, M.mul(R, M.S(1, 1 - l * .7, 1)), { n: 32 * k, uBend: p.bend, uBreath: br, uLen: len, ...ao(1) }); else this.fur(this.part.loaf, M.mul(R, M.S(1, 1 + (1 - l) * .8, 1)), { n: 26 * k, uBreath: br * 1.5, uLen: len, uGrav: [0, -.8, 0], ...ao(3) }); this.set(this.pf, { uGrav: [0, -.5, 0] });
    if (l < .5) for (const s of [-1, 1]) this.fur(this.part.leg, this.leg(s), { n: 18 * k, uPads: 1, uElbow: s < 0 ? p.elL : p.elR, uLen: len, flip: s < 0, ...ao(2) });
    for (const s of [-1, 1]) { const E = M.all(he, M.T(s * .142, 0, .205 - .017 * (1 - clamp(p.open) * (1 - (this.c.lim || 0)))), M.Y(s * .13), M.X(-.02)); this.fur(this.lidG, E, { n: 12, uLid: 1, uSide: s, uOpen: clamp(p.open) * (1 - (this.c.lim || 0)), uSmile: p.smile, uLen: len, uComb: 1, cB: this.lid, uDirt: 0 }); }
    this.fur(this.part.head, he, { n: 32 * k, uMouth: 1, uJaw: p.jaw, uLen: len, uComb: .85 });
    for (const s of [-1, 1]) this.fur(this.part.ear, M.all(he, M.T(s * .188, .215, -.03), M.Z(s * -(.40 + (s < 0 ? p.earL : p.earR) * .55)), M.Y(s * (.34 + (s < 0 ? p.earL : p.earR) * .5)), M.X(-.12), ...(this.c.tc ? [M.T(0, .012, .012), M.S(s * .94, .92, 1)] : [M.S(s, 1.06, 1)])), { n: 22 * k, uInner: 1, uFold: this.c.tc ? 2.12 : 0, uLen: len, both: 1, flip: s < 0, ...(this.c.k[3] > .9 ? { cB: s > 0 ? this.cu.cA : this.cu.cC } : 0) });
  }
  accessory(l) { if (this.acc.t === 'ao') return; const a = this.acc, p = this.p, c = hex(a.c), B = this.bendPt([0, .735, .075], p.bend), n = l > .5 ? [0, .245, .165] : B, R = M.all(this.root, M.T(...n), M.X((l > .5 ? .95 : .28) + p.bend * .8), M.S(1.12, 1.12, 1.05)); this.obj(this.ring, R, { uK: 4, cB: c, cull: 0 }); const f = M.all(R, M.T(0, -.035, .225)); if (a.t === 'bell') { this.obj(this.sphere, M.mul(f, M.S(.036)), { uK: 4, cB: hex('#f2b430'), cull: 1 }); this.obj(this.sphere, M.all(f, M.T(0, -.018, .03), M.S(.007)), { uK: 4, cB: [.05, .03, .02], cull: 1 }); } else { for (const s of [-1, 1]) this.obj(this.sphere, M.all(f, M.T(s * .06, .0, .0), M.Z(s * .28), M.S(.062, .042, .022)), { uK: 4, cB: c, uRough: .4, cull: 1 }); this.obj(this.sphere, M.mul(f, M.S(.022, .026, .026)), { uK: 4, cB: c.map(v => v * .7), cull: 1 }); } }
  dish(b) { const m = M.all(this.root, M.T(0, .012, .735), M.S(1.18)); this.obj(this.bowl, m, { uK: 4, cB: hex(b.c || '#f5f1ea'), cull: 0 }); const f = b.fill; if (f > .02) { if (b.milk) this.obj(this.disc, M.mul(m, M.all(M.T(0, .03 + .055 * f, 0), M.S(.25))), { uK: 4, cB: [.96, .94, .9], cull: 0 }); else this.many(this.kib().slice(0, Math.ceil(70 * f)), m, { uK: 4, cB: hex(b.a), cD: hex(b.b), uRough: 1 }); } }
  scene(t, l) { // bát ăn, bồn tắm, bọt, nước
    const q = this.props;
    if (q.tub) { this.obj(this.tub, M.T(0, 0, 0), { uK: 4, cB: hex('#8fd0ea'), cull: 0 }); if (this.bubbles.length) this.many(this.bubbles.filter(b => b[4]).map(b => b.slice(0, 4)), this.head, { uK: 5 }); this.many(this.bubbles.filter(b => !b[4]).map(b => b.slice(0, 4)), M.id(), { uK: 5 }); this.obj(this.disc, M.T(0, .33 + Math.sin(t * 1.6) * .003, 0), { uK: 6, cB: [0, 0, 0], cull: 0 }); }
    if (q.drops) this.many(q.drops, M.id(), { uK: 7, cB: [.75, .92, 1], uA: .55 });
    if (q.yarn) { const y = q.yarn, m = y.m, r = .105; this.obj(this.sphere, new Float32Array([m[0] * r, m[1] * r, m[2] * r, 0, m[3] * r, m[4] * r, m[5] * r, 0, m[6] * r, m[7] * r, m[8] * r, 0, y.x, r + .012 + (y.y || 0), y.z, 1]), { uK: 4, uTex: 2, cB: hex('#e8506f'), uRough: 1, cull: 1 }); }
    if (q.post) this.obj(this.post, M.T(q.post[0], .005, q.post[1]), { uK: 4, uTex: 3, cB: hex('#d8b684'), uRough: 1, cull: 1 });
    if (q.table) { this.obj(this.table, M.T(q.table.x || 0, 0, 0), { uK: 4, uTex: 4, cB: hex('#b47a48'), uRough: 1, cull: 0 }); const c = q.table; if (c.on) this.obj(this.cup, M.all(M.T(c.x + c.cx, .345 + c.cy, .66), M.Z(c.a), M.S(1.05)), { uK: 4, cB: hex(c.col), cull: 0 }); }
    if (q.pom) { const a = q.pom, b = q.stick || [.7, 1.5, 1.2], d = sub(b, a), n = Math.hypot(...d), z = d.map(v => v / n), x = norm(cross([0, 1, .01], z)), y = cross(z, x), r = .006, m = new Float32Array([x[0] * r, x[1] * r, x[2] * r, 0, z[0] * n / 2, z[1] * n / 2, z[2] * n / 2, 0, y[0] * r, y[1] * r, y[2] * r, 0, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, 1]); this.obj(this.sphere, m, { uK: 4, cB: hex('#c98a4e'), cull: 0 }); }
  }
  kib() { if (this._k) return this._k; let s = 3; const R = () => (s = (s * 16807) % 2147483647) / 2147483647, o = []; for (let i = 0; i < 70; i++) { const a = R() * 6.28, r = Math.sqrt(R()) * .13; o.push([Math.sin(a) * r, .035 + (i / 70) * .06 + (.13 - r) * .22, Math.cos(a) * r, .017 + R() * .006]); } return this._k = o; }
}
