// All silhouettes are built in local coordinates; +Z is the face of each actor.
const T=THREE, V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), pi=Math.PI, clamp=T.MathUtils.clamp;
const boxGeo=new T.BoxGeometry(),ballGeo=new T.SphereGeometry(1,32,20);
const group=(parent,x=0,y=0,z=0)=>{const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g};
function alloy(color,metalness=.56,roughness=.29,glow=0){return new T.MeshStandardMaterial({color,metalness,roughness,emissive:glow})}
const chrome=alloy(0xdce1e4,.89,.19),black=alloy(0x15191e,.71,.22),blue=alloy(0x202e50,.63,.27),red=alloy(0xc51b20,.57,.24),scarlet=alloy(0xe12c27,.46,.26),gold=alloy(0xffcc20,.35,.19,0x916100),glass=alloy(0x57c1d5,.62,.14,0x0a2932),iron=alloy(0x536059,.67,.43),dark=alloy(0x27333c,.66,.35),ember=alloy(0xff3421,.3,.21,0xe42312),cyan=alloy(0x53e3ff,.3,.22,0x168ab2);
function mesh(p,geo,m,x=0,y=0,z=0){const o=new T.Mesh(geo,m);o.position.set(x,y,z);p.add(o);return o}
function box(p,m,x,y,z,w,h,d){const o=mesh(p,boxGeo,m,x,y,z);o.scale.set(w,h,d);return o}
function ball(p,m,x,y,z,w,h,d){const o=mesh(p,ballGeo,m,x,y,z);o.scale.set(w,h,d);return o}
function cyl(p,m,x,y,z,top,bot,h,n=24){return mesh(p,new T.CylinderGeometry(top,bot,h,n),m,x,y,z)}
function rod(p,m,a,b,r,rb=r,n=18){let dir=b.clone().sub(a),mid=a.clone().lerp(b,.5),o=cyl(p,m,mid.x,mid.y,mid.z,r,rb,dir.length(),n);o.quaternion.setFromUnitVectors(V(0,1,0),dir.normalize());return o}
function shell(p,m,x,y,z,rings,depth=1){let points=rings.map(([r,h])=>new T.Vector2(r,h));let o=mesh(p,new T.LatheGeometry(points,44),m,x,y,z);o.scale.z=depth;return o}
function plate(p,m,points,z,depth,bevel=.018){let sh=new T.Shape();points.forEach(([x,y],i)=>i?sh.lineTo(x,y):sh.moveTo(x,y));sh.closePath();return mesh(p,new T.ExtrudeGeometry(sh,{depth,steps:1,bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2}),m,0,0,z)}
const pilotLight={value:1};
// Dimensions in the modelling table are pixels of the supplied 436 x 811
// front elevation and 175 x 822 profile. A local pivot never alters the fit.
const rigScale=.00804,profileHeight=811/822;
function landmark(x,y,z){return V((x-213)*rigScale,(809-y)*rigScale,(99-z*profileHeight)*rigScale);}
function pivotAt(parent,at,origin){
 const local=at.clone().sub(origin);return group(parent,local.x,local.y,local.z);
}
// Each ring specifies height, frontal limits, profile limits and optional
// oblique cut / front arch. The lower and upper rims are closed separately.
function formed(p,origin,mirror,m,rings,{corners=1,n=40}={}){
 const positions=[],indices=[];const signedPower=v=>Math.sign(v)*Math.pow(Math.abs(v),corners);
 for(const [y,left,right,nose,back,tilt=0,arch=0,backCut=0] of rings){
  for(let i=0;i<n;i++){
   const a=i*2*pi/n,u=signedPower(Math.sin(a)),v=signedPower(Math.cos(a));
   const x=213+mirror*((left+right)/2-213+u*(right-left)/2);
   const z=(back+nose)/2-v*(back-nose)/2;
   const pt=landmark(x,y+tilt*u+arch*Math.max(0,v)**2+backCut*Math.max(0,-v)**4,z).sub(origin);
   positions.push(pt.x,pt.y,pt.z);
  }
 }
 // Rings run from the top down. Reverse winding on the mirrored half.
 for(let j=1;j<rings.length;j++)for(let i=0;i<n;i++){
  const a=(j-1)*n+i,b=(j-1)*n+(i+1)%n;indices.push(a,a+n,b,b,a+n,b+n);
 }
 for(const j of [0,rings.length-1]){
  const cap=positions.length/3;const c=V();for(let i=0;i<n;i++)c.add(V().fromArray(positions,3*(j*n+i)));c.multiplyScalar(1/n);positions.push(c.x,c.y,c.z);
  for(let i=0;i<n;i++){const a=j*n+i,b=j*n+(i+1)%n;if(j)indices.push(cap,b,a);else indices.push(cap,a,b);}
 }
 if(mirror<0)indices.reverse();
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setIndex(indices);geo.computeVertexNormals();return mesh(p,geo,m);
}
function studioFinish(){
 const c=document.createElement('canvas');c.width=512;c.height=256;const g=c.getContext('2d');
 const sky=g.createLinearGradient(0,0,0,256);for(const [at,col] of [[0,'#e8edf4'],[.35,'#b4b7ba'],[.57,'#262932'],[1,'#434754']])sky.addColorStop(at,col);
 g.fillStyle=sky;g.fillRect(0,0,512,256);
 for(const [x,w,intensity] of [[25,90,252],[174,42,246],[260,54,240],[420,61,244]]){
  const light=g.createLinearGradient(x,0,x+w,0);light.addColorStop(0,'#3a3d49');light.addColorStop(.16,'rgb('+[intensity,intensity,intensity]+')');light.addColorStop(.72,'#dce2ed');light.addColorStop(1,'#4c5159');
  g.fillStyle=light;g.fillRect(x,33,w,162);
 }
 const env=new T.CanvasTexture(c);env.mapping=T.EquirectangularReflectionMapping;env.colorSpace=T.SRGBColorSpace;
 function lacquer(color,metalness,roughness,coat=.32){
  return new T.MeshPhysicalMaterial({color,metalness,roughness,clearcoat:coat,clearcoatRoughness:.23,envMap:env,envMapIntensity:1.05});
 }
 return {carbon:lacquer(0x14151a,.70,.24),blue:lacquer(0x222348,.60,.27),silver:lacquer(0xe1e1e0,.96,.18,.16),
  joints:lacquer(0x3c3938,.70,.34),rim:lacquer(0x929197,.80,.32),red:lacquer(0x83231e,.48,.34)};
}
// Local +Z points through the nose. Shells, vents and cockpit share one centreline.
function helmetFinish() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const g = c.getContext('2d');
  const sky = g.createLinearGradient(0, 0, 0, 256);
  for (const [at, col] of [
    [0, '#eef3f9'],
    [0.35, '#bcc2c9'],
    [0.57, '#222630'],
    [1, '#464b59'],
  ]) {
    sky.addColorStop(at, col);
  }
  g.fillStyle = sky;
  g.fillRect(0, 0, 512, 256);
  for (const [x, w, intensity] of [
    [25, 90, 254],
    [174, 42, 248],
    [260, 54, 244],
    [420, 61, 246],
  ]) {
    const light = g.createLinearGradient(x, 0, x + w, 0);
    light.addColorStop(0, '#3a3d49');
    light.addColorStop(0.16, `rgb(${intensity},${intensity},${intensity})`);
    light.addColorStop(0.72, '#e3e8f2');
    light.addColorStop(1, '#4c5159');
    g.fillStyle = light;
    g.fillRect(x, 33, w, 162);
  }
  const env = new T.CanvasTexture(c);
  env.mapping = T.EquirectangularReflectionMapping;
  env.colorSpace = T.SRGBColorSpace;

  function lacquer(color, metalness, roughness, coat = 0.36) {
    return new T.MeshPhysicalMaterial({
      color,
      metalness,
      roughness,
      clearcoat: coat,
      clearcoatRoughness: 0.2,
      envMap: env,
      envMapIntensity: 1.1,
    });
  }

  return {
    carbon: lacquer(0x111216, 0.72, 0.22),
    blue: lacquer(0x1b2452, 0.65, 0.24),
    silver: lacquer(0xe6e8ea, 0.94, 0.18, 0.2),
    joints: lacquer(0x3a3838, 0.7, 0.32),
    rim: lacquer(0x9ca0a8, 0.82, 0.28),
    red: lacquer(0x9e211b, 0.55, 0.28),
  };
}
function helmet(head, mat) {
  // 材質定義（貼近設定圖的金屬光澤與飽和度）
  const silver = mat.silver.clone();
  silver.color.setHex(0xbec8cc);
  silver.metalness = 0.32;
  silver.roughness = 0.44;

  const trim = mat.silver.clone();
  trim.color.setHex(0xedf0f2);
  trim.metalness = 0.78;
  trim.roughness = 0.2;

  const cobalt = mat.blue.clone();
  cobalt.color.setHex(0x293469);
  cobalt.metalness = 0.38;
  cobalt.roughness = 0.24;

  const redMetal = mat.red.clone();
  redMetal.color.setHex(0x78201d);
  redMetal.metalness = 0.52;
  redMetal.roughness = 0.26;

  const canopyGlass = mat.carbon.clone();
  canopyGlass.color.setHex(0x695859);
  canopyGlass.metalness = .23;
  canopyGlass.roughness = .19;
  canopyGlass.transparent = true;
  canopyGlass.opacity = .94;
  canopyGlass.envMapIntensity = .63;

  const brass = new T.MeshStandardMaterial({
    color: 0xf4c430,
    emissive: 0x5c4204,
    metalness: 0.72,
    roughness: 0.22,
  });

  const eyeMat = () => alloy(0xffd43b, 0.22, 0.2, 0xd99216);
  const recess = alloy(0x37383b, 0.10, 0.65);
  recess.side = T.DoubleSide;

  const lamps = [eyeMat(), eyeMat()];
  head.userData.lamps = lamps;

  function casting(parent, material, rings) {
    const n = rings[0].length;
    const points = rings.flat();
    const indices = [];
    for (let r = 1; r < rings.length; r++) {
      for (let i = 0; i < n; i++) {
        const a = (r - 1) * n + i;
        const b = (r - 1) * n + ((i + 1) % n);
        indices.push(a, b, a + n, b, b + n, a + n);
      }
    }
    for (let i = 1; i < n - 1; i++) {
      const e = (rings.length - 1) * n;
      indices.push(0, i + 1, i, e, e + i, e + i + 1);
    }
    const geom = new T.BufferGeometry().setFromPoints(points);
    geom.setIndex(indices);
    const flat = geom.toNonIndexed();
    flat.computeVertexNormals();
    geom.dispose();
    return mesh(parent, flat, material);
  }

  function ribbon(parent, m, rowA, rowB) {
    const pts = [];
    const idx = [];
    for (let i = 0; i < rowA.length; i++) {
      pts.push(rowA[i], rowB[i]);
      if (i) {
        const j = 2 * i;
        idx.push(j - 2, j, j - 1, j, j + 1, j - 1);
      }
    }
    const g = new T.BufferGeometry().setFromPoints(pts);
    g.setIndex(idx);
    g.computeVertexNormals();
    return mesh(parent, g, m);
  }

  // =========================================================================
  // 1. 銀色U型頭冠（修正外擴角度，強化包覆感與前端切角）
  // =========================================================================
  // Cross-sections follow the leading edge, the change of slope above the eyes,
  // and the rolled crown rim. The rear bridge dips below both side shields.
  const slices = 56;
  const profiles = [
    // height, outer radius, depth, front-edge x, front-edge z, rear drop
    [.365,.315,.265,.102,.206,.035],
    [.381,.322,.269,.106,.207,.037],
    [.502,.380,.292,.135,.210,.060],
    [.626,.452,.331,.237,.158,.094],
    [.640,.458,.335,.245,.155,.099],
    [.855,.491,.355,.278,.140,.119],
    [.891,.493,.357,.282,.139,.122],
  ];
  function crownRow([y,rx,rz,x,z,drop], inset=0) {
    const open=Math.asin(x/rx), centre=z-rz*Math.cos(open);
    return Array.from({length:slices+1},(_,i)=>{
      const a=open+(2*pi-2*open)*i/slices, rear=Math.max(0,-Math.cos(a));
      return V((rx-inset)*Math.sin(a),y-drop*rear*rear,centre+(rz-inset)*Math.cos(a));
    });
  }
  const outside=profiles.map(p=>crownRow(p));
  const inside=profiles.map(p=>crownRow(p,.024)).reverse();
  const rows=[...outside,...inside];
  silver.side = trim.side = T.DoubleSide;
  function curvedSkin(bands) {
    const indices=[],stride=slices+1;
    for(let r=1;r<bands.length;r++)for(let i=1;i<stride;i++){
      const a=(r-1)*stride+i-1;
      indices.push(a,a+1,a+stride,a+1,a+stride+1,a+stride);
    }
    const skin=new T.BufferGeometry().setFromPoints(bands.flat());
    skin.setIndex(indices);skin.computeVertexNormals();mesh(head,skin,silver);
  }
  // Only the shoulder of the casting has a hard crease.
  curvedSkin(outside.slice(0,5));curvedSkin(outside.slice(4));curvedSkin(inside);
  ribbon(head,trim,outside[outside.length-1],inside[0]);
  ribbon(head,silver,inside[inside.length-1],outside[0]);
  // 封閉兩側前端切面
  for (const i of [0, slices]) {
    const border = rows.map((row) => row[i]);
    const mid = border.reduce((acc, p) => acc.add(p), V()).multiplyScalar(1 / border.length);
    const g = new T.BufferGeometry().setFromPoints(
      border.flatMap((p, j) => [mid, p, border[(j + 1) % border.length]])
    );
    g.computeVertexNormals();
    mesh(head, g, silver);
  }

  // =========================================================================
  // 2. 下巴與細緻口部格柵（收窄梯形比例，改為精緻垂直通風縫）
  // =========================================================================
  const contour = [
    [-0.116, 0.313],
    [-0.197, 0.180],
    [-0.241, 0.015],
    [-0.214, -0.165],
    [-0.132, -0.232],
    [0.132, -0.232],
    [0.214, -0.165],
    [0.241, 0.015],
    [0.197, 0.180],
    [0.116, 0.313],
  ];
  const ring = (w, d, ys) => contour.map(([x, z], i) => V(x * w, ys[i], z * d));
  const floors = [-0.021, 0.077, 0.201, 0.185, 0.132, 0.132, 0.185, 0.201, 0.077, -0.021];
  const lip = [0.165, 0.237, 0.311, 0.33, 0.315, 0.315, 0.33, 0.311, 0.237, 0.165];
  const low = ring(.91,.955,floors);
  for(let i=3;i<=6;i++){low[i].x*=.84;low[i].z*=.76;}
  const top = ring(1, 1, lip);

  // One buffer per finish for all openings, including their recessed backs.
  const frame=[],walls=[],backs=[];
  function quad(buffer,a,b,c,d){buffer.push(a,b,d,b,c,d);}
  function panel(buffer,material) {
    const g=new T.BufferGeometry().setFromPoints(buffer);g.computeVertexNormals();mesh(head,g,material);
  }
  const sample=(a,b,u,v)=>low[a].clone().lerp(low[b],u).lerp(top[a].clone().lerp(top[b],u),v);
  const floor=p=>V(p.x*.92,p.y-.016,p.z*.94);
  for(let a=0;a<contour.length;a++){
    const b=(a+1)%contour.length;
    quad(frame,low[a],low[b],floor(low[b]),floor(low[a]));
    frame.push(floor(low[a]),floor(low[b]),V(0,.015,0));
    if(a>=2&&a<=6)quad(frame,low[a],low[b],top[b],top[a]);
  }

  // Aperture coordinates follow each plate from its front edge towards its end.
  // The four tall side slots stop short of the solid armour below the ear.
  const frontSlots=[[.081,.341],[.372,.628],[.659,.919]];
  const sideSlots=[[.118,.205],[.300,.387],[.478,.565],[.665,.748]];
  function perforate(indices,slots,bottomMargin,topMargin,inward){
    const fold=.53;
    const bent=indices.length===3;
    function point(u,v,depth=0){
      let i=0,t=u;
      if(bent){i=u<=fold?0:1;t=i===0?u/fold:(u-fold)/(1-fold);}
      return sample(indices[i],indices[i+1],t,v).addScaledVector(inward,depth);
    }
    // Split at the cheek fold even if the fold runs through an opening.
    function band(buffer,l,r,b,t,depth=0){
      const cuts=bent&&l<fold&&fold<r?[l,fold,r]:[l,r];
      for(let i=1;i<cuts.length;i++){
        const a=cuts[i-1],c=cuts[i];
        quad(buffer,point(a,b,depth),point(c,b,depth),point(c,t,depth),point(a,t,depth));
      }
    }
    let previous=0;
    for(const [l,r] of slots){
      const b=bottomMargin,t=1-topMargin,depth=.008;
      band(frame,previous,l,0,1);band(frame,l,r,0,b);band(frame,l,r,t,1);
      band(backs,l,r,b,t,depth);
      for(const u of [l,r])quad(walls,point(u,b),point(u,t),point(u,t,depth),point(u,b,depth));
      for(const v of [b,t]){
        const cuts=bent&&l<fold&&fold<r?[l,fold,r]:[l,r];
        for(let i=1;i<cuts.length;i++){
          const a=cuts[i-1],c=cuts[i];
          quad(walls,point(a,v),point(c,v),point(c,v,depth),point(a,v,depth));
        }
      }
      previous=r;
    }
    band(frame,previous,1,0,1);
  }
  perforate([0,9],frontSlots,.092,.112,V(0,0,-1));
  // Stamped rim around the front plate. Its inner lip sits clear of the slots.
  function frontRim(inset,z){
    return [[inset,inset],[1-inset,inset],[1-inset,1-inset],[inset,1-inset]]
      .map(([u,v])=>sample(0,9,u,v).add(V(0,0,z)));
  }
  const rimLoops=[frontRim(.005,.0003),frontRim(.023,.004),frontRim(.043,.0003)];
  for(let layer=1;layer<rimLoops.length;layer++){
    const outer=rimLoops[layer-1],inner=rimLoops[layer];
    for(let i=0;i<4;i++){const j=(i+1)%4;quad(frame,outer[i],outer[j],inner[j],inner[i]);}
  }
  perforate([9,8,7],sideSlots,.142,.135,V(-.88,0,-.47));
  perforate([0,1,2],sideSlots,.142,.135,V(.88,0,-.47));
  panel(frame,silver);panel(walls,silver);panel(backs,recess);

  // =========================================================================
  // 3. 藍色面罩、立體鼻樑與中央紅色支柱
  // =========================================================================
  // The lower edge sits on the jaw rail. The outer brow and the inset inner cheek
  // have different depths; this fold remains visible when the head turns.
  const cheekTop=[
    [-.052,.344,.286],[-.151,.351,.244],[-.247,.384,.105],[-.212,.374,-.165],[-.132,.363,-.23],
    [.132,.363,-.23],[.212,.374,-.165],[.247,.384,.105],[.151,.351,.244],[.052,.344,.286],
  ].map(([x,y,z])=>V(x,y,z));
  const innerCheek=cobalt.clone();innerCheek.color.setHex(0x1c254e);
  // The eye corner and the forward grille corner are the ends of the cheek
  // crease. The bend in the grille itself is farther back, under the ear.
  for(const [front,mid,ear] of [[0,1,2],[9,8,7]]){
    const root=top[front].clone().lerp(top[mid],.10);
    const brow=cheekTop[mid],temple=cheekTop[ear];
    const rootFace=[cheekTop[front],brow,root,top[front]];
    const shellFace=[brow,temple,top[ear],top[mid],root];
    function face(material,points){
      // Share normals inside each stamping, while keeping the brow-to-jaw edge sharp.
      const indices=[];
      for(let i=1;i<points.length-1;i++){
        if(front===0)indices.push(0,i,i+1);
        else indices.push(0,i+1,i);
      }
      const geom=new T.BufferGeometry().setFromPoints(points);
      geom.setIndex(indices);geom.computeVertexNormals();mesh(head,geom,material);
    }
    face(innerCheek,rootFace);
    face(cobalt,shellFace);
  }
  for(const a of [2,3,4,5,6,9]){
    const b=(a+1)%top.length;
    ribbon(head,a===9?innerCheek:cobalt,[top[b],top[a]],[cheekTop[b],cheekTop[a]]);
  }
  casting(head,cobalt,[cheekTop.slice().reverse(),cheekTop.map(v=>V(v.x*.97,v.y+.002,v.z*.97)).reverse()]);

  function facet(m, vertices, triangles) {
    const g = new T.BufferGeometry().setFromPoints(vertices.map(([x, y, z]) => V(x, y, z)));
    g.setIndex(triangles);
    const flat = g.toNonIndexed();
    flat.computeVertexNormals();
    g.dispose();
    return mesh(head, flat, m);
  }

  // Each half has a brow, a tip and a recessed heel. A diagonal fold runs
  // from the inner brow to the lower outside corner instead of a flat front.
  const ridge=cobalt.clone();ridge.side=T.DoubleSide;
  ridge.color.setHex(0x343d79);
  const bevel=cobalt.clone();bevel.side=T.DoubleSide;bevel.color.setHex(0x141c38);
  for(const sign of [-1,1]){
    const vertices=[
      [0,.345,.313],[sign*.047,.345,.288], [sign*.080,.174,.312],
      [sign*.040,.193,.365],[0,.195,.382],[0,.169,.324],
      [sign*.053,.168,.321],[sign*.060,.337,.257],[sign*.096,.174,.286],
    ];
    facet(ridge,vertices,[0,1,3,0,3,4,1,2,3,1,7,8,1,8,2]);
    facet(bevel,vertices,[4,3,6,4,6,5,3,2,6,5,6,2]);
  }
  // This fixed centre post carries the brow under the detachable craft.
  const post=(y,w,z,d)=>[V(-w,y,z-d),V(w,y,z-d),V(w*.88,y,z),V(-w*.88,y,z)];
  redMetal.side=T.DoubleSide;
  casting(head,redMetal,[post(.339,.052,.295,.115),post(.413,.059,.290,.126),
    post(.520,.073,.267,.130),post(.561,.105,.258,.163)]);
  const insetRed=redMetal.clone();insetRed.color.setHex(0x942d30);
  casting(head,insetRed,[post(.342,.023,.303,.024),post(.414,.029,.296,.023),
    post(.474,.026,.282,.024)]);


  // =========================================================================
  // 4. 銳利上挑的雙眼（含深色眼眶陰影）與兩側金色耳尖錐
  // =========================================================================
  for (const [i, sign] of [-1, 1].entries()) {
    lamps[i].side = T.DoubleSide;
    // 向上斜挑的經典機械眼輪廓
    const shape = [
      [0.050, 0.370, 0.294], // 內眼角（略低）
      [0.148, 0.369, 0.262], // 下眼瞼轉折
      [0.228, 0.402, 0.188], // 外眼角（上挑）
      [0.152, 0.432, 0.218], // 上眼瞼外緣
      [0.055, 0.416, 0.278], // 上眼瞼內緣
    ];
    const lens = shape.map(([x, y, z]) => V(sign * x, y-.023, z));
    const frame = lens.map((v) => V(v.x * 1.03, v.y - 0.015, v.z - 0.018));
    // 深色眼眶外框增加立體眼神
    ribbon(head, mat.carbon, [...frame, frame[0]], [...lens, lens[0]]);
    facet(lamps[i], lens.map(v=>[v.x,v.y,v.z]), [0, 1, 2, 0, 2, 3, 0, 3, 4]);

    // 側耳圓形基座＋金色尖錐
    rod(head, silver, V(sign * 0.242, 0.338, 0), V(sign * 0.292, 0.338, 0), 0.050, 0.055, 32);
    rod(head, trim, V(sign * 0.285, 0.338, 0), V(sign * 0.298, 0.338, 0), 0.050, 0.054, 32);
    rod(head, brass, V(sign * 0.292, 0.338, 0), V(sign * 0.673, 0.338, 0), 0.009, 0.049, 32);
  }

  // 後腦勺與頸部機械結構
  const nape = group(head, 0, 0.205, -0.04);
  shell(
    nape,
    silver,
    0,
    0,
    0,
    [
      [0, -0.225],
      [0.142, -0.225],
      [0.148, -0.21],
      [0.158, -0.135],
      [0.182, -0.055],
      [0.19, 0.038],
      [0, 0.038],
    ],
    0.84
  );

  // 頭頂內部基座（接收指揮艇的紅色頭冠底座）
  shell(
    head,
    redMetal,
    0,
    0,
    0.015,
    [
      [0, 0.365],
      [0.11, 0.365],
      [0.118, 0.44],
      [0.15, 0.49],
      [0.16, 0.54],
      [0, 0.54],
    ],
    0.98
  );

  // =========================================================================
  // 5. 指揮艇（Pilder）：保持停靠局部座標 (0, 0.88, -0.012)，但將機身下沉嵌合進頭頂！
  // =========================================================================
  const craft = group(head, 0, 0.88, -0.012);

  // 指揮艇主機身（相對於 craft 向下偏移 -0.34，使其穩穩嵌入頭頂凹槽不懸空）
  shell(
    craft,
    redMetal,
    0,
    -0.88,
    0.015,
    [
      [0, 0.45],
      [0.145, 0.46],
      [0.195, 0.53],
      [0.205, 0.575],
      [0.19, 0.61],
      [0, 0.61],
    ],
    1.15
  );

  // Flattened windscreen, with a forward face and separate side panes.
  const canopySections=[
    [-.145,.077,.118],[-.090,.150,.163],[-.010,.171,.170],
    [.094,.166,.146],[.165,.148,.107],[.219,.115,.045],[.231,.090,.022],
  ];
  function canopySection([z,w,h]){
    return [[-w,0],[-w*.94,h*.42],[-w*.68,h*.85],[-w*.25,h],[w*.25,h],
      [w*.68,h*.85],[w*.94,h*.42],[w,0]].map(([x,y])=>V(x,-.279+y,z));
  }
  const panes=canopySections.map(canopySection);
  canopyGlass.side=T.DoubleSide;
  // Share the top surface normals across panes. Keep the cut ends flat.
  const indices=[],width=panes[0].length;
  for(let row=1;row<panes.length;row++){
    for(let col=1;col<width;col++){
      const i=(row-1)*width+col-1;
      indices.push(i,i+width,i+1,i+width,i+width+1,i+1);
    }
  }
  const glazing=new T.BufferGeometry().setFromPoints(panes.flat());
  glazing.setIndex(indices);glazing.computeVertexNormals();mesh(craft,glazing,canopyGlass);
  for(const end of [panes[0],panes[panes.length-1]]){
    const points=[];
    for(let i=1;i<end.length-1;i++)points.push(end[0],end[i],end[i+1]);
    const cap=new T.BufferGeometry().setFromPoints(points);cap.computeVertexNormals();mesh(craft,cap,canopyGlass);
  }
  // 駕駛艙內部座椅與儀表細節（透過煙灰罩隱約可見）
  box(craft, mat.carbon, 0, -0.255, -0.01, 0.08, 0.09, 0.07);
  box(craft, brass, 0, -0.265, 0.08, 0.09, 0.03, 0.04);

  // 機頂紅色垂直尾翼（背鰭）
  const fin = plate(
    craft,
    redMetal,
    [
      [-0.145, -0.285],
      [-0.115, -0.105],
      [-0.045, -0.038],
      [0.025, -0.038],
      [0.105, -0.275],
    ],
    -0.016,
    0.032,
    0.005
  );
  fin.rotation.y = pi / 2;

  // 指揮艇前端進氣口護槓與黃色燈組（貼合頭頂前緣）
  const bumper = (y, w, z) =>
    [V(-w, y, z), V(-w * 1.22, y, 0.165), V(w * 1.22, y, 0.165), V(w, y, z)].reverse();
  casting(craft, redMetal, [bumper(-0.317, 0.130, 0.254), bumper(-0.275, 0.150, 0.253)]);
  for (const sign of [-1, 1]) {
    box(craft, brass, sign * 0.068, -0.299, 0.260, 0.125, 0.032, 0.014);
  }

  // 兩側折疊旋翼／機翼組件（補齊設定圖中指揮艇左右兩側的銀色折疊翼）
  for (const sign of [-1, 1]) {
    const wing = group(craft, sign * 0.185, -0.275, -0.01);
    wing.rotation.z = sign * 0.42;
    box(wing, trim, sign * 0.035, 0.045, 0, 0.024, 0.13, 0.14);
    cyl(wing, cobalt, sign * 0.02, -0.02, -0.06, 0.032, 0.038, 0.08, 16).rotation.x = pi / 2;
  }

  return craft;
}
function hero(p){
 const root=group(p),zero=V(),waist=landmark(213,295,99),upper=pivotAt(root,waist,zero);
 const mat=studioFinish(),arms=[],legs=[],knees=[],ankles=[],chest=[];
 formed(root,zero,1,mat.carbon,[[216,151,274,52,138],[219,145,281,47,143],[233,141,286,44,146],[265,133,293,42,150],[271,133,294,42,150],[276,140,285,43,147],[283,145,282,47,142]],{corners:.72});
 formed(root,zero,1,mat.carbon,[[266,145,282,48,143],[279,141,284,48,145],[291,148,278,50,140],[310,179,248,61,132],[320,198,230,72,125]],{corners:.85});
 formed(upper,waist,1,mat.silver,[[129,135,291,47,148],[142,140,287,47,146],[160,143,284,49,142],[212,153,273,51,136],[221,151,275,51,138]]);
 formed(upper,waist,1,mat.carbon,[[33,152,275,64,145],[39,128,301,52,154],[47,115,314,44,161],[60,110,317,40,163],[91,109,318,36,162],[116,113,314,33,160],[145,124,303,35,157,0,-19],[161,134,292,42,148,0,-26],[163,139,287,45,146,0,-27]],{corners:.71});
 formed(upper,waist,1,mat.joints,[[15,187,241,85,145],[19,185,242,82,146],[51,184,243,80,147]]);
 const finOutline=[[82,2],[139,2],[171,54],[204,59],[207,112],[139,97],[112,22]];
 for(const mirror of [1,-1]){
  // The vanes are folded sheet metal: a top pair of points, a raised ridge and
  // a root pair. Explicit facets keep the ridge straight through the bevel.
  const xy=finOutline.map(([x,y])=>{const v=landmark(213+(x-213)*mirror,y,99).sub(waist);return [v.x,v.y]});
  const fin=plate(upper,mat.red,xy,0,.028,.006);
  const v=fin.geometry.attributes.position;
  for(let i=0;i<v.count;i++){const py=809-(v.getY(i)+waist.y)/rigScale;
   v.setZ(i,v.getZ(i)+(.355+py*.00208));}fin.geometry.computeVertexNormals();chest.push(fin);
  const hip=landmark(213-60*mirror,294,98),kpos=landmark(213-76*mirror,468,98),apos=landmark(213-112*mirror,708,96);
  const leg=pivotAt(root,hip,zero),knee=pivotAt(leg,kpos,hip),ankle=pivotAt(knee,apos,kpos);legs.push(leg);knees.push(knee);ankles.push(ankle);
  const piece=(par,piv,m,rows,opts)=>{
   const legPart=par===leg||par===knee||par===ankle;
   if(legPart)rows=rows.map(([y,left,right,...rest])=>{
    const lean=Math.min(1,Math.max(0,(y-300)/390))*(mirror===1?6:16);
    return [y,left-lean,right-lean,...rest];
   });
   return formed(par,piv,mirror,m,rows,opts);
  };
  piece(leg,hip,mat.joints,[[277,133,183,65,126],[285,126,192,59,132],[301,120,198,56,136],[327,135,185,65,129]]);
  piece(leg,hip,mat.silver,[[300,122,197,63,134,21],[303,119,198,62,136,21],[322,116,195,59,135,9],[406,105,181,60,132],[451,102,170,63,130],[460,103,167,66,127,5]]);
  piece(knee,kpos,mat.joints,[[449,109,162,64,129],[456,105,168,63,130],[480,108,171,66,129],[492,120,161,70,120]]);
  const shin=[[459,96,169,47,124,19,-7,10],[462,94,171,45,128,19,-7,9],[484,86,175,44,139,6],[520,75,176,44,145],[575,65,173,45,152],[635,55,166,48,157],[682,49,158,53,160,8],[703,50,151,56,157,14]];
  piece(knee,kpos,mat.blue,shin);
  piece(knee,kpos,mat.rim,[[700,50,153,55,158,14],[704,50,152,56,157,14],[708,53,149,58,155,14]]);
  piece(ankle,apos,mat.joints,[[690,65,136,73,141,8],[699,62,142,69,145],[730,62,144,66,149],[742,71,138,62,147]]);
  piece(ankle,apos,mat.blue,[[716,46,145,52,163,2,4,-12],[725,42,148,44,165,1,3],[750,32,152,22,169],[774,18,154,3,170,0,10,-14],[796,15,152,1,169,0,4,-15]],{corners:.34,n:32});
  piece(ankle,apos,mat.joints,[[795,15,152,1,169,0,4,-15],[803,17,150,2,168,0,5,-15],[806,22,146,4,165,0,3,-15]],{corners:.34,n:32});
  const shoulder=landmark(213-138*mirror,67,113),elbow=landmark(213-162*mirror,173,112);
  const arm=pivotAt(upper,shoulder,waist),fore=pivotAt(arm,elbow,shoulder);arms.push(arm);arm.userData.fore=fore;arm.userData.elbow=fore.position.clone();
  piece(arm,shoulder,mat.silver,[[75,49,117,83,144,12],[86,42,114,80,143,11],[146,29,91,81,140,8],[162,27,86,82,139,7],[169,31,84,85,137,6]]);
  piece(arm,shoulder,mat.carbon,[[29,68,82,103,123],[31,57,96,96,132],[37,47,104,83,145],[51,38,112,71,155],[68,34,115,62,158],[88,33,111,60,157,14],[101,35,108,65,152,18],[103,39,106,69,149,17]]);
  piece(arm,shoulder,mat.joints,[[153,31,81,86,138],[162,26,84,83,140],[188,23,75,82,140],[200,30,72,88,134]]);
  piece(fore,elbow,mat.blue,[[173,10,70,76,132,15,1,-12],[179,8,72,76,142,13,0,-10],[203,3,74,72,147],[233,1,72,69,143],[266,1,68,67,138],[292,3,64,66,132],[296,5,61,67,130,2]]);
  piece(fore,elbow,mat.rim,[[294,4,63,66,132,2],[299,4,61,67,131,2],[302,7,60,69,128,2]]);
  piece(fore,elbow,mat.joints,[[297,10,58,72,126],[310,11,58,71,126],[316,15,54,75,123]]);
  piece(fore,elbow,mat.blue,[[310,7,57,65,123],[314,4,61,61,127],[341,4,64,57,125],[353,6,61,56,119],[362,12,63,61,117],[371,24,47,66,110]],{corners:.48,n:20});
  for(let j=0;j<4;j++){
   const x=10+j*12,y=351+Math.sin(j*pi/3)*5;
   piece(fore,elbow,mat.blue,[[y-7,x-5,x+8,57+j*2,92],[y-3,x-7,x+9,54+j*2,98],[y+10,x-6,x+9,55+j*2,107],[y+17,x,x+8,63+j*2,102]],{corners:.55,n:12});
  }
  piece(fore,elbow,mat.blue,[[322,49,62,74,114],[330,48,69,65,111],[344,54,72,60,102],[349,56,67,60,95]],{corners:.65,n:16});
 }
 const h=pivotAt(upper,V(0,6.30,0),waist);
 const craft=helmet(h,helmetFinish());
 return {root,upper,waistY:waist.y,h,craft,legs,knees,ankles,arms,chest};
}
// The front elevation is traced in reference-image pixels. Depth and joint centres
// remain independent, so the same pieces can move and be viewed from any angle.
const k7Unit=.004, k7Floor=2234, k7Axis=910;
const k7Steel=alloy(0x88848a,.58,.39), k7Shadow=alloy(0x39353a,.68,.39),
 k7Shell=alloy(0x797b68,.51,.47), k7Rim=alloy(0xd4d1c9,.79,.29),
 k7Blade=alloy(0x929bab,.70,.35), k7Black=alloy(0x27262a,.52,.44),
 k7Vent=alloy(0xedac1c,.41,.38), k7Eye=alloy(0xff1531,.15,.24,0xfc0022);
function refFrame(p,sign,cx,cy){
 const x=px=>sign*(cx-px)*k7Unit,y=py=>(cy-py)*k7Unit;
 return {x,y,at:(px,py,z)=>V(x(px),y(py),z),
  panel:(m,points,z,depth,edge=.014)=>plate(p,m,points.map(([px,py])=>[x(px),y(py)]),z,depth,edge)};
}
function k7Crescent(parent,s){
 const g=group(parent),f=refFrame(g,s,391,541);
 const outside=[[696,265],[650,213],[581,171],[500,147],[413,155],[328,201],[248,292],[196,429],[198,585],[248,740],[333,855],[464,936]];
 const ridge=[[696,265],[637,222],[562,190],[505,187],[427,212],[352,269],[296,365],[269,481],[270,586],[305,717],[362,816],[464,936]];
 const inside=[[696,265],[640,239],[586,228],[537,233],[478,252],[421,295],[374,352],[335,460],[324,559],[341,677],[388,803],[464,936]];
 f.panel(k7Blade,[...outside,...inside.slice(1,-1).reverse()],-.10,.18,.009);
 // Joined bevel strips share the same 3D crest, producing a real specular ridge.
 const xyz=[],idx=[];
 for(let i=0;i<outside.length;i++){
  for(const [curve,z] of [[outside,.09],[ridge,.19],[inside,.085]]){
   const [px,py]=curve[i];xyz.push(f.x(px),f.y(py),i===0||i===outside.length-1?.09:z);}
  if(i){const j=i*3;for(let k=0;k<2;k++)idx.push(j+k-3,j+k,j+k-2,j+k-2,j+k,j+k+1);}
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geo.setIndex(s===-1?idx:idx.slice().reverse());geo.computeVertexNormals();
 mesh(g,geo,k7Rim);
 for(const [px,py] of [[550,209],[446,239],[354,322],[298,465],[299,626],[351,773]]){
  const rivet=cyl(g,k7Steel,f.x(px),f.y(py),.148,.041,.047,.045,8);rivet.rotation.x=pi/2;}
 return g;
}
// Bake rigid details together per pivot and finish. Eye emitters, moving jaws
// and the two removable blades retain independent transforms.
function batchArmor(owner,protectedNodes){
 const buckets=new Map(),inverse=owner.matrixWorld.clone().invert();
 function collect(node){
  if(protectedNodes.has(node))return;
  if(node.isMesh&&!node.children.length){
   const geo=node.geometry.index?node.geometry.toNonIndexed():node.geometry.clone();
   geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,node.matrixWorld));
   const parts=buckets.get(node.material)||[];parts.push({node,geo});buckets.set(node.material,parts);
  }
  for(const child of node.children)collect(child);
 }
 for(const child of owner.children)collect(child);
 for(const [mat,parts] of buckets){
  if(parts.length===1){parts[0].geo.dispose();continue;}
  const positions=[],normals=[];
  for(const {node,geo} of parts){
   positions.push(...geo.attributes.position.array);normals.push(...geo.attributes.normal.array);
   geo.dispose();node.removeFromParent();
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3));mesh(owner,geo,mat);
 }
}
// Eight-corner armoured boot with a forward-sloping instep.
function k7Boot(p,m,rings){
 const pos=[],idx=[],corners=[[-.64,1],[.64,1],[1,.62],[1,-.65],[.65,-1],[-.65,-1],[-1,-.65],[-1,.62]];
 for(const [y,w,d,z] of rings)for(const [x,q] of corners)pos.push(x*w,y,z+q*d);
 for(let n=1;n<rings.length;n++)for(let i=0;i<8;i++){
  const a=(n-1)*8+i,b=(n-1)*8+(i+1)%8;idx.push(a,b,a+8,b,b+8,a+8);
 }
 const end=(rings.length-1)*8;for(let i=1;i<7;i++)idx.push(end,end+i,end+i+1,0,i+1,i);
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(idx);
 const flat=geo.toNonIndexed();flat.computeVertexNormals();return mesh(p,flat,m);
}
function beast(p){
 const root=group(p),legs=[],arms=[],blades=[],sockets=[],jaws=[],eyes=[];
 const y=py=>(k7Floor-py)*k7Unit;
 shell(root,k7Shell,0,0,0,[[0,y(1320)],[1.10,y(1320)],[1.17,y(1295)],[1.18,y(1000)],[1.12,y(947)],[.93,y(883)],[.65,y(837)],[.34,y(818)],[0,y(815)]],.86);
 shell(root,k7Steel,0,0,0,[[0,y(1500)],[.96,y(1500)],[1.01,y(1480)],[1.01,y(1400)],[.91,y(1394)],[.91,y(1285)],[0,y(1285)]],.87);
 cyl(root,k7Black,0,y(1540),0,.97,.54,.48,10).scale.z=.79;
 const round=new T.SphereGeometry(1,14,9);
 const core=ball(root,ember.clone(),0,y(1224),1.01,.27,.27,.14);core.visible=false;
 for(const s of [-1,1]){
  const f=refFrame(root,s,k7Axis,k7Floor);
  const vent=group(root,f.x(803),y(1121),.96);vent.rotation.y=s*.32;
  box(vent,k7Steel,0,0,0,.405,.64,.13);box(vent,k7Black,0,0,.074,.313,.51,.035);
  for(let j=0;j<5;j++)box(vent,k7Vent,0,-.196+.099*j,.11,.26,.076,.064).rotation.x=.26;
  const stack=cyl(root,k7Black,f.x(807),y(768),-.46,.165,.184,1.23,16);
  cyl(stack,k7Shadow,0,.29,0,.18,.22,.12,16);
  const mouth=cyl(stack,k7Black,0,.63,0,.158,.16,.07,16);mouth.rotation.x=.28;
  cyl(mouth,black,0,.038,0,.133,.133,.012,16);
  // Articulated legs and arms are drawn in the same elevation as the hull.
  const leg=group(root,f.x(701),y(1502),0),l=refFrame(leg,s,701,1502);legs.push(leg);
  rod(leg,k7Steel,l.at(699,1510,0),l.at(652,1763,.01),.31,.37,12);
  ball(leg,k7Shadow,l.x(651),l.y(1750),0,.33,.32,.31);
  const shin=cyl(leg,k7Black,l.x(635),l.y(1901),0,.40,.54,1.22,7);shin.scale.z=.87;shin.rotation.z=-s*.095;
  l.panel(k7Shadow,[[574,1664],[643,1678],[697,1759],[656,1835],[567,1826],[543,1766]],.20,.16);
  const foot=group(leg,l.x(605),l.y(2233),.17);foot.rotation.y=s*.14;
  k7Boot(foot,k7Black,[[.00,.63,.90,.16],[.16,.63,.90,.16],[.20,.59,.86,.16]]);
  k7Boot(foot,k7Shadow,[[.18,.57,.82,.16],[.35,.55,.75,.12],[.59,.46,.46,-.05],[.66,.38,.34,-.14]]);
  ball(foot,k7Black,0,.53,-.21,.42,.35,.41);
  const arm=group(root,f.x(529),y(1066),0),a=refFrame(arm,s,529,1066);arms.push(arm);
  ball(arm,k7Steel,0,0,0,.395,.44,.40);
  rod(arm,k7Steel,a.at(510,1111,0),a.at(421,1296,.04),.30,.315,16);
  rod(arm,k7Shadow,a.at(475,1183,.01),a.at(460,1213,.02),.317,.317,16);
  rod(arm,k7Steel,a.at(423,1272,.05),a.at(307,1621,.13),.47,.50,18);
  for(const [x1,y1,x2,y2,r] of [[423,1272,412,1309,.49],[316,1560,302,1607,.52]])
   rod(arm,k7Shadow,a.at(x1,y1,.07),a.at(x2,y2,.09),r,r,18);
  ball(arm,k7Black,a.x(295),a.y(1636),.12,.43,.28,.39);
  for(const [bx,by,bz,tx,ty,tz] of [[219,1674,.12,147,1948,.29],[279,1658,.34,193,1910,.63],[370,1685,.10,306,1972,.32]])
   rod(arm,k7Shadow,a.at(tx,ty,tz),a.at(bx,by-35,bz),.19,.005,9);
  const neckA=f.at(777,924,.0),neckB=f.at(675,793,.26);
  rod(root,k7Black,neckA,neckB,.35,.39);rod(root,k7Steel,neckA.clone().lerp(neckB,.19),neckA.clone().lerp(neckB,.55),.39,.40);
  const head=group(root,f.x(612),y(799),.27),h=refFrame(head,s,612,799);
  // A tapered muzzle projects forward of the hinge. Each crown facet catches
  // the light differently when the camera or the boss turns.
  head.rotation.y=s*.13;
  const skull=[[459,758],[505,694],[592,668],[689,657],[759,695],[774,795],[728,839],[471,855]];
  h.panel(k7Steel,skull,-.45,.88,.035);
  const facet=(points,mat)=>{
   const coords=points.map(([x,y,z])=>h.at(x,y,z)),geo=new T.BufferGeometry();
   geo.setFromPoints(coords);
   const index=[];for(let i=1;i<coords.length-1;i++)index.push(0,i,i+1);
   if(coords[1].clone().sub(coords[0]).cross(coords[2].clone().sub(coords[0])).z<0)index.reverse();
   geo.setIndex(index);geo.computeVertexNormals();mesh(head,geo,mat);
  };
  facet([[461,761,.59],[505,694,.53],[591,668,.47],[540,765,.72]],k7Blade);
  facet([[461,761,.59],[540,765,.72],[547,848,.70],[472,850,.58]],k7Steel);
  facet([[540,765,.72],[591,668,.47],[689,657,.44],[670,723,.55]],k7Steel);

  h.panel(k7Black,[[561,774],[677,733],[682,788],[566,813]],.44,.026);
  const eye=box(head,k7Eye,h.x(616),h.y(777),.50,.298,.063,.05);eye.rotation.z=-s*.32;eyes.push(eye);
  h.panel(k7Steel,[[556,658],[658,626],[660,660],[559,681]],-.20,.57);
  h.panel(k7Rim,[[582,650],[613,547],[653,627]],-.12,.33,.008);
  h.panel(k7Black,[[480,843],[705,817],[675,927],[502,978]],-.16,.45);
  const jaw=group(head,h.x(714),h.y(839),0),j=refFrame(jaw,s,714,839);jaws.push(jaw);
  j.panel(k7Steel,[[707,798],[752,802],[745,902],[683,959],[593,1014],[494,1018],[479,965],[587,958],[676,911]],-.16,.65,.024);
  const hinge=cyl(head,k7Blade,h.x(742),h.y(830),.50,.138,.15,.12,12);hinge.rotation.x=pi/2;
  for(let t=0;t<4;t++){
   const x=481+t*50,yt=854-t*6,yb=962-t*11;
   h.panel(k7Rim,[[x,yt],[x+38,yt-5],[x+21,yt+28]],.26,.17,.004);
   j.panel(k7Rim,[[x+7,yb],[x+17,yb-31],[x+41,yb-5]],.37,.15,.004);}
  const socket=group(head,h.x(391),h.y(541),-.28);
  sockets.push(socket);blades.push(k7Crescent(socket,s));
 }
 root.traverse(o=>{if(o.geometry===ballGeo)o.geometry=round;});
 root.updateWorldMatrix(true,true);
 const pivots=[root,...legs,...arms,...jaws,...blades],stop=new Set([...pivots,...eyes,core]);
 // Skipping the blade itself leaves its socket on the head during flight.
 for(const pivot of pivots)batchArmor(pivot,stop);
 return {root,legs,arms,blades,sockets,jaws,eyes,core};
}
