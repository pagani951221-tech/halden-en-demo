// Halden Hair. One head of hair, seen from behind. On the first screen it is combed by hand: two pictures, slept on and combed, and a map of where the comb has been.
// Then one film that the scroll plays forwards and backwards: cut, layers, waves, curls, colour. It ends beside "Your hair", where the chosen head comes down over the last picture.
// Every picture is rendered in src/blend (make.py). This file is src/film.js; scene.js is a copy of it.
(() => {
  const R = document.documentElement, q = s => document.querySelector(s), { min, max, abs, sin, cos, exp, hypot, log2, sign, round, PI } = Math;
  const cl = (x, a = 0, b = 1) => min(b, max(a, x)), ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, lp = (a, b, t) => a + (b - a) * t;
  const cv = q('#hair'), sec = q('.show'), pin = q('.pin'), img = q('.still img'), caps = [...document.querySelectorAll('.caps>li')], VER = '?v=15';
  // the head somebody chose under "Your hair"; medium, waves, balayage is the last picture of the film
  const pick = { len: 1, bend: 1, col: 'balayage' }, head = k => `${pick.len}${pick.bend}${pick.col}` == '11balayage' ? `img/s6${k == 'm' ? '-m' : ''}.webp` : `your/${k}/${pick.len}${pick.bend}${pick.col || 'none'}.webp`;
  const still = () => { R.classList.add('no3d'); window.HAIR = { set(o) { Object.assign(pick, o); q('.c6').style.setProperty('--im', `url(${head(innerWidth / innerHeight < .95 ? 'm' : 'd')}${VER})`); } }; };
  const gl = !matchMedia('(prefers-reduced-motion:reduce)').matches && cv.getContext('webgl2', { antialias: false, powerPreference: 'high-performance' });
  // a phone may drop the picture while the page is in the background: load once more; the stills only when it happens twice within a minute
  const S = (() => { try { return sessionStorage.glAt, sessionStorage; } catch { return {}; } })(), ago = () => Date.now() - (+S.glAt || 0);
  if (!gl || (+S.glLost > 1 && ago() < 6e5)) return still();
  { const e = gl.getExtension('WEBGL_debug_renderer_info'); if (e && /swiftshader|llvmpipe|basic render/i.test(gl.getParameter(e.UNMASKED_RENDERER_WEBGL))) return still(); }
  const phone = min(screen.width, screen.height) < 700;

  // ── what every picture shows, in points of the page it was made for (1440x900, 390x844): its size, where that page begins in it, points a cm, the middle of the head,
  //    the picture of the comb round the root of its teeth (left, top, width, height), how far the teeth reach, and where the head stands at every stop
  const KIND = {
    d: { w: 1900.8, h: 900, x0: 230.4, pc: 22.5, X: 948, Y: 440, comb: [-230.94, -58.15, 461.88, 136.88], teeth: [0, 2, 36], at: [948, 890, 482, 938, 482, 972, 1000] },
    m: { w: 499.69, h: 844, x0: 54.84, pc: 13.6, X: 196, Y: 566, comb: [-141.12, -35.48, 282.23, 82.27], teeth: [0, 1, 22],
      top: [0, 22, 12, 27, 69, 36, 50], clear: [0, 53, 40, 43, 0, 40, 0] } };   // where the crown begins in the picture, in points, and where it has to stand on the screen at least, in px: or logo and "Book" lie on it
  let kind = '', K, W, H, dpr, soft = 1, first, words, go = 1;

  // ── pictures
  const tick = () => new Promise(requestAnimationFrame), T = new Map;
  const tex = m => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, m ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return x; };
  const load = n => { let e = T.get(n); if (!e) { e = { p: get(n).then(v => Object.assign(e, v, { at: performance.now() }), () => { T.delete(n); console.warn('picture missing', n); }) }; T.set(n, e); } return e; };
  const get = async n => {
    const r = await fetch(n + VER); if (!r.ok) throw Error(n);
    const o = { premultiplyAlpha: 'premultiply', colorSpaceConversion: 'none' }, b = await createImageBitmap(await r.blob(), o), w = b.width, h = b.height; await tick(); const x = tex(1); gl.texStorage2D(gl.TEXTURE_2D, 1 + (log2(max(w, h)) | 0), gl.RGBA8, w, h);
    // in slices, one per frame, so that nothing stutters
    const N = max(1, Math.ceil(w * h / 1.6e6)), s = Math.ceil(h / N); for (let i = 0; i < N; i++) { if (i) await tick(); const y = i * s, k = min(s, h - y), c = N > 1 ? await createImageBitmap(b, 0, y, w, k, o) : b; gl.bindTexture(gl.TEXTURE_2D, x); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, gl.RGBA, gl.UNSIGNED_BYTE, c); if (c != b) c.close(); }
    const edge = /img\/[ab]-/.test(n) && rim(b); await tick(); gl.bindTexture(gl.TEXTURE_2D, x); gl.generateMipmap(gl.TEXTURE_2D); b.close(); go = 1; return { x, w, h, edge };
  };

  const even = (v, r) => v.map((_, i) => { let s = 0, n = 0; for (let k = -r; k <= r; k++) if (v[i + k] !== undefined) { s += v[i + k] * (r + 1 - abs(k)); n += r + 1 - abs(k); } return s / n; });
  // how far the hair reaches left and right in every row of the comb's map (hair is warmer than anything behind it), in cm
  const rim = b => {
    const w = round(b.width / 6), h = round(b.height / 6), c = Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d', { willReadFrequently: true }), L = [], M = []; c.imageSmoothingQuality = 'high'; c.drawImage(b, 0, 0, w, h); const d = c.getImageData(0, 0, w, h).data, u = w / K.w;
    for (let j = 0; j < GH; j++) { const y = min(h - 1, max(0, round((K.Y - (Z(j) + 9) * K.pc) * u))), hair = i => { const k = (y * w + i) * 4; return d[k] - d[k + 2] > 20; }, cm = i => ((i + .5) / u - K.x0 - K.X) / K.pc; let a = 0, z = w - 1; while (a < w && !(hair(a) && hair(a + 1))) a++; while (z > 0 && !(hair(z) && hair(z - 1))) z--; L.push(a < z ? max(-17, cm(a)) : -2); M.push(a < z ? min(17, cm(z)) : 2); }
    return [even(L, 3), even(M, 3)]; };

  // ── the one shader
  const FS = `#version 300 es
precision highp float;precision highp sampler2D;
uniform sampler2D f;uniform float w;   // how far the parts of the picture move from a to b
uniform sampler2D a,b,s,n,c,h,e;   // two pictures; a sharp one and the one that follows it; the comb; where it has been; how wide the hair is in every row, slept on and combed, and beside it how far either side is combed
uniform vec4 V;                  // px a point, the corner of the window in px, height of the canvas
uniform vec4 S;                  // the window in points; level of detail, as seen and blurred
uniform vec4 P;                  // the first screen: 1; way from a to b; how much of the sharp one; how far the next one has come down over it
uniform vec4 G;                  // the map of the comb: corner and size in points
uniform vec4 C;                  // the comb: place, turning, how much of it is there
uniform vec4 Q;                  // its picture round that place
uniform vec4 E;                  // its teeth: slope of the line, where they begin and end; how far it is lifted
uniform vec3 A;                  // points a cm, air, time
uniform vec4 Y;                  // the ground under the words: px from below where it begins and where it is closed, how much of it, how much lighter than the page. Drawn here because a second layer over the canvas was painted anew for every picture
uniform float D,B;               // level of detail of the comb; how far the picture fades at its sides, in points
out vec4 o;
float lu(vec3 c){return dot(c,vec3(.3333));}
float ha(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float no(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(ha(i),ha(i+vec2(1,0)),f.x),mix(ha(i+vec2(0,1)),ha(i+1.),f.x),f.y);}
vec4 comb(vec2 p,vec2 d,float l){vec2 k=p-C.xy-d;float x=cos(C.z),y=sin(C.z);k=vec2(k.x*x+k.y*y,k.y*x-k.x*y)/(1.+.05*E.w);vec2 e=(k-Q.xy)/Q.zw;return textureLod(c,clamp(e,0.,1.),l)*C.w;}
vec3 combed(vec2 p){
  vec4 t=texture(h,clamp((p-G.xy)/G.zw,0.,1.));vec2 z=(p-G.xy)/A.x,d=t.rg*1.8*A.x;
  // a little air in the lengths; only where there is hair
  vec3 y=textureLod(b,p/S.xy,4.5).rgb;float hr=smoothstep(.0,.10,y.r-y.b);d+=hr*A.y*A.x*smoothstep(16.,58.,z.y)*vec2(sin(A.z*1.1+z.y*.12+z.x*.22)+.5*sin(A.z*1.9+z.x*.55),.2*sin(A.z*1.5+z.x*.4));
  // slept on it is wider than combed: both pictures are drawn to the outline that is due here, so that no outline shows twice
  float r0=clamp((p.y-G.y)/G.w,0.,1.);vec4 W=texture(e,vec2(.25,r0)),V0=texture(e,vec2(.75,r0));float x=z.x-17.,l=mix(W.x,W.z,V0.x),q0=mix(W.y,W.w,V0.y),k0=(x-l)/(q0-l),f0=1.-smoothstep(0.,6.,max(l-x,x-q0));
  vec2 j=k0<0.?vec2(W.x-l,W.z-l)*f0:k0>1.?vec2(W.y-q0,W.w-q0)*f0:vec2(mix(W.x,W.y,k0),mix(W.z,W.w,k0))-x;j*=A.x*step(0.,z.y)*step(z.y,62.);
  vec2 u=clamp((p-d+vec2(j.x,0))/S.xy,.0006,.9994),u1=clamp((p-d+vec2(j.y,0))/S.xy,.0006,.9994);vec3 X=textureLod(a,u,S.z).rgb,Y=textureLod(b,u1,S.z).rgb;
  // a strand gives way when the comb has passed and its turn has come: whose turn it is, the light and dark of the strands say
  float r=clamp(.5+2.6*((lu(Y)-lu(textureLod(b,u1,S.w).rgb))-(lu(X)-lu(textureLod(a,u,S.w).rgb))),0.,1.),w=smoothstep(-.17,.17,t.b*1.36-.18-(1.-r));vec3 g=mix(X,Y,w);
  if(C.w>0.){
    float f=1.+5.*E.w;
    g*=1.-max(hr,.4*smoothstep(26.,34.,z.y))*(.42*comb(p,vec2(.16,.34)*A.x*f,D+1.6+E.w*1.6).a+.30*comb(p,vec2(.30,.75)*A.x*f,D+3.+E.w).a)*(1.-.45*E.w);
    vec2 k=p-C.xy;k=vec2(k.x*cos(C.z)+k.y*sin(C.z),k.y*cos(C.z)-k.x*sin(C.z));float v=(k.y-E.x*k.x/60.-E.y)/(E.z-E.y);
    // strands run over the teeth, more of them towards the tips, and a few single ones over the back
    float y1=clamp(v,0.,1.2),n1=no(vec2(k.x*24./A.x+.35*y1,k.y*.6/A.x+3.))*.65+no(vec2(k.x*57./A.x+.6*y1,k.y*.9/A.x+9.))*.35,over=smoothstep(.70-.52*y1,.78-.50*y1,n1)*smoothstep(.02,.2,v)*(1.-E.w);
    vec4 m=comb(p,vec2(0),D)*(1.-.94*over*hr);g=g*(1.-m.a)+m.rgb;
    k/=A.x;float hs=0.;for(int i=0;i<6;i++){float z0=float(i);hs=max(hs,smoothstep(.04,.012,abs(k.x-(-6.3+2.45*z0+.9*sin(z0*4.7))-.16*sin(k.y*1.4+z0*2.)))*(.45+.4*fract(z0*.37)));}g=mix(g,vec3(.70,.53,.37),hs*smoothstep(-1.75,-1.2,k.y)*smoothstep(1.3,.2,k.y)*hr*(1.-E.w));}
  return g;}
// two neighbours of the film: f says how far every part of a moves until b (w: how much a full byte is, 0 = not known). Both are pushed towards each other before one is laid over the other, or a slow scroll shows everything twice
vec2 way(vec2 u){vec4 q=texture(f,u);return((q.rb*256.+q.ga)*(2./257.)-1.)*w;}
vec2 edge(vec2 p){return 1.-smoothstep(.42,.5,abs(p-.5));}
vec3 film(vec2 u,float t){float j=smoothstep(.14,.86,t),i=1.-j;vec2 p=u,q=u;if(w>0.){vec2 m=way(u);m=way(u+m*(.5-t));p=u-m*t;q=u+m*(1.-t);vec2 e=edge(p),g=edge(q);float x=e.x*e.y*i,y=g.x*g.y*j;if(x+y>1e-4){i=x;j=y;}}return(texture(a,p).rgb*i+texture(b,q).rgb*j)/(i+j);}
void main(){
  vec2 p=vec2(gl_FragCoord.x-V.y,V.w-gl_FragCoord.y-V.z)/V.x,u=clamp(p/S.xy,.0006,.9994);vec3 g;
  if(P.x>.5)g=combed(p);else g=film(u,P.y);
  if(P.z>0.){vec3 x=textureLod(s,u,S.z).rgb;if(P.w>0.){vec3 y=textureLod(n,u,S.z).rgb;float e=clamp(.5+2.2*(lu(y)-lu(x)),0.,1.),k=p.y/S.y;x=mix(x,y,smoothstep(-.10,.10,P.w*1.32-.12-k-.10*(no(vec2(p.x*.22,2.))-.5)+.05*(e-.5)));}g=mix(g,x,P.z);}
  float m=B>0.?smoothstep(0.,B,min(p.x,S.x-p.x)):1.,q=clamp((Y.x-gl_FragCoord.y)/(Y.x-Y.y),0.,1.)*Y.z,l=m+q-m*q;o=vec4(g*m*(1.-q)+(vec3(222,218,226)/255.+Y.w)*q+(ha(gl_FragCoord.xy)-.5)/127.*l,l);}`;   // a grain of one step, or the pale ground shows stripes
  const pr = gl.createProgram(), U = {}; for (const [k, s] of [[gl.VERTEX_SHADER, '#version 300 es\nvoid main(){gl_Position=vec4(vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.,0,1);}'], [gl.FRAGMENT_SHADER, FS]]) { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(pr, o); } gl.linkProgram(pr);
  const para = gl.getExtension('KHR_parallel_shader_compile'), built = (async () => { while (para && !gl.isContextLost() && !gl.getProgramParameter(pr, para.COMPLETION_STATUS_KHR)) await tick(); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw Error([...gl.getAttachedShaders(pr)].map(s => gl.getShaderInfoLog(s)).join() + gl.getProgramInfoLog(pr)); for (let i = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS); i--;) { const n = gl.getActiveUniform(pr, i).name; U[n] = gl.getUniformLocation(pr, n); } })();

  // ── where the comb has been: combed (stays), pushed (springs back). 34 x 62 cm round the middle of the head, a cell is .34 cm
  const GW = 100, GH = 182, CW = 34 / GW, CH = 62 / GH, mk = new Float32Array(GW * GH), px = new Float32Array(GW * GH), pz = new Float32Array(GW * GH), hb = new Float32Array(GW * GH * 4), th = tex(0), HOME = [4.55, -12]; let live = 2, fill = 0, loose = 0, done = 0;
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, GW, GH, 0, gl.RGBA, gl.FLOAT, hb);
  const X = i => -17 + (i + .5) * CW, Z = j => 12 - (j + .5) * CH, wob = z => .35 * sin(z * 1.7) + .22 * sin(z * 4.1 + 1);
  // as the picture shows it before the page is alive: the left side is done, the comb stands in the right one, on a phone as high as the ears, or on a short screen all that is not combed would lie below the edge
  const place = () => { HOME[1] = kind == 'm' ? -.5 : -12; if (comb.used) return; for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) mk[j * GW + i] = max(ss(-4.4, -5.8, X(i) - (kind == 'm') + wob(Z(j))), ss(HOME[1] - 5.8, HOME[1] - .4, Z(j) + .2 * sin(X(i) * 2.3))); comb.z = comb.Z = HOME[1]; live = 2; };
  // the row of teeth goes from (x0,z0) to (x1,z1): whatever lies in between has been combed
  const stroke = (x0, z0, x1, z1, paint) => {
    const dx = x1 - x0, dz = z1 - z0, l = hypot(dx, dz) || 1, am = cl(l * 1.6) * .75, zt = max(z0, z1), hi = zt > 2 ? 12 : zt + .4, lo = min(z0, z1) - 5.8;
    for (let j = 0, J = min(GH - 1, (12 - lo) / CH | 0); j <= J; j++) for (let i = 0; i < GW; i++) {
      const x = X(i), z = Z(j), n = j * GW + i, u = cl(dz ? (z + .8 - z0) / dz : 1), w = (1 - ss(6.9, 9.1, abs(x + .3 - lp(x0, x1, u)) + wob(z))) * ss(lo, lo + 5.4, z); if (w <= 0) continue;
      if (paint && z <= hi) mk[n] = max(mk[n], w); const p = w * .5 * exp(-max(0, z - zt) / 5); px[n] += (dx / l * am - px[n]) * p; pz[n] += (dz / l * am * .8 - pz[n]) * p; }
    live = 2; };
  const settle = dt => { if (!live && !fill && !loose) return; const k = exp(-dt / .38); let m = 0, s = 0, c = 0;
    if (fill) fill = min(1.4, fill + dt / .34); if (loose) loose = min(1.5, loose + dt / .75);
    for (let j = 0, n = 0; j < GH; j++) { const z = Z(j); for (let i = 0; i < GW; i++, n++) { px[n] *= k; pz[n] *= k; if (fill) mk[n] = max(mk[n], ss(-.12, .12, fill * 1.2 - (12 - z) / 62)); if (loose) { const v = ss(-.12, .12, loose * 1.2 - (z + 50) / 62 + .06 * sin(X(i) * .9)); mk[n] *= 1 - v; px[n] += .35 * dt * 60 * .05 * sin(z * .5 + loose * 9) * (1 - v); } m = max(m, abs(px[n]), abs(pz[n])); if (abs(X(i)) < 10 && z < 7 && z > -34) { s++; c += mk[n]; } hb[n * 4] = cl(px[n], -1, 1); hb[n * 4 + 1] = -cl(pz[n], -1, 1); hb[n * 4 + 2] = mk[n]; } }
    done = c / s; if (fill >= 1.4) { fill = 0; mk.fill(1); done = 1; live = 2; } if (loose >= 1.5) { loose = 0; mk.fill(0); done = 0; live = 2; } if (m < .01 && !fill && !loose) live--; gl.bindTexture(gl.TEXTURE_2D, th); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, GW, GH, gl.RGBA, gl.FLOAT, hb); rims = ''; go = 1; };

  // ── the page: every picture stands so that its height fills the screen (where the screen is wider, the picture fades into the page at its sides); only the first one on a short phone stays as wide as on a long one, or the words would lie on the head
  const size = () => {
    W = pin.clientWidth; H = pin.clientHeight; const k = W / H < .95 ? 'm' : 'd'; if (k != kind) { kind = k; K = KIND[k]; place(); enter(); }
    dpr = min(devicePixelRatio, phone ? 2.75 : 2, Math.sqrt((phone ? 2.9e6 : 5.6e6) / (W * H))) * soft; const w = round(W * dpr), h = round(H * dpr); if (cv.width != w || cv.height != h) { cv.width = w; cv.height = h; }
    const b = img.getBoundingClientRect(), a = pin.getBoundingClientRect(); first = [b.width / K.w, b.left - a.left, b.top - a.top]; words = caps.map(e => e.offsetTop); cap_ = -2; go = 1; };       // the first stop is where the style sheet puts the loading picture, so the hand-over cannot be seen
  const view = f => {
    // on a narrow window the head stands nearer to the middle; and where the style sheet has moved the loading picture out of the way of the menu, every stop with the head on the right follows
    if (kind == 'd') { const s = H / K.h, n = max(0, 1 - W / H / 1.6), i = min(5, f | 0), o = i => (K.w / 2 + n * (K.at[i] - 720)) * s, o0 = W / 2 - first[1], off = i => i ? o(i) + (i % 2 ? max(0, o0 - o(0)) : 0) : o0; return [s, W / 2 - lp(off(i), off(i + 1), ss(0, .9, f - i)), 0]; }
    // on a short phone the picture would end a few px before the edge of the screen: a little larger, and it reaches
    const q = W * K.h / H / K.w, s1 = H / K.h * (q > 1 && q < 1.09 ? q * 1.004 : 1), k = ss(0, .7, f), i = min(5, f | 0), down = i => max(0, K.clear[i] - K.top[i] * s1); return [lp(first[0], s1, k), lp(first[1], W / 2 - K.w / 2 * s1, k), i ? lp(down(i), down(i + 1), ss(0, .9, f - i)) : lp(first[2], down(1), k)]; };
  // on a phone the words stand below the hair, and from their upper edge on the ground is clear; the chooser may begin on the cape
  const ground = f => { const i = max(1, min(5, f | 0)), g = i => words[i] + (i < 6 ? 2 : 60); return lp(g(i), g(i + 1), ss(0, .9, f - i)); };

  // ── the film: H.264 pictures one behind the other, decoded where the scroll stands (from craig-wills-upholstery/src/film5.js)
  // how far the parts of the pictures move (film/<d|m>-flow.bin, _shared/3d/flow.py): for every pair a plane and what is left over it on a coarse grid -> one small picture, two bytes for x and two for y
  const ways = tex(0); let push = 0;
  const flow = async url => {
    const r = await fetch(url, { priority: 'low' }); if (!r.ok) throw r.status; const b = await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), [X, Y, N] = new Uint16Array(b, 0, 3), P = new Float32Array(b, 8, N * 7), D = new Int8Array(b, 8 + N * 28), v = new Float32Array(X * Y * 2), o = new Uint8Array(X * Y * 4); let at = -1, was = 0;
    return n => {
      if (n == at) return was; at = n; const p = P.subarray(n * 7, n * 7 + 7); if (!p[0]) return was = 0; let m = 1e-6, j = n * 2 * X * Y;
      for (let k = 0; k < 2; k++) for (let y = 0, c = 0; y < Y; y++) for (let x = 0, s = c; x < X; x++) { s = (s + D[j++]) << 24 >> 24; if (!x) c = s; m = max(m, abs(v[(y * X + x) * 2 + k] = s / 127 * p[0] + p[1 + 3 * k] + p[2 + 3 * k] * ((x + .5) / X - .5) + p[3 + 3 * k] * ((y + .5) / Y - .5))); }
      for (let i = 0; i < v.length; i++) { const q = round((v[i] / m + 1) * 32767.5); o[i * 2] = q >> 8; o[i * 2 + 1] = q & 255; }
      gl.bindTexture(gl.TEXTURE_2D, ways); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, X, Y, 0, gl.RGBA, gl.UNSIGNED_BYTE, o); return was = m; }; };
  const LAST = 224, idx = f => f < 5 ? f * 40 : 200 + (f - 5) * 24, fOf = n => n < 200 ? n / 40 : 5 + (n - 200) / 24, file = {}, pool = [], cache = new Map, back = new Set; let F = null, dec = null, last = -9, fp = 0, dir = 1, shown = [-1, -1], dead = 0, held = 0;
  const keep = (n, v) => { let x; if (cache.size < F.pool) x = pool.pop() || tex(0); else { let w = -1, far = -1; for (const k of cache.keys()) { if (k == shown[0] || k == shown[1]) continue; const d = abs(k - fp) + ((k - fp) * dir < 0 ? 2 : 0); if (d > far) { far = d; w = k; } } if (far <= abs(n - fp)) return; x = cache.get(w); cache.delete(w); } gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, v); cache.set(n, x); go = 1; };
  const open = () => { dec = new VideoDecoder({ output(v) { const n = round(v.timestamp / 1e3); back.delete(n); if (!cache.has(n)) keep(n, v); v.close(); }, error(e) { console.warn('film', e); dec = null; if (++dead < 4 && F) open(); } }); dec.configure({ codec: F.codec, codedWidth: F.w, codedHeight: F.h, optimizeForLatency: true }); last = -9; back.clear(); };
  const need = w => { if (!dec || w < 0 || w > LAST || cache.has(w) || back.has(w) || F.at[w + 1] > F.got) return; const k = w - w % F.g; for (let s = last >= k && last < w ? last + 1 : k; s <= w; s++) { dec.decode(new EncodedVideoChunk({ type: s % F.g ? 'delta' : 'key', timestamp: s * 1e3, data: F.buf.subarray(F.at[s], F.at[s + 1]) })); back.add(s); last = s; } };
  const film = async k => {
    if (file[k] !== undefined || !self.VideoDecoder) return; file[k] = null;
    try {
      const r = await fetch(`film/${k}.bin` + VER); if (!r.ok) throw r.status; const rd = r.body.getReader(); let b = new Uint8Array(+r.headers.get('content-length') || 9e6), n = 0, h = null;
      for (; ;) { const { done: end, value } = await rd.read(); if (end) break; if (n + value.length > b.length) { const c = new Uint8Array((n + value.length) * 1.5 | 0); c.set(b); b = c; } b.set(value, n); n += value.length;
        if (!h && n > 4) { const m = new Uint32Array(b.buffer, 0, 1)[0]; if (n >= 4 + m) { h = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + m))); let o = 4 + m; h.at = [o]; for (const s of h.size) h.at.push(o += s); h.pool = 2 * h.g + 1; if (!(await VideoDecoder.isConfigSupported({ codec: h.codec, codedWidth: h.w, codedHeight: h.h })).supported) return rd.cancel(); file[k] = h; flow(`film/${k}-flow.bin` + VER).then(f => { h.flow = f; go = 1; }, e => console.warn('flow', e)); } }
        if (h) { h.buf = b; h.got = n; go = 1; } }
    } catch (e) { console.warn('film', e); file[k] = undefined; } };
  const reel = () => { const f = file[kind] || null; if (F == f && (dec || !f)) return; try { dec?.close(); } catch { } dec = null; for (const x of cache.values()) pool.push(x); cache.clear(); shown = [-1, -1]; F = f; if (F) open(); };

  // ── sharp pictures: the stops, and the head somebody chose
  const name = i => i < 6 ? `img/s${i}${kind == 'm' ? '-m' : ''}.webp` : head(kind);
  let sharp = '', next = '', wipe = 0, ks = 0;
  const thrift = () => { const L = [...T].filter(([n, e]) => /your\/|img\/s/.test(n) && e.x && n != sharp && n != next).sort((a, b) => a[1].at - b[1].at); while (L.length > (phone ? 2 : 7)) { const [n, e] = L.shift(); gl.deleteTexture(e.x); T.delete(n); } };

  // ── scroll: every stop has a stretch where nothing moves
  const goal = () => { const r = cl(-sec.getBoundingClientRect().top / (sec.offsetHeight - H)) * 6.4, i = min(5, r | 0); return min(6, i + cl((r - i - (i ? .15 : 0)) / (i ? .7 : .85))); };
  const IN = [0, .40, .30, .40, .40, .40, .30], OUT = [.25, .30, .30, .30, .25, .35, 1]; let at = null, cap_ = -2, t = 0, seen = true, last_ = 0, slow = 0, rest = 0, off = 0, from = 0, held_ = null;
  const comb = { x: HOME[0], z: HOME[1], X: HOME[0], Z: HOME[1], a: 0, on: 1, up: 0, down: 0, idle: 9, own: 1, path: null, hint: 1.6, used: 0, air: 0 };
  // down through the hair, up in the air, down again: right, left, middle. Each part: where to, how long, in the hair or lifted
  const run = P => { comb.path = P.map(p => [...p]); comb.t = 0; comb.f = [comb.X, comb.Z, comb.up]; comb.own = 1; };
  const all = () => { comb.used = 1; const P = [[5.2, 6, .45, 1], [5.4, -46, 1.35, 0], [-5.6, 6, .55, 1], [-5.2, -46, 1.35, 0], [0, 6, .5, 1], [0, -46, 1.25, 0], [...HOME, .8, 1]]; if (done > .9) { loose = .01; P.unshift([5.2, 6, .8, 1]); } run(P); };

  // ── one picture
  const eb = tex(0), eo = new Float32Array(GH * 8); let rims = '';
  // the sides are read 1.5 cm inside the combed hair and evened out over 3 cm up and down: row by row the outline would be a saw wherever the edge of what is combed runs along it
  const outline = (a, b) => { const c = (j, x) => mk[j * GW + cl(round((x + 17) / CW - .5), 0, GW - 1)], l = even(b[0].map((x, j) => c(j, x + 1.5)), 9), r = even(b[1].map((x, j) => c(j, x - 1.5)), 9); for (let j = 0; j < GH; j++) eo.set([a[0][j], a[1][j], b[0][j], b[1][j], l[j], r[j]], j * 8); gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, eb); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, 2, GH, 0, gl.RGBA, gl.FLOAT, eo); };
  const NO = tex(0); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([222, 218, 226, 255]));
  const bind = (n, i, x) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x || NO); gl.uniform1i(U[n], i); };
  const draw = (m, A, B, k, [s, x, y] = view(fOf(fp)), h = cv.height, d = dpr) => {
    const p = s * d, g = T.get(sharp), n = T.get(next), c = T.get(`img/comb-${kind}.webp`), a = T.get(m ? `img/a-${kind}.webp` : g?.x ? sharp : ''), lod = a?.w ? log2(a.w / K.w / p) : 0; gl.viewport(0, 0, cv.width, cv.height); gl.useProgram(pr); bind('a', 0, A); bind('b', 1, B); bind('s', 2, g?.x); bind('n', 3, n?.x); bind('c', 4, c?.x); bind('h', 5, th); if (m && rims != kind) { rims = kind; outline(a.edge, T.get(`img/b-${kind}.webp`).edge); } bind('e', 6, eb); gl.activeTexture(gl.TEXTURE0);
    gl.uniform4f(U.V, p, x * d, y * d, h); gl.uniform1f(U.B, min(70, 6 * max(0, x, cv.width / d - x - K.w * s)) / s); gl.uniform4f(U.S, K.w, K.h, max(0, lod - .25), a?.w ? log2(a.w / K.w * 3.2) : 3); bind('f', 7, ways); gl.activeTexture(gl.TEXTURE0); gl.uniform1f(U.w, m ? 0 : push); gl.uniform4f(U.P, m ? 1 : 0, k, g?.x ? ks : 0, n?.x ? wipe : 0);
    const f = fOf(fp), M = kind == 'm', q = M ? ground(f) : H; gl.uniform4f(U.Y, h - (q - (M ? .09 : .2) * H) * d, h - q * d, m ? 0 : M ? ss(.52, .72, f) : ss(5.5, 5.95, f), M ? 6 / 255 : 0);
    if (m) { const u = K.pc; gl.uniform4f(U.G, K.x0 + K.X - 17 * u, K.Y - 21 * u, 34 * u, 62 * u); gl.uniform4f(U.C, K.x0 + K.X + comb.X * u, K.Y - (comb.Z + 9) * u, comb.a, c?.x ? comb.on : 0); gl.uniform4f(U.Q, ...K.comb); gl.uniform4f(U.E, ...K.teeth, comb.up); gl.uniform3f(U.A, u, comb.air, t); gl.uniform1f(U.D, c?.w ? max(0, log2(c.w / K.comb[2] / p) - .2) : 0); }
    gl.drawArrays(gl.TRIANGLES, 0, 3); drawn++; };

  // ── one step
  const hand = dt => {
    const c = comb, x = c.X, z = c.Z, up = c.up; c.idle += dt;
    if (c.path) { const p = c.path[0]; c.t += dt / p[2]; const u = cl(c.t), e = p[3] ? ss(0, 1, u) : u * u * (3 - 2 * u) * .5 + u * .5; c.X = lp(c.f[0], p[0], e) + (p[3] || p[2] < 1 ? 0 : .5 * sin(u * PI)); c.Z = lp(c.f[1], p[1], e); c.up = p[3] ? ss(0, .25, u) * (1 - ss(.75, 1, u)) : 0; if (u >= 1) { c.f = [p[0], p[1], 0]; c.t = 0; c.path.shift(); if (!c.path.length) { c.path = null; c.idle = 0; c.x = c.X; c.z = c.Z; } } }
    else { if (!c.down && c.idle > .9 && !c.own) { c.x = HOME[0]; c.z = HOME[1]; c.up += (ss(.5, 4, hypot(c.X - c.x, c.Z - c.z)) - c.up) * (1 - exp(-dt * 9)); } else c.up *= exp(-dt * 16); const e = 1 - exp(-dt * (c.idle > .9 ? 4 : 26)); c.X += (c.x - c.X) * e; c.Z += (c.z - c.Z) * e;
      // it moves a little by itself until somebody has used it
      c.hint -= dt; if (c.hint < 0 && !c.used && at < .01) { c.hint = 9; run([[HOME[0] + 1.1, HOME[1], .4, 0], [HOME[0] - .9, HOME[1], .55, 0], [HOME[0], HOME[1], .45, 0]]); } }
    const dx = c.X - x, dz = c.Z - z, v = hypot(dx, dz) / dt; c.a += (cl(-dx / dt * .006, -.22, .22) - c.a) * (1 - exp(-dt * 8)); if (v > .5 || abs(c.up - up) > 1e-3) go = 1; if (c.up < .3 && c.on > .5 && v > .3) stroke(x, z, c.X, c.Z, c.used); };
  const frame = now => {
    requestAnimationFrame(frame); if (!seen) { last_ = 0; return; } const real = last_ ? (now - last_) / 1000 : .016; last_ = now; const dt = min(.05, real); t += dt; if (cv.width != round(W * dpr)) size();
    const g = held_ ?? goal(), to = idx(g); reel(); if (at == null) { at = g; fp = to; } const was = at; at = g;
    // the first screen: the comb. When the page moves on, the hair is combed through at once and the comb goes
    const hero = to < .5 && fp < .5; if (hero) { if (comb.on < 1) { if (!comb.on) Object.assign(comb, { X: HOME[0] + 26, Z: HOME[1] - 6, x: HOME[0], z: HOME[1], up: 1, path: null, own: 0, idle: 1 }); comb.on = min(1, comb.on + dt / .25); go = 1; } } else if (comb.on > 0) { comb.path = null; loose = 0; if (done < .999 && !fill) fill = .01; comb.x = HOME[0] + 30; comb.z = HOME[1] - 8; comb.idle = 0; comb.on = max(0, comb.on - dt / .3); go = 1; }
    if (fp < .5) { hand(dt); settle(dt); comb.air += ((hero && comb.idle < 25 ? .13 : 0) - comb.air) * (1 - exp(-dt * 1.5)); if (comb.air > .004) go = 1; }
    // the film never runs away from its decoder: it waits until the picture it stands on has come, half a second at most; and it begins when the hair is combed
    const wait0 = fp < .5 && to > .5 && (comb.on > .35 || done < .97), gap = wait0 ? 0 : to - fp, mv = dt * (150 + 4 * abs(gap)); if (abs(gap) > 1e-3) dir = sign(gap); const have = !!(dec && F && cache.size && F.at[min(LAST, Math.ceil(fp)) + 1] <= F.got), wait = have && abs(shown[0] - fp) > 8; held = wait ? held + dt : 0;
    const old = fp; if (!wait || held > .5) fp = abs(gap) <= mv ? fp + gap : fp + dir * mv; if (abs(to - old) > .004) { rest = 0; from = off *= exp(-dt * 10); go = 1; } else { fp = to; if (rest < 1) go = 1; rest = min(1, rest + dt / .5); off = lp(from, round(fp) - fp, ss(0, 1, rest)); }   // when the scroll rests the film glides on to the nearest whole picture, and back to its place when it goes on
    // words: on only while scroll and picture are both there
    const f = fOf(fp), i = round(g), IO = kind == 'm' ? [i ? .30 : 0, i ? .30 : .02] : [IN[i], OUT[i]], inn = v => v >= i - IO[0] && v <= i + IO[1], w = inn(g) && inn(f) ? i : -1; if (w != cap_) { cap_ = w; caps.forEach((e, j) => e.classList.toggle('on', j == w)); }
    // which pictures: the film, and over it the sharp one of the stop the scroll rests on. Without the film the sharp ones are all there is, one comes down over the other
    let A = 0, B = 0, k = 0; const first_ = fp < .5 && T.get(`img/a-${kind}.webp`)?.x && T.get(`img/b-${kind}.webp`)?.x;
    if (F) { const far = abs(to - fp) > 24, z = max(0, fp + off), a = min(LAST, far ? F.g * round(fp / F.g) : z + 1e-4 | 0), b = far ? a : min(LAST, a + 1), fr = far ? 0 : z - a; push = 0; need(a); need(b); if (dec && dec.decodeQueueSize < 6) { if (far) for (const j of [1, 2, 3]) need(F.g * round((fp + dir * mv * j) / F.g)); else if (dir > 0) for (let j = 1; j < 5; j++) need(min(LAST, b + j)); else { const k0 = a - a % F.g; if (a - k0 < F.g - 1) need(k0 - 1); } }
      const u = cache.get(a), v = cache.get(b); if (u && (v || fr < .02)) { A = u; B = v || u; shown = [a, v ? b : a]; k = v ? fr : 0; if (v && b > a && F.flow) push = F.flow(a); } else if (u || v) { A = B = u || v; shown = [u ? a : b, u ? a : b]; } else { let n = -1; for (const c of cache.keys()) if (n < 0 || abs(c - fp) < abs(n - fp)) n = c; if (n >= 0) { A = B = cache.get(n); shown = [n, n]; } } }
    const run_ = !!A && (abs(shown[0] - fp) < 14 || have && held < .5), st = max(1, round(f)), here = i > 0 && abs(f - st) < .012, want = fp < .5 && !A ? '' : name(st), e = want && (here || !run_ || st == 6 && f > 5.7) && load(want);
    if (run_ && !here) { if (wipe > 0 && next && T.get(next)?.x) { sharp = next; next = ''; wipe = 0; } if (ks > 0) { ks = max(0, ks - dt / .10); go = 1; } }
    else if (e?.x && fp > .5) { if (!sharp || ks <= 0 || !T.get(sharp)?.x) { const d = `img/s6${kind == 'm' ? '-m' : ''}.webp`; sharp = want; next = ''; wipe = 0; ks = run_ ? max(ks, .001) : 1; if (st == 6 && want != d && T.get(d)?.x) { sharp = d; next = want; wipe = .001; } } else if (want != sharp && want != next) { if (next && wipe > .5) sharp = next; next = want; wipe = .001; } if (ks < 1) { ks = min(1, ks + dt / .24); go = 1; } if (next) { wipe = min(1, wipe + dt / (run_ ? .75 : .45)); go = 1; if (wipe >= 1) { sharp = next; next = ''; wipe = 0; thrift(); } } }
    if (st > 0 && rest >= 1 && at > .5) { load(name(min(6, st + 1))); thrift(); }
    if (!go) return; go = 0;
    if (first_ && fp < .5 && (hero || done < .999 || comb.on > 0 || !A)) { ks = 0; draw(1, T.get(`img/a-${kind}.webp`).x, T.get(`img/b-${kind}.webp`).x, 0); }
    else if (A || T.get(sharp)?.x) draw(0, A, B, k); else go = 1;
    // a slow device gets fewer pixels
    if (t > 2 && real < .5) { slow = real > .026 ? slow + 1 : max(0, slow - .5); if (slow > 45 && soft > .55) { slow = 0; soft *= .8; size(); } }
  };

  // ── hands: a mouse combs when it passes over the hair; a finger combs sideways, up and down it scrolls
  const at_ = e => { const r = cv.getBoundingClientRect(), [s, x, y] = view(0); return [((e.clientX - r.left - x) / s - K.x0 - K.X) / K.pc, -9 - ((e.clientY - r.top - y) / s - K.Y) / K.pc]; };
  const over = p => abs(p[0]) < 15 && p[1] < 10 && p[1] > -52;
  const move = e => { if (at == null || at > .01 || !K || (e.pointerType != 'mouse' && !comb.down)) return; const p = at_(e); if (!comb.down && !over(p)) return; if (e.pointerType != 'mouse') p[1] += 2.6; if (comb.path && !comb.down && !comb.used) comb.path = null; if (comb.path && !comb.down) return; comb.path = null; comb.own = 0; comb.used = 1; comb.idle = 0; comb.x = cl(p[0], -9, 9); comb.z = cl(p[1] + .4, -46, 6.5); };
  cv.addEventListener('pointerdown', e => { if (at == null || at > .01) return; if (!over(at_(e))) return; comb.down = 1; move(e); });
  cv.addEventListener('pointermove', move); for (const k of ['pointerup', 'pointercancel', 'pointerleave']) cv.addEventListener(k, () => { comb.down = 0; });
  q('#comb').addEventListener('click', all);
  window.HAIR = { set(o) { Object.assign(pick, o); go = 1; if (at > 5.4) load(name(6)); } };

  // ── start: the two states and the comb; the film when the first screen is alive
  let drawn = 0; const enter = () => { R.classList.remove('live'); drawn = 0; sharp = next = ''; ks = wipe = 0; cap_ = -2; Promise.all([built, img.complete ? 0 : new Promise(r => { img.onload = img.onerror = r; }), ...['a', 'b', 'comb'].map(n => load(`img/${n}-${kind}.webp`).p)]).then(ready, fail); };
  const fail = e => { console.warn(e); seen = false; still(); };
  let on = 0; const ready = async () => { if (!T.get(`img/a-${kind}.webp`)?.x || !T.get(`img/b-${kind}.webp`)?.x) return fail('first pictures'); size(); reel(); settle(0); if (!on) { on = 1; at = null; if (goal() > .02) R.classList.add('cut'); requestAnimationFrame(frame); }
    show(); go = 1; film(kind); };
  const show = () => { if (drawn > 1) { R.classList.add('live'); cv.dataset.ready = 1; } else requestAnimationFrame(show); };
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(size, 60); }); new IntersectionObserver(e => { seen = e[0].isIntersecting; go = 1; }, { rootMargin: '10%' }).observe(sec);
  cv.addEventListener('webglcontextlost', () => { seen = false; setTimeout(function again() { if (document.hidden) return document.addEventListener('visibilitychange', again, { once: true }); S.glLost = (ago() < 6e4 ? +S.glLost || 0 : 0) + 1; S.glAt = Date.now(); location.reload(); }, 300); });
  // for the tests and for the loading picture: the first screen as large as its pictures
  window.HH = { T, comb, mk, cache, hold(f) { held_ = f; go = 1; }, get at() { return at; }, get fp() { return fp; }, get z() { return fp + off; }, get done() { return done; }, get film() { return F; }, get shown() { return shown; }, get sharp() { return [sharp, ks, next, wipe]; }, shot() { const a = T.get(`img/a-${kind}.webp`), b = T.get(`img/b-${kind}.webp`); cv.width = a.w; cv.height = a.h; Object.assign(comb, { X: HOME[0], Z: HOME[1], a: 0, up: 0, on: 1, air: 0 }); draw(1, a.x, b.x, 0, [1, 0, 0], a.h, a.w / K.w); const u = cv.toDataURL('image/png'); size(); return u; } };
  size();
})();
