import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import type { Place } from "./world";

type Height = (x: number, z: number) => number;

/** Animals, boats, smoke and the small things that make the island feel lived in. */
export function createLife(scene: THREE.Scene, places: Place[], height: Height, wood: THREE.Texture) {
  const std = (p: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ roughness: 0.9, ...p });
  const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = scene) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  const timber = std({ map: wood, color: 0x8a6a50 });
  const dark = std({ color: 0x2c2c30, metalness: 0.6, roughness: 0.4 });
  const bulb = std({ color: 0xffd9a0, emissive: 0xffb347, emissiveIntensity: 2.5 });
  const ticks: ((t: number, dt: number) => void)[] = [];

  // lamp posts beside every path, barrels and crates beside every house
  const post = new THREE.CylinderGeometry(0.07, 0.1, 2.6);
  const glass = new THREE.BoxGeometry(0.32, 0.4, 0.32);
  const barrel = new THREE.CylinderGeometry(0.42, 0.38, 1, 14);
  const crate = new THREE.BoxGeometry(0.85, 0.85, 0.85);
  for (const p of places) {
    const length = Math.hypot(p.x, p.z);
    for (let d = 10; d < length - 4; d += 9) {
      const x = (p.x * d - p.z * 1.7) / length;
      const z = (p.z * d + p.x * 1.7) / length;
      mesh(post, dark, x, height(x, z) + 1.3, z);
      mesh(glass, bulb, x, height(x, z) + 2.75, z);
    }
    mesh(barrel, timber, p.x + 2.8, 1.5, p.z - 0.3);
    mesh(crate, timber, p.x + 2.9, 1.43, p.z + 0.9).rotation.y = p.x;
  }

  // campfire with benches, south of the plaza
  const fire = new THREE.Vector3(0, height(0, 11), 11);
  for (let i = 0; i < 5; i++) {
    const log = mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.5), timber, fire.x, fire.y + 0.2, fire.z);
    log.rotation.set(Math.PI / 2 - 0.25, (i / 5) * Math.PI * 2, 0, "YXZ");
  }
  for (const [x, turn] of [[-2.6, Math.PI / 2], [2.6, Math.PI / 2]]) mesh(new THREE.BoxGeometry(2.4, 0.4, 0.6), timber, x, fire.y + 0.3, fire.z).rotation.y = turn;
  const flames = [0xff5a1f, 0xff9a1f, 0xffe066].map((color, i) => {
    const m = mesh(new THREE.ConeGeometry(0.45 - i * 0.12, 1.4 - i * 0.25, 7), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85 }), fire.x, fire.y + 0.8, fire.z);
    m.castShadow = false;
    return m;
  });
  const glow = new THREE.PointLight(0xff8a30, 30, 18);
  glow.position.set(fire.x, fire.y + 1.5, fire.z);
  scene.add(glow);
  ticks.push((t) => {
    flames.forEach((f, i) => f.scale.set(1, 1 + Math.sin(t * (9 + i * 4) + i) * 0.25, 1));
    glow.intensity = 30 + Math.sin(t * 17) * 6 + Math.sin(t * 7) * 4;
  });

  // smoke from the fire and from every chimney
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const g = canvas.getContext("2d")!;
  const fade = g.createRadialGradient(32, 32, 2, 32, 32, 32);
  fade.addColorStop(0, "#fff");
  fade.addColorStop(1, "#fff0");
  g.fillStyle = fade;
  g.fillRect(0, 0, 64, 64);
  const puff = new THREE.CanvasTexture(canvas);
  const smoke = [{ x: fire.x, y: fire.y + 1.4, z: fire.z }, ...places.map((p) => ({ x: p.x + 1.3, y: 5.8, z: p.z - 0.4 }))].flatMap((from) =>
    [0, 1, 2, 3, 4].map((i) => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, color: 0xbdb8b2, transparent: true, depthWrite: false }));
      scene.add(s);
      return { s, from, offset: i / 5 };
    }),
  );
  ticks.push((t) => {
    for (const { s, from, offset } of smoke) {
      const k = (t * 0.22 + offset) % 1;
      s.position.set(from.x + k * k * 1.6, from.y + k * 4, from.z);
      s.scale.setScalar(0.5 + k * 1.8);
      s.material.opacity = 0.45 * (1 - k);
    }
  });

  // flowers and bushes
  const dummy = new THREE.Object3D();
  const sprinkle = (geo: THREE.BufferGeometry, mat: THREE.Material, count: number, lift: number, colors: number[]) => {
    const m = new THREE.InstancedMesh(geo, mat, count);
    const c = new THREE.Color();
    for (let i = 0, tries = 0; i < count && tries < count * 30; tries++) {
      const x = Math.random() * 110 - 55, z = Math.random() * 110 - 55;
      const h = height(x, z);
      if (h < 0.75 || h > 3 || places.some((p) => Math.hypot(x - p.x, z - p.z) < 4) || Math.hypot(x, z) < 8) continue;
      dummy.position.set(x, h + lift, z);
      dummy.rotation.y = Math.random() * 6;
      dummy.scale.setScalar(0.6 + Math.random() * 0.8);
      dummy.updateMatrix();
      m.setColorAt(i, c.set(colors[i % colors.length]));
      m.setMatrixAt(i++, dummy.matrix);
    }
    m.receiveShadow = true;
    scene.add(m);
  };
  sprinkle(new THREE.IcosahedronGeometry(0.11, 0), std({ color: 0xffffff }), 1600, 0.28, [0xfff4f4, 0xffd23f, 0xff6b8b, 0x9b8cff]);
  sprinkle(new THREE.IcosahedronGeometry(0.55, 2).scale(1, 0.65, 1), std({ color: 0xffffff, flatShading: true }), 180, 0.2, [0x3d6a24, 0x4f7d2a, 0x335a22]);

  // sailing boats and leaping dolphins offshore
  const hull = new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(1.1, 1, 3);
  const sail = new THREE.ConeGeometry(1.3, 4, 3).scale(0.08, 1, 1);
  const boats = [0, 1, 2, 3].map((i) => {
    const b = new THREE.Group();
    scene.add(b);
    mesh(hull, std({ map: wood, color: 0xa0603a, side: THREE.DoubleSide }), 0, 0.7, 0, b);
    mesh(new THREE.CylinderGeometry(0.08, 0.08, 5), timber, 0, 3, 0, b);
    mesh(sail, std({ color: 0xf4efe2 }), 0, 3.3, 0.7, b);
    return { b, angle: i * 1.7, radius: 80 + i * 6 };
  });
  const skin = std({ color: 0x5d7385, roughness: 0.35 });
  const dolphins = [0, 1, 2].map(() => {
    const d = mesh(new THREE.CapsuleGeometry(0.4, 1.6, 6, 12).rotateX(Math.PI / 2), skin, 0, -3, 0);
    mesh(new THREE.ConeGeometry(0.25, 0.7, 4).scale(0.3, 1, 1), skin, 0, 0.5, 0, d);
    return d;
  });
  ticks.push((t) => {
    for (const { b, angle, radius } of boats) {
      const a = angle + t * 0.025;
      b.position.set(Math.cos(a) * radius, Math.sin(t * 1.4 + angle) * 0.18, Math.sin(a) * radius);
      b.rotation.set(Math.sin(t + angle) * 0.04, -a, Math.sin(t * 1.3 + angle) * 0.06);
    }
    dolphins.forEach((d, i) => {
      const k = (t * 0.45 + i * 0.12) % 2.5;
      d.position.set(-14 + i * 2.5 + k * 6, k < 1 ? Math.sin(k * Math.PI) * 3 - 0.6 : -3, 88 - i * 2);
      d.rotation.set(0, Math.PI / 2, 0);
      d.rotateX(-Math.cos(k * Math.PI) * 0.9);
    });
  });

  // animated animals: horses in the meadow, flamingos and parrots in the air
  const loader = new GLTFLoader();
  const cdn = "https://cdn.jsdelivr.net/gh/mrdoob/three.js@r180/examples/models/gltf/";
  const herd = (file: string, count: number, scale: number, radius: number, speed: number, fly: number) =>
    loader.load(cdn + file, (gltf) => {
      for (let i = 0; i < count; i++) {
        const body = gltf.scene.clone();
        body.scale.setScalar(scale);
        body.traverse((o) => (o.castShadow = true));
        scene.add(body);
        const mixer = new THREE.AnimationMixer(body);
        mixer.clipAction(gltf.animations[0]).play().time = i * 0.27;
        ticks.push((t, dt) => {
          const a = t * speed + i * 0.22;
          const r = radius + (i % 2) * 2.5;
          const x = Math.cos(a) * r, z = Math.sin(a) * r;
          body.position.set(x, fly ? fly + Math.sin(t + i) : height(x, z), z);
          body.rotation.y = -a;
          mixer.update(dt);
        });
      }
    });
  herd("Horse.glb", 4, 0.012, 20, 0.22, 0);
  herd("Flamingo.glb", 6, 0.015, 62, 0.09, 9);
  herd("Parrot.glb", 4, 0.012, 27, 0.2, 7);

  let last = performance.now();
  return () => {
    const now = performance.now();
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    for (const tick of ticks) tick(now / 1000, dt);
  };
}
