import * as THREE from './vendor/three.module.min.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';
import {RoomEnvironment} from './vendor/RoomEnvironment.js';
import {OrbitControls} from './vendor/OrbitControls.js';
const $=id=>document.getElementById(id);const params=new URLSearchParams(location.search),embedded=params.get('embed')==='hero';if(embedded)document.body.classList.add('hero-embed');const mobile=params.get('mobile')==='1'||/Android/i.test(navigator.userAgent)||(matchMedia('(pointer: coarse)').matches&&Math.min(screen.width,screen.height)<=900);const texSize=mobile&&embedded?768:1024;let embedToken=0;if(mobile)document.body.classList.add('mobile-performance');
const items=[
 {key:'tee',code:'FL-101',name:'Photo Print T-Shirt',price:199,desc:'Draped fabric with natural folds, a finished neckline and sleeve hems. The artwork follows the actual chest surface.',photo:'../photos/FL-101-1.jpg',crop:[.33,.327,.686,.863],base:'#f4f2ed',kind:'cloth',author:'Tabbuso',source:'https://sketchfab.com/3d-models/tshirt-5a21282b2e454d1696547148f617d3d0'},
 {key:'mug',code:'FL-200',name:'Customised Mug',price:149,desc:'A detailed ceramic vessel with a curved handle and fitted cylindrical print. The original sample graphic and coffee insert have been removed from the preview.',photo:'../photos/FL-200-2.jpg',crop:[.277,.235,.643,.84],base:'#f7f5f1',kind:'ceramic',author:'whyniero',source:'https://sketchfab.com/3d-models/mug-04d0553202d34b299bc0bf43025b6ef8'},
 {key:'frame',code:'FL-104',name:'Family A4 Photo Frame',price:0,desc:'A detailed portrait frame with bevelled moulding, mat, separate picture surface and subtle glass finish.',photo:'../photos/FL-104-1.jpg',artPhoto:'../photos/FL-104-2.jpg',crop:[.245,.19,.746,.808],base:'#303134',kind:'wood',author:'Dylan Dreyer Varsics',source:'https://sketchfab.com/3d-models/3d-architecture-photo-frame-33bedcb0e2064a3a97c19658e254af74'}
];
const sku=params.get('sku');if(sku&&/^(FL|Fl)-\d{3}$/.test(sku)){const d=items.find(x=>x.key===params.get('model'));if(d){const variants=Object.fromEntries(window.FLAYORA_CATALOGUE_V7.filter(p=>p.studio.detailed&&p.studio.type===d.key).map(p=>[p.code,[p.name,p.price]]));if(variants[sku]){d.code=sku;[d.name,d.price]=variants[sku];if(sku==='FL-112')d.base='#24242a';if(sku!=='FL-101'&&sku!=='FL-200'&&sku!=='FL-104'){d.photo='../photos/'+sku+(['FL-111','FL-112'].includes(sku)?'-0.jpg':'-1.jpg');delete d.artPhoto;d.crop=({'FL-102':[.319,.399,.424,.615],'FL-103':[.322,.351,.681,.808],'FL-105':[.115,.057,.866,.872],'FL-106':[.094,.228,.915,.764],'FL-107':[.204,.065,.817,.942],'FL-111':[.351,.337,.833,.890],'FL-112':[.345,.340,.765,.722]})[sku]||d.crop;const style=window.FLAYORA_CATALOGUE_V7.find(p=>p.code===sku).studio;
if(sku==='FL-116'){
  d.photo='../photos/FL-116-0.jpg';d.artPhoto='../photos/family-led.webp';
  d.base=style.fabric;d.desc='Try the backlight on the sample portrait or choose a photo of your own.';
}
if(style.printCrop){
  d.photo='../photos/'+sku+'-'+style.photoIndex+'.jpg';
  d.crop=style.printCrop;
  d.base=style.fabric;
  d.desc='Preview your jersey on the draped T-shirt model. Check the catalogue photos for the exact cut.';
}
if(sku==='FL-105'){d.artPhoto='../photos/FL-105-2.jpg';d.crop=[.098,.05,.903,.947]}if(sku==='FL-107'){d.artPhoto='../photos/FL-107-2.jpg';d.crop=[.148,.121,.842,.918]}}}}}
let current=0,serial=0,model=null,renderer,scene,camera,controls,env,shadow,lights=[],active=false,showPrint=true,showPhoto=false,spin=false,dirty=true,visible=true,suspended=embedded,last=0,lastFrame=0,renderCost=0,rotationTarget=null,texture=null,defaultTexture=null,weave=null,loading=false,frameDistance=6,rawAsset=null,uploadSerial=0;
let customImage=null;const printSize={value:new THREE.Vector2(.80,1.19)},wrapMode={value:0};const loader=new GLTFLoader(),reduced=matchMedia('(prefers-reduced-motion: reduce)'),printUniform={value:1},textureUniform={value:null};
const renderRequest=()=>{dirty=true};let disposing=false,raf=0,pixelRatio=1;
const state={ready:false,asset:null,texture:false,errors:[],triangles:0};window.FLAYORA_V81=state;
function destroy(obj){if(!obj)return;obj.traverse(o=>{if(o.isMesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose()}})}
function makeShadow(){const c=document.createElement('canvas');c.width=c.height=128;let x=c.getContext('2d'),g=x.createRadialGradient(64,64,4,64,64,63);g.addColorStop(0,'rgba(49,38,27,.32)');g.addColorStop(.42,'rgba(49,38,27,.16)');g.addColorStop(1,'rgba(49,38,27,0)');x.fillStyle=g;x.fillRect(0,0,128,128);const t=new THREE.CanvasTexture(c),m=new THREE.Mesh(new THREE.PlaneGeometry(3.4,2.5),new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.y=-1.14;return m}
function init(){try{renderer=new THREE.WebGLRenderer({canvas:$('viewer'),antialias:!mobile,alpha:true,powerPreference:mobile?'low-power':'high-performance'});pixelRatio=Math.min(devicePixelRatio||1,mobile?1.35:embedded?1.25:1.5);renderer.setPixelRatio(pixelRatio);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.99;scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(34,1,.1,50);camera.position.set(1.2,.7,6);controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=!embedded;controls.dampingFactor=.11;controls.enablePan=false;controls.minDistance=2.5;controls.maxDistance=15;controls.maxPolarAngle=Math.PI*.87;controls.minPolarAngle=.12;controls.addEventListener('change',renderRequest);controls.addEventListener('start',()=>{if(spin){spin=false;syncButtons()}});if(!mobile){const pmrem=new THREE.PMREMGenerator(renderer),room=new RoomEnvironment();env=pmrem.fromScene(room,.035);scene.environment=env.texture;room.dispose();pmrem.dispose()}scene.add(new THREE.HemisphereLight(0xffffff,0xbcb3a6,mobile?.95:.56));for(const [col,intensity,pos] of [[0xffebd9,1.75,[-3,5,4]],[0xe2efff,.95,[4,3,-2]],[0xffffff,.32,[0,1,5]]]){let l=new THREE.DirectionalLight(col,intensity);l.position.set(...pos);scene.add(l);lights.push(l)}shadow=makeShadow();scene.add(shadow);const resize=()=>{let r=$('stage').getBoundingClientRect();if(r.width&&r.height){const ratio=mobile?Math.min(pixelRatio,900/Math.max(r.width,r.height)):pixelRatio;if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio);renderer.setSize(r.width,r.height,false);camera.aspect=r.width/r.height;camera.updateProjectionMatrix();if(model)fitView(false);renderRequest()}};if('ResizeObserver'in window)new ResizeObserver(resize).observe($('stage'));else window.addEventListener('resize',resize);resize();if('IntersectionObserver'in window)new IntersectionObserver(e=>{visible=e[0].isIntersecting;renderRequest()}).observe($('stage'));$('viewer').addEventListener('webglcontextlost',e=>{e.preventDefault();if(disposing)return;active=false;showPhoto=true;$('status').textContent='3D context lost · photo shown';syncButtons();if(embedded)parent.postMessage({flayora:'failed',token:embedToken},location.origin)});$('viewer').addEventListener('webglcontextrestored',()=>{if(!disposing)location.reload()});active=true;raf=requestAnimationFrame(loop)}catch(e){state.errors.push(String(e));console.warn('WebGL unavailable',e);active=false}}
function loop(t){if(disposing)return;raf=requestAnimationFrame(loop);let interval=mobile?Math.max(0,renderCost*.85-2):0;if(active&&visible&&!suspended&&!document.hidden&&!showPhoto&&t-lastFrame>=interval){let dt=Math.min(Math.max(0,(t-(lastFrame||t))/1000),.08);lastFrame=t;if(rotationTarget&&model){const spherical=new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target)),target=rotationTarget,dy=Math.atan2(Math.sin(target.yaw-spherical.theta),Math.cos(target.yaw-spherical.theta)),dp=target.phi-spherical.phi;let k=1-Math.exp(-Math.max(dt,.008)*24);spherical.theta+=dy*k;spherical.phi+=dp*k;if(Math.abs(dy)+Math.abs(dp)<.003){spherical.theta=target.yaw;spherical.phi=target.phi;rotationTarget=null}camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(spherical));dirty=true}if(spin&&model){model.rotation.y+=dt*.48;dirty=true}controls.update();if(dirty){const begin=performance.now();renderer.render(scene,camera);renderCost=renderCost*.8+(performance.now()-begin)*.2;dirty=false;if(embedded)sendAngle()}}}
let angleSent=-1,lastAngleTime=0,lastPitch=0,lastSettling=false;function sendAngle(force=false){if(!embedded||!model||!controls)return;const a=Math.round(THREE.MathUtils.radToDeg(controls.getAzimuthalAngle()-model.rotation.y)),angle=(a%360+360)%360,pitch=Math.PI/2-controls.getPolarAngle(),settling=!!rotationTarget,now=performance.now();if(force||settling!==lastSettling||((angle!==angleSent||Math.abs(pitch-lastPitch)>.015)&&now-lastAngleTime>45)){angleSent=angle;lastPitch=pitch;lastSettling=settling;lastAngleTime=now;parent.postMessage({flayora:'angle',angle,pitch,settling,token:embedToken},location.origin)}}function loadImage(url){return new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(Error('Image could not load'));im.src=url})}
function canvasTexture(c){let t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=Math.min(mobile?4:8,renderer.capabilities.getMaxAnisotropy());return t}
function drawCrop(im,d,custom=false){let c=document.createElement('canvas');c.width=texSize;c.height=texSize;let ctx=c.getContext('2d',{willReadFrequently:d.kind==='cloth'&&!custom});ctx.imageSmoothingQuality='high';if(custom){let orientation=$('orientation').value,land=orientation==='landscape'||(orientation==='auto'&&im.width>im.height),w=d.key==='mug'?22:land?29.7:21,h=d.key==='mug'?9:land?21:29.7,ratio=w/h,proof=$('proof');proof.width=Math.round(w*60);proof.height=Math.round(h*60);let p=proof.getContext('2d'),W=proof.width,H=proof.height;let fill=$('fit').value==='cover'||($('fit').value==='auto'&&d.key==='frame');if(d.key!=='tee'){p.fillStyle='#fff';p.fillRect(0,0,W,H)}let k=(fill?Math.max(W/im.width,H/im.height):Math.min(W/im.width,H/im.height))*(+$('scale').value/100),iw=im.width*k,ih=im.height*k;p.imageSmoothingQuality='high';p.drawImage(im,(W-iw)/2,(H-ih)/2,iw,ih);if(d.key==='frame'&&land){ctx.translate(texSize/2,texSize/2);ctx.rotate(-Math.PI/2);ctx.drawImage(proof,-texSize/2,-texSize/2,texSize,texSize)}else ctx.drawImage(proof,0,0,texSize,texSize);printSize.value.set(w*.032,h*.032);wrapMode.value=d.key==='mug'?1:0;if(d.key==='frame'&&model){frameLayout(land,(land?1/ratio:ratio)/(1.154718/1.771861));fitView(true)}$('dimensions').textContent=w+' × '+h+' cm · '+(d.key==='mug'?'wrap, 2 cm each side of handle':'A4 '+(land?'landscape':'portrait'))+' · concept';proof.hidden=false;$('keepRow').hidden=false;$('saveArt').disabled=false}else{let [x,y,X,Y]=d.crop;ctx.drawImage(im,x*im.width,y*im.height,(X-x)*im.width,(Y-y)*im.height,0,0,texSize,texSize)}if(d.kind==='cloth'&&!custom){let a=ctx.getImageData(0,0,texSize,texSize);for(let y=0;y<texSize;y++)for(let x=0;x<texSize;x++){let k=(y*texSize+x)*4,lo=Math.min(a.data[k],a.data[k+1],a.data[k+2]),hi=Math.max(a.data[k],a.data[k+1],a.data[k+2]);let alpha=1-Math.max(0,Math.min(1,(lo-158)/75))*Math.max(0,Math.min(1,(42-hi+lo)/34));alpha*=Math.min(1,Math.min(x,(texSize-1)-x,y,(texSize-1)-y)/16);a.data[k+3]=Math.round(alpha*255)}ctx.putImageData(a,0,0)}return canvasTexture(c)}
function teamPrint(){
  const art=document.createElement('canvas');
  art.width=art.height=texSize;
  const ctx=art.getContext('2d');
  ctx.scale(texSize/1000,texSize/1000);
  ctx.fillStyle='#101b26';ctx.textAlign='center';
  ctx.font='900 88px Arial, sans-serif';
  ctx.fillText('TEAM NAME',500,360,880);
  return canvasTexture(art);
}
async function portrait(){
  const image=await loadImage('../photos/family-led.webp');
  const c=document.createElement('canvas');
  c.width=mobile?768:1024;c.height=Math.round(c.width*297/210);
  const ctx=c.getContext('2d'),sw=image.height*297/210;
  ctx.translate(0,c.height);ctx.rotate(-Math.PI/2);
  ctx.drawImage(image,(image.width-sw)/2,0,sw,image.height,0,0,c.height,c.width);
  const t=canvasTexture(c);t.flipY=false;return t;
}
async function artwork(d){if(d.code==='FL-116')return portrait();if(d.code==='FL-118')return teamPrint();return drawCrop(await loadImage(d.artPhoto||d.photo),d)}
function fabricWeave(){if(weave)return weave;const c=document.createElement('canvas');c.width=c.height=128;let x=c.getContext('2d'),d=x.createImageData(128,128);for(let y=0;y<128;y++)for(let a=0;a<128;a++){let k=(y*128+a)*4,v=128+16*Math.cos(a*Math.PI/2)+13*Math.cos(y*Math.PI/2)+6*Math.cos((a+y)*Math.PI/2);d.data[k]=d.data[k+1]=d.data[k+2]=v;d.data[k+3]=255}x.putImageData(d,0,0);weave=new THREE.CanvasTexture(c);weave.wrapS=weave.wrapT=THREE.RepeatWrapping;weave.repeat.set(6,6);return weave}
// Project the print from normalized object-space positions, not an overlay mesh.
// The mug print uses a cylindrical coordinate and an explicit body-radius mask;
// the shirt print is limited to the front torso. Geometry and shadows remain intact.
const teamStyle={value:0};
function printMaterial(m,kind){m.customProgramCacheKey=()=>`flayora81-${kind}`;m.onBeforeCompile=shader=>{shader.uniforms.teamStyle=teamStyle;shader.uniforms.printTex=textureUniform;shader.uniforms.printEnabled=printUniform;shader.uniforms.printSize=printSize;shader.uniforms.wrapMode=wrapMode;shader.vertexShader='varying vec3 vPrintPosition;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvPrintPosition = position;');let projection=kind==='cloth'?`vec2 printUV=vec2(vPrintPosition.x/printSize.x+.5,(vPrintPosition.y-.125)/printSize.y+.5);float allowed=smoothstep(.10,.18,vPrintPosition.z);
if(teamStyle>.5 && printEnabled>.5){
  float across=abs(vPrintPosition.x);
  float fade=smoothstep(-.18,.66,vPrintPosition.y+.16*across);
  diffuseColor.rgb=mix(vec3(.90,.93,.94),diffuseColor.rgb,fade);
  float stripe=1.-smoothstep(.009,.019,abs(vPrintPosition.y-.58+.27*across));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.03,.12,.14),.75*stripe);
}`:`float a=atan(vPrintPosition.x,vPrintPosition.z);float r=length(vPrintPosition.xz);vec2 printUV=vec2(a/1.65+.5,(vPrintPosition.y+.62)/1.24);float allowed=smoothstep(.72,.77,r)*(1.-smoothstep(.835,.865,r))*smoothstep(.02,.12,vPrintPosition.z);if(wrapMode>.5){float arc=mod(a-1.5707963+6.2831853,6.2831853);printUV=vec2((arc-6.2831853*2./26.)/(6.2831853*22./26.),vPrintPosition.y/1.74+.5);allowed=smoothstep(.72,.77,r)*(1.-smoothstep(.835,.865,r));}`;shader.fragmentShader='varying vec3 vPrintPosition; uniform float teamStyle; uniform sampler2D printTex; uniform float printEnabled; uniform vec2 printSize; uniform float wrapMode;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>\n${projection}\nfloat inside=step(0.,printUV.x)*step(printUV.x,1.)*step(0.,printUV.y)*step(printUV.y,1.);vec4 ink=texture2D(printTex,clamp(printUV,0.,1.));diffuseColor.rgb=mix(diffuseColor.rgb,ink.rgb,ink.a*allowed*inside*printEnabled);`)};m.needsUpdate=true}
const lightButton=$('ledSwitch');
let lampOn=true, lightFrame=0, brightness=1;
try{lampOn=sessionStorage.getItem('flayora-led')!=='off'}catch{}
function ledSelected(){return (embedded?appliedCode:items[current]?.code)==='FL-116'}
function illuminate(value){
  brightness=value;
  if(!model)return;
  model.traverse(part=>{
    const mat=part.material;
    if(!part.isMesh||mat.name!=='FRAME_ART')return;
    const led=ledSelected()&&!!mat.map;
    const source=led?mat.map:null;
    if(!!mat.emissiveMap!==!!source)mat.needsUpdate=true;
    mat.emissiveMap=source;
    mat.emissive.setHex(led?0xfff2dc:0);
    mat.emissiveIntensity=led?value*1.12:0;
    if(led)mat.color.setScalar(.065+.27*value);
    else mat.color.set(mat.map?0xffffff:0xf6f3ed);
  });
  renderRequest();
}
function refreshLight(animated=false){
  const enabled=ledSelected()&&active&&showPrint&&!showPhoto&&!loading&&!!texture;
  lightButton.hidden=embedded||!enabled;
  lightButton.setAttribute('aria-checked',String(lampOn));
  lightButton.querySelector('span').textContent=lampOn?'Light on':'Light off';
  document.body.classList.toggle('led-lit',enabled&&lampOn);
  $('stage').classList.toggle('led-preview',!embedded&&ledSelected()&&!showPhoto);
  $('stage').classList.toggle('led-lit',enabled&&lampOn);
  cancelAnimationFrame(lightFrame);
  const end=lampOn?1:0,from=brightness,start=performance.now();
  if(!animated||reduced.matches||!enabled){illuminate(end);return}
  function step(now){
    const u=Math.min(1,Math.max(0,(now-start)/320));
    illuminate(from+(end-from)*u*u*(3-2*u));
    if(u<1)lightFrame=requestAnimationFrame(step);
  }
  lightFrame=requestAnimationFrame(step);
}
lightButton.onclick=()=>{
  lampOn=!lampOn;
  try{sessionStorage.setItem('flayora-led',lampOn?'on':'off')}catch{}
  refreshLight(true);
};
function setTexture(t){teamStyle.value=(embedded?appliedCode:items[current]?.code)==='FL-118'&&!customImage?1:0;texture=t;textureUniform.value=t;if(model)model.traverse(o=>{if(o.isMesh&&o.material.name==='FRAME_ART'){const next=showPrint?t:null,changed=!!o.material.map!==!!next;o.material.map=next;if(t&&t.flipY){t.flipY=false;t.needsUpdate=true}o.material.color.set(next?0xffffff:0xf6f3ed);if(changed)o.material.needsUpdate=true}});printUniform.value=showPrint&&t?1:0;state.texture=!!t;refreshLight();renderRequest()}
function setPrint(){setTexture(texture)}
function syncButtons(){refreshLight();if(embedded)parent.postMessage({flayora:'spinState',spin,token:embedToken},location.origin);$('spin').setAttribute('aria-pressed',String(spin));$('spin').textContent=spin?'Pause rotation':'Auto rotate';$('print').setAttribute('aria-pressed',String(showPrint));$('print').textContent=showPrint?'Fitted print':'Blank product';$('photo').setAttribute('aria-pressed',String(showPhoto));$('photo').textContent=showPhoto?'Return to 3D':'Photo reference';$('viewer').hidden=showPhoto||!active;$('fallback').hidden=active&&!showPhoto;for(let id of ['reset','spin','print','lighting','finish','artUpload','artReset'])$(id).disabled=!active||showPhoto||loading;$('photo').disabled=!active;$('download').setAttribute('aria-disabled',String(loading||!rawAsset))}
function frameLayout(landscape,scale){
 const g=model.children[0];
 g.rotation.z=landscape?-Math.PI/2:0;g.scale.x=scale;
 model.updateMatrixWorld(true);
 const box=new THREE.Box3().setFromObject(g);
 g.position.sub(box.getCenter(new THREE.Vector3()));
 model.updateMatrixWorld(true);
 model.userData.bounds=new THREE.Box3().setFromObject(model);
 shadow.position.y=model.userData.bounds.min.y-.018;
}
function sampleFrame(code){
 const led=code==='FL-116';
 frameLayout(led,led?(210/297)/(1.154718/1.771861):1);
 $('orientation').value=led?'landscape':'auto';
}
function fitView(reset=true){if(!active||!model)return;let box=model.userData.bounds,sz=box.getSize(new THREE.Vector3()),tan=Math.tan(THREE.MathUtils.degToRad(camera.fov/2)),aspect=Math.max(.4,camera.aspect);frameDistance=Math.max(sz.y/(2*tan),Math.max(sz.x,sz.z)/(2*tan*aspect))*1.23+Math.max(sz.x,sz.z)*.19;if(reset){camera.position.set(frameDistance*.19,frameDistance*.14,frameDistance);controls.target.set(0,0,0);model.rotation.set(0,0,0)}else if(camera.position.length()<frameDistance*.7)camera.position.normalize().multiplyScalar(frameDistance);controls.minDistance=frameDistance*.55;controls.maxDistance=frameDistance*2.2;controls.update();renderRequest()}
async function assetBytes(d){const url='models/'+d.key+'.glb';if(d.key!=='tee'){let r=await fetch(url);if(!r.ok)throw Error('Asset HTTP '+r.status);return r.arrayBuffer()}
 if(!('DecompressionStream'in window))throw Error('Browser needs native gzip support for the shirt');let chunks=await Promise.all(Array.from({length:8},async(_,i)=>{let r=await fetch('models/tee.glb.gz.part'+String(i).padStart(2,'0'));if(!r.ok)throw Error('Shirt asset chunk '+i+' HTTP '+r.status);return r.arrayBuffer()}));let b=await new Response(new Blob(chunks).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();if(b.byteLength!==5417392)throw Error('Shirt size mismatch');return b}
function parseGLB(b){const d=new DataView(b);if(d.getUint32(0,true)!==0x46546c67||d.getUint32(8,true)!==b.byteLength)throw Error('Invalid GLB');return loader.parseAsync(b,location.href)}
function adapt(g,d){const root=new THREE.Group();root.add(g);g.traverse(o=>{if(!o.isMesh)return;let m=o.material,role=m.name;if(role==='MUG_INTERIOR'){o.visible=false;return}if(role==='MUG_BODY'){m.roughness=.22;m.metalness=0;m.envMapIntensity=.92;m.color.set(d.base);printMaterial(m,'ceramic')}else if(role==='SHIRT_CLOTH'){m.roughness=.94;m.metalness=0;m.color.set(d.base);m.envMapIntensity=.46;if(!mobile){m.bumpMap=fabricWeave();m.bumpScale=.0025;}printMaterial(m,'cloth')}else if(role==='FRAME_BODY'){m.color.set(d.base);m.roughness=.39;m.metalness=.02;m.envMapIntensity=.8}else if(role==='FRAME_GLASS'){m.transparent=true;m.opacity=.035;m.depthWrite=false;o.renderOrder=3}else if(role==='FRAME_ART'){m.roughness=.68;m.metalness=0}});let b=new THREE.Box3().setFromObject(g),center=b.getCenter(new THREE.Vector3());g.position.sub(center);root.updateMatrixWorld(true);root.userData.bounds=new THREE.Box3().setFromObject(root);return root}
async function choose(i){const n=++serial;++uploadSerial;let d=items[i];current=i;configureOrder(d);customImage=null;wrapMode.value=0;printSize.value.set(.80,1.19);$('proof').hidden=true;$('saveArt').disabled=true;$('dimensions').textContent='';$('orientation').disabled=d.key==='mug';spin=false;showPrint=true;showPhoto=false;loading=true;state.ready=false;state.asset=d.key;state.texture=false;state.triangles=0;rawAsset=null;$('artUpload').value='';$('code').textContent=d.code+' / '+d.kind;$('name').textContent=d.name;$('price').textContent=d.price?'₹'+d.price:'Request a quote';$('description').textContent=d.desc;$('assetLabel').textContent='FORM / 0'+(i+1);$('reference').src=d.photo;$('fallback').src=d.photo;$('finish').value=d.base;$('details').href='../product.html?sku='+encodeURIComponent(d.code);$('creditAuthor').textContent=d.author;$('creditAuthor').href=d.source;$('artStatus').textContent='Sample artwork · local preview only';for(let [j,b] of [...$('tabs').children].entries())b.setAttribute('aria-pressed',String(j===i));syncButtons();if(!active){loading=false;showPhoto=true;$('status').textContent='Photo fallback · WebGL unavailable';syncButtons();if(embedded)parent.postMessage({flayora:'failed'},location.origin);return}if(model){scene.remove(model);destroy(model);model=null}if(texture&&texture!==defaultTexture)texture.dispose();defaultTexture?.dispose();defaultTexture=null;texture=null;textureUniform.value=null;renderRequest();$('status').textContent='Preparing your preview…';try{const [bytes,t]=await Promise.all([assetBytes(d),artwork(d).catch(()=>null)]);if(n!==serial){t?.dispose();return}const g=await parseGLB(bytes);if(n!==serial){destroy(g.scene);t?.dispose();return}rawAsset=embedded&&mobile?null:bytes;defaultTexture=t;model=adapt(g.scene,d);if(d.key==='frame')sampleFrame(d.code);model.traverse(o=>{if(o.isMesh&&o.visible)state.triangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3});scene.add(model);shadow.position.y=model.userData.bounds.min.y-.018;setTexture(t);fitView();loading=false;state.ready=true;if(embedded){if(!mobile)renderer.render(scene,camera);controls.addEventListener('change',()=>sendAngle());parent.postMessage({flayora:'ready',kind:d.key},location.origin)}$('status').textContent=t?'PRINT PREVIEW':'BLANK PRODUCT';syncButtons();renderRequest()}catch(e){state.errors.push(String(e));console.error(e);if(n===serial){loading=false;showPhoto=true;$('status').textContent='3D loading failed · photo shown';syncButtons();if(embedded)parent.postMessage({flayora:'failed'},location.origin)}}}
items.forEach((d,i)=>{let b=document.createElement('button');b.textContent=['T-shirt','Ceramic mug','Photo frame'][i];b.onclick=()=>{if(i!==current&&(!customImage||confirm('Switch products and discard this photo layout?')))choose(i)};$('tabs').append(b)});
$('reset').onclick=()=>{spin=false;fitView();syncButtons()};$('spin').onclick=()=>{spin=!spin;syncButtons()};$('print').onclick=()=>{showPrint=!showPrint;setPrint();syncButtons()};$('photo').onclick=()=>{showPhoto=!showPhoto;syncButtons();renderRequest()};$('lighting').onchange=()=>{if(!active)return;let cool=$('lighting').value==='cool';lights[0].color.set(cool?0xffffff:0xffebd9);lights[1].color.set(cool?0xe3f1ff:0xe2efff);renderer.toneMappingExposure=cool?.92:.99;renderRequest()};$('finish').oninput=()=>{if(!model)return;model.traverse(o=>{if(o.isMesh&&['SHIRT_CLOTH','MUG_BODY','FRAME_BODY'].includes(o.material.name))o.material.color.set($('finish').value)});renderRequest()};$('artUpload').onchange=async()=>{let f=$('artUpload').files[0],n=++uploadSerial,id=serial;if(!f)return;if(!/^image\/(png|jpeg|webp)$/.test(f.type)||f.size>10*1024*1024){$('artStatus').textContent='Choose PNG, JPEG or WebP, up to 10 MB.';return}let u=URL.createObjectURL(f);try{let im=await loadImage(u);if(n!==uploadSerial||id!==serial||!model)return;customImage=im;let t=drawCrop(im,items[current],true);if(texture&&texture!==defaultTexture)texture.dispose();showPrint=true;setTexture(t);syncButtons();$('artStatus').textContent='Your image is fitted locally · not uploaded.'}catch(e){$('artStatus').textContent='Unable to open this image.'}finally{URL.revokeObjectURL(u)}};$('artReset').onclick=()=>{$('keepRow').hidden=true;$('keepProof').checked=false;++uploadSerial;customImage=null;wrapMode.value=0;printSize.value.set(.80,1.19);$('proof').hidden=true;$('saveArt').disabled=true;$('dimensions').textContent='';if(model&&items[current].key==='frame'){sampleFrame(items[current].code);fitView(true)}if(texture&&texture!==defaultTexture)texture.dispose();showPrint=true;setTexture(defaultTexture);$('artUpload').value='';$('artStatus').textContent='Sample artwork · local preview only';syncButtons()};$('download').onclick=e=>{e.preventDefault();if(!rawAsset)return;let u=URL.createObjectURL(new Blob([rawAsset],{type:'model/gltf-binary'})),a=document.createElement('a');a.href=u;a.download='flayora-adapted-'+items[current].key+'.glb';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)};reduced.addEventListener?.('change',()=>{if(reduced.matches){spin=false;syncButtons()}});
let artRAF=0;for(const id of ['orientation','fit','scale'])$(id).addEventListener('input',()=>{cancelAnimationFrame(artRAF);artRAF=requestAnimationFrame(()=>{if(!customImage||!model)return;let t=drawCrop(customImage,items[current],true);if(texture&&texture!==defaultTexture)texture.dispose();showPrint=true;setTexture(t);syncButtons()})});$('saveArt').onclick=()=>{if(!customImage)return;let a=document.createElement('a');a.href=$('proof').toDataURL('image/png');a.download='flayora-'+items[current].key+'-layout.png';a.click()};const modelCache=new Map(),modelJobs=new Map(),textureCache=new Map(),lateArt=new Map();let appliedToken=-1,appliedCode='',requestEpoch=0,prefetchDone=false;function send(type,data={}){if(embedded)parent.postMessage({flayora:type,token:embedToken,...data},location.origin)}
function getRoot(key){if(modelCache.has(key))return Promise.resolve(modelCache.get(key));if(modelJobs.has(key))return modelJobs.get(key);const d=items.find(x=>x.key===key);if(!d)return Promise.reject(Error('Unknown GLB model'));const job=(async()=>{let bytes=await assetBytes(d);if(disposing)throw Error('Viewer closed');let parsed=await parseGLB(bytes);if(disposing){destroy(parsed.scene);throw Error('Viewer closed')}let root=adapt(parsed.scene,d);modelCache.set(key,root);return root})().finally(()=>modelJobs.delete(key));modelJobs.set(key,job);return job}
async function getInk(code,art){
  if(textureCache.has(code))return textureCache.get(code);
  if(code==='FL-116'){
    const t=await portrait();if(disposing){t.dispose();return null}
    textureCache.set(code,t);return t;
  }
  if(code==='FL-118'){const sample=teamPrint();textureCache.set(code,sample);return sample}
  if(!art)return null;let url=art instanceof Blob?URL.createObjectURL(art):art,im;try{im=await loadImage(url)}finally{if(art instanceof Blob)URL.revokeObjectURL(url)}if(disposing)return null;if(textureCache.has(code))return textureCache.get(code);let c=document.createElement('canvas');c.width=c.height=texSize;let ctx=c.getContext('2d');ctx.imageSmoothingQuality='high';ctx.drawImage(im,0,0,texSize,texSize);let t=canvasTexture(c);textureCache.set(code,t);return t}
function trimInk(){while(textureCache.size>(mobile?5:10)){let key=[...textureCache.keys()].find(k=>k!==appliedCode&&textureCache.get(k)!==texture);if(!key)break;textureCache.get(key).dispose();textureCache.delete(key)}}
function renderNow(){if(active&&!disposing){renderer.render(scene,camera);dirty=false}}
function preload(){if(prefetchDone||mobile||navigator.connection?.saveData||mobile&&(navigator.deviceMemory||4)<4)return;prefetchDone=true;const run=async()=>{if(disposing||document.hidden)return;for(const key of ['frame','mug']){if(!modelCache.has(key))await getRoot(key).catch(()=>{});if(disposing)return;await new Promise(r=>setTimeout(r,150))}};if('requestIdleCallback'in window)requestIdleCallback(run);else setTimeout(run,1000)}
async function applyVariant(m){if(m.token<embedToken)return;embedToken=m.token;const epoch=++requestEpoch;spin=false;try{const [root,ink]=await Promise.all([getRoot(m.kind),getInk(m.code,m.art).catch(()=>null)]);if(disposing||epoch!==requestEpoch||m.token!==embedToken)return;let finalInk=ink,extra=lateArt.get(m.token);if(extra){finalInk=await getInk(m.code,extra).catch(()=>ink);if(disposing||epoch!==requestEpoch||m.token!==embedToken)return}lateArt.clear();if(model&&model!==root)scene.remove(model);model=root;if(model.parent!==scene)scene.add(model);current=items.findIndex(d=>d.key===m.kind);if(m.kind==='frame')sampleFrame(m.code);showPhoto=false;showPrint=true;printSize.value.set(.80,1.19);wrapMode.value=0;model.traverse(o=>{if(o.isMesh&&['SHIRT_CLOTH','MUG_BODY','FRAME_BODY'].includes(o.material.name)&&typeof m.base==='string')o.material.color.set(m.base)});if(m.photo)$('fallback').src=m.photo;shadow.position.y=model.userData.bounds.min.y-.018;appliedToken=m.token;appliedCode=m.code;if(m.code==='FL-116')lampOn=m.lightOn!==false;setTexture(finalInk);fitView();syncButtons();renderNow();state.ready=true;state.asset=m.kind;state.texture=!!finalInk;state.triangles=0;model.traverse(o=>{if(o.isMesh&&o.visible)state.triangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3});$('status').textContent='GLB / '+(finalInk?'FITTED ARTWORK':'BLANK');sendAngle(true);send('variantReady');trimInk();preload()}catch(e){if(epoch===requestEpoch&&!disposing){state.errors.push(String(e));send('failed',{reason:String(e)})}}}
if(embedded){window.addEventListener('message',async e=>{if(e.origin!==location.origin||e.source!==parent||disposing)return;const m=e.data||{},a=m.flayora;if(a==='frameLight'){if(m.token===embedToken&&ledSelected()){lampOn=!!m.on;refreshLight(true)}return}if(a==='dispose'){releaseViewer();return}if(a==='prepare'){if(active)getRoot(m.kind).catch(()=>{});return}if(a==='hold'||a==='cancel'){if(m.token<embedToken)return;embedToken=m.token;++requestEpoch;lateArt.clear();rotationTarget=null;spin=false;suspended=true;if(a==='hold'&&model&&showPhoto){showPhoto=false;syncButtons();renderNow()}return}if(a==='variant'){if(active)applyVariant(m);else{embedToken=m.token;send('failed')}return}if(a==='artwork'){if(m.token!==embedToken)return;if(appliedToken!==m.token){lateArt.set(m.token,m.art);return}try{const ink=await getInk(m.code,m.art);if(m.token!==embedToken||appliedToken!==m.token||disposing)return;if(ink){setTexture(ink);renderNow();trimInk()}}catch{}return}if(!model)return;if(a==='pause'){rotationTarget=null;spin=false;suspended=true;syncButtons();return}if(a==='resume'){suspended=false;lastFrame=0;renderRequest();return}if(a==='stopSpin'){spin=false;syncButtons();return}if(a==='reset'){rotationTarget=null;$('reset').click();sendAngle(true)}if(a==='spin'){rotationTarget=null;$('spin').click()}if(a==='print')$('print').click();if(a==='photo')$('photo').click();if(a==='zoomIn'||a==='zoomOut'){let offset=camera.position.clone().sub(controls.target),distance=THREE.MathUtils.clamp(offset.length()*(a==='zoomIn'?.88:1.14),controls.minDistance,controls.maxDistance);camera.position.copy(controls.target).add(offset.normalize().multiplyScalar(distance));controls.update();renderRequest()}if(a==='rotate'){spin=false;let y=Number(m.yaw),p=Number(m.pitch);if(Number.isFinite(y)&&Number.isFinite(p)){if(model.rotation.y!==0){let spherical=new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));spherical.theta-=model.rotation.y;model.rotation.y=0;camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(spherical))}rotationTarget={yaw:y,phi:THREE.MathUtils.clamp(Math.PI/2-p,controls.minPolarAngle,controls.maxPolarAngle)};renderRequest()}}});} function releaseViewer(){if(disposing)return;disposing=true;active=false;spin=false;++serial;++uploadSerial;cancelAnimationFrame(raf);cancelAnimationFrame(lightFrame);cancelAnimationFrame(artRAF);controls?.dispose();if(model)scene?.remove(model);if(embedded){for(const root of modelCache.values())destroy(root);modelCache.clear();for(const ink of textureCache.values())ink.dispose();textureCache.clear()}else{if(model)destroy(model);if(texture&&texture!==defaultTexture)texture.dispose();defaultTexture?.dispose()}model=null;weave?.dispose();env?.dispose();shadow?.material?.map?.dispose();shadow?.material?.dispose();shadow?.geometry?.dispose();rawAsset=null;customImage=null;renderer?.dispose();renderer?.forceContextLoss()}window.addEventListener('pagehide',e=>{if(!e.persisted)releaseViewer();else{spin=false;suspended=true}});window.addEventListener('pageshow',e=>{if(e.persisted){suspended=embedded;renderRequest()}});function configureOrder(d){
  const product=window.FLAYORA_CATALOGUE_V7.find(p=>p.code===d.code);
  $('studioHome').href='../index.html?product='+encodeURIComponent(d.code);
  $('studioHome').onclick=event=>{
    if((customImage||$('designNote').value.trim())&&!confirm('Return home and leave this unsaved design?'))event.preventDefault();
  };
  $('designOrder').reset();
  $('orderInfo').textContent='';
  $('keepRow').hidden=true;
  $('designOption').replaceChildren(...product.studio.opts.map(v=>new Option(v,v)));
  $('designOrder').onsubmit=event=>{
    event.preventDefault();
    if(loading){$('orderInfo').textContent='Wait for the preview to finish loading.';return}
    const key='flayora-360-v6-cart';
    const hasArtwork=customImage&&showPrint;
    const notes=[$('designNote').value.trim(),hasArtwork?'Personal photo · send artwork separately':showPrint?'Catalogue example':'Blank preview',
      'Preview colour '+$('finish').value,
      hasArtwork?[$('orientation').value,$('fit').value,$('scale').value+'%'].join(' / '):''].filter(Boolean);
    const line={code:d.code,name:product.name,price:product.price,option:$('designOption').value,
      qty:Number($('designQty').value),personalisation:notes.join(' · ')};
    try{
      const cart=JSON.parse(localStorage.getItem(key)||'[]');
      if(!Array.isArray(cart)||cart.length>=100){$('orderInfo').textContent='Review your cart before adding more items.';return}
      if(hasArtwork&&$('keepProof').checked){
        const proof=$('proof'), small=document.createElement('canvas'), ratio=300/Math.max(proof.width,proof.height);
        small.width=Math.round(proof.width*ratio);small.height=Math.round(proof.height*ratio);
        small.getContext('2d').drawImage(proof,0,0,small.width,small.height);
        line.preview='flayora-proof-'+crypto.randomUUID();
        sessionStorage.setItem(line.preview,small.toDataURL('image/jpeg',.84));
      }
      localStorage.setItem(key,JSON.stringify([...cart,line]));
    }catch{
      $('orderInfo').textContent='Unable to save the cart. Check browser storage or try without a preview.';return
    }
    $('designAdd').disabled=true;
    location.assign('../index.html?product='+encodeURIComponent(d.code)+'&action=bag');
  };
}
window.addEventListener('pageshow',()=>{$('designAdd').disabled=false});
init();if(embedded){if(active){controls.addEventListener('change',()=>sendAngle());send('boot')}else send('failed')}else choose(Math.max(0,items.findIndex(d=>d.key===params.get('model'))));
