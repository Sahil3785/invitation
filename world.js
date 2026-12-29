import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.min.js';

const W = 1449, H = 2576;                       // the photos were measured at this size
const FOV = 45, HALF = Math.tan(FOV / 2 * Math.PI / 180), D = 8 / HALF;
const EYE = -2.326, FRAME_Z = -24, WATER = EYE - 4.6, PAL = new THREE.Vector3(3.6, WATER, -135);
const mix = (a, b, t) => a + (b - a) * t;
const clamp = x => Math.min(1, Math.max(0, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

const DOORWAY = [[521,1314],[550,1332],[585,1338],[625,1328],[655,1310],[678,1290],[702,1290],[698,1352],[698,1376],[753,1376],[753,1352],[749,1290],[773,1290],[795,1310],[825,1328],[865,1338],[900,1332],[930,1314],[930,2035],[521,2035]];
const ARCH = [[352,1265],[372,1215],[375,1150],[370,1060],[385,960],[415,925],[425,870],[480,830],[500,780],[555,745],[580,705],[670,690],[690,650],[750,615],[800,622],[838,640],[900,620],[945,628],[1040,645],[1085,690],[1140,690],[1150,720],[1195,760],[1200,860],[1235,890],[1232,960],[1212,1040],[1225,1090],[1258,1140],[1268,1200],[1283,1280],[1300,1330],[1300,2440],[680,2290],[700,2100],[560,2062],[345,2130],[325,2110],[325,1385]];

function maskTexture(points, wrap) {
  const c = document.createElement('canvas');
  c.width = 724; c.height = 1288;
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, 724, 1288);
  g.fillStyle = '#000'; g.beginPath();
  points.forEach(([x, y]) => g.lineTo(x / W * 724, y / H * 1288));
  g.fill();
  const t = new THREE.CanvasTexture(c);
  t.wrapS = wrap;
  return t;
}

/* Sky colours are taken from your own sunset photo */
function skyTexture(img) {
  const c = document.createElement('canvas');
  c.width = 1; c.height = 256;
  const g = c.getContext('2d', { willReadFrequently:true });
  g.drawImage(img, img.width * .41, img.height * 1050 / H, img.width * .028, img.height * 450 / H, 0, 174, 1, 82);
  const p = g.getImageData(0, 176, 1, 1).data;
  const fill = g.createLinearGradient(0, 0, 0, 175);
  fill.addColorStop(0, '#20265c');
  fill.addColorStop(.6, '#5a62ab');
  fill.addColorStop(1, `rgb(${p[0]},${p[1]},${p[2]})`);
  g.fillStyle = fill; g.fillRect(0, 0, 1, 175);
  return new THREE.CanvasTexture(c);
}

/* Bends a flat photo into real depth without changing how it looks from the first view */
function sculpt(eye, depth) {
  const geo = new THREE.PlaneGeometry(45, 16, 80, 96), pos = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), f = .5 - y / 16, t = depth(f, y);
    uv.setXY(i, x / 9 + .5, 1 - f);
    pos.setXYZ(i, eye.x + (x - eye.x) * t, eye.y + (y - eye.y) * t, eye.z * (1 - t));
  }
  return geo;
}

const PASS = `varying vec2 vUv; varying vec3 vW;
void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;

const LAKE = `uniform sampler2D skyT,palT; uniform float night,time; uniform vec3 pal; varying vec3 vW; varying vec2 vUv;
float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
vec3 skyCol(vec3 d){ float e=max(d.y,0.)/max(length(d.xz),.001); return texture2D(skyT,vec2(.5,clamp(e/.5,.004,.996))).rgb; }
vec4 palace(vec2 h){
  float u=abs(h.x-pal.x)/20.5, v=(h.y-pal.y)/18.;
  if(u>1.||v<0.||v>1.) return vec4(0.);
  vec3 c=texture2D(palT,vec2((1058.-458.*u)/1449.,1.-(1582.-402.*v)/2576.)).rgb;
  return vec4(c,(1.-smoothstep(.88,1.,u))*(1.-smoothstep(.8,1.,v)));
}
vec3 grade(vec3 c,float lights){
  vec3 n=c*vec3(.15,.15,.32)+vec3(0.,0.,.015);
  n+=lights*smoothstep(.38,.6,c.r-c.b)*c*1.15;
  return mix(c*.9,n,night);
}`;

const FBM = `float h1(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*45758.5); }
float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ return ns(p)*.55+ns(p*2.1+3.)*.28+ns(p*4.3+7.)*.17; }`;

function flames(positions, size, uniforms, depthTest) {
  const geo = new THREE.BufferGeometry(), n = positions.length;
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions.flat(), 3));
  geo.setAttribute('seed', new THREE.Float32BufferAttribute(Array.from({ length:n }, Math.random), 1));
  geo.setAttribute('order', new THREE.Float32BufferAttribute(Array.from({ length:n }, (_, i) => i), 1));
  const m = new THREE.Points(geo, new THREE.ShaderMaterial({
    transparent:true, depthWrite:false, depthTest, blending:THREE.AdditiveBlending,
    uniforms:{ time:uniforms.time, px:uniforms.px, size:{ value:size }, lit:{ value:999 } },
    vertexShader:`uniform float px,size,lit; attribute float seed,order; varying float vS,vL;
      void main(){ vS=seed; vL=step(order+.5,lit); vec4 mv=modelViewMatrix*vec4(position,1.); gl_PointSize=min(size*px/max(-mv.z,.1),420.); gl_Position=projectionMatrix*mv; }`,
    fragmentShader:`uniform float time; varying float vS,vL;
      void main(){ vec2 p=gl_PointCoord*2.-1.; p.y=-p.y;
        float fl=.85+.15*sin(time*11.+vS*40.)*sin(time*6.3+vS*17.);
        float up=clamp(p.y/.5,0.,1.);
        float x=p.x+sin(time*5.+vS*30.)*.02*up;
        float body=smoothstep(1.,.35,abs(x)/(.085*sqrt(max(up,.001))*(1.-up)*2.+.001))*step(.02,p.y)*step(p.y,.5);
        float glow=exp(-dot(p-vec2(0.,.14),p-vec2(0.,.14))*9.)*.5;
        float streak=step(p.y,0.)*exp(-p.x*p.x*160.)*(1.+p.y)*(.55+.45*sin(p.y*34.+time*4.+vS*20.))*.55;
        float edge=smoothstep(1.,.6,length(p));
        vec3 c=vec3(1.,.55,.16)*glow+vec3(1.,.82,.42)*body+vec3(1.,.55,.2)*streak;
        gl_FragColor=vec4(c*fl*edge*vL,1.); }`
  }));
  m.frustumCulled = false;
  return m;
}

export async function create(canvas) {
  const loader = new THREE.TextureLoader();
  const [gateT, palT] = await Promise.all([loader.loadAsync('gate.jpg'), loader.loadAsync('palace.jpg')]);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias:devicePixelRatio < 2, powerPreference:'high-performance' });
  renderer.setClearColor(0x1c0a10);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  for (const t of [gateT, palT]) {
    t.wrapS = THREE.MirroredRepeatWrapping;
    t.generateMipmaps = false;
    t.minFilter = THREE.LinearFilter;
  }
  const white = new THREE.DataTexture(new Uint8Array([255,255,255,255]), 1, 1);
  white.needsUpdate = true;

  const u = { time:{ value:0 }, night:{ value:0 }, px:{ value:800 }, skyT:{ value:skyTexture(palT.image) }, palT:{ value:palT }, pal:{ value:PAL } };
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, .1, 2500);
  camera.rotation.order = 'YXZ';

  /* Photo layers */
  const photo = (map, mask, key, lamp) => new THREE.ShaderMaterial({
    transparent:true, side:THREE.DoubleSide,
    uniforms:{ map:{ value:map }, mask:{ value:mask }, key:{ value:key }, lamp:{ value:lamp }, shade:{ value:1 }, time:u.time },
    vertexShader:PASS,
    fragmentShader:`uniform sampler2D map,mask; uniform float key,lamp,shade,time; varying vec2 vUv;
      void main(){ vec3 c=texture2D(map,vUv).rgb; float a=texture2D(mask,vUv).r;
        a=max(a,key*smoothstep(.45,.3,c.b)*smoothstep(.495,.505,vUv.y));
        if(a<.02) discard;
        float m=1.-abs(mod(vUv.x,2.)-1.);
        vec2 l=vec2(min(abs(m-.225),abs(m-.778)),(vUv.y-.25)*1.78);
        float fl=sin(time*9.)*sin(time*5.3+1.)*.6+sin(time*2.1)*.4;
        c*=1.+lamp*(.18+.16*fl)*exp(-dot(l,l)*22.);
        c*=1.-.5*smoothstep(.6,1.6,abs(vUv.x-.5));
        gl_FragColor=vec4(c*shade,a); }`
  });

  const gate = new THREE.Group();
  const wall = new THREE.Mesh(
    sculpt(new THREE.Vector3(0, 0, D), (f, y) => f > .839 ? 5.42 / -y : f < .135 ? 1 - (.135 - f) / .135 * .14 : 1),
    photo(gateT, maskTexture(DOORWAY, THREE.ClampToEdgeWrapping), 0, 1));
  wall.renderOrder = 8;
  const doorMat = photo(gateT, white, 0, 0);
  const leaf = (x0, hinge, side) => {
    const geo = new THREE.BoxGeometry(1.27, 4.627, .14), uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (x0 + uv.getX(i) * 204.5) / W, 1 - (2035 - 745 * uv.getY(i)) / H);
    const mesh = new THREE.Mesh(geo, doorMat), pivot = new THREE.Group();
    mesh.position.x = side * .635;
    mesh.renderOrder = 7;
    pivot.position.set(hinge, EYE, -.1);
    pivot.add(mesh);
    gate.add(pivot);
    return pivot;
  };
  const left = leaf(521, -1.264, 1), right = leaf(725.5, 1.276, -1);
  const none = new THREE.MeshBasicMaterial({ visible:false });
  const stone = new THREE.ShaderMaterial({ side:THREE.BackSide, vertexShader:PASS,
    fragmentShader:`varying vec3 vW; void main(){ gl_FragColor=vec4(vec3(.24,.12,.05)*(1.15+vW.z*.28),1.); }` });
  const passage = new THREE.Mesh(new THREE.BoxGeometry(3.7, 5.3, 3), [stone, stone, stone, stone, none, none]);
  passage.position.set(0, EYE, -1.6);
  passage.renderOrder = 6;
  gate.add(wall, passage);
  scene.add(gate);

  const frame = new THREE.Mesh(
    sculpt(new THREE.Vector3(0, -1.59, D), f => f > .86 ? 1 - (f - .86) / .14 * .4 : f < .2 ? 1 - (.2 - f) / .2 * .4 : 1),
    photo(palT, maskTexture(ARCH, THREE.MirroredRepeatWrapping), 1, 0));
  frame.position.set(0, EYE + 1.59, FRAME_Z);
  frame.renderOrder = 5;
  scene.add(frame);

  /* Sky, water, palace */
  const lakeMat = (fragment, extra) => new THREE.ShaderMaterial({ uniforms:u, vertexShader:PASS, fragmentShader:LAKE + fragment, ...extra });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1800, 32, 24), lakeMat(`void main(){
    vec3 d=normalize(vW-cameraPosition), c=grade(skyCol(d),0.);
    vec2 g=vec2(atan(d.x,-d.z),asin(d.y))*70., id=floor(g);
    float r=hash(id); vec2 q=fract(g)-.5-(vec2(hash(id+3.),hash(id+9.))-.5)*.6;
    c+=night*step(.9,r)*step(.03,d.y)*smoothstep(.11,.0,length(q))*(.6+.4*sin(time*2.+r*90.));
    gl_FragColor=vec4(c,1.); }`, { side:THREE.BackSide, depthWrite:false }));
  sky.renderOrder = 0;

  const water = new THREE.Mesh(new THREE.PlaneGeometry(1800, 1500).rotateX(-Math.PI / 2), lakeMat(`void main(){
    vec3 V=vW-cameraPosition; float dist=length(V); V/=dist; vec2 q=vW.xz; float t=time;
    vec2 s=vec2(.8,.6)*cos(dot(q,vec2(.8,.6))*1.7+t*1.1)+vec2(-.5,.87)*cos(dot(q,vec2(-.5,.87))*2.9+t*1.5)*.7
      +vec2(.2,.98)*cos(dot(q,vec2(.2,.98))*5.3-t*2.1)*.5+vec2(.95,-.3)*cos(dot(q,vec2(.95,-.3))*8.7+t*2.7)*.35
      +vec2(.1,1.)*cos(q.y*.9+sin(q.x*.35+t*.3)*2.+t*.7)*.9;
    s*=.03/(1.+dist*.022);
    vec3 N=normalize(vec3(-s.x,1.,-s.y)), R=reflect(V,N); R.y=abs(R.y);
    vec3 c=grade(skyCol(R),0.);
    if(R.z<-.001 && vW.z>pal.z){ vec3 h=vW+R*((pal.z-vW.z)/R.z); vec4 p=palace(h.xy); c=mix(c,grade(p.rgb,1.),p.a); }
    float fr=.42+.58*pow(1.-max(dot(-V,N),0.),3.);
    c=mix(mix(vec3(.17,.15,.25),vec3(.02,.02,.06),night),c,fr);
    c=mix(c,grade(skyCol(vec3(0.,0.,-1.)),0.),smoothstep(250.,1100.,dist));
    gl_FragColor=vec4(c,1.); }`));
  water.position.set(0, WATER, -753.5);
  water.renderOrder = 1;

  const palace = new THREE.Mesh(new THREE.PlaneGeometry(41, 18), lakeMat(`void main(){ vec4 p=palace(vW.xy); gl_FragColor=vec4(grade(p.rgb,1.),p.a); }`, { transparent:true }));
  palace.position.set(PAL.x, WATER + 9, PAL.z);
  palace.renderOrder = 2;
  scene.add(sky, water, palace);

  /* Floating diyas */
  const spots = [];
  while (spots.length < 120) {
    const x = (Math.random() - .5) * 64 + 2, z = -31 - Math.random() * 92;
    if (Math.abs(x - 2.5) > 1.6) spots.push([x, WATER + .16, z]);
  }
  const profile = [[0,0],[.2,.02],[.34,.12],[.4,.22],[.33,.2],[.18,.1],[0,.09]].map(p => new THREE.Vector2(...p));
  const bowlGeo = new THREE.LatheGeometry(profile, 14);
  const bowls = new THREE.InstancedMesh(bowlGeo, new THREE.MeshBasicMaterial({ color:0x7a3516, side:THREE.DoubleSide }), spots.length);
  const M = new THREE.Matrix4();
  spots.forEach(([x, y, z], i) => bowls.setMatrixAt(i, M.makeTranslation(x, y - .16, z)));
  bowls.frustumCulled = false;
  bowls.renderOrder = 2;
  const lamps = flames(spots, 3.2, u, false);
  lamps.renderOrder = 3;
  scene.add(bowls, lamps);

  /* Sky lanterns */
  const lgeo = new THREE.BufferGeometry(), lp = [], ls = [];
  for (let i = 0; i < 80; i++) { lp.push((Math.random() - .5) * 95, 0, -66 - Math.random() * 62); ls.push(Math.random()); }
  lgeo.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
  lgeo.setAttribute('seed', new THREE.Float32BufferAttribute(ls, 1));
  const lanterns = new THREE.Points(lgeo, new THREE.ShaderMaterial({
    transparent:true, depthWrite:false, depthTest:false, blending:THREE.AdditiveBlending, uniforms:u,
    vertexShader:`uniform float px,time; attribute float seed; varying float vS,vA;
      void main(){ vS=seed; float k=fract(seed*7.3+time*(.008+seed*.006)); vA=smoothstep(0.,.08,k)*smoothstep(1.,.75,k);
        vec3 p=position; p.y=${WATER.toFixed(3)}+2.+k*58.; p.x+=sin(time*.25+seed*40.)*2.;
        vec4 mv=viewMatrix*vec4(p,1.); gl_PointSize=(3.+seed*2.)*px/-mv.z; gl_Position=projectionMatrix*mv; }`,
    fragmentShader:`uniform float night,time; varying float vS,vA;
      void main(){ vec2 p=gl_PointCoord*2.-1.; p.y=-p.y; float w=.23+.06*p.y;
        float b=smoothstep(w,w-.05,abs(p.x))*smoothstep(.36,.3,abs(p.y));
        float g=exp(-dot(p,p)*6.)*.35*smoothstep(1.,.6,length(p));
        vec3 c=mix(vec3(1.,.72,.3),vec3(.95,.32,.1),smoothstep(-.3,.35,p.y))*b+vec3(1.,.5,.18)*g;
        gl_FragColor=vec4(c*night*vA*(.88+.12*sin(time*4.+vS*60.)),1.); }`
  }));
  lanterns.frustumCulled = false;
  lanterns.renderOrder = 3;
  scene.add(lanterns);

  /* Marigold petals around the camera */
  const base = new THREE.PlaneGeometry(.11, .15, 4, 6), petalGeo = new THREE.InstancedBufferGeometry();
  petalGeo.index = base.index;
  petalGeo.setAttribute('position', base.attributes.position);
  petalGeo.setAttribute('uv', base.attributes.uv);
  petalGeo.setAttribute('seed', new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length:80 * 4 }, Math.random)), 4));
  petalGeo.instanceCount = 80;
  const petalMat = new THREE.ShaderMaterial({ side:THREE.DoubleSide, uniforms:{ time:u.time, night:u.night },
    vertexShader:`uniform float time; attribute vec4 seed; varying float vS,vN; varying vec2 vUv;
      mat3 rx(float a){ float s=sin(a),c=cos(a); return mat3(1.,0.,0.,0.,c,s,0.,-s,c); }
      mat3 ry(float a){ float s=sin(a),c=cos(a); return mat3(c,0.,-s,0.,1.,0.,s,0.,c); }
      void main(){ vS=seed.w; vUv=uv; vec3 b=vec3(13.,12.,17.);
        vec3 w=seed.xyz*b+vec3(sin(time*.6+seed.w*30.)*.7,-time*(.45+seed.w*.5),cos(time*.5+seed.w*20.)*.5);
        w=mod(w-cameraPosition,b)-b*.5+cameraPosition;
        vec3 p=position; p.z=p.y*p.y*6.+p.x*p.x*9.;
        mat3 r=ry(time*(.7+seed.x)+seed.w*9.)*rx(time*(1.+seed.y)+seed.z*9.);
        vN=abs((r*vec3(0.,0.,1.)).z);
        w+=r*p*(.7+seed.y*.6)*smoothstep(2.,4.5,distance(w,cameraPosition));
        gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
    fragmentShader:`uniform float night; varying float vS,vN; varying vec2 vUv;
      void main(){ vec2 q=vUv*2.-1.;
        float edge=.95*sqrt(max(0.,1.-q.y*q.y))*(.7+.3*q.y);
        if(abs(q.x)>edge) discard;
        vec3 c=mix(vec3(.82,.28,.02),vec3(1.,.66,.12),vUv.y);
        if(vS>.75) c=mix(vec3(.45,.03,.1),vec3(.86,.2,.3),vUv.y);
        c*=.9+.1*sin(q.x*20.);
        gl_FragColor=vec4(c*(.45+.6*vN)*(1.-night*.55),1.); }` });
  const petals = new THREE.Mesh(petalGeo, petalMat);
  petals.frustumCulled = false;
  petals.renderOrder = 9;
  scene.add(petals);

  /* Mandap and sacred fire */
  const hall = new THREE.Scene();
  hall.background = new THREE.Color(0x0a0716);
  hall.fog = new THREE.Fog(0x0a0716, 12, 30);
  const mat = (color, roughness = .7) => new THREE.MeshStandardMaterial({ color, roughness });
  const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); hall.add(o); return o; };

  const rc = document.createElement('canvas');
  rc.width = rc.height = 1024;
  const g = rc.getContext('2d');
  g.fillStyle = '#4c0f16'; g.fillRect(0, 0, 1024, 1024); g.translate(512, 512);
  [[470,40,'#e8902a',62],[395,32,'#f6d9a0',58],[318,28,'#c42847',58],[245,20,'#f0b23c',54],[178,16,'#fff0d0',44]].forEach(([r, n, color, len]) => {
    for (let i = 0; i < n; i++) {
      g.save(); g.rotate(i / n * Math.PI * 2); g.translate(0, -r);
      g.fillStyle = color; g.beginPath(); g.moveTo(0, len / 2); g.quadraticCurveTo(len * .42, 0, 0, -len / 2); g.quadraticCurveTo(-len * .42, 0, 0, len / 2); g.fill();
      g.restore();
    }
    g.strokeStyle = '#f6d9a0'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, r - len * .62, 0, 7); g.stroke();
  });
  const rangoli = new THREE.CanvasTexture(rc);
  rangoli.colorSpace = THREE.SRGBColorSpace;
  rangoli.anisotropy = 8;
  const floor = add(new THREE.CircleGeometry(4.6, 64), new THREE.MeshStandardMaterial({ map:rangoli, roughness:.55 }), 0, .01, 0);
  floor.rotation.x = -Math.PI / 2;
  add(new THREE.CircleGeometry(30, 48), mat(0x2a1420), 0, 0, 0).rotation.x = -Math.PI / 2;

  const brick = mat(0x9a4426, .9);
  add(new THREE.BoxGeometry(2.3, .3, 2.3), brick, 0, .15, 0);
  add(new THREE.BoxGeometry(1.85, .3, 1.85), mat(0xc98a3c, .8), 0, .45, 0);
  add(new THREE.BoxGeometry(1.45, .3, 1.45), brick, 0, .75, 0);
  add(new THREE.BoxGeometry(1.15, .04, 1.15), new THREE.MeshBasicMaterial({ color:0x3a0f04 }), 0, .92, 0);
  for (let i = 0; i < 5; i++) {
    const log = add(new THREE.CylinderGeometry(.07, .08, 1, 8), mat(0x3b2010, 1), 0, 1, 0);
    log.rotation.set(Math.PI / 2 - .25, i / 5 * Math.PI * 2, 0, 'YXZ');
  }

  const pillarGeo = new THREE.LatheGeometry([[.34,0],[.34,.25],[.24,.32],[.28,.5],[.17,.62],[.17,1.6],[.23,1.7],[.17,1.8],[.17,3.3],[.24,3.42],[.18,3.55],[.33,3.8],[.33,4]].map(p => new THREE.Vector2(...p)), 20);
  const gold = mat(0xc9862f, .45), corners = [[-3,-3],[3,-3],[3,3],[-3,3]], blooms = [];
  corners.forEach(([x, z], c) => {
    add(pillarGeo, gold, x, 0, z);
    for (let i = 0; i < 46; i++) { const a = i * .52; blooms.push([x + Math.cos(a) * .25, .7 + i * .058, z + Math.sin(a) * .25]); }
    const [x2, z2] = corners[(c + 1) % 4];
    const beam = add(new THREE.BoxGeometry(6.4, .22, .3), gold, (x + x2) / 2, 4.05, (z + z2) / 2);
    if (x === x2) beam.rotation.y = Math.PI / 2;
    for (let i = 0; i <= 60; i++) {
      const t = i / 60, sag = Math.abs(Math.sin(t * Math.PI * 3)) * .55;
      blooms.push([mix(x, x2, t), 3.88 - sag, mix(z, z2, t)]);
      if (i === 20 || i === 40) for (let k = 1; k < 9; k++) blooms.push([mix(x, x2, t), 3.88 - k * .15, mix(z, z2, t)]);
    }
  });
  const flowers = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.1, 1), new THREE.MeshStandardMaterial({ roughness:.9, flatShading:true }), blooms.length);
  const tint = new THREE.Color();
  blooms.forEach(([x, y, z], i) => {
    flowers.setMatrixAt(i, M.makeRotationY(i).setPosition(x, y, z));
    flowers.setColorAt(i, tint.set(i % 7 < 4 ? 0xf47a12 : 0xffc02a));
  });
  hall.add(flowers);
  const roof = add(new THREE.ConeGeometry(5, 1.7, 4, 1, true), new THREE.MeshStandardMaterial({ color:0x9c1730, side:THREE.DoubleSide, roughness:.85 }), 0, 5, 0);
  roof.rotation.y = Math.PI / 4;
  add(new THREE.SphereGeometry(.24, 16, 12), gold, 0, 6, 0);

  const steps = Array.from({ length:7 }, (_, i) => { const a = i / 7 * Math.PI * 2 + .25; return [Math.sin(a) * 2.15, .2, Math.cos(a) * 2.15]; });
  steps.forEach(([x, , z]) => add(bowlGeo, new THREE.MeshStandardMaterial({ color:0xb5602c, side:THREE.DoubleSide }), x, .02, z).scale.setScalar(.75));
  const stepFlames = flames(steps, 1.7, u, true);
  hall.add(stepFlames);

  const fire = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 3.2), new THREE.ShaderMaterial({
    transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, side:THREE.DoubleSide, uniforms:{ time:u.time },
    vertexShader:`varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader:`uniform float time; varying vec2 vUv; ${FBM}
      void main(){ float y=vUv.y, x=(vUv.x-.5)*2.;
        float n=fbm(vec2(x*2.4,y*2.6-time*2.2)); x+=(n-.5)*.95*y;
        float w=.52*pow(1.-y,.75)*(.65+n*.7);
        float f=smoothstep(w,w*.15,abs(x))*smoothstep(0.,.06,y)*smoothstep(1.,.55,y+(n-.5)*.7);
        vec3 c=mix(vec3(.75,.1,.01),vec3(1.,.48,.06),smoothstep(.1,.6,f)); c=mix(c,vec3(1.,.9,.55),smoothstep(.65,1.,f)*(1.-y*.8));
        gl_FragColor=vec4(c*f*1.15,1.); }`
  }));
  fire.position.y = 2.4;
  fire.renderOrder = 4;
  hall.add(fire);

  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length:90 * 3 }, Math.random), 3));
  const sparks = new THREE.Points(sparkGeo, new THREE.ShaderMaterial({
    transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, uniforms:{ time:u.time, px:u.px },
    vertexShader:`uniform float time,px; varying float a;
      void main(){ float k=fract(position.x+time*(.12+position.y*.16)); a=(1.-k)*step(.05,k);
        vec3 p=vec3(sin(time*1.3+position.z*40.)*k*.8+(position.y-.5)*.7,1.1+k*4.6,cos(time*1.1+position.y*40.)*k*.8+(position.z-.5)*.7);
        vec4 mv=viewMatrix*vec4(p,1.); gl_PointSize=.055*px/-mv.z; gl_Position=projectionMatrix*mv; }`,
    fragmentShader:`varying float a; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(vec3(1.,.5,.12)*smoothstep(.5,.1,d)*a,1.); }`
  }));
  sparks.frustumCulled = false;
  hall.add(sparks);
  const fireLight = new THREE.PointLight(0xff8a3c, 60, 26, 1.8);
  fireLight.position.y = 2;
  hall.add(fireLight, new THREE.HemisphereLight(0x6a5aa8, 0x3a1810, .7));

  /* Size and quality */
  let quality = Math.min(devicePixelRatio, innerWidth < 800 ? 1.6 : 2), width = 0, height = 0, slow = 0;
  function fit() {
    width = canvas.clientWidth; height = canvas.clientHeight;
    renderer.setPixelRatio(quality);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    u.px.value = height * quality * .5 / HALF;
  }
  addEventListener('resize', () => { if (canvas.clientWidth !== width || canvas.clientHeight !== height) fit(); });
  fit();

  const now = { journey:0, after:0, phera:0, px:0, py:0 };
  const point = new THREE.Vector3();

  function render(state, dt, time, frameMs) {
    slow = frameMs > 30 && frameMs < 200 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 50 && quality > .8) { quality *= .8; slow = 0; fit(); }
    const ease = 1 - Math.exp(-dt * 4.5);
    for (const k in now) now[k] += (state[k] - now[k]) * ease;
    u.time.value = time % 3600;

    if (state.mandap) {
      const a = now.phera * Math.PI * 2 + .25, r = camera.aspect < .8 ? 11.5 : 9;
      camera.position.set(Math.sin(a) * r, 3.1 - now.py * .3, Math.cos(a) * r);
      camera.lookAt(now.px * .25, camera.aspect < .8 ? 1.7 : 2, 0);
      fire.rotation.y = a;
      fireLight.intensity = 58 + Math.sin(time * 11) * 7 + Math.sin(time * 6.7) * 8;
      stepFlames.material.uniforms.lit.value = state.lit;
      renderer.render(hall, camera);
      return;
    }

    const k = state.intro, aspect = camera.aspect;
    const cover = aspect > .5625 && aspect < .75 ? .5625 / aspect : 1;
    const start = D * (aspect >= .75 ? .92 : cover), hold = FRAME_Z + D * (aspect >= .75 ? .8 : cover);
    const swing = smooth(.03, .5, k), walk = smooth(.2, 1, k), j = now.journey;
    left.rotation.y = swing * 1.75;
    right.rotation.y = -swing * 1.75;
    doorMat.uniforms.shade.value = 1 - swing * .5;

    let z = mix(start, hold, walk);
    z = mix(z, -62, j);
    const x = mix(mix(0, .53, smooth(0, .3, j)), PAL.x, smooth(.35, 1, j));
    const y = mix(0, EYE, smooth(.2, .75, k)) + Math.sin(j * Math.PI) * 1.1 * smooth(.4, .6, j) + now.after * 7;
    const still = 1 - .75 * Math.sin(Math.PI * walk);
    camera.position.set(x + now.px * .35 * still, y - now.py * .2 * still, z);
    camera.rotation.set(.082 * walk + now.after * .06 - now.py * .008, -now.px * .014, 0);
    u.night.value = smooth(.42, .95, j);
    gate.visible = z > -3.2;
    petals.visible = k > .35;
    frame.visible = z > FRAME_Z - .5;
    sky.position.copy(camera.position);
    renderer.render(scene, camera);
  }

  function seal() {
    camera.updateMatrixWorld();
    point.set(.006, -1.92, 0).project(camera);
    return { x:(point.x * .5 + .5) * width, y:(-point.y * .5 + .5) * height };
  }

  /* Prepare both scenes before the curtain lifts, so nothing stutters later */
  renderer.initTexture(gateT);
  renderer.initTexture(palT);
  renderer.compile(scene, camera);
  renderer.compile(hall, camera);
  return { render, seal };
}
