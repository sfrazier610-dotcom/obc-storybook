/* Full KayKit scene for the default Vista look.
   Characters stay the CC0 KayKit adventurers. The land is a continuous
   mesh (vertex colors), with KayKit forest trees and grass, KayKit
   cottages, and simple original bushes, flowers, pots, reeds, and stairs.
   If WebGL is missing, the original 2D diorama stays. */
import * as THREE from "three";
import { GLTFLoader } from "./vendor/three/addons/loaders/GLTFLoader.js";
import { clone as cloneSkel } from "./vendor/three/addons/utils/SkeletonUtils.js";

function hasGL(){try{var c=document.createElement("canvas");return !!(window.WebGLRenderingContext&&(c.getContext("webgl2")||c.getContext("webgl")))}catch(e){return false}}
function still(){if(window.OBC_STILL)return true;try{if(localStorage.getItem("obcSbCalm")==="1")return true}catch(e){}return matchMedia("(prefers-reduced-motion: reduce)").matches}

function glNote(){var n=document.getElementById("w-gl-fallback");if(n)n.hidden=false}
if(!hasGL())glNote();
if(!/[?&]art=/.test(location.search)&&hasGL())boot();

var U=0.05;
function wp(x,y,h){return new THREE.Vector3((x-320)*U,(h||0),(y-208)*U)}
function hash(s){var n=2166136261;s=String(s||"x");for(var i=0;i<s.length;i++)n=Math.imul(n^s.charCodeAt(i),16777619);return n>>>0}

var ROLE={hero:"mage",amber:"rogue",scott:"knight",shanna:"rogue_hooded",abby:"barbarian",aspen:"rogue",amanda:"mage",makayla:"rogue_hooded"};
var TINT={hero:0xffffff,amber:0xfff4ea,scott:0xe7eef8,shanna:0xf3ecff,abby:0xffe8d4,aspen:0xe5f6ea,amanda:0xffe0ea,makayla:0xfff6d8,villager:0xffffff};
var MOOD={
 calm:{clip:"Idle",fx:"calm",tint:0xfff6c9,bone:"calm"},
 worried:{clip:"Idle",fx:"scribs",tint:0xb7c6dc,bone:"worried"},
 overwhelmed:{clip:"Walking_A",fx:"pack",speed:.4,tint:0xf3e4d2,bone:"over"},
 withdrawn:{clip:"Idle",fx:"cloud",tint:0xb7b6c0,bone:"away",yaw:.28},
 panicked:{clip:"Idle",fx:"panic",speed:2.6,tint:0xfff8ee,bone:"panic"},
 exhausted:{clip:"Sit_Floor_Idle",hold:.58,tint:0x8e8c98,bone:"slump"},
  help:{clip:"Idle",fx:"wave",bone:"wave",tint:0xfff3e4},
 breath:{clip:"Idle",fx:"breath",speed:.45,tint:0xfff6ea,bone:"breath"},
 support:{clip:"Idle",fx:"warm",tint:0xfff6e8,bone:"calm",friend:1},
 recover:{clip:"Cheer",fx:"glow",hold:.62,tint:0xfff2cc}
};
var GUIDE={anx:"amber",ptsd:"abby",rel:"shanna",ocd:"aspen",adhd:"aspen",ed:"scott",grief:"amanda",fog:"shanna"};
 var FOG={
 fog:{c:0xb7c3bf,n:18,f:34},
 anx:{c:0xd5e2ee,n:26,f:52},
 ptsd:{c:0xddd4e4,n:24,f:48},
 rel:{c:0xf3e4dc,n:28,f:56},
 ocd:{c:0xefe4cc,n:28,f:56},
 adhd:{c:0xe4f0d4,n:28,f:56},
 ed:{c:0xd5ebe6,n:26,f:52},
 grief:{c:0xf4e6cc,n:26,f:52},
 hub:{c:0xd7e4cc,n:30,f:62}
};

function boot(){
  var renderer=new THREE.WebGLRenderer({antialias:false,alpha:false,powerPreference:"high-performance"});
  renderer.domElement.addEventListener("webglcontextlost",function(ev){ev.preventDefault();glNote();});
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.shadowMap.enabled=false;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=0.98;
  renderer.setClearColor(0xd7e4cc,1);
  var scene=new THREE.Scene();
  var camera=new THREE.PerspectiveCamera(32,1,0.08,90);
  var sheetCam=new THREE.PerspectiveCamera(28,1,0.08,50);
  scene.add(new THREE.AmbientLight(0xfff1e2,0.62));
  var hemi=new THREE.HemisphereLight(0xfff3e4,0x6a8458,0.46);
  scene.add(hemi);
  var dir=new THREE.DirectionalLight(0xffe4c2,0.98);
  scene.add(dir);scene.add(dir.target);
  scene.fog=new THREE.Fog(0xd7e4cc,30,62);
  var world=new THREE.Group();scene.add(world);
  var actors=new THREE.Group();scene.add(actors);
  var landH=function(){return 0};
  var loader=new GLTFLoader();
  var geo={},matTex=null,chars={},shared={},pool={},fx=null,pets={},clouds=[];
  var built="",dummy=new THREE.Object3D(),ready=false;
  var ray=new THREE.Raycaster(),groundPlane=new THREE.Plane(new THREE.Vector3(0,1,0),0),hit=new THREE.Vector3();

  function prepMat(root){
    root.traverse(function(o){
      if(!o.isMesh)return;
      var mats=[].concat(o.material);
      mats.forEach(function(m){
        m.metalness=0;m.roughness=0.84;
        if(m.map)m.map.colorSpace=THREE.SRGBColorSpace;
      });
    });
  }
  function grab(gltf){
    gltf.scene.updateMatrixWorld(true);
    var found=null;
    gltf.scene.traverse(function(o){if(!found&&o.isMesh)found=o});
    if(!found)return null;
    var g=found.geometry.clone();
    g.applyMatrix4(found.matrixWorld);
    g.computeBoundingBox();
    return {geometry:g,material:found.material};
  }
  function fitChar(root){
    root.updateMatrixWorld(true);
    var box=new THREE.Box3().setFromObject(root),h=Math.max(0.001,box.max.y-box.min.y);
    root.scale.setScalar(1.62/h);
    root.updateMatrixWorld(true);
    box.setFromObject(root);
    root.position.y-=box.min.y;
    root.updateMatrixWorld(true);
    box.setFromObject(root);
    var c=box.getCenter(new THREE.Vector3());
    root.position.x-=c.x;root.position.z-=c.z;
  }
  function dress(root,role){
    root.traverse(function(o){
      var n=o.name||"";
      if(/sword|axe|bow|shield|knife|dagger|staff|wand|crossbow|quiver|throw|badge/i.test(n))o.visible=false;
      if(/helmet/i.test(n))o.visible=false;
      if(role==="hero"){if(/spellbook_open/i.test(n))o.visible=false}
      else if(/spellbook/i.test(n))o.visible=false;
      if(role==="amanda"&&/hat/i.test(n))o.visible=false;
      if(o.isMesh){o.castShadow=false;o.receiveShadow=false;o.frustumCulled=false}
    });
    var tint=TINT[role]||TINT.villager;
    root.userData.roleTint=tint;
    if(tint!==0xffffff){
      root.traverse(function(o){
        if(!o.isMesh)return;
        [].concat(o.material).forEach(function(m){if(!m.userData.base)m.userData.base=m.color.clone();m.color.copy(m.userData.base).multiply(new THREE.Color(tint))});
      });
    }
  }
  function makeFx(){
    var g=new THREE.Group();
    function sphere(col,r){return new THREE.Mesh(new THREE.SphereGeometry(r,10,8),new THREE.MeshStandardMaterial({color:col,roughness:.65,metalness:0}))}
    var cloud=new THREE.Group();
    [[0,.08,0,.36],[-.28,.16,.04,.24],[.26,.14,-.02,.22],[.02,.28,.06,.2]].forEach(function(p){var b=sphere(0xc5ced6,p[3]);b.position.set(p[0],p[1],p[2]);cloud.add(b)});
    cloud.position.set(0.15,2.48,-0.05);
    var scribs=new THREE.Group();
    for(var i=0;i<4;i++){var t=new THREE.Mesh(new THREE.TorusGeometry(.22,.04,6,16,1.5),new THREE.MeshBasicMaterial({color:0xfff6d4}));t.position.set(0.95+(i%2)*.2,1.72+i*.2,.2);t.rotation.z=-0.4+i*.65;t.rotation.y=.2;scribs.add(t)}
    var feet=new THREE.Group();
    for(var f=0;f<3;f++){var e=new THREE.Mesh(new THREE.CircleGeometry(.18,10),new THREE.MeshBasicMaterial({color:0x3a2918,transparent:true,opacity:.8}));e.rotation.x=-Math.PI/2;e.position.set(-.55,0.04,.42+f*.34);e.scale.set(1.35,.72,1);feet.add(e)}
    var split=new THREE.Group();
    [[.72,.15],[-.78,.28]].forEach(function(p){var e=new THREE.Mesh(new THREE.CircleGeometry(.4,12),new THREE.MeshBasicMaterial({color:0x141c18,transparent:true,opacity:.5}));e.rotation.x=-Math.PI/2;e.position.set(p[0],0.03,p[1]);e.scale.set(1.2,.72,1);split.add(e)});
    var pack=new THREE.Group();
    var sack=new THREE.Mesh(new THREE.SphereGeometry(.46,12,10),new THREE.MeshStandardMaterial({color:0x6b4428,roughness:.8}));
    sack.scale.set(1.05,1.15,.85);sack.position.set(.62,.9,.02);
    var roll=new THREE.Mesh(new THREE.CylinderGeometry(.11,.11,.5,8),new THREE.MeshStandardMaterial({color:0xc4a574,roughness:.75}));
    roll.rotation.z=Math.PI/2;roll.position.set(.62,1.32,.02);
    var strap=new THREE.Mesh(new THREE.BoxGeometry(.08,.55,.06),new THREE.MeshStandardMaterial({color:0x3a2a1c,roughness:.8}));
    strap.position.set(.32,1.05,.12);strap.rotation.z=-.5;pack.add(sack,roll,strap);
    var breath=new THREE.Mesh(new THREE.TorusGeometry(.82,.075,8,28),new THREE.MeshBasicMaterial({color:0x8fd48a,transparent:true,opacity:.92}));
    breath.position.set(0,1.02,.48);
    var wave=new THREE.Group();
    var skin=new THREE.MeshStandardMaterial({color:0xf2c8a4,roughness:.55});
    var sleeve=new THREE.MeshStandardMaterial({color:0x6a3058,roughness:.6});
    var up=new THREE.Mesh(new THREE.CapsuleGeometry(.07,.42,3,6),sleeve);up.position.set(-.55,1.25,.45);up.rotation.z=1.05;
    var fore=new THREE.Mesh(new THREE.CapsuleGeometry(.06,.3,3,6),skin);fore.position.set(-.95,1.55,.55);fore.rotation.z=.4;
    var palm=new THREE.Mesh(new THREE.SphereGeometry(.13,8,6),skin);palm.position.set(-1.15,1.82,.62);
    wave.add(up,fore,palm);
    var calmFx=new THREE.Group();
    var smile=new THREE.Mesh(new THREE.TorusGeometry(.05,.01,5,8,1.9),new THREE.MeshBasicMaterial({color:0x6a4030}));
    smile.position.set(0,1.16,.3);smile.rotation.z=Math.PI;calmFx.add(smile);
    [[.42,1.58,.12],[.18,1.78,.02],[-.22,1.64,.16]].forEach(function(p){var sp=sphere(0xffe7a0,.045);sp.position.set(p[0],p[1],p[2]);calmFx.add(sp)});
    var leaf=sphere(0x7fbf58,.06);leaf.scale.set(1.8,.45,.35);leaf.position.set(.5,1.48,.08);leaf.rotation.z=.6;calmFx.add(leaf);
    var worry=new THREE.Group();
    var drop=new THREE.Mesh(new THREE.SphereGeometry(.055,8,6),new THREE.MeshBasicMaterial({color:0x9fd4f0,transparent:true,opacity:.92}));
    drop.scale.set(.7,1.2,.65);drop.position.set(.38,1.48,.3);
    var drip=drop.clone();drip.scale.set(.4,.55,.4);drip.position.set(.38,1.34,.32);
    var held=new THREE.Mesh(new THREE.BoxGeometry(.36,.46,.1),new THREE.MeshStandardMaterial({color:0xc43840,roughness:.55}));
    held.position.set(0,.98,.42);
    var pages=new THREE.Mesh(new THREE.BoxGeometry(.28,.36,.03),new THREE.MeshStandardMaterial({color:0xf6f1e6,roughness:.65}));
    pages.position.set(0,.98,.48);worry.add(drop,drip,held,pages);
    var warm=new THREE.Group();
    var glow=new THREE.Mesh(new THREE.SphereGeometry(.55,14,10),new THREE.MeshBasicMaterial({color:0xffd898,transparent:true,opacity:.34,depthWrite:false}));
    glow.position.set(-.7,1.15,-.15);
    var disc=new THREE.Mesh(new THREE.CircleGeometry(.7,22),new THREE.MeshBasicMaterial({color:0xffc56a,transparent:true,opacity:.5,depthWrite:false}));
    disc.rotation.x=-Math.PI/2;disc.position.set(-.55,.05,-.1);warm.add(glow,disc);
    var leaves=new THREE.Group();
    [[-.55,1.55,.05,.7],[.52,1.48,-.08,-.6],[-.2,2.05,.12,.3],[.28,2.12,-.02,-.2],[0,1.85,.2,.1]].forEach(function(p){var leaf=sphere(0x3f8f45,.11);leaf.scale.set(2.1,.55,.4);leaf.position.set(p[0],p[1],p[2]);leaf.rotation.z=p[3];leaves.add(leaf)});
    var halo=new THREE.Group();
    var ring=new THREE.Mesh(new THREE.TorusGeometry(.9,.045,8,28),new THREE.MeshBasicMaterial({color:0xffc85a,transparent:true,opacity:.85}));
    ring.rotation.x=-Math.PI/2;ring.position.y=.05;
    for(var k=0;k<6;k++){var sp=sphere(0xffe6a0,.07);var a=k/6*6.283;sp.position.set(Math.cos(a)*1.05,.28+(k%2)*.28,Math.sin(a)*1.05);sp.userData.a=a;sp.userData.r=1.05;halo.add(sp)}
    halo.add(ring);
    [cloud,scribs,feet,split,pack,breath,leaves,halo,warm,wave,calmFx,worry].forEach(function(o){o.visible=false;g.add(o)});
    return {group:g,cloud:cloud,scribs:scribs,feet:feet,split:split,pack:pack,breath:breath,leaves:leaves,halo:halo,warm:warm,wave:wave,calm:calmFx,worry:worry};
  }
  function makePet(cat){
    var g=new THREE.Group();
    var fur=new THREE.MeshStandardMaterial({color:cat?0xe0903a:0x8a6844,roughness:.7});
    var body=new THREE.Mesh(new THREE.SphereGeometry(.28,12,10),fur);body.scale.set(1.3,.75,1);body.position.y=.28;
    var head=new THREE.Mesh(new THREE.SphereGeometry(.16,12,10),fur);head.position.set(0,.48,.16);
    var eye=new THREE.MeshStandardMaterial({color:0x2a241c,roughness:.5});
    var e1=new THREE.Mesh(new THREE.SphereGeometry(.025,8,6),eye);e1.position.set(-.06,.5,.28);
    var e2=e1.clone();e2.position.x=.06;
    g.add(body,head,e1,e2);
    if(cat){var ear=new THREE.Mesh(new THREE.ConeGeometry(.05,.1,4),fur);ear.position.set(-.08,.64,.12);var ear2=ear.clone();ear2.position.x=.08;g.add(ear,ear2);
      var cape=new THREE.Mesh(new THREE.BoxGeometry(.22,.16,.04),new THREE.MeshStandardMaterial({color:0xb43232,roughness:.6}));cape.position.set(0,.4,-.12);g.add(cape)}
    else{var collar=new THREE.Mesh(new THREE.TorusGeometry(.1,.02,6,10),new THREE.MeshStandardMaterial({color:0x2a4a88,roughness:.5}));collar.rotation.x=Math.PI/2;collar.position.set(0,.4,.05);g.add(collar)}
    g.traverse(function(o){if(o.isMesh)o.castShadow=true});
    g.scale.setScalar(.85);
    return g;
  }
  function makeSign(){
    var g=new THREE.Group(),wood=new THREE.MeshStandardMaterial({color:0x8a5a32,roughness:.8});
    var post=new THREE.Mesh(new THREE.BoxGeometry(.08,.75,.08),wood);post.position.y=.38;
    var board=new THREE.Mesh(new THREE.BoxGeometry(.62,.34,.06),new THREE.MeshStandardMaterial({color:0xf0e2c0,roughness:.7}));board.position.y=.78;
    g.add(post,board);return g;
  }
  function makeLantern(){
    var g=new THREE.Group();
    var post=new THREE.Mesh(new THREE.CylinderGeometry(.045,.055,.95,6),new THREE.MeshStandardMaterial({color:0x4a3428,roughness:.75}));post.position.y=.48;
    var lamp=new THREE.Mesh(new THREE.BoxGeometry(.24,.3,.24),new THREE.MeshStandardMaterial({color:0xffe6b0,emissive:0x000000,roughness:.45}));lamp.position.y=1.05;
    g.add(post,lamp);g.userData.lamp=lamp;return g;
  }

  var jobs=[
    ["ftree","models/kaykit/forest/gltf/Tree_2_C_Color1.gltf"],
    ["ftreeA","models/kaykit/forest/gltf/Tree_4_A_Color1.gltf"],
    ["ftreeB","models/kaykit/forest/gltf/Tree_4_B_Color1.gltf"],
    ["ftreeC","models/kaykit/forest/gltf/Tree_4_C_Color1.gltf"],
    ["fgrass","models/kaykit/forest/gltf/Grass_1_B_Color1.gltf"],
    ["fgrass2","models/kaykit/forest/gltf/Grass_2_C_Color1.gltf"],
    ["fgrass3","models/kaykit/forest/gltf/Grass_2_D_Color1.gltf"],
    ["rock","models/kaykit/med/decoration/nature/rock_single_A.gltf"],
    ["rock2","models/kaykit/med/decoration/nature/rock_single_B.gltf"],
    ["cloudbig","models/kaykit/med/decoration/nature/cloud_big.gltf"],
    ["plant","models/kaykit/med/decoration/nature/waterplant_A.gltf"],
    ["fence","models/kaykit/med/buildings/neutral/fence_wood_straight.gltf"],
    ["barrel","models/kaykit/med/decoration/props/barrel.gltf"],
    ["crate","models/kaykit/med/decoration/props/crate_A_small.gltf"],
    ["homeA","models/kaykit/med/buildings/blue/building_home_A_blue.gltf"],
    ["homeB","models/kaykit/med/buildings/yellow/building_home_B_yellow.gltf"]
  ];
  var charFiles={mage:"mage.glb",knight:"knight.glb",rogue:"rogue.glb",rogue_hooded:"rogue_hooded.glb",barbarian:"barbarian.glb"};
  var left=jobs.length+Object.keys(charFiles).length;
  function doneOne(){if(--left===0)finish()}
  jobs.forEach(function(pair){
    loader.load(pair[1],function(g){prepMat(g.scene);geo[pair[0]]=pair[0].indexOf("home")===0?g.scene:grab(g);doneOne()},undefined,doneOne);
  });
  Object.keys(charFiles).forEach(function(k){
    loader.load("models/kaykit/chars/"+charFiles[k],function(g){
      prepMat(g.scene);
      if(k==="mage")g.animations.forEach(function(c){shared[c.name]=c});
      dress(g.scene,k==="mage"?"hero":k);
      fitChar(g.scene);
      chars[k]=g.scene;
      doneOne();
    },undefined,doneOne);
  });

  function instMesh(key,max){
    var src=geo[key];if(!src)return null;
    if(src.material&&!src.material.userData.sided){src.material.side=THREE.DoubleSide;src.material.userData.sided=1}
    var m=new THREE.InstancedMesh(src.geometry,src.material,max);
    m.instanceMatrix.setUsage(THREE.StaticDrawUsage);
    m.receiveShadow=false;m.castShadow=false;
    m.count=0;m.frustumCulled=false;
    return m;
  }
  function stamp(mesh,i,x,y,z,ry,s){
    dummy.position.set(x,y,z);
    dummy.rotation.set(0,ry||0,0);
    dummy.scale.set(s||1,s||1,s||1);
    dummy.updateMatrix();
    mesh.setMatrixAt(i,dummy.matrix);
  }
  function fitH(key,h){
    var bb=geo[key]&&geo[key].geometry.boundingBox;if(!bb)return 1;
    return h/Math.max(0.001,bb.max.y-bb.min.y);
  }
  function groundY(key,s){
    var bb=geo[key].geometry.boundingBox;
    return -bb.min.y*(s||1);
  }
  var decor=null;
  function ensureDecor(){
    if(decor)return decor;
    function merge(parts){
      var pos=[],nor=[],col=[],idx=[],off=0;
      parts.forEach(function(g){
        var p=g.attributes.position,n=g.attributes.normal,c=g.attributes.color,ix=g.index;
        for(var i=0;i<p.count;i++){
          pos.push(p.getX(i),p.getY(i),p.getZ(i));
          if(n)nor.push(n.getX(i),n.getY(i),n.getZ(i));
          if(c)col.push(c.getX(i),c.getY(i),c.getZ(i));
        }
        if(ix){for(var k=0;k<ix.count;k++)idx.push(ix.getX(k)+off)}
        off+=p.count;
      });
      var g=new THREE.BufferGeometry();
      g.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));
      if(nor.length)g.setAttribute("normal",new THREE.Float32BufferAttribute(nor,3));
      if(col.length)g.setAttribute("color",new THREE.Float32BufferAttribute(col,3));
      g.setIndex(idx);g.computeBoundingBox();return g;
    }
    function shade(g,c0,c1){
      var p=g.attributes.position,col=new Float32Array(p.count*3),minY=1e9,maxY=-1e9,i;
      for(i=0;i<p.count;i++){var y=p.getY(i);if(y<minY)minY=y;if(y>maxY)maxY=y}
      var A=new THREE.Color(c0),B=new THREE.Color(c1),C=new THREE.Color();
      for(i=0;i<p.count;i++){C.copy(A).lerp(B,(p.getY(i)-minY)/((maxY-minY)||1));col[i*3]=C.r;col[i*3+1]=C.g;col[i*3+2]=C.b}
      g.setAttribute("color",new THREE.BufferAttribute(col,3));return g;
    }
    function ball(x,y,z,r,c0,c1){var g=new THREE.IcosahedronGeometry(r,1);g.translate(x,y,z);return shade(g,c0,c1)}
    function bushOf(wide,bits){
      var parts=[
        ball(0,.58,0,wide?.52:.48,0x355e2e,0x97c86a),
        ball(-.42,.46,.1,.36,0x2c5228,0x78aa50),
        ball(.44,.44,-.06,.34,0x466e38,0xa4d478),
        ball(.02,.86,.04,.28,0x5c8a44,0xc6e49a),
        ball(-.1,.5,-.32,.3,0x314e2a,0x6a9848),
        ball(.24,.66,.24,.26,0x4e7c3c,0xb0d880),
        ball(0,.34,.02,.34,0x243e22,0x5a843c)
      ];
      if(wide)parts.push(ball(.62,.4,.16,.28,0x3a6230,0x8cbc60),ball(-.58,.38,-.1,.26,0x2e5428,0x70a048));
      bits.forEach(function(b){var g=new THREE.SphereGeometry(b[3],6,5);g.translate(b[0],b[1],b[2]);parts.push(shade(g,b[4],b[4]))});
      return merge(parts);
    }
    var bush=bushOf(false,[[.32,.78,.18,.07,0xc44858],[-.28,.7,.16,.06,0xe7c85a],[.06,.98,.02,.055,0xf4f1e4]]);
    var bushWide=bushOf(true,[[.5,.62,.2,.065,0xe090b0],[-.46,.58,.08,.06,0xf2f0e8],[.1,.92,-.04,.05,0xf0d070]]);
    var blossom=new THREE.SphereGeometry(.09,8,6);blossom.translate(0,.34,0);
    var stem=new THREE.CylinderGeometry(.015,.02,.28,5);stem.translate(0,.14,0);
    var potPts=[new THREE.Vector2(.01,0),new THREE.Vector2(.16,0),new THREE.Vector2(.18,.06),new THREE.Vector2(.13,.26),new THREE.Vector2(.2,.32),new THREE.Vector2(.15,.34)];
    var pot=new THREE.LatheGeometry(potPts,8);
    var reed=merge([ (function(){var c=new THREE.ConeGeometry(.035,.72,5);c.translate(0,.36,0);return c})(), (function(){var s=new THREE.SphereGeometry(.05,6,5);s.translate(0,.74,0);return s})() ]);
    decor={
      bush:bush,
      bushWide:bushWide,
      blossom:blossom,
      stem:stem,
      pot:new THREE.Mesh(pot,new THREE.MeshStandardMaterial({color:0xc48a62,roughness:.78})),
      reed:reed,
      pebble:new THREE.IcosahedronGeometry(.07,0),
      step:new THREE.CylinderGeometry(.22,.26,.07,7),
      bushMat:new THREE.MeshStandardMaterial({color:0xffffff,roughness:.86,vertexColors:true}),
      stemMat:new THREE.MeshStandardMaterial({color:0x5d8a48,roughness:.85}),
      bloomMat:new THREE.MeshStandardMaterial({color:0xffffff,roughness:.6}),
      reedMat:new THREE.MeshStandardMaterial({color:0x4e6a48,roughness:.8})
    };
    return decor;
  }
  function exitsOf(s){
    var api=window.obcWorld3,SC=api&&api.SC,at=s.at||[9,9],has=function(x,y){if(!SC)return false;for(var k in SC){var a=SC[k]&&SC[k].at;if(a&&a[0]===x&&a[1]===y)return true}return false};
    return {n:has(at[0],at[1]-1),s:has(at[0],at[1]+1),w:has(at[0]-1,at[1]),e:has(at[0]+1,at[1])};
  }
  function pathsOf(s){
    var id=s.id,e=exitsOf(s),c=[320,220],list=[];
    if(id==="hub")return [
      [[230,150],[400,145],[490,210],[460,300],[320,345],[175,300],[145,215],[230,150]],
      [[320,36],[300,148]],
      [[320,400],[320,345]],
      [[28,220],[145,230]],
      [[612,214],[490,220]],
      [[230,150],[214,188]],
      [[400,145],[424,188]]
    ];
    if(id==="fog1")return [[[320,30],[250,140],[230,280],[300,400]],[[20,220],[140,230],[230,200]]];
    if(e.n)list.push([[320,24],c]);if(e.s)list.push([[320,400],c]);if(e.w)list.push([[24,220],c]);if(e.e)list.push([[616,220],c]);
    if(!list.length)list.push([[180,200],[460,240]]);
    return list;
  }
  function smooth(e0,e1,x){var t=Math.max(0,Math.min(1,(x-e0)/(e1-e0||1)));return t*t*(3-2*t)}
  function segDist(x,z,ax,az,bx,bz){
    var dx=bx-ax,dz=bz-az,l2=dx*dx+dz*dz||1;
    var t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/l2));
    return Math.hypot(x-(ax+dx*t),z-(az+dz*t));
  }
  function build(s){
    while(world.children.length)world.remove(world.children[0]);
    var marsh=regKey(s)==="fog";
    var cliff=s.g==="cliffs"||s.reg==="anx";
    var knoll=!cliff&&!marsh;
    var segs=[];
    pathsOf(s).forEach(function(pts,pi){
      for(var i=0;i<pts.length-1;i++){
        var a=pts[i],b=pts[i+1];
        var mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2;
        var dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)||1;
        var mag=((hash((s.id||"")+"p"+pi+"s"+i)%140)-70)*0.95;
        var c=[mx+(-dy/len)*mag, my+(dx/len)*mag];
        var n=Math.max(10,Math.round(len/14)),prev=null;
        var baseW=0.34+((hash((s.id||"")+"w"+pi+"s"+i)%100)/100)*0.62;
        for(var k=0;k<=n;k++){
          var t=k/n,u=1-t;
          var gx=u*u*a[0]+2*u*t*c[0]+t*t*b[0];
          var gy=u*u*a[1]+2*u*t*c[1]+t*t*b[1];
          var v=wp(gx,gy,0);
          var w=Math.max(0.26,baseW*(0.72+0.38*Math.sin(t*6.283+pi+i)));
          if(prev)segs.push([prev[0],prev[1],v.x,v.z,(prev[2]+w)*0.5]);
          prev=[v.x,v.z,w];
        }
      }
    });
    var waters=(s.w||[]).map(function(q){var v=wp(q[0],q[1],0);return {x:v.x,z:v.z,rx:Math.max(1.1,q[2]*U),rz:Math.max(.7,q[3]*U)}});
    if(marsh){
      waters.push({x:-5.2,z:2.6,rx:2.5,rz:1.55});
      waters.push({x:1.4,z:-4.2,rx:1.8,rz:1.2});
      waters.push({x:6.4,z:0.2,rx:1.45,rz:1.0});
    }
    function pathInfo(x,z){var best=99,w=.5;for(var i=0;i<segs.length;i++){var sg=segs[i],d=segDist(x,z,sg[0],sg[1],sg[2],sg[3]);if(d<best){best=d;w=sg[4]||.5}}return {d:best,w:w}}
    function pathD(x,z){return pathInfo(x,z).d}
    function waterE(x,z){var best=99;for(var i=0;i<waters.length;i++){var w=waters[i];best=Math.min(best,Math.hypot((x-w.x)/w.rx,(z-w.z)/w.rz))}return best}
    function height(x,z){
      var h=Math.sin(x*0.47)*0.035+Math.cos(z*0.36+x*0.18)*0.028;
      if(cliff){
        var topH=2.7,faceZ=-0.2,nSt=7,depth=.34,zSouth=1.65;
        var side=1-smooth(12.4,15.6,Math.abs(x));
        if(Math.abs(x)<0.95){
          var zNorth=zSouth-nSt*depth;
          if(z<=zNorth)h+=topH*side;
          else if(z<zSouth){
            var si=Math.max(0,Math.min(nSt-1,Math.floor((zSouth-z)/depth)));
            h+=((si+1)/nSt)*topH;
          }
        }else if(z<faceZ)h+=topH*side;
      }else if(knoll){
        var d=Math.hypot((x+5.4)*0.82,z+2.5);
        var m=1-smooth(0.35,3.15,d);
        h+=m*m*0.78;
      }else if(marsh){
        h+=Math.sin(x*0.9)*0.02;
        h-=(1-smooth(1.2,3.4,Math.hypot(x-2.2,z+1.1)))*0.12;
      }
      var info0=pathInfo(x,z);
      var pathT=1-smooth(info0.w*0.28,info0.w*1.25,info0.d);
      h-=pathT*0.05;
      var we=waterE(x,z);
      if(we<1.25)h=Math.min(h,-0.03-Math.max(0,1.08-we)*0.46);
      return h;
    }
    landH=height;
    var x0=-26,x1=26,z0=-16,z1=34;
    var geoT=new THREE.PlaneGeometry(x1-x0,z1-z0,168,128);
    geoT.rotateX(-Math.PI/2);
    geoT.translate((x0+x1)/2,0,(z0+z1)/2);
    var pos=geoT.attributes.position;
    var cols=new Float32Array(pos.count*3);
    var gA=new THREE.Color(marsh?0x62786c:0x86a878);
    var gB=new THREE.Color(marsh?0x4e645c:0x6e9470);
    var gC=new THREE.Color(marsh?0x74887c:0x93b484);
    var sand=new THREE.Color(marsh?0xc2b59a:0xd8cbb2);
    var shore=new THREE.Color(marsh?0xb3a890:0xd8c8a6);
    var waterC=new THREE.Color(marsh?0x2c4a50:0x4e8494);
    var eHi=new THREE.Color(0xc6a36e),eMid=new THREE.Color(0x8d623c),eLo=new THREE.Color(0x6b442c);
    for(var i=0;i<pos.count;i++)pos.setY(i,height(pos.getX(i),pos.getZ(i)));
    geoT.computeVertexNormals();
    var nor=geoT.attributes.normal;
    for(var i=0;i<pos.count;i++){
      var x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
      var n1=Math.sin(x*1.31+z*1.73),n2=Math.sin(x*2.57-z*0.86+1.4),n3=Math.sin(x*0.47+z*0.29);
      var n=(n1*0.22+n2*0.16+n3*0.12)*0.5+0.5;
      var c=gA.clone().lerp(gB,Math.max(0,Math.min(1,n)));
      if(n3>0.55)c.lerp(gC,(n3-0.55)*0.35);
      var info=pathInfo(x,z);
      var pathT=1-smooth(info.w*0.22,info.w*1.35,info.d);
      if(pathT>0){
        c.lerp(sand,Math.min(1,pathT*1.15));
        if(info.d<info.w*0.28)c.lerp(new THREE.Color(marsh?0xb09a78:0xc4ae8c),0.28);
      }
      var we=waterE(x,z);
      if(we<0.96)c.copy(waterC);
      else if(we<1.32)c.lerp(shore,1-smooth(0.96,1.32,we));
      var ny=nor.getY(i);
      if(cliff&&pathT<0.4&&we>1.2){
        var north=height(x,z-0.42);
        if(north>y+0.2)c.lerp(new THREE.Color(0x2c261f),Math.min(0.66,(north-y)*0.5));
        if(ny<0.9&&y>0.06){
          var tone=y<0.48?0x6a4830:y<1.02?0x8d6240:0xa88862;
          c.lerp(new THREE.Color(tone),0.9);
          if(ny>0.42&&ny<0.88)c.lerp(new THREE.Color(0x9a9186),0.42);
        }
        if(ny>0.9&&y>0.3){
          c.lerp(gC,0.45);
          if(height(x,z+0.32)+0.22<y)c.lerp(new THREE.Color(0x5e8a40),0.28);
        }
      }else if(knoll&&ny<0.82&&y>0.16&&pathT<0.4&&we>1.2){
        var steepK=Math.min(1,(0.82-ny)/0.5);
        c.lerp(eMid,Math.min(0.85,steepK));
      }
      cols[i*3]=c.r;cols[i*3+1]=c.g;cols[i*3+2]=c.b;
    }
    geoT.setAttribute("color",new THREE.BufferAttribute(cols,3));
    var ground=new THREE.Mesh(geoT,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:0}));
    ground.frustumCulled=false;world.add(ground);
    waters.forEach(function(w){
      var wm=new THREE.Mesh(new THREE.CircleGeometry(1,24),new THREE.MeshStandardMaterial({color:marsh?0x243e44:0x4d8796,roughness:.16,metalness:.05,transparent:true,opacity:marsh?.92:.8}));
      wm.rotation.x=-Math.PI/2;wm.scale.set(w.rx*0.94,w.rz*0.94,1);wm.position.set(w.x,-0.045,w.z);world.add(wm);
      for(var p=0;p<3;p++){
        var pad=new THREE.Mesh(new THREE.CircleGeometry(.22+ (hash(w.x*10+p)%5)*.03,8),new THREE.MeshStandardMaterial({color:marsh?0x3e5c46:0x6d9458,roughness:.85}));
        var a=p*2.2+w.x;pad.rotation.x=-Math.PI/2;pad.position.set(w.x+Math.cos(a)*w.rx*.35,-0.03,w.z+Math.sin(a)*w.rz*.35);world.add(pad);
      }
    });
    if(cliff){
      /* walls and stairs are built after the meshes exist */
    }else if(knoll){
      var stone=new THREE.MeshStandardMaterial({color:0xc4a06a,roughness:.9});
      var top=new THREE.MeshStandardMaterial({color:0x8fb56e,roughness:.96});
      for(var si=0;si<4;si++){
        var z=-0.7+si*0.55,x=-5.4,y=height(x,z);
        var box=new THREE.Mesh(new THREE.BoxGeometry(.95,.1,.4),si%2?top:stone);
        box.position.set(x,y+0.06,z);world.add(box);
      }
    }
    var D=ensureDecor();
    var bushCols=marsh?[0x4a6454,0x3c5346,0x5d7564,0x445e50]:[0x6e9a5c,0x5d8754,0x86a86e,0x4f7a48];
    var bloomCols=[0xe7a0b4,0xf0d48a,0xf7f1e4,0xcbb6e6,0xf0b07a];
    var bushes=new THREE.InstancedMesh(D.bush,D.bushMat,48);
    var bushesW=new THREE.InstancedMesh(D.bushWide,D.bushMat,48);
    var pebbles=new THREE.InstancedMesh(D.pebble,new THREE.MeshStandardMaterial({color:0xc4b49a,roughness:.95}),220);
    var stones=new THREE.InstancedMesh(D.step,new THREE.MeshStandardMaterial({color:0xb7a890,roughness:.92}),80);
    var stems=new THREE.InstancedMesh(D.stem,D.stemMat,36);
    var blooms=new THREE.InstancedMesh(D.blossom,D.bloomMat,36);
    var reeds=new THREE.InstancedMesh(D.reed,D.reedMat,64);
    [bushes,bushesW,pebbles,stones,stems,blooms,reeds].forEach(function(m){m.count=0;m.frustumCulled=false;world.add(m)});
    function nearThing(gx,gy){
      var items=s.items||[];
      for(var i=0;i<items.length;i++){
        var o=items[i];
        if(o.t==="house"||o.t==="door"||o.t==="npc"||o.t==="mentor"||o.t==="sign"){
          if(Math.hypot(gx-o.x,gy-o.y)<(o.t==="house"||o.t==="door"?78:40))return true;
        }
      }
      return false;
    }
    function freeAt(gx,gy){
      if(gx<28||gx>612||gy<40||gy>392)return false;
      if(nearThing(gx,gy))return false;
      var v=wp(gx,gy,0);
      if(pathD(v.x,v.z)<pathInfo(v.x,v.z).w*1.2)return false;
      if(waterE(v.x,v.z)<1.45)return false;
      if(Math.abs(height(v.x,v.z)-height(v.x+0.45,v.z))>0.32)return false;
      return true;
    }
    function putInst(mesh,x,z,ry,s,col){
      if(mesh.count>=mesh.instanceMatrix.count)return;
      dummy.position.set(x,height(x,z),z);
      dummy.rotation.set(0,ry||0,0);
      dummy.scale.set(s,s,s);
      dummy.updateMatrix();
      mesh.setMatrixAt(mesh.count,dummy.matrix);
      if(col){mesh.setColorAt(mesh.count,new THREE.Color(col))}
      mesh.count++;
    }
    var anchors=[[140,140],[230,150],[390,145],[510,175],[110,240],[210,300],[400,270],[530,250],[170,350],[450,355],[300,115],[330,330],[80,190],[560,200]];
    var seed=hash(s.id||"v");
    var treeKeys=["ftree","ftreeA","ftreeB","ftreeC"];
    var treeH={ftree:2.35,ftreeA:2.55,ftreeB:2.85,ftreeC:3.25};
    var treeMeshes={};
    treeKeys.forEach(function(k){var m=instMesh(k,16);if(m){treeMeshes[k]=m;world.add(m)}});
    var grassKeys=["fgrass","fgrass2","fgrass3"];
    var grassMeshes={};
    grassKeys.forEach(function(k){var m=instMesh(k,64);if(m){grassMeshes[k]=m;world.add(m)}});
    var rockMeshes={};
    ["rock","rock2"].forEach(function(k){var m=instMesh(k,48);if(m){rockMeshes[k]=m;world.add(m)}});
    function putKeyed(map,key,gx,gy,h,ry){
      var m=map[key];if(!m||!geo[key])return;
      var sc=fitH(key,h)*(0.86+ (hash(gx+gy)%20)/100);
      var v=wp(gx,gy,0);
      dummy.position.set(v.x,height(v.x,v.z)+groundY(key,sc),v.z);
      dummy.rotation.set(0,ry||0,0);
      dummy.scale.set(sc,sc,sc);
      dummy.updateMatrix();
      if(m.count>=m.instanceMatrix.count)return;
      m.setMatrixAt(m.count++,dummy.matrix);
    }
    anchors.forEach(function(a,ai){
      for(var k=0;k<3;k++){
        var gx=a[0]+((hash(seed+ai*40+k)%70)-35);
        var gy=a[1]+((hash(seed+ai*70+k*5)%56)-28);
        if(!freeAt(gx,gy))continue;
        var key=treeKeys[(ai+k)%treeKeys.length];
        putKeyed(treeMeshes,key,gx,gy,treeH[key],hash(gx)%7);
      }
      for(var b=0;b<4;b++){
        var gx=a[0]+((hash(seed+ai*13+b)%50)-25);
        var gy=a[1]+((hash(seed+ai*19+b*3)%40)-20);
        if(!freeAt(gx,gy))continue;
        var v=wp(gx,gy,0);
        var mesh=b%2?bushesW:bushes;
        putInst(mesh,v.x,v.z,hash(gx)%6,0.95+(hash(gy)%6)*0.08,0xffffff);
      }
      for(var g=0;g<3;g++){
        var gx=a[0]+((hash(seed+ai*9+g)%64)-32);
        var gy=a[1]+((hash(seed+ai*11+g)%48)-24);
        if(!freeAt(gx,gy))continue;
        var gk=grassKeys[(ai+g)%grassKeys.length];
        putKeyed(grassMeshes,gk,gx,gy,gk==="fgrass"?0.4:0.62,hash(gx+g)%6);
      }
      if(ai%2===0&&!cliff){
        var gx=a[0]+20,gy=a[1]+10;
        if(freeAt(gx,gy))putKeyed(rockMeshes,ai%4===0?"rock2":"rock",gx,gy,ai%4===0?0.55:0.38,0);
      }
      if(!marsh||ai%2){
        for(var f=0;f<2;f++){
          var gx=a[0]+((hash(seed+ai*23+f)%36)-18);
          var gy=a[1]+((hash(seed+ai*27+f)%30)-15);
          if(!freeAt(gx,gy))continue;
          var v=wp(gx,gy,0),sc=0.85+(hash(gx+f)%4)*0.08;
          putInst(stems,v.x,v.z,0,sc);
          putInst(blooms,v.x,v.z,0,sc,bloomCols[(ai+f)%bloomCols.length]);
        }
      }
    });
    for(var ring=0;ring<22;ring++){
      var ang=ring/22*6.283,rad=46+(hash(seed+ring*3)%34);
      var gx=320+Math.cos(ang)*rad,gy=214+Math.sin(ang)*rad*0.72;
      if(!freeAt(gx,gy))continue;
      var v=wp(gx,gy,0);
      if(ring%3===0)putInst(ring%2?bushesW:bushes,v.x,v.z,ang,1.0+(hash(ring)%4)*0.07,0xffffff);
      else putKeyed(grassMeshes,grassKeys[ring%3],gx,gy,ring%3?0.55:0.38,ang);
    }
    (s.items||[]).forEach(function(o){
      if(o.t==="tree")putKeyed(treeMeshes,treeKeys[hash(o.x+"t")%4],o.x,o.y,2.7,hash(o.x)%6);
      if(o.t==="rock")putKeyed(rockMeshes,hash(o.y)%2?"rock2":"rock",o.x,o.y,0.48,0);
    });
    waters.forEach(function(w){
      for(var k=0;k<16;k++){
        var a=k/16*6.283,e=0.98+((hash(k*5+w.x*10)%25)/100);
        var x=w.x+Math.cos(a)*w.rx*e,z=w.z+Math.sin(a)*w.rz*e;
        putInst(reeds,x,z,a,0.75+(hash(k+w.z)%6)*0.1);
      }
      if(geo.plant){
        var plants=instMesh("plant",8);
        if(plants){
          for(var k=0;k<6;k++){
            var a=k/6*6.28;
            var x=w.x+Math.cos(a)*w.rx*1.05,z=w.z+Math.sin(a)*w.rz*1.05;
            dummy.position.set(x,height(x,z)+groundY("plant",1),z);
            dummy.rotation.set(0,a,0);dummy.scale.set(1,1,1);dummy.updateMatrix();
            plants.setMatrixAt(k,dummy.matrix);
          }
          plants.count=6;plants.instanceMatrix.needsUpdate=true;world.add(plants);
        }
      }
    });
    segs.forEach(function(sg,si){
      if(si%2)return;
      var dx=sg[2]-sg[0],dz=sg[3]-sg[1],len=Math.hypot(dx,dz)||1;
      var nx=-dz/len,nz=dx/len,mx=(sg[0]+sg[2])/2,mz=(sg[1]+sg[3])/2,w=sg[4]||.5;
      [-1,1].forEach(function(side,sii){
        var x=mx+nx*w*(0.95+sii*.15),z=mz+nz*w*(0.95+sii*.15);
        putInst(pebbles,x,z,si,0.7+(hash(si+sii)%5)*0.15,sii?0xd8cbb6:0xb7a48c);
        if(si%3===0){
          var gx=x/U+320,gy=z/U+208;
          if(waterE(x,z)>1.2)putKeyed(grassMeshes,grassKeys[si%3],gx,gy,.42,si);
        }
      });
      if(marsh&&waterE(mx,mz)<1.55){
        putInst(stones,mx,mz,si,.9+(hash(si)%4)*.15,0xc4b49a);
      }
    });
    if(cliff){
      var topH=2.7,faceZ=0.05,half=0.98;
      function cliffFace(x0,x1){
        var nx=26,ny=11,pos=[],col=[],idx=[],i,j;
        var c0=new THREE.Color(0x4a3426),c1=new THREE.Color(0xc4b498),c2=new THREE.Color(0x6a4632),c3=new THREE.Color(0x8a7560);
        var dark=new THREE.Color(0x241c16),light=new THREE.Color(0xe4d6c0),moss=new THREE.Color(0x6a8a48);
        function bumpAt(x,y,u,v){
          var b=Math.sin(x*1.6+y*0.35)*0.07+Math.sin(x*3.7-y*1.2)*0.04+Math.sin(x*0.55)*0.035;
          var end=Math.min(u,1-u);
          if(end<0.07)b-=(0.07-end)*2.2;
          if(v>0.9)b-=(v-0.9)*0.55;
          var bx=Math.floor(u*7),by=Math.floor(v*4);
          if((bx+by*3)%5===0&&v>0.12&&v<0.86&&end>0.1)b+=0.09;
          else if((bx*2+by)%6===1&&end>0.1)b-=0.055;
          return b;
        }
        for(j=0;j<=ny;j++)for(i=0;i<=nx;i++){
          var u=i/nx,v=j/ny,x=x0+(x1-x0)*u,y=topH*v,b=bumpAt(x,y,u,v);
          var w=v+Math.sin(x*1.25)*0.07+Math.sin(x*3.4+0.7)*0.035;
          var c=c0.clone();
          if(w<0.38)c.copy(c0).lerp(c1,smooth(0.18,0.4,w));
          else if(w<0.68)c.copy(c1).lerp(c2,smooth(0.5,0.72,w));
          else c.copy(c2).lerp(c3,smooth(0.7,0.92,w));
          if(Math.abs(Math.sin(x*6.2+y*2.4))>0.9)c.lerp(dark,0.5);
          if(Math.sin(x*2.2)*Math.sin(y*4.6)>0.5)c.lerp(light,0.4);
          if(b>0.06)c.lerp(light,0.25);
          if(b<0)c.lerp(dark,Math.min(0.55,-b*3));
          if(y<0.4)c.lerp(dark,(0.4-y)/0.4*0.72);
          if(Math.min(u,1-u)<0.08)c.lerp(dark,(0.08-Math.min(u,1-u))/0.08*0.5);
          if(v>0.82&&Math.sin(x*4)>0.2)c.lerp(moss,0.35);
          pos.push(x,y,faceZ+b);col.push(c.r,c.g,c.b);
        }
        for(j=0;j<ny;j++)for(i=0;i<nx;i++){
          var a=j*(nx+1)+i;
          idx.push(a,a+1,a+nx+1,a+1,a+nx+2,a+nx+1);
        }
        var g=new THREE.BufferGeometry();
        g.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));
        g.setAttribute("color",new THREE.Float32BufferAttribute(col,3));
        g.setIndex(idx);g.computeVertexNormals();
        world.add(new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.97})));
        var span=x1-x0;
        for(var k=0;k<8;k++){
          var x=x0+((k+0.5)/8)*span+Math.sin(k*2)*0.15;
          var drip=new THREE.Mesh(new THREE.ConeGeometry(.08,.42,5),new THREE.MeshStandardMaterial({color:k%2?0x5e8a44:0x7da85a,roughness:.9}));
          drip.position.set(x,topH-.12,faceZ+.16);drip.rotation.x=.7;world.add(drip);
          if(k%2===0){
            var vine=new THREE.Mesh(new THREE.CylinderGeometry(.02,.028,.55,5),new THREE.MeshStandardMaterial({color:0x6a5438,roughness:.85}));
            vine.position.set(x+.12,topH-.28,faceZ+.08);vine.rotation.z=.25;vine.rotation.x=.4;world.add(vine);
          }
        }
        var lip=new THREE.Mesh(new THREE.BoxGeometry(span,.16,.7),new THREE.MeshStandardMaterial({color:0x6f9a58,roughness:.95}));
        lip.position.set((x0+x1)/2,topH+.05,faceZ+.18);world.add(lip);
      }
      cliffFace(-12.5,-half);cliffFace(half,12.5);
      var rise=topH/7,depth=.34,zSouth=1.62;
      var stoneCols=[0xb7aa96,0xcabbA4,0xa89886,0xd2c4b0,0xb3a48e];
      for(var si=0;si<7;si++){
        var zc=zSouth-(si+.5)*depth,yTop=(si+1)*rise;
        var block=new THREE.Mesh(new THREE.BoxGeometry(1.55,rise*.78,depth*.88),new THREE.MeshStandardMaterial({color:stoneCols[si%stoneCols.length],roughness:.9}));
        block.position.set(0,yTop-rise*.48,zc);world.add(block);
        var cap=new THREE.Mesh(new THREE.BoxGeometry(1.38,.055,depth*.72),new THREE.MeshStandardMaterial({color:0xe0d2bc,roughness:.82}));
        cap.position.set(0,yTop-.03,zc);world.add(cap);
        var seam=new THREE.Mesh(new THREE.BoxGeometry(1.55,.03,depth*.9),new THREE.MeshStandardMaterial({color:0x5c5146,roughness:1}));
        seam.position.set(0,yTop-rise+.01,zc);world.add(seam);
        if(si%2===0){
          var moss=new THREE.Mesh(new THREE.BoxGeometry(.22,.05,.16),new THREE.MeshStandardMaterial({color:0x6d9458,roughness:.9}));
          moss.position.set(si%4?-.4:.35,yTop-.01,zc+.05);world.add(moss);
        }
      }
      [-1,1].forEach(function(s){
        var side=new THREE.Mesh(new THREE.BoxGeometry(.22,topH,7*depth+.15),new THREE.MeshStandardMaterial({color:0x9a9082,roughness:.94}));
        side.position.set(s*(half-.04),topH/2,zSouth-7*depth/2);world.add(side);
        var moss=new THREE.Mesh(new THREE.BoxGeometry(.24,.08,.35),new THREE.MeshStandardMaterial({color:0x6a8f50,roughness:.9}));
        moss.position.set(s*(half-.04),topH*.72,zSouth-depth*2);world.add(moss);
      });
      [[-3.2,.62],[2.4,.55]].forEach(function(p,i){
        var key=i?"rock2":"rock",m=rockMeshes[key];if(!m||m.count>=m.instanceMatrix.count)return;
        var sc=fitH(key,.3);
        dummy.position.set(p[0],groundY(key,sc),faceZ+p[1]);
        dummy.rotation.set(0,p[0],0);dummy.scale.set(sc,sc*.75,sc);dummy.updateMatrix();
        m.setMatrixAt(m.count++,dummy.matrix);
      });
    }
    [bushes,bushesW,pebbles,stones,stems,blooms,reeds].concat(Object.keys(treeMeshes).map(function(k){return treeMeshes[k]}),Object.keys(grassMeshes).map(function(k){return grassMeshes[k]}),Object.keys(rockMeshes).map(function(k){return rockMeshes[k]})).forEach(function(m){
      m.instanceMatrix.needsUpdate=true;
      if(m.instanceColor)m.instanceColor.needsUpdate=true;
    });
    (s.items||[]).forEach(function(o,n){
      var v=wp(o.x,o.y,0),gy=height(v.x,v.z);
      if(o.t==="house"||o.t==="door"){
        var src=n%2&&geo.homeB?geo.homeB:geo.homeA;if(!src)return;
        var h=src.clone(true);h.position.set(0,0,0);h.rotation.y=Math.PI;h.updateMatrixWorld(true);
        var box=new THREE.Box3().setFromObject(h),hh=Math.max(0.01,box.max.y-box.min.y),sc=2.15/hh;
        h.scale.setScalar(sc);h.position.set(v.x,gy-box.min.y*sc,v.z);world.add(h);
        var pot=D.pot.clone();pot.position.set(v.x+0.7,height(v.x+0.7,v.z+0.35),v.z+0.35);pot.scale.setScalar(.85);world.add(pot);
        var pot2=D.pot.clone();pot2.position.set(v.x-0.85,height(v.x-0.85,v.z+0.2),v.z+0.2);pot2.scale.setScalar(.7);world.add(pot2);
      }else if(o.t==="wall"&&geo.fence){
        var sc=fitH("fence",0.7);
        var f=new THREE.Mesh(geo.fence.geometry,geo.fence.material);
        f.scale.setScalar(sc);f.position.set(v.x,gy+groundY("fence",sc),v.z);world.add(f);
      }else if((o.t==="chest"||o.t==="find")&&geo.crate){
        var sc=fitH("crate",0.38);
        var c=new THREE.Mesh(geo.crate.geometry,geo.crate.material);
        c.scale.setScalar(sc);c.position.set(v.x,gy+groundY("crate",sc),v.z);world.add(c);
      }else if(o.t==="sign"){
        var sg=makeSign();sg.position.set(v.x,gy,v.z);world.add(sg);
      }else if(o.t==="lantern"){
        var ln=makeLantern();ln.position.set(v.x,gy,v.z);ln.userData.lit=o;world.add(ln);
      }
    });
    if(geo.fence&&(s.id==="hub"||s.g==="town")){
      var sc=fitH("fence",0.72),bb=geo.fence.geometry.boundingBox,width=Math.max(.4,(bb.max.x-bb.min.x)*sc);
      var origin=wp(s.id==="hub"?250:200,s.id==="hub"?250:240,0);
      for(var i=0;i<4;i++){
        var x=origin.x+i*width*0.92,z=origin.z+Math.sin(i)*0.05;
        var f=new THREE.Mesh(geo.fence.geometry,geo.fence.material);
        f.scale.setScalar(sc);f.position.set(x,height(x,z)+groundY("fence",sc),z);f.rotation.y=0.15;world.add(f);
      }
    }
    if(geo.barrel){
      [[160,260],[460,250]].forEach(function(p,i){
        if(s.id!=="hub"&&i)return;
        var sc=fitH("barrel",0.55);
        var b=new THREE.Mesh(geo.barrel.geometry,geo.barrel.material);
        var v=wp(p[0],p[1],0);
        b.scale.setScalar(sc);b.position.set(v.x,height(v.x,v.z)+groundY("barrel",sc),v.z);world.add(b);
      });
    }
    built=s.id;
  }

  function acquire(kind,role){
    var key=(role||kind)+"|"+kind;
    pool[key]=pool[key]||[];
    var free=null;for(var i=0;i<pool[key].length;i++)if(!pool[key][i].used){free=pool[key][i];break}
    if(!free){
      var root=cloneSkel(chars[kind]);
      root.traverse(function(o){if(o.isMesh){var list=[].concat(o.material).map(function(m){return m.clone()});o.material=list.length===1?list[0]:list}});
      dress(root,role||kind);
      rememberRest(root);
      var mixer=new THREE.AnimationMixer(root);
      actors.add(root);
      var shade=new THREE.Mesh(new THREE.CircleGeometry(.42,14),new THREE.MeshBasicMaterial({color:0x3d4a2c,transparent:true,opacity:.28,depthWrite:false}));
      shade.rotation.x=-Math.PI/2;shade.position.y=.03;root.add(shade);
      free={root:root,mixer:mixer,used:false,cur:"",clip:null,baseY:root.position.y};
      pool[key].push(free);
    }
    free.used=true;free.root.visible=true;return free;
  }
  function release(){Object.keys(pool).forEach(function(k){pool[k].forEach(function(a){a.used=false;a.root.visible=false})})}
  function play(a,name,time,hold,quiet){
    var clip=shared[name]||shared.Idle;if(!clip)return;
    if(a.cur!==clip.name){a.mixer.stopAllAction();var act=a.mixer.clipAction(clip);act.play();a.cur=clip.name;a.clip=clip}
    var dur=a.clip.duration||1;
    var tt=hold!=null?Math.min(dur-0.001,dur*hold):(quiet?dur*0.2:(time%dur));
    rewindBones(a.root);
    a.mixer.setTime(Math.max(0,tt));
  }
  function heroState(){
    if(window.OBC_MOOD)return window.OBC_MOOD;
    var B=window.obcWorld3&&obcWorld3.B&&obcWorld3.B();
    if(!B||!B.d)return "calm";
    var br=document.getElementById("b-br");
    if(br&&!br.hidden)return "breath";
    if(B.asking||document.querySelector(".w-pc"))return "help";
    var prog=B.max?(B.d.gentle?(B.max-B.hp)/B.max:1-B.hp/B.max):0;
    if(prog>=.62)return "recover";
    if(prog>=.28)return "support";
    var id=B.id;
    if(id==="anx"&&((B.worries|0)>=2||B.hope<=4))return "panicked";
    if(id==="fog")return B.hope<=4?"exhausted":"withdrawn";
    if(id==="ocd")return "overwhelmed";
    if(id==="ptsd")return "withdrawn";
    if(id==="grief"||id==="ed")return "exhausted";
    return "worried";
  }
  function fxKey(name){return name==="scribble"?"scribs":name}
  function showFx(name,time,q){
    var key=fxKey(name);
    var on={};
    if(key)on[key]=1;
    if(key==="cloud")on.split=1;
    if(key==="pack"){on.scribs=1;on.pack=1}
    if(key==="panic"){on.scribs=1;on.feet=1}
    if(key==="scribs")on.worry=1;
    if(key==="glow"){on.leaves=1;on.halo=1}
    ["cloud","scribs","feet","split","pack","breath","leaves","halo","warm","wave","calm","worry"].forEach(function(k){fx[k].visible=!!on[k]});
    fx.cloud.scale.setScalar(0.62);
    fx.scribs.scale.setScalar(key==="panic"?1.7:key==="pack"?1.15:1.4);
    fx.pack.scale.setScalar(1.28);
    fx.split.scale.setScalar(1.55);
    if(!q&&on.scribs)fx.scribs.rotation.y=time*(key==="panic"?2.4:1);
    if(!q&&on.feet){fx.feet.children.forEach(function(ch,i){ch.position.z=.35+((time*1.8+i)%3)*.28;ch.material.opacity=.35+.55*(i/3)})}
    if(on.breath){var s=q?1.12:0.82+Math.sin(time*2.4)*.28;fx.breath.scale.set(s,s,s)}
    if(!q&&on.halo)fx.halo.children.forEach(function(ch){if(ch.userData.a==null)return;var a=ch.userData.a+time*.8,rad=ch.userData.r||1.05;ch.position.x=Math.cos(a)*rad;ch.position.z=Math.sin(a)*rad});
    if(on.warm){var p=q?1:.9+Math.sin(time*2)*.12;fx.warm.scale.set(p,p,p)}
    if(on.calm&&!q){fx.calm.rotation.y=Math.sin(time*1.4)*0.15}
  }
  var POSE={
    calm:{spine:[-.04,0,0],head:[-.08,0,0]},
    worried:{chest:[.2,0,0],head:[-.08,0,0],hat:-.5,hug:1,armR:[.15,.1,-.25],armL:[-.1,-.08,.22]},
    reach:{armR:[.22,.18,-.48],armL:[.05,-.1,.22],head:[-.04,-.12,0]},
    over:{head:[.06,0,0]},
    away:{head:[.14,.1,0]},
    panic:{head:[0,0,.08]},
    slump:{spine:[.2,0,0],head:[.12,0,0]},
    wave:{head:[-.02,-.06,0]},
    breath:{chest:[.08,0,0]}
  };
  function boneMap(root){
    if(root.userData.boneMap)return root.userData.boneMap;
    var map={};root.traverse(function(o){if(o.isBone)map[o.name]=o});root.userData.boneMap=map;return map;
  }
  function rememberRest(root){
    root.traverse(function(o){if(o.isBone&&!o.userData.restQ)o.userData.restQ=o.quaternion.clone()});
  }
  function captureClip(root){
    root.traverse(function(o){if(!o.isBone)return;if(!o.userData.clipQ)o.userData.clipQ=new THREE.Quaternion();o.userData.clipQ.copy(o.quaternion)});
  }
  function rewindBones(root){
    root.traverse(function(o){if(o.isBone&&o.userData.restQ)o.quaternion.copy(o.userData.restQ)});
  }
  function applyPose(root,name,time,quiet){
    var spec=POSE[name];if(!spec)return;
    var map=boneMap(root);
    function add(bone,eul,wob){
      if(!bone||!bone.userData.clipQ||!eul)return;
      var e=eul.slice();
      if(wob&&!quiet){e[0]+=Math.sin(time*wob)*.05;e[2]+=Math.cos(time*wob*1.2)*.04}
      bone.quaternion.copy(bone.userData.clipQ).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(e[0],e[1],e[2])));
    }
    var jit=name==="panic"&&!quiet?14:0;
    var sway=name==="worried"&&!quiet?5.5:0;
    add(map.spine,spec.spine,jit||sway);
    add(map.chest,spec.chest,0);
    add(map.head,spec.head,jit?16:(sway?7:0));
    add(map["upperarm.r"],spec.armR,0);
    add(map["upperarm.l"],spec.armL,0);
    root.traverse(function(o){
      if(!/spellbook/i.test(o.name||""))return;
      if(o.userData.showBook==null)o.userData.showBook=o.visible;
      o.visible=spec.hug?false:o.userData.showBook;
    });
    add(map["lowerarm.r"],spec.foreR,0);
    var hat=null;
    root.traverse(function(o){if(o.name==="Mage_Hat")hat=o});
    if(hat){
      if(hat.userData.rx==null)hat.userData.rx=hat.rotation.x;
      hat.rotation.x=hat.userData.rx+(spec.hat||0);
    }
    if(name==="worried"){
      root.rotation.z=quiet?0.03:Math.sin(time*2.8)*0.05;
      if(!quiet)root.position.x+=Math.sin(time*2.4)*0.045;
    }else root.rotation.z=0;
    if(name==="panic"&&!quiet){
      root.position.x+=Math.sin(time*18)*.045;
      root.position.z+=Math.cos(time*14)*.03;
    }
  }
  function moodTint(root,hex){
    var mood=new THREE.Color(hex||0xffffff),role=new THREE.Color(root.userData.roleTint||0xffffff);
    root.traverse(function(o){
      if(!o.isMesh)return;
      [].concat(o.material).forEach(function(m){
        if(!m.userData.base)m.userData.base=m.color.clone();
        m.color.copy(m.userData.base).multiply(role).multiply(mood);
      });
    });
  }
  function yawOf(dir){
    if(dir===1)return Math.PI;
    if(dir===2)return -Math.PI/2;
    if(dir===3)return Math.PI/2;
    return 0;
  }
  function kindOf(who){
    if(ROLE[who]&&chars[ROLE[who]])return ROLE[who];
    var list=["knight","barbarian","rogue","rogue_hooded"],n=hash(who||"v");
    return list[n%list.length];
  }
  function placeActor(kind,role,x,y,dir,pose,time){
    var a=acquire(kind,role);
    var p=wp(x,y,0);
    var h=Math.max(-0.02,landH(p.x,p.z));
    a.root.position.set(p.x,(a.baseY||0)+h,p.z);
    a.root.rotation.y=yawOf(dir)+(pose.yaw||0);
    play(a,pose.clip||"Idle",time*(pose.speed||1),pose.hold,pose.quiet);
    captureClip(a.root);
    applyPose(a.root,pose.bone,time,pose.quiet);
    if(pose.tint)moodTint(a.root,pose.tint);
    return a;
  }
  function ensureClouds(){
    if(clouds.length||!geo.cloudbig)return;
    for(var i=0;i<4;i++){
      var g=new THREE.Group();
      var m=new THREE.Mesh(geo.cloudbig.geometry,geo.cloudbig.material.clone());
      m.castShadow=true;g.add(m);
      var eye=new THREE.Mesh(new THREE.SphereGeometry(.08,8,6),new THREE.MeshStandardMaterial({color:0x2a241c,roughness:.4}));
      var e2=eye.clone();eye.position.set(-.12,.12,.2);e2.position.set(.12,.12,.2);
      var smile=new THREE.Mesh(new THREE.TorusGeometry(.1,.02,6,10,2.2),new THREE.MeshStandardMaterial({color:0x5a4038,roughness:.5}));
      smile.position.set(0,-.02,.22);smile.rotation.z=Math.PI;
      g.add(eye,e2,smile);g.userData.mat=m.material;scene.add(g);clouds.push(g);
    }
  }
  function frameCam(target,dist,fov){
    camera.fov=fov;camera.updateProjectionMatrix();
    var lift=target.y||0;
    camera.position.set(target.x+dist*0.5,lift+dist*0.68,target.z+dist*1.0);
    camera.lookAt(target.x,lift+0.78,target.z);
    dir.position.set(target.x-5,lift+9,target.z+3);
    dir.target.position.set(target.x,lift+0.5,target.z);
  }
  function resize(r){
    var pr=1,pix=r.width*r.height;
    if(pix>520000)pr=Math.sqrt(520000/pix);
    renderer.setPixelRatio(pr);
    renderer.setSize(r.width,r.height,false);
    camera.aspect=r.width/Math.max(1,r.height);
    camera.updateProjectionMatrix();
  }
  function finish(){
    fx=makeFx();
    pets.cat=makePet(true);pets.dog=makePet(false);
    scene.add(pets.cat);scene.add(pets.dog);
    ready=true;
    document.documentElement.classList.add("vista-kay");
    window.OBC_KAY={ready:true,frame:frame,project:project,unproject:unproject,label:drawLabel};
    if(/[?&]states=1/.test(location.search))showStates();
  }
  function regKey(s){return s.reg||(s.id||"").replace(/\d+$/,"")||"hub"}
  function frame(t,r){
    if(!ready)return false;
    var stage=document.getElementById("w-stage");if(!stage)return false;
    if(renderer.domElement.parentNode!==stage){renderer.domElement.id="w-gl";stage.insertBefore(renderer.domElement,stage.firstChild)}
    resize(r);
    var api=window.obcWorld3,s=api&&api.scene&&api.scene();if(!s)return false;
    if(built!==s.id)build(s);
    var fk=FOG[regKey(s)]||FOG.hub;
    var marsh=regKey(s)==="fog";
    scene.fog.color.setHex(fk.c);scene.fog.near=fk.n;scene.fog.far=fk.f;
    renderer.setClearColor(fk.c,1);
    hemi.color.setHex(marsh?0xd5ddd8:0xfff3e4);
    hemi.groundColor.setHex(marsh?0x4a5c50:0x6a8458);
    release();
    var q=still(),time=(t||0)/1000,state=heroState(),mood=MOOD[state]||MOOD.calm;
    var moving=!q&&window.obcWorld3&&obcWorld3.P&&obcWorld3.P.ph>0.15;
    var pose=Object.assign({quiet:q},mood);
    if(moving&&state!=="withdrawn"&&state!=="exhausted"&&state!=="panicked"&&state!=="help"&&state!=="breath"&&!pose.hold){
      if(state!=="overwhelmed")pose.clip="Walking_A";
      pose.speed=state==="overwhelmed"?.42:1;
    }
    var P=api.P,dirH=api.B&&api.B()? (api.B().e.x<P.x?3:2):P.dir;
    var hero=placeActor("mage","hero",P.x,P.y,dirH,pose,time);
    if(fx.group.parent!==hero.root)hero.root.add(fx.group);
    showFx(pose.fx,time,q);
    if(state==="support"){
      var gid=GUIDE[(api.B&&api.B()&&api.B().id)||""]||"amber";
      var fknd=ROLE[gid]&&chars[ROLE[gid]]?ROLE[gid]:"rogue";
      var pal=placeActor(fknd,ROLE[gid]?gid:"amber",P.x-34,P.y+16,0,{clip:"Idle",quiet:q,bone:"reach"},time);
      pal.root.rotation.y=0.42;
    }
    window.OBC_MOOD_NOW=state;
    (s.items||[]).forEach(function(o){
      if(o.t==="npc"||o.t==="mentor"||o.t==="way"){
        var who=o.t==="mentor"?(api.gj&&api.gj.GJ&&api.gj.GJ[o.gj]&&api.gj.GJ[o.gj].g):o.t==="way"?"makayla":(o.name||"v")+ (o.spr||"");
        if(o.t==="mentor")who=(window.obcWorld3.gj.GJ[o.gj]||{}).g||"amber";
        var kind=kindOf(who),role=ROLE[who]?who:"villager";
        placeActor(kind,role,o.x,o.y,P.x<o.x?2:3,{clip:"Idle",quiet:q},time+hash(who)%5);
      }
      if(o.t==="lantern"){
        world.traverse(function(n){if(n.userData&&n.userData.lit===o&&n.userData.lamp){n.userData.lamp.material.emissive.setHex(o.lit?0xffb040:0x000000);n.userData.lamp.material.emissiveIntensity=o.lit?0.8:0}});
      }
    });
    var petI=0;try{petI=(api.state&&api.state().hero.pet)|0}catch(e){}
    var pet=petI?pets.dog:pets.cat;pets.cat.visible=pet===pets.cat;pets.dog.visible=pet===pets.dog;
    var side=dirH===3?-1:1;
    var pp=wp(P.x+side*28,P.y+10,0);pet.position.set(pp.x,Math.max(-0.02,landH(pp.x,pp.z)),pp.z);pet.rotation.y=yawOf(dirH);pet.visible=true;
    ensureClouds();
    clouds.forEach(function(c){c.visible=false});
    var B=api.B&&api.B();
    if(B&&B.e){
      var hq=B.max?1-B.hp/Math.max(1,B.max):0;
      var list=[{e:B.e,big:1}];
      for(var w=0;w<(B.worries|0)&&w<3;w++)list.push({e:{x:B.e.x+Math.cos(w*2+time)*(B.e.boss?90:40),y:B.e.y+Math.sin(w*2)*24},big:0});
      list.forEach(function(item,i){
        var c=clouds[i];if(!c)return;
        var p=wp(item.e.x,item.e.y,item.big?1.3:.8);
        c.position.set(p.x,item.big?.55:.35,p.z);
        c.scale.setScalar(item.big?.5:.28);
        c.visible=true;
        var col=new THREE.Color(0xb7c3cc).lerp(new THREE.Color(0xffe3a8),hq);
        c.userData.mat.color.copy(col);
        if(!q)c.position.y+=Math.sin(time*2+i)*.08;
      });
      var mid=wp((P.x+B.e.x)/2,(P.y+B.e.y)/2,0);
      mid.y=Math.max(0,landH(mid.x,mid.z));
      frameCam(mid,B.e.boss?14:12.4,38);
    }else{
      frameCam(hero.root.position,11.6,31);
    }
    renderer.render(scene,camera);
    return true;
  }
  function project(x,y,h){
    var v=wp(x,y,h==null?1.5:h);v.project(camera);
    var st=renderer.domElement.getBoundingClientRect();
    return {x:(v.x*.5+.5)*st.width,y:(-v.y*.5+.5)*st.height};
  }
  function unproject(sx,sy,w,h){
    var ndc=new THREE.Vector2((sx/w)*2-1,-(sy/h)*2+1);
    ray.setFromCamera(ndc,camera);
    if(!ray.ray.intersectPlane(groundPlane,hit))return {x:320,y:220};
    return {x:hit.x/U+320,y:hit.z/U+208};
  }
  function drawLabel(c,o){
    var api=window.obcWorld3;
    var names={mentor:"Talk",way:"Rest",clue:"Read",calm:"Sit",sign:"Read",npc:"Talk",chest:"Open",find:"Take",look:"Look",door:"Enter",page:"Read",path:"Enter",fish:"Fish",lantern:o.lit?"Dim":"Light",house:o.role==="hall"?"Enter":o.role==="office"?"Knock":"Look"};
    var text=(names[o.t]||"Look")+(o.name?" "+String(o.name).split(" ")[0]:"");
    var p=project(o.x,o.y,1.9);
    c.save();c.setTransform(1,0,0,1,0,0);
    c.font="600 14px system-ui,sans-serif";
    var w=c.measureText(text).width+16,st=renderer.domElement.getBoundingClientRect();
    var x=Math.max(w/2+6,Math.min(st.width-w/2-6,p.x)),y=Math.max(22,p.y-6);
    c.fillStyle="#fff6d2";c.strokeStyle="#a87420";c.lineWidth=2;
    c.beginPath();if(c.roundRect)c.roundRect(x-w/2,y-18,w,24,8);else c.rect(x-w/2,y-18,w,24);
    c.fill();c.stroke();c.fillStyle="#3b2a1a";c.textAlign="center";c.fillText(text,x,y);
    c.restore();
    window.OBC_KAY._lbl={o:o,l:o.x-24,r:o.x+24,t:o.y-44,b:o.y-4};
  }
  function addSheetFx(root,pose){
    var key=fxKey(pose.fx);
    function put(name,sc){var g=fxPiece(name);if(!g)return;if(sc)g.scale.setScalar(sc);root.add(g)}
    if(key==="cloud"){put("cloud",.62);put("split",1.55)}
    else if(key==="pack"){put("pack",1.28);put("scribs",1.05)}
    else if(key==="panic"){put("scribs",1.65);put("feet",1)}
    else if(key==="scribs"){put("scribs",1.4);put("worry",1.2)}
    else if(key==="calm")put("calm",1);
    else if(key==="glow"){put("leaves",1);put("halo",1)}
    else if(key==="wave")put("wave",1.15);
    else if(key)put(key,key==="breath"?1.05:1);
  }
  function showStates(){
    var sheet=document.getElementById("w-sheet"),cv=document.getElementById("w-sheet-cv");
    if(!sheet||!cv||!chars.mage)return;
    var names=["calm","worried","overwhelmed","withdrawn","panicked","exhausted","help","breath","support","recover"];
    var labels=["Calm","Worried","Overwhelmed","Withdrawn","Panicked","Exhausted","Asking for help","Grounding","Receiving support","Recovering"];
    var group=new THREE.Group();
    var cast=[];
    names.forEach(function(st,i){
      var root=cloneSkel(chars.mage);
      dress(root,"hero");
      var col=i%5,row=i<5?0:1;
      var pose=MOOD[st]||MOOD.calm;
      root.position.set((col-2)*3.05,0,row?6.2:0);
      root.rotation.y=0.42+(pose.yaw||0);
      root.scale.multiplyScalar(1.24);
      group.add(root);
      rememberRest(root);
      var mixer=new THREE.AnimationMixer(root);
      var clip=shared[pose.clip]||shared.Idle;
      if(clip){var act=mixer.clipAction(clip);act.play();var markT=pose.hold!=null?pose.hold:(st==="overwhelmed"?0.22:st==="recover"?0.48:0.35);rewindBones(root);mixer.setTime(Math.min(clip.duration-0.02,clip.duration*markT))}
      captureClip(root);
      applyPose(root,pose.bone,0.4,true);
      moodTint(root,pose.tint);
      cast.push({root:root,mixer:mixer,pose:pose,clip:clip,row:row,home:root.position.clone()});
      addSheetFx(root,pose);
      if(st==="support"&&chars.rogue){
        var pal=cloneSkel(chars.rogue);
        dress(pal,"amber");
        pal.position.set(root.position.x-1.2,0,root.position.z-0.55);
        pal.scale.multiplyScalar(1.12);
        rememberRest(pal);
        group.add(pal);
        if(shared.Idle){
          var pm=new THREE.AnimationMixer(pal);
          pm.clipAction(shared.Idle).play();
          rewindBones(pal);
          pm.setTime(shared.Idle.duration*0.25);
          captureClip(pal);
          applyPose(pal,"reach",0.3,true);
        }
        pal.rotation.y=0.32;
      }
    });
    var pad=new THREE.Mesh(new THREE.PlaneGeometry(48,36),new THREE.MeshStandardMaterial({color:0xd7e4cc,roughness:1}));
    pad.rotation.x=-Math.PI/2;pad.position.set(0,-0.02,2);
    var holder=new THREE.Scene();
    holder.add(new THREE.AmbientLight(0xfff6ea,0.7));
    holder.add(new THREE.HemisphereLight(0xfff8e8,0x7a9a55,0.55));
    var sun=new THREE.DirectionalLight(0xfff3d8,1.05);sun.position.set(-4,8,6);holder.add(sun);
    holder.add(pad);holder.add(group);
    holder.background=new THREE.Color(0xd7e4cc);
    var W=1700,H=980;
    function paint(now){
      if(!document.body.contains(cv))return;
      cast.forEach(function(a){
        if(a.home)a.root.position.copy(a.home);
        if(!still()&&a.clip&&a.pose.hold==null){rewindBones(a.root);a.mixer.setTime(((now||0)/1000*(a.pose.speed||1))%(a.clip.duration||1));captureClip(a.root)}
        applyPose(a.root,a.pose.bone,(now||0)/1000,still());
        moodTint(a.root,a.pose.tint);
      });
      sheetCam.fov=30;sheetCam.aspect=W/H;sheetCam.position.set(0,9.6,23.5);sheetCam.lookAt(0,0.65,2.6);sheetCam.updateProjectionMatrix();
      renderer.setPixelRatio(1);renderer.setSize(W,H,false);renderer.setClearColor(0xd7e4cc,1);
      var old=scene.fog;scene.fog=null;
      renderer.render(holder,sheetCam);
      scene.fog=old;
      var frame=document.getElementById("w-sheet-frame");
      if(!frame){frame=document.createElement("div");frame.id="w-sheet-frame";frame.style.cssText="position:relative;max-width:1600px";cv.parentNode.insertBefore(frame,cv);frame.appendChild(cv)}
      if(renderer.domElement.parentNode!==frame){renderer.domElement.id="w-sheet-gl";renderer.domElement.style.cssText="width:100%;height:auto;display:block;border-radius:12px;image-rendering:auto";frame.insertBefore(renderer.domElement,cv)}
      cv.width=W;cv.height=H;cv.style.cssText="position:absolute;left:0;top:0;width:100%;height:100%;background:transparent;pointer-events:none;image-rendering:auto";
      var c=cv.getContext("2d");c.clearRect(0,0,W,H);c.font="600 22px system-ui,sans-serif";c.fillStyle="#3a2412";c.textAlign="center";
      cast.forEach(function(a,i){
        var foot=new THREE.Vector3(),head=new THREE.Vector3();
        a.root.getWorldPosition(foot);head.copy(foot);foot.y=0.02;head.y=2.2;
        foot.project(sheetCam);head.project(sheetCam);
        var x=(foot.x*.5+.5)*W;
        var fy=(-foot.y*.5+.5)*H,hy=(-head.y*.5+.5)*H;
        var low=Math.max(fy,hy);
        c.fillText(labels[i],x,Math.min(H-14,low+50));
      });
      if(!still())requestAnimationFrame(paint);
    }
    requestAnimationFrame(paint);
  }
  function fxPiece(name){
    if(!fx||!name)return null;
    var src=fx[name];if(!src)return null;
    var g=src.clone(true);g.visible=true;g.traverse(function(o){if(o.material)o.material=o.material.clone()});
    return g;
  }
}
