// Silnik identów: rysuje jedną klatkę w WebGL2 dla podanego czasu i stylu.
// Style (ruch, kształty, tekstury) są w styles.js — nowy ident = nowy wpis tam.
(() => {
'use strict';
const F = 1500; // odległość kamery w pikselach projektu
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, t) => a + (b - a) * t;
const ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const outExpo = x => x <= 0 ? 0 : x >= 1 ? 1 : 1 - 2 ** (-10 * x);
const inExpo = x => x <= 0 ? 0 : x >= 1 ? 1 : 2 ** (10 * x - 10);
const spring = p => p <= 0 ? 0 : 1 - Math.exp(-6.2 * p) * Math.cos(7.2 * p);
const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// Macierze 3x4
const mul = (a, b) => { const r = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) r.push(a[i*4]*b[j] + a[i*4+1]*b[4+j] + a[i*4+2]*b[8+j] + (j === 3 ? a[i*4+3] : 0)); return r; };
const Tr = (x, y, z = 0) => [1,0,0,x, 0,1,0,y, 0,0,1,z];
const Sc = (x, y = x) => [x,0,0,0, 0,y,0,0, 0,0,1,0];
const RX = a => { const c = Math.cos(a), s = Math.sin(a); return [1,0,0,0, 0,c,-s,0, 0,s,c,0]; };
const RY = a => { const c = Math.cos(a), s = Math.sin(a); return [c,0,s,0, 0,1,0,0, -s,0,c,0]; };
const RZ = a => { const c = Math.cos(a), s = Math.sin(a); return [c,-s,0,0, s,c,0,0, 0,0,1,0]; };
const chain = (...m) => m.reduce(mul);

const QUAD_VS = `uniform vec4 M0,M1,M2;uniform vec2 S,D;out vec2 q;
void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;q=c;vec4 p=vec4(c*S,0.,1.);
 gl_Position=vec4(dot(M0,p)/(D.x*.5),dot(M1,p)/(D.y*.5),0.,max((1500.-dot(M2,p))/1500.,.02));}`;
const FULL_VS = `out vec2 uv;void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1);uv=c;gl_Position=vec4(c*2.-1.,0,1);}`;

const LETTER_FS = `in vec2 q;out vec4 o;
uniform sampler2D T;uniform vec2 org,S,band;uniform vec4 tint;
uniform float t,op,tw,cap,heat,wh,wt,glint,small,rev,edgeW,glass,patchy;uniform vec3 sec;uniform int kind,revMode;
uniform vec3 cW,cI,cB,cD;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h2(vec2 p){return vec2(h1(p),h1(p+17.3));}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
vec3 ramp(float v){vec3 c=mix(cD,cB,smoothstep(.10,.36,v));c=mix(c,cI,smoothstep(.30,.54,v));return mix(c,cW,smoothstep(.48,.74,v));}
vec3 paint(vec2 p,float u){
 vec2 k=p/165.;
 if(kind==0){ // lód: chmury + pęknięcia
  vec2 w=vec2(fbm(k*1.1+vec2(t*.55,1.)),fbm(k*1.1+vec2(4.,-t*.5)));float n=fbm(k*1.25+w*2.1+vec2(-t*.9,t*.25));
  vec2 g=k*2.3+w*.6,ip=floor(g),fp=fract(g);float d1=9.,d2=9.;vec2 id=vec2(0);
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 b=vec2(x,y),r=b+h2(ip+b)-fp;float d=dot(r,r);if(d<d1){d2=d1;d1=d;id=ip+b;}else if(d<d2)d2=d;}
  float fac=h1(id+3.);vec3 c=ramp(n*1.62-.36+(fac-.5)*.24-p.y/520.+.10*sin(u*7.-t*4.));
  c*=.70+.55*fbm(k*4.2+w*3.+9.)+(fac-.5)*.16;
  return c+(1.-smoothstep(0.,.07,sqrt(d2)-sqrt(d1)))*.20*cI;
 }
 if(kind==1){ // neon: gradient + linie skanowania
  float v=.52+p.y/cap*.62+.16*sin(u*9.+t*7.)+.10*(ns(vec2(p.y*.05,floor(t*20.)))-.5);
  vec3 c=mix(cD,cB,smoothstep(.05,.45,v));c=mix(c,cI,smoothstep(.45,.75,v));c=mix(c,cW,smoothstep(.72,1.,v));
  return c*(.80+.26*step(.45,fract(p.y/7.+t*2.)));
 }
 if(kind==2){ // lawa
  vec2 w=vec2(fbm(k*1.6+vec2(0.,-t*1.3)),fbm(k*1.6+vec2(5.,-t*1.1)));
  float r=1.-abs(2.*fbm(k*1.9+w*1.7+vec2(0.,-t*1.6))-1.);float v=pow(r,2.6)*1.05-.12+ (-p.y/cap)*.22;
  return mix(cD*.55,ramp(v),smoothstep(-.02,.22,v))*(.85+.3*ns(k*9.));
 }
 if(kind==3){ // metal: odbicie horyzontu
  float y=p.y/cap+.5+.05*sin(u*5.+t*2.2)+.03*fbm(k*2.);
  vec3 c=mix(cD*.62,cB,smoothstep(.0,.40,y));c=mix(c,cW,smoothstep(.34,.50,y));
  c=mix(c,cD*.75,smoothstep(.505,.525,y));c=mix(c,cB,smoothstep(.53,.74,y));c=mix(c,cW,smoothstep(.72,1.02,y));
  float b=fract(u*2.3+y*.28-t*.42);return c+cI*.42*smoothstep(.42,.5,b)*smoothstep(.58,.5,b);
 }
 if(kind==4){ // mgławica + gwiazdy
  vec2 w=vec2(fbm(k*.9+t*.35),fbm(k*.9-t*.3+7.));float n=fbm(k*1.1+w*2.8);
  vec3 c=mix(cD*.45,cB,smoothstep(.22,.52,n));c=mix(c,cI,smoothstep(.46,.66,n+.12*w.x));c=mix(c,cW,smoothstep(.62,.80,n+.10));
  vec2 g=p/17.,ig=floor(g);float s=h1(ig);vec2 f=fract(g)-h2(ig+4.)*.6-.2;
  return c+step(.86,s)*exp(-dot(f,f)*46.)*(.6+.6*sin(t*9.+s*60.))*vec3(1.2);
 }
 if(kind==5){ // ukośne pasy
  float v=u+p.y/cap*.18+.05*sin(t*2.);vec3 c=mix(cB,cI,smoothstep(.0,.55,v));c=mix(c,cW,smoothstep(.40,.95,v));
  float s=fract((p.x+p.y)/62.-t*.9);float m=smoothstep(.0,.03,s)*smoothstep(.5,.47,s);
  return mix(c,mix(c,cD,.42),m*smoothstep(.25,-.35,p.y/cap))+.05;
 }
 if(kind==6){ // piksele
  float z=13.;vec2 ip=floor(p/z),fp=fract(p/z);float n=fbm(ip*.17+vec2(0.,t*.5))+(h1(ip+floor(t*5.)*.0)-.5)*.30+(ip.y*z/cap)*.40;
  n=floor(clamp(n,0.,.999)*6.)/6.;n=n*1.15+.10;vec3 c=mix(cD,cB,smoothstep(.05,.30,n));c=mix(c,cI,smoothstep(.36,.62,n));c=mix(c,cW,smoothstep(.62,.84,n));
  return c*(1.+.20*step(.86,fp.y)-.24*step(fp.y,.12)-.10*step(.88,fp.x));
 }
 if(kind==8){ // perła: biel z miękkimi kolorowymi chmurami
  vec2 w=vec2(fbm(k*.9+vec2(t*.5,2.)),fbm(k*.9+vec2(6.,-t*.45)));float n=fbm(k*1.15+w*1.9+vec2(-t*.7,0.));
  float cl=smoothstep(.62,.34,n)*patchy,hi=smoothstep(.5,.72,n);
  vec3 c=mix(mix(cI,cW,.80+.2*hi),cI,smoothstep(.0,.55,cl));c=mix(c,cB,smoothstep(.45,1.,cl)*.85);
  c*=.93+.10*smoothstep(-.6,.5,p.y/cap);return c+hi*.05;
 }
 if(kind==9){ // chmury: biel u góry, błękit u dołu, fiolet z prawej
  vec2 w=vec2(fbm(k*1.0+vec2(t*.7,1.)),fbm(k*1.0+vec2(4.,-t*.6)));float n=fbm(k*1.3+w*2.2+vec2(-t*.8,t*.2));
  float v=n*1.55-.24+p.y/cap*.42-.42*exp(-pow((u-.66)*6.5,2.))+.16*exp(-pow((u-.42)*5.,2.));
  vec3 c=mix(cD,cB,smoothstep(.02,.24,v));c=mix(c,cI,smoothstep(.20,.46,v));c=mix(c,cW,smoothstep(.42,.70,v));
  return c*(.90+.18*fbm(k*3.+w*2.));
 }
 // 7: prąd
 float n=fbm(k*2.2+vec2(t*2.2,-t));float a=abs(fbm(k*1.7+vec2(-t*1.7,t*.8))-.47),b=abs(fbm(k*2.6+vec2(t*1.9,9.))-.47);
 vec3 c=mix(cD*.9,cB,smoothstep(.12,.55,n+p.y/cap*.35));c=mix(c,cI,.022/(a+.018)*.9);return mix(c,cW,clamp(.013/(b+.008)+.009/(a+.004),0.,1.));
}
void main(){
 vec2 tc=vec2(q.x*.5+.5,.5-q.y*.5);vec2 p=org+q*S;
 if(revMode==4){float k=1.-rev;tc+=(vec2(ns(p/95.+vec2(t*3.,0.)),ns(p/95.+vec2(9.,t*3.)))-.5)*.20*k;}
 vec4 m=revMode==4?textureLod(T,tc,min(3.6,(1.-rev)*5.)):texture(T,tc);float a=m.r;
 if(revMode==4){float w=mix(.07,.5,smoothstep(.85,1.,rev));vec2 bq=(q-vec2(0.,-.02))*vec2(1.25,1.75);float bl=exp(-dot(bq,bq)*1.5)*.95;a=mix(bl,a,smoothstep(.10,.62,rev));a=smoothstep(.40-w*.8,.40+w*1.2,a)*step(.02,rev);a=mix(a,m.r,smoothstep(.93,1.,rev));vec2 qe=min(q+1.,1.-q);a*=mix(smoothstep(0.,.22,qe.x)*smoothstep(0.,.16,qe.y),1.,smoothstep(.8,1.,rev));m.g*=smoothstep(.6,1.,rev);}
 if(sec.y>.5){vec2 c=q-vec2(.05,-.1);float id=mod(floor((atan(c.y,c.x)/6.2831853+.5)*sec.y+sec.z),sec.y);if(abs(id-sec.x)>.5){o=vec4(0);return;}}
 if(revMode==5&&abs(p.x)>rev*tw*.5){o=vec4(0);return;}
 if(a<.002||p.y<band.x||p.y>=band.y){o=vec4(0);return;}
 float u=(p.x+p.y*.45)/tw+.5;vec3 col;float al=1.;
 if(small>.5)col=mix(cW,vec3(1.),.6);
 else{
  col=paint(p,u);
  float win=smoothstep(-.012,.012,wh-u)*smoothstep(-.012,.012,u-wt),e=exp(-abs(u-wh)*42.)+exp(-abs(u-wt)*42.);
  al=mix(1.,mix(.13,.62,glass),win);col=mix(col,mix(mix(cI,vec3(1.),.4),mix(cB,vec3(.42,.55,.60),.72)*(.75+.5*fbm(p/60.+t)),glass),win*mix(.6,.92,glass));
  float ol=m.g;col=mix(col,mix(mix(cI,vec3(1.),.5),vec3(.98),win),ol*mix(.6,1.,win));al=mix(al,1.,ol);
  col+=e*mix(cB,cI,.4)*.95;al=max(al,min(1.,e*.8));
  col+=exp(-pow((u-glint)*13.,2.))*mix(cI,vec3(1.),.4)*.72;
 }
 // odsłanianie: 1 piksele, 2 wypalanie, 3 kontur -> wypełnienie
 if(revMode==1){float z=26.,h=h1(floor(p/z)+5.)*.75+(p.x/tw+.5)*.25;a*=step(h,rev*1.02);col+=smoothstep(.12,.0,rev*1.02-h)*step(rev,.995)*cI*.9;}
 if(revMode==2){float n=fbm(p/70.+3.)*.75+(p.y/cap+.5)*.30-.05,d=rev*1.15-n;a*=smoothstep(0.,.02,d);col=mix(col,cW*1.25,smoothstep(edgeW,0.,d)*step(rev,.995));}
 if(revMode==3){float ol=m.g;al*=mix(ol,1.,rev);}
 col+=heat*mix(cI,vec3(1.),.65);col=mix(col,tint.rgb,tint.a);
 al*=a*op;o=vec4(col*al,al);
}`;

// Kształty: 0 kryształ, 1 pierścień, 2 miękka kropka, 3 kwadrat, 4 plus, 5 okrąg, 6 trójkąt, 7 iskra, 8 kreska
const SHAPE_FS = `in vec2 q;out vec4 o;uniform vec2 S,R;uniform float op,fill,aa;uniform int kind;uniform vec3 col;uniform vec4 arc;
float box(vec2 p,vec2 b){vec2 d=abs(p)-b;return length(max(d,0.))+min(max(d.x,d.y),0.);}
void main(){vec2 p=q*S;float d=0.;
 if(kind==2){float g=exp(-dot(p,p)/(R.x*R.x));o=vec4(col*g,g)*op;return;}
 if(kind==7){vec2 a=abs(p)/R.x;float g=clamp(.055/(a.x*a.y*9.+.055)*smoothstep(1.,.0,length(a)),0.,1.);g=min(1.,g+exp(-dot(a,a)*70.));o=vec4(mix(col,vec3(1.),g*.6)*g,g)*op;return;}
 if(kind==8){float g=smoothstep(R.y,R.y*.25,abs(p.y))*smoothstep(R.x,R.x-R.y*1.2,abs(p.x));o=vec4(mix(col,vec3(1.),g*.7)*g,g)*op;return;}
 if(kind==9){ // rurka po okręgu: arc = początek, długość (0-1), strona (-1 tył, 1 przód, 0 całość)
  if(arc.z*p.x<0.){o=vec4(0);return;}
  float an=fract(atan(p.y,p.x)/6.2831853-arc.x),l=length(p),fw=max(length(vec2(dFdx(l),dFdy(l))),1e-4)*fill;d=abs(l-R.x)/fw;if(an>arc.y){o=vec4(0);return;}
  float w=R.y*smoothstep(0.,.10,min(an,arc.y-an)+.012+step(.999,arc.y)),g=smoothstep(w+aa,w-aa,d),s=clamp(1.-d/max(w,.1),0.,1.),hd=smoothstep(.16,0.,arc.y-an)*step(arc.y,.998);
  vec3 c=col*(.62+.55*s)+vec3(1.)*(pow(clamp(1.-abs((l-R.x)/fw-w*.25)/max(w,.1),0.,1.),4.)*.55+hd*.7);o=vec4(c*g,g)*op;return;}
 if(kind==10){float an=atan(p.y,p.x)/6.2831853,s=fract(an*arc.x+arc.w);d=abs(length(p)-R.x)-R.y;float m=smoothstep(aa,-aa,d)*smoothstep(0.,.06,s)*smoothstep(arc.y,arc.y-.06,s);o=vec4(col*m,m)*op;return;}
 float k=1.;
 if(kind==0){float yy=p.y>0.?p.y/R.y:-p.y/(R.y*.62);d=(abs(p.x)/R.x+yy-1.)*R.x*.92;k=p.x>0.?1.:.62;if(p.y<0.)k*=.85;}
 if(kind==1){d=abs(length(p/R)-1.)*R.x-fill;o=vec4(col,1.)*smoothstep(aa,-aa,d)*op;return;}
 if(kind==3)d=box(p,R);
 if(kind==4)d=min(box(p,vec2(R.x,R.x*.26)),box(p,vec2(R.x*.26,R.x)));
 if(kind==5)d=length(p)-R.x;
 if(kind==6){vec2 a=vec2(abs(p.x),p.y);d=max(a.x*.866+a.y*.5,-a.y)-R.x*.5;}
 float m=smoothstep(aa,-aa,d),ln=smoothstep(aa,-aa,abs(d+2.4)-2.2);
 float al=max(m*mix(.10,1.,fill),ln);vec3 c=mix(col*mix(1.,k,.75),mix(col,vec3(1),.55),ln);o=vec4(c*al,al)*op;}`;
const COPY_FS = `in vec2 uv;out vec4 o;uniform sampler2D T;uniform float k;void main(){o=texture(T,uv)*k;}`;
const BLUR_FS = `in vec2 uv;out vec4 o;uniform sampler2D T;uniform vec2 d;void main(){vec4 s=vec4(0);float w=0.;for(int i=-6;i<=6;i++){float g=exp(-float(i*i)/14.);s+=texture(T,uv+d*float(i))*g;w+=g;}o=s/w;}`;
const RAY_FS = `in vec2 uv;out vec4 o;uniform sampler2D T;uniform vec2 L;uniform float st,dec;void main(){vec2 d=(L-uv)*st;vec4 s=vec4(0);float w=0.,g=1.;vec2 p=uv;for(int i=0;i<16;i++){s+=texture(T,p)*g;w+=g;p+=d;g*=dec;}o=s/w;}`;
const FINAL_FS = `in vec2 uv;out vec4 o;uniform sampler2D A,B1,B2,B3,B4,R;uniform vec2 L,LR,D;uniform float fl,str,rk,bk,t,straight,soft;uniform vec3 r1,r2,fc;
float h(float x){return fract(sin(x*91.7)*4375.5);}float n1(float a,float K,float s){float x=(a/6.2831853+.5)*K+s,i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h(mod(i,K)+K),h(mod(i+1.,K)+K),f);}
void main(){vec4 a=texture(A,uv);vec2 px=(uv-L)*D;
 vec3 b=texture(B1,uv).rgb*.30+texture(B2,uv).rgb*.42+texture(B3,uv).rgb*.42+texture(B4,uv).rgb*.42;
 vec3 r=texture(R,uv).rgb;float lr=dot(r,vec3(.3,.4,.3));r=mix(r,vec3(lr)*mix(r1,r2,smoothstep(.05,.65,lr)),.93);
 vec2 rp=(uv-LR)*D;float an=atan(rp.y,rp.x),sk=n1(an,107.,t*1.3)*.55+n1(an,271.,-t*2.)*.45;r*=mix(mix(.30,1.75,smoothstep(.18,.85,sk)),1.02,soft);
 float dist=length(px);
 vec3 g=b*bk+r*rk*exp(-pow(length(px*vec2(.98,1.35))/640.,1.9));
 float af=atan(px.y,px.x),s2=pow(n1(af,57.,0.)*.5+n1(af,145.,0.)*.5,3.);
 g+=fl*(exp(-dist/48.)*2.6*mix(fc,vec3(1.),.75)+exp(-dist/150.)*.55*fc*1.2+s2*exp(-dist/210.)*2.6*mix(fc,vec3(1.),.45)*1.1);
 g+=str*(exp(-abs(px.y)/5.)*exp(-abs(px.x)/520.)*1.2+exp(-abs(px.y)/26.)*exp(-abs(px.x)/380.)*.35)*mix(fc,vec3(1.),.4)*1.15;
 g=1.-exp(-g*1.15);vec2 e=min(uv,1.-uv);g*=smoothstep(0.,.13,e.x)*smoothstep(0.,.10,e.y);
 vec3 c=min(a.rgb+g*(1.-.90*a.a),vec3(1.));float al=clamp(max(a.a,max(c.r,max(c.g,c.b))),0.,1.);
 if(al<.0025){o=vec4(0);return;}
 o=straight>.5?vec4(c/al,al):vec4(c,al);}`;

const FONTS = { 'Archivo Black': '400 {}px "Archivo Black"', 'Montserrat': '900 {}px "Montserrat"', 'Anton': '400 {}px "Anton"' };

// Kolory: z jednego koloru robi całą paletę
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const lerp3 = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
function hueShift(c, d) {
  const mx = Math.max(...c), mn = Math.min(...c), l = mx - mn; if (l < .02) return c;
  let hh = mx === c[0] ? ((c[1]-c[2])/l) % 6 : mx === c[1] ? (c[2]-c[0])/l + 2 : (c[0]-c[1])/l + 4; hh = ((hh * 60 + d) % 360 + 360) % 360;
  const f = n => { const k = (n + hh / 60) % 6; return mx - l * Math.max(0, Math.min(k, 4 - k, 1)); }; return [f(5), f(3), f(1)];
}
function paletteFrom(color) {
  const c = hex(color);
  return { white: lerp3(c, [1,1,1], .90), ice: lerp3(c, [1,1,1], .42), main: c, deep: hueShift(c, c[0] > .7 && c[2] < .5 ? -20 : 26).map(v => v * (c[0] > .7 && c[2] < .5 ? .62 : .86)), alt: hueShift(c, 150) };
}

class IdentEngine {
  constructor(canvas) {
    this.canvas = canvas;
    const gl = this.gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false });
    if (!gl) throw new Error('Brak WebGL2');
    if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('Karta graficzna nie obsługuje buforów float');
    this.P = { letter: this._prog(QUAD_VS, LETTER_FS), shape: this._prog(QUAD_VS, SHAPE_FS), copy: this._prog(FULL_VS, COPY_FS), blur: this._prog(FULL_VS, BLUR_FS), ray: this._prog(FULL_VS, RAY_FS), fin: this._prog(FULL_VS, FINAL_FS) };
    gl.bindVertexArray(gl.createVertexArray());
    this.glyphKey = '';
  }
  static async loadFonts() {
    const defs = [['Archivo Black', 'fonts/ArchivoBlack.ttf', {}], ['Montserrat', 'fonts/Montserrat.ttf', { weight: '100 900' }], ['Anton', 'fonts/Anton.ttf', {}]];
    await Promise.all(defs.map(async ([n, u, d]) => document.fonts.add(await new FontFace(n, `url("${u}")`, d).load())));
  }
  _prog(vs, fs) {
    const gl = this.gl, p = gl.createProgram();
    for (const [ty, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const o = gl.createShader(ty); gl.shaderSource(o, '#version 300 es\nprecision highp float;precision highp int;\n' + s); gl.compileShader(o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o));
      gl.attachShader(p, o); gl.deleteShader(o);
    }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const c = {}; return { p, u: n => c[n] ?? (c[n] = gl.getUniformLocation(p, n)) };
  }
  _fbo(w, h) {
    const gl = this.gl, t = gl.createTexture(); w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h));
    gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, w, h);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    this._fbos.push([f, t]); return { t, f, w, h };
  }
  // DW x DH = rozmiar projektu (np. 1920x1080), scale = jakość podglądu
  resize(DW, DH, scale) {
    if (this.DW === DW && this.DH === DH && this.scale === scale) return;
    const gl = this.gl; (this._fbos || []).forEach(([f, t]) => { gl.deleteFramebuffer(f); gl.deleteTexture(t); }); this._fbos = [];
    Object.assign(this, { DW, DH, scale, W: Math.round(DW * scale), H: Math.round(DH * scale) });
    this.canvas.width = this.W; this.canvas.height = this.H; const { W, H } = this;
    this.scene = this._fbo(W, H); this.acc = this._fbo(W, H); this.out = this._fbo(W, H);
    this.lv = [2, 4, 8, 16].map(k => [this._fbo(DW / k * Math.min(1, scale * 2), DH / k * Math.min(1, scale * 2)), this._fbo(DW / k * Math.min(1, scale * 2), DH / k * Math.min(1, scale * 2))]);
    this.ry = [this._fbo(DW / 2 * Math.min(1, scale * 2), DH / 2 * Math.min(1, scale * 2)), this._fbo(DW / 2 * Math.min(1, scale * 2), DH / 2 * Math.min(1, scale * 2))];
    this.glyphKey = '';
  }
  // cfg: {style, nick, sub, subPos, font, color|null, size, glow, rays, dur}
  configure(cfg) {
    this.cfg = cfg; this.style = window.IDENT_STYLES.find(s => s.id === cfg.style);
    const base = paletteFrom(cfg.color || this.style.color); if (!cfg.color && this.style.palette) Object.assign(base, this.style.palette); this.pal = base;
    cfg.sub = (cfg.sub || '').replace(/@nick\b/gi, '@' + (cfg.nick || 'Nick')); const key = JSON.stringify([cfg.nick, cfg.sub, cfg.font, cfg.size, this.DW, this.scale]);
    if (key === this.glyphKey) return; this.glyphKey = key;
    const gl = this.gl; [this.big, this.sub].forEach(b => b && b.g.forEach(x => gl.deleteTexture(x.t)));
    const f = FONTS[cfg.font] || FONTS['Archivo Black'], nick = cfg.nick || 'Nick';
    const x = document.createElement('canvas').getContext('2d'); x.font = f.replace('{}', 100);
    const maxW = Math.min(1120, this.DW * .86), s = Math.min(this.DW < 1200 ? 230 : 250, maxW / x.measureText(nick).width * 100) * (cfg.size ?? 1);
    const s2 = Math.min(s, Math.min(this.DW * .92, 1700) / x.measureText(nick).width * 100);
    this.big = this._glyphs(nick, s2, s2 * (cfg.font === 'Montserrat' ? .022 : -.024), Math.max(3, s2 * .021), f); this.TW = Math.max(this.big.tw, 60);
    this.sub = this._glyphs(cfg.sub || '', Math.max(26, s2 * .155), s2 * .012, 0, f);
  }
  _glyphs(str, size, ls, out, font) {
    const gl = this.gl, k = Math.max(.5, Math.min(1.5, this.scale)), cv = document.createElement('canvas'), x = cv.getContext('2d', { willReadFrequently: true });
    const F1 = font.replace('{}', size), chars = [...str], L = []; x.font = F1; let cx = 0;
    chars.forEach((c, i) => { const adv = x.measureText(chars.slice(0, i + 1).join('')).width - x.measureText(chars.slice(0, i).join('')).width; L.push([c, cx, adv]); cx += adv + ls; });
    const tw = Math.max(0, cx - ls), cap = size * (font.includes('Anton') ? .86 : .70);
    return { tw, cap, size, g: L.filter(l => l[0].trim()).map(([ch, x0, adv]) => {
      const w = Math.ceil(adv + 16 + size * .16), h = Math.ceil(size * 1.6); cv.width = Math.ceil(w * k); cv.height = Math.ceil(h * k);
      x.setTransform(k, 0, 0, k, 0, 0); x.font = F1; x.textBaseline = 'alphabetic'; const ox = (w - adv) / 2, by = size * 1.18;
      x.globalCompositeOperation = 'source-over'; x.fillStyle = '#f00'; x.fillText(ch, ox, by);
      if (out) {
        const mk = () => { const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; return c; }, inn = mk(), a = inn.getContext('2d'), ed = mk(), b = ed.getContext('2d'); a.drawImage(cv, 0, 0); a.globalCompositeOperation = 'destination-in';
        for (let j = 0; j < 20; j++) { const w = j / 20 * Math.PI * 2; a.drawImage(cv, Math.cos(w) * out * k, Math.sin(w) * out * k); }
        b.drawImage(cv, 0, 0); b.globalCompositeOperation = 'source-in'; b.fillStyle = '#ff0'; b.fillRect(0, 0, ed.width, ed.height); b.globalCompositeOperation = 'destination-out'; b.drawImage(inn, 0, 0);
        x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-atop'; x.drawImage(ed, 0, 0);
      }
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return { t, S: [w / 2, h / 2], x: x0 + adv / 2 - tw / 2, y: by - h / 2 - cap / 2 };
    }) };
  }
  _tex(P, n, t, i) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(P.u(n), i); }
  _pass(P, dst, set) { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.f : null); gl.viewport(0, 0, dst ? dst.w : this.W, dst ? dst.h : this.H); gl.useProgram(P.p); set(P); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  _setM(P, m) { const gl = this.gl; gl.uniform4f(P.u('M0'), ...m.slice(0, 4)); gl.uniform4f(P.u('M1'), ...m.slice(4, 8)); gl.uniform4f(P.u('M2'), ...m.slice(8, 12)); gl.uniform2f(P.u('D'), this.DW, this.DH); }
  shape(kind, m, R, col, op = 1, fill = 1, arc = [0, 1, 0, 0]) {
    if (op < .004) return; const gl = this.gl, P = this.P.shape; gl.useProgram(P.p); this._setM(P, m);
    const S = kind === 9 ? [R[0] + R[1] * 5, R[0] + R[1] * 5] : kind === 10 ? [R[0] + R[1] + 4, R[0] + R[1] + 4] : kind === 1 ? [R[0] + 20, R[1] + 20] : kind === 2 ? [R[0] * 2.6, R[0] * 2.6] : kind === 0 || kind === 3 || kind === 8 ? [R[0] + 4, R[1] + 4] : [R[0] * 1.15 + 4, R[0] * 1.15 + 4];
    gl.uniform2f(P.u('S'), ...S); gl.uniform2f(P.u('R'), ...R); gl.uniform1f(P.u('op'), op); gl.uniform1f(P.u('fill'), kind === 9 ? this.scale : fill); gl.uniform1f(P.u('aa'), Math.max(1, .8 / this.scale)); gl.uniform1i(P.u('kind'), kind); gl.uniform4f(P.u('arc'), ...arc); gl.uniform3f(P.u('col'), ...col); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  // o: {op, heat, rev, revMode, band, tint, small, add}
  glyph(g, m, o = {}) {
    if ((o.op ?? 1) < .004) return; const gl = this.gl, P = this.P.letter; gl.useProgram(P.p); this._setM(P, m); this._tex(P, 'T', g.t, 0);
    gl.uniform2f(P.u('S'), ...g.S); gl.uniform2f(P.u('org'), g.x, g.y); gl.uniform2f(P.u('band'), ...(o.band || [-1e5, 1e5])); gl.uniform4f(P.u('tint'), ...(o.tint || [0, 0, 0, 0]));
    gl.uniform1f(P.u('op'), o.op ?? 1); gl.uniform1f(P.u('heat'), o.heat || 0); gl.uniform1f(P.u('small'), o.small ? 1 : 0); gl.uniform1f(P.u('rev'), o.rev ?? 1); gl.uniform1i(P.u('revMode'), o.revMode || 0); gl.uniform1f(P.u('edgeW'), .10); gl.uniform3f(P.u('sec'), ...(o.sec || [0, 0, 0]));
    if (o.add) gl.blendFunc(gl.ONE, gl.ONE); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); if (o.add) gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
  // Kostka 3D: rysuje ściany zwrócone do kamery, każdą z innym światłem
  cube(m, s, col, op = 1) {
    const h = Math.PI / 2, side = lerp3(this.pal.ice, this.pal.main, .35);
    for (const f of [RY(0), RY(h), RY(-h), RY(2 * h), RX(h), RX(-h)]) { const a = chain(m, f, Tr(0, 0, s)), z = a[10] / Math.hypot(a[2], a[6], a[10]); if (z > .02) this.shape(3, a, [s, s], lerp3(side, col, clamp(z * 1.25 + .1 * a[6] / Math.hypot(a[2], a[6], a[10]))), op); }
  }
  // Litera z grubością 3D: ciemniejsze warstwy za przodem
  solid(g, m, o = {}, depth = 26) {
    const n = this.fine ? 7 : 4, c = lerp3([0, 0, 0], lerp3(this.pal.main, this.pal.deep, .5), .62);
    if ((o.op ?? 1) > .02) for (let i = n; i > 0; i--) this.glyph(g, chain(m, Tr(0, 0, -depth * i / n)), { ...o, tint: [...c, .94], heat: (o.heat || 0) * .3 });
    this.glyph(g, m, o);
  }
  _draw(t, rt) {
    const gl = this.gl, st = this.style, c = this.pal; gl.bindFramebuffer(gl.FRAMEBUFFER, this.scene.f); gl.viewport(0, 0, this.W, this.H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const P = this.P.letter; gl.useProgram(P.p); gl.uniform1f(P.u('t'), rt); gl.uniform1f(P.u('tw'), this.TW); gl.uniform1f(P.u('cap'), this.big.cap); gl.uniform1i(P.u('kind'), st.texture); gl.uniform1f(P.u('glass'), st.glass || 0); gl.uniform1f(P.u('patchy'), st.patchy ?? .5);
    gl.uniform3f(P.u('cW'), ...c.white); gl.uniform3f(P.u('cI'), ...c.ice); gl.uniform3f(P.u('cB'), ...c.main); gl.uniform3f(P.u('cD'), ...c.deep);
    const w = st.wave ? (t - st.wave[0]) / st.wave[1] : -9, wv = st.waves ? st.waves(t) : [-.25 + w * 1.95, -.25 + w * 1.95 - .42]; gl.uniform1f(P.u('wh'), wv[0]); gl.uniform1f(P.u('wt'), wv[1]); gl.uniform1f(P.u('glint'), 1.35 - (t - (st.glint ?? 1.72)) / .36 * 1.7);
    st.draw(this, t, rt);
  }
  get duration() { return this.cfg.dur || 2.5; }
  // czas filmu -> czas stylu (dłuższy ident = dłuższe trzymanie napisu)
  _warp(rt) { const ex = Math.max(0, this.duration - 2.5), A = 1.5, B = 1.98; return rt < A ? rt : rt < B + ex ? A + (rt - A) * (B - A) / (B - A + ex) : rt - ex; }
  // quality: liczba próbek rozmycia ruchu; straight: wynik do eksportu
  render(rt, quality = 4, straight = false) {
    const gl = this.gl, t = this._warp(rt), st = this.style, c = this.pal, cfg = this.cfg; this.fine = quality >= 8;
    const fast = st.fast.some(([a, b]) => t > a && t < b), N = quality < 8 ? quality : fast ? quality : 5, sh = .55 / 60;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.acc.f); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    for (let i = 0; i < N; i++) {
      const r = Math.max(0, rt + ((i + .5) / N - .5) * sh); this._draw(this._warp(r), r);
      gl.blendFunc(gl.ONE, gl.ONE); this._pass(this.P.copy, this.acc, P => { this._tex(P, 'T', this.scene.t, 0); gl.uniform1f(P.u('k'), 1 / N); });
    }
    gl.disable(gl.BLEND); let src = this.acc;
    this.lv.forEach(([a, b]) => { this._pass(this.P.blur, a, P => { this._tex(P, 'T', src.t, 0); gl.uniform2f(P.u('d'), 1 / a.w, 0); }); this._pass(this.P.blur, b, P => { this._tex(P, 'T', a.t, 0); gl.uniform2f(P.u('d'), 0, 1 / a.h); }); src = b; });
    const li = Object.assign({ x: 0, y: 0, flash: 0, streak: 0, rays: 1, glow: 1 }, st.light(t, this)), ar = 1080 / this.DH * this.DH / 1080;
    const LR = [.5 + li.x * Math.min(1, this.TW / this.DW * 1.7), .488 + li.y * ar], L = [.5 + (li.fx || 0) / this.DW, .496 + (li.fy || 0) / this.DH];
    let s = this.lv[0][1], q = 0; for (const stp of [.055, .020, .0075]) { const d = this.ry[q]; this._pass(this.P.ray, d, P => { this._tex(P, 'T', s.t, 0); gl.uniform2f(P.u('L'), ...LR); gl.uniform1f(P.u('st'), stp); gl.uniform1f(P.u('dec'), .965); }); s = d; q ^= 1; }
    const end = 1 - ss(2.41, 2.47, t), r1 = lerp3(c.main, [1,1,1], .10).map(v => v * 1.35), r2 = lerp3(c.ice, c.main, .20).map(v => v * 1.12);
    const fin = (dst, str) => this._pass(this.P.fin, dst, P => {
      this._tex(P, 'A', this.acc.t, 0); this.lv.forEach((l, i) => this._tex(P, 'B' + (i + 1), l[1].t, i + 1)); this._tex(P, 'R', s.t, 5);
      gl.uniform2f(P.u('L'), ...L); gl.uniform2f(P.u('LR'), ...LR); gl.uniform2f(P.u('D'), this.DW, this.DH); gl.uniform1f(P.u('t'), rt); gl.uniform1f(P.u('straight'), str ? 1 : 0);
      gl.uniform1f(P.u('soft'), li.soft ?? st.soft ?? .45); gl.uniform1f(P.u('fl'), li.flash * end); gl.uniform1f(P.u('str'), li.streak * end); gl.uniform1f(P.u('rk'), 1.12 * li.rays * (cfg.rays ?? 1) * end); gl.uniform1f(P.u('bk'), .58 * li.glow * (cfg.glow ?? 1) * end);
      gl.uniform3f(P.u('r1'), ...r1); gl.uniform3f(P.u('r2'), ...r2); gl.uniform3f(P.u('fc'), ...lerp3(c.main, c.ice, .35));
    });
    if (straight) fin(this.out, true); else fin(null, false);
  }
  // 16-bit RGBA, obraz do góry nogami (ffmpeg go odwraca)
  readFrame() {
    const gl = this.gl, n = this.W * this.H * 4; if (!this._f || this._f.length !== n) this._f = new Float32Array(n);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.out.f); gl.readPixels(0, 0, this.W, this.H, gl.RGBA, gl.FLOAT, this._f);
    const u = new Uint16Array(n), f = this._f; for (let i = 0; i < n; i++) u[i] = Math.min(1, Math.max(0, f[i])) * 65535 + .5; return u;
  }
}
window.IdentEngine = IdentEngine;
window.IDENT_MATH = { clamp, mix, ss, outExpo, inExpo, spring, rnd, Tr, Sc, RX, RY, RZ, chain, lerp3 };
})();
