import * as THREE from "three";
import { Sky } from "three/addons/objects/Sky.js";
import { Water } from "three/addons/objects/Water.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { HDRLoader } from "three/addons/loaders/HDRLoader.js";
import { projects, site } from "./data/site";

export type Place = { name: string; text: string; link: string; x: number; z: number; color: number };

const hues = { SYXLOR: 0x67e8f9, "Plugins and mods": 0xa78bfa, Communities: 0xfbbf24 };
const at = (i: number, n: number, r: number) => [Math.sin((i / n) * Math.PI * 2) * r, -Math.cos((i / n) * Math.PI * 2) * r];

export const places: Place[] = [
  ...projects.map((p, i) => {
    const [x, z] = at(i, projects.length, 22);
    return { name: p.title, text: `${p.description} (${p.stack})`, link: p.link, x, z, color: hues[p.group] };
  }),
  { name: "About me", text: "Software engineer in Dhaka. Minecraft development since 2020, software since 2021.", link: "/about", x: -7, z: -6, color: 0xf4faff },
  { name: "Contact", text: "Step through and send me a message.", link: `mailto:${site.email}`, x: 7, z: -6, color: 0x34d399 },
];

export function createWorld(box: HTMLElement, onNear: (p: Place | null) => void, onEgg: () => void) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.55;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  box.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xc9b8a8, 60, 260);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.5, 2000);

  const loader = new THREE.TextureLoader();
  const texture = (file: string, repeat: number, srgb = true) => {
    const t = loader.load(`https://cdn.jsdelivr.net/gh/mrdoob/three.js@r180/examples/textures/${file}`);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat, repeat);
    t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const grass = texture("terrain/grasslight-big.jpg", 24);
  const brick = texture("brick_diffuse.jpg", 1);
  const wood = texture("hardwood2_diffuse.jpg", 1);

  const cdn = "https://cdn.jsdelivr.net/gh/mrdoob/three.js@r180/examples/";
  new HDRLoader().load(`${cdn}textures/equirectangular/venice_sunset_1k.hdr`, (hdr) => {
    hdr.mapping = THREE.EquirectangularReflectionMapping;
    scene.environment = hdr;
    scene.environmentIntensity = 0.6;
  });
  const bump = texture("brick_bump.jpg", 1, false);

  const sunDir = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(72), THREE.MathUtils.degToRad(35));
  const sky = new Sky();
  sky.scale.setScalar(1500);
  const u = sky.material.uniforms;
  u.turbidity.value = 6;
  u.rayleigh.value = 2;
  u.mieCoefficient.value = 0.005;
  u.mieDirectionalG.value = 0.85;
  u.sunPosition.value.copy(sunDir);
  scene.add(sky);
  const water = new Water(new THREE.PlaneGeometry(2000, 2000), {
    textureWidth: 512,
    textureHeight: 512,
    waterNormals: texture("waternormals.jpg", 1, false),
    sunDirection: sunDir,
    sunColor: 0xfff1d6,
    waterColor: 0x0b4f66,
    distortionScale: 3,
    fog: true,
  });
  water.rotation.x = -Math.PI / 2;
  water.position.y = -0.9;
  scene.add(water);

  const sun = new THREE.DirectionalLight(0xffdfb0, 3.2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0005;
  Object.assign(sun.shadow.camera, { left: -28, right: 28, top: 28, bottom: -28, far: 120 });
  scene.add(sun, sun.target, new THREE.HemisphereLight(0xbfdcff, 0x4a5a2a, 0.6));

  const std = (p: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ roughness: 0.9, ...p });
  const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0, parent: THREE.Object3D = scene) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  const cube = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);

  // island: flat in the middle, sloping through a beach into the sea
  const R = 36;
  const height = (x: number, z: number) => {
    const d = Math.hypot(x, z) + Math.sin(Math.atan2(z, x) * 7) * 1.5;
    return d < R ? 0 : -Math.min(4, (d - R) * 0.28);
  };
  const land = new THREE.PlaneGeometry(110, 110, 220, 220).rotateX(-Math.PI / 2);
  const pos = land.attributes.position;
  const colors: number[] = [];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const h = height(x, z);
    pos.setY(i, h);
    const patch = 0.85 + 0.15 * Math.sin(x * 0.21) * Math.cos(z * 0.17);
    if (h < 0) colors.push(2.6, 1.7, 1.1);
    else colors.push(patch, patch, patch);
  }
  land.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  land.computeVertexNormals();
  mesh(land, std({ map: grass, vertexColors: true })).castShadow = false;

  const paving = std({ map: texture("brick_diffuse.jpg", 1), color: 0xb9b3a8 });
  places.forEach((p, i) => {
    const length = Math.hypot(p.x, p.z);
    const path = mesh(cube(1.8, 0.06, length), paving, p.x / 2, 0.02 + i * 0.001, p.z / 2);
    path.rotation.y = Math.atan2(p.x, p.z);
    const uv = path.geometry.attributes.uv;
    for (let k = 0; k < uv.count; k++) uv.setY(k, uv.getY(k) * (length / 2));
  });
  mesh(new THREE.CylinderGeometry(4, 4, 0.14, 40), paving);

  const clear = (x: number, z: number, gap: number) =>
    Math.hypot(x, z) > 6 &&
    places.every((p) => {
      const t = Math.max(0, Math.min(1, (x * p.x + z * p.z) / (p.x * p.x + p.z * p.z)));
      return Math.hypot(x - p.x * t, z - p.z * t) > gap && Math.hypot(x - p.x, z - p.z) > gap + 3;
    });
  const spot = (gap: number) => {
    for (;;) {
      const a = Math.random() * Math.PI * 2;
      const d = Math.sqrt(Math.random()) * (R - 3);
      const x = Math.cos(a) * d;
      const z = Math.sin(a) * d;
      if (clear(x, z, gap)) return [x, z];
    }
  };

  const leaf = new THREE.IcosahedronGeometry(1.3, 2);
  const lp = leaf.attributes.position;
  for (let i = 0; i < lp.count; i++) {
    const x = lp.getX(i), y = lp.getY(i), z = lp.getZ(i);
    const k = 1 + 0.22 * Math.sin(x * 7) * Math.sin(y * 6) * Math.sin(z * 8);
    lp.setXYZ(i, x * k, y * k, z * k);
  }
  leaf.computeVertexNormals();
  const leaves = [0x3f6b25, 0x55802b, 0x2f5a27].map((color) => std({ color, flatShading: true }));
  const bark = std({ map: wood, color: 0x8a6a50 });
  const trunk = new THREE.CylinderGeometry(0.22, 0.38, 2.4, 9);
  const trees: THREE.Group[] = [];
  for (let i = 0; i < 45; i++) {
    const [x, z] = spot(3.8);
    const s = 0.7 + Math.random() * 0.7;
    const tree = new THREE.Group();
    tree.position.set(x, 0, z);
    tree.scale.setScalar(s);
    scene.add(tree);
    trees.push(tree);
    mesh(trunk, bark, 0, 1.2, 0, tree);
    const m = leaves[i % 3];
    mesh(leaf, m, 0, 3.1, 0, tree);
    mesh(leaf, m, 0.8, 2.6, 0.2, tree).scale.setScalar(0.65);
    mesh(leaf, m, -0.6, 3.8, -0.3, tree).scale.setScalar(0.6);
  }
  const rock = new THREE.DodecahedronGeometry(0.7);
  const stone = std({ color: 0x8d8a85, flatShading: true });
  for (let i = 0; i < 40; i++) {
    const [x, z] = spot(1.8);
    const m = mesh(rock, stone, x, 0.15, z);
    m.scale.set(0.4 + Math.random(), 0.3 + Math.random() * 0.6, 0.4 + Math.random());
    m.rotation.y = Math.random() * 6;
  }
  const blades = new THREE.InstancedMesh(new THREE.ConeGeometry(0.05, 0.45, 3).translate(0, 0.22, 0), std({ color: 0x6f9a32 }), 5000);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < blades.count; i++) {
    const [x, z] = spot(1.3);
    dummy.position.set(x, 0, z);
    dummy.scale.setScalar(0.5 + Math.random());
    dummy.rotation.set(Math.random() * 0.4 - 0.2, Math.random() * 6, Math.random() * 0.4 - 0.2);
    dummy.updateMatrix();
    blades.setMatrixAt(i, dummy.matrix);
  }
  blades.receiveShadow = true;
  scene.add(blades);
  const far = std({ color: 0x5d7488, flatShading: true });
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const h = 25 + ((i * 37) % 30);
    mesh(new THREE.ConeGeometry(h * 1.3, h, 7), far, Math.cos(a) * 220, h / 2 - 3, Math.sin(a) * 220).castShadow = false;
  }

  // one cottage per place
  const walls = std({ map: brick, bumpMap: bump, bumpScale: 4 });
  const roof = std({ map: wood, color: 0x9a4a35, flatShading: true });
  const door = std({ map: wood });
  const flags: THREE.Object3D[] = [];
  places.forEach((p) => {
    const g = new THREE.Group();
    g.position.set(p.x, 0, p.z);
    scene.add(g);
    mesh(cube(4.4, 2.8, 3.2), walls, 0, 1.4, 0, g);
    mesh(new THREE.ConeGeometry(3.5, 2, 4).rotateY(Math.PI / 4).scale(1.05, 1, 0.82), roof, 0, 3.8, 0, g);
    mesh(cube(0.6, 1.4, 0.6), walls, 1.3, 4, -0.4, g);
    mesh(cube(1, 1.8, 0.12), door, 0, 0.9, 1.62, g);
    const glow = std({ color: p.color, emissive: p.color, emissiveIntensity: 0.7, roughness: 0.2 });
    for (const x of [-1.4, 1.4]) {
      mesh(cube(0.95, 0.95, 0.08), door, x, 1.6, 1.61, g);
      mesh(cube(0.75, 0.75, 0.1), glow, x, 1.6, 1.63, g);
    }
    mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.6), bark, -2.8, 1.8, 1.4, g);
    flags.push(mesh(cube(1.2, 0.7, 0.04).translate(0.6, 0, 0), glow, -2.8, 3.2, 1.4, g));
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 96;
    const t = c.getContext("2d")!;
    t.fillStyle = "rgba(20,14,10,.75)";
    t.roundRect(6, 10, 500, 76, 22);
    t.fill();
    t.font = "600 40px system-ui";
    t.textAlign = "center";
    t.fillStyle = "#fff7ea";
    t.fillText(p.name, 256, 62);
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    const label = new THREE.Sprite(new THREE.SpriteMaterial({ map, toneMapped: false }));
    label.position.y = 6;
    label.scale.set(5.6, 1.05, 1);
    g.add(label);
  });

  const hero = new THREE.Group();
  const limb = (r: number, len: number, color: number, x: number, y: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, 0);
    hero.add(pivot);
    mesh(new THREE.CapsuleGeometry(r, len, 4, 10), std({ color }), 0, -len / 2 - r / 2, 0, pivot);
    return pivot;
  };
  const legs = [limb(0.16, 0.55, 0x22344d, -0.2, 0.9), limb(0.16, 0.55, 0x22344d, 0.2, 0.9)];
  const arms = [limb(0.11, 0.55, 0x0e7490, -0.52, 1.7), limb(0.11, 0.55, 0x0e7490, 0.52, 1.7)];
  mesh(new THREE.CapsuleGeometry(0.34, 0.45, 6, 14), std({ color: 0x0e7490 }), 0, 1.35, 0, hero);
  mesh(new THREE.SphereGeometry(0.33, 24, 18), std({ color: 0xc68d6b, roughness: 0.7 }), 0, 2.15, 0, hero);
  mesh(new THREE.SphereGeometry(0.36, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), std({ color: 0x17100d }), 0, 2.2, -0.03, hero).rotation.x = -0.25;
  scene.add(hero);
  // the capsule figure above stands in until the human model arrives
  const models = new GLTFLoader();
  let mixer: THREE.AnimationMixer | null = null;
  let idle: THREE.AnimationAction | null = null;
  let run: THREE.AnimationAction | null = null;
  models.load(`${cdn}models/gltf/Soldier.glb`, (gltf) => {
    hero.clear();
    gltf.scene.scale.setScalar(1.35);
    gltf.scene.rotation.y = Math.PI;
    gltf.scene.traverse((o) => (o.castShadow = o.receiveShadow = true));
    hero.add(gltf.scene);
    mixer = new THREE.AnimationMixer(gltf.scene);
    const clip = (name: string) => mixer!.clipAction(THREE.AnimationClip.findByName(gltf.animations, name)!);
    idle = clip("Idle").play();
    run = clip("Run").play();
    run.weight = 0;
  });
  const birds: { body: THREE.Object3D; mixer: THREE.AnimationMixer }[] = [];
  models.load(`${cdn}models/gltf/Stork.glb`, (gltf) => {
    for (let i = 0; i < 5; i++) {
      const body = gltf.scene.clone();
      body.scale.setScalar(0.018);
      scene.add(body);
      const m = new THREE.AnimationMixer(body);
      m.clipAction(gltf.animations[0]).play().time = i * 0.3;
      birds.push({ body, mixer: m });
    }
  });
  const egg = mesh(new THREE.SphereGeometry(0.45, 24, 18).scale(1, 1.35, 1), std({ color: 0x1a0b2e, emissive: 0x6d28d9, emissiveIntensity: 0.6, roughness: 0.3 }), -18, 0.7, 14);
  let carried = false;

  const keys = new Set<string>();
  let target: THREE.Vector3 | null = null;
  const ray = new THREE.Raycaster();
  const floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const point = (e: PointerEvent) => {
    if (e.type === "pointermove" && !e.buttons) return;
    ray.setFromCamera(new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2), camera);
    target = ray.ray.intersectPlane(floor, new THREE.Vector3());
  };
  const down = (e: KeyboardEvent) => {
    keys.add(e.code);
    if (e.code.startsWith("Arrow")) e.preventDefault();
  };
  const up = (e: KeyboardEvent) => keys.delete(e.code);
  const blur = () => keys.clear();
  const size = () => {
    renderer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    camera.fov = camera.aspect < 1 ? 68 : 50;
    camera.updateProjectionMatrix();
  };
  size();
  addEventListener("resize", size);
  addEventListener("keydown", down);
  addEventListener("keyup", up);
  addEventListener("blur", blur);
  renderer.domElement.addEventListener("pointerdown", point);
  renderer.domElement.addEventListener("pointermove", point);

  let near: Place | null = null;
  let last = performance.now();
  const move = new THREE.Vector3();
  const view = new THREE.Vector3(0, 6, 12);
  camera.position.copy(view);
  renderer.setAnimationLoop((now) => {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    const key = (a: string, b: string) => Number(keys.has(a) || keys.has(b));
    move.set(key("KeyD", "ArrowRight") - key("KeyA", "ArrowLeft"), 0, key("KeyS", "ArrowDown") - key("KeyW", "ArrowUp"));
    if (move.lengthSq()) target = null;
    else if (target) {
      move.subVectors(target, hero.position).setY(0);
      if (move.length() < 0.3) target = null;
    }
    const walking = move.lengthSq() > 0.05;
    if (walking) {
      move.normalize();
      hero.position.addScaledVector(move, 6.5 * dt).setY(0).clampLength(0, R + 1);
      hero.rotation.y = Math.atan2(move.x, move.z);
      for (const p of places) {
        const dx = hero.position.x - p.x;
        const dz = hero.position.z - p.z;
        if (Math.abs(dx) < 2.6 && Math.abs(dz) < 2) {
          if (Math.abs(dx) / 2.6 > Math.abs(dz) / 2) hero.position.x = p.x + Math.sign(dx) * 2.6;
          else hero.position.z = p.z + Math.sign(dz) * 2;
        }
      }
      hero.position.y = height(hero.position.x, hero.position.z);
    }
    const swing = walking ? Math.sin(now / 100) * 0.7 : 0;
    legs.forEach((l, i) => (l.rotation.x = i ? -swing : swing));
    arms.forEach((l, i) => (l.rotation.x = i ? swing : -swing));
    if (idle && run) {
      run.weight = THREE.MathUtils.damp(run.weight, walking ? 1 : 0, 10, dt);
      idle.weight = 1 - run.weight;
      mixer!.update(dt);
    }
    birds.forEach((b, i) => {
      const a = now / 9000 + i * 0.25;
      b.body.position.set(Math.cos(a) * (26 + i * 2), 11 + i * 0.7, Math.sin(a) * (26 + i * 2));
      b.body.rotation.y = -a;
      b.mixer.update(dt);
    });
    // keep the view clear: hide trees standing between the camera and the player
    for (const t of trees) {
      const ahead = t.position.z - hero.position.z;
      t.visible = !(ahead > -1 && ahead < 15 && Math.abs(t.position.x - hero.position.x) < 4);
    }
    camera.position.lerp(move.copy(hero.position).add(view), 1 - Math.exp(-5 * dt));
    camera.lookAt(hero.position.x, 2, hero.position.z);
    sun.target.position.copy(hero.position);
    sun.position.copy(hero.position).addScaledVector(sunDir, 60);
    water.material.uniforms.time.value = now / 1600;
    flags.forEach((f, i) => (f.rotation.y = Math.sin(now / 350 + i) * 0.35));
    if (!carried && hero.position.distanceTo(egg.position) < 1.6) {
      carried = true;
      onEgg();
    }
    if (carried) egg.position.copy(hero.position).setY(3.3 + Math.sin(now / 250) * 0.15);
    egg.rotation.y = now / 700;
    const found = places.find((p) => Math.hypot(p.x - hero.position.x, p.z - hero.position.z) < 5) ?? null;
    if (found !== near) onNear((near = found));
    renderer.render(scene, camera);
  });

  return {
    travel: (p: Place) => {
      target = null;
      hero.position.set(p.x, 0, p.z + 4);
    },
    dispose: () => {
      removeEventListener("resize", size);
      removeEventListener("keydown", down);
      removeEventListener("keyup", up);
      removeEventListener("blur", blur);
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
