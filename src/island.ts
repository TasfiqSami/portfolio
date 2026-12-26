import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { createLife } from "./life";
import type { Place } from "./world";

const hash = (x: number, z: number) => {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const noise = (x: number, z: number) => {
  const i = Math.floor(x), j = Math.floor(z);
  const u = THREE.MathUtils.smoothstep(x - i, 0, 1), v = THREE.MathUtils.smoothstep(z - j, 0, 1);
  const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
const fbm = (x: number, z: number) => noise(x, z) * 0.55 + noise(x * 2.1, z * 2.1) * 0.3 + noise(x * 4.3, z * 4.3) * 0.15;
const smooth = THREE.MathUtils.smoothstep;

export function createIsland(scene: THREE.Scene, places: Place[], grass: THREE.Texture, wood: THREE.Texture) {
  const toPath = (x: number, z: number) =>
    Math.min(...places.map((p) => {
      const t = Math.max(0, Math.min(1, (x * p.x + z * p.z) / (p.x * p.x + p.z * p.z)));
      return Math.hypot(x - p.x * t, z - p.z * t);
    }));
  const toHouse = (x: number, z: number) => Math.min(...places.map((p) => Math.hypot(x - p.x, z - p.z)));

  // sea level is 0: coast from noise, mountains in the north, flat ground under paths and houses
  const height = (x: number, z: number) => {
    const d = Math.hypot(x, z) + (fbm(x * 0.045 + 9, z * 0.045 + 3) - 0.5) * 34;
    const coast = 1 - smooth(d, 58, 82);
    let h = -5 + coast * 6 + (fbm(x * 0.07, z * 0.07) - 0.45) * 2.4 * coast;
    const north = smooth(-z, 40, 58) * (1 - smooth(d, 55, 76));
    h += north * fbm(x * 0.09 + 20, z * 0.09) ** 2 * 34;
    const flat = 1 - smooth(Math.min(toPath(x, z), toHouse(x, z) - 3), 1.5, 6);
    return THREE.MathUtils.lerp(h, 1, flat);
  };

  const std = (p: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ roughness: 0.95, ...p });
  const land = new THREE.PlaneGeometry(200, 200, 320, 320).rotateX(-Math.PI / 2);
  const pos = land.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setY(i, height(pos.getX(i), pos.getZ(i)));
  land.computeVertexNormals();
  const nor = land.attributes.normal;
  const colors: number[] = [];
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    let green = 0;
    if (y < 0.55) c.set(y < -0.4 ? 0x8a7a55 : 0xd8c28f);
    else if (nor.getY(i) < 0.8 || y > 9) c.set(0x716b62).multiplyScalar(0.8 + noise(x, z) * 0.45);
    else if (toPath(x, z) < 1.1 || Math.hypot(x, z) < 4) c.set(0x9a805a);
    else {
      green = 1;
      c.setScalar(0.75 + fbm(x * 0.12, z * 0.12) * 0.5);
    }
    colors.push(c.r, c.g, c.b, green);
  }
  land.setAttribute("color", new THREE.Float32BufferAttribute(colors, 4));
  grass.repeat.set(48, 48);
  const soil = std({ map: grass, vertexColors: true });
  // vertex alpha says how much is grass; elsewhere the texture only adds grain to the colour
  soil.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <color_fragment>",
      "diffuseColor.rgb = mix(vColor.rgb * (0.7 + dot(diffuseColor.rgb, vec3(1.4))), diffuseColor.rgb * vColor.rgb, vColor.a);",
    );
  };
  const ground = new THREE.Mesh(land, soil);
  ground.receiveShadow = true;
  scene.add(ground);

  const dummy = new THREE.Object3D();
  const scatter = (count: number, ok: (x: number, z: number, h: number) => boolean) => {
    const spots: THREE.Vector4[] = [];
    for (let tries = 0; spots.length < count && tries < count * 40; tries++) {
      const x = Math.random() * 170 - 85, z = Math.random() * 170 - 85;
      const h = height(x, z);
      if (ok(x, z, h)) spots.push(new THREE.Vector4(x, h, z, 0.7 + Math.random() * 0.7));
    }
    return spots;
  };
  const groves: { meshes: THREE.InstancedMesh[]; spots: THREE.Vector4[]; hidden: boolean[] }[] = [];
  const place = (meshes: THREE.InstancedMesh[], i: number, s: THREE.Vector4, scale: number) => {
    dummy.position.set(s.x, s.y - 0.05, s.z);
    dummy.rotation.set(0, i * 2.4, 0);
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    for (const m of meshes) {
      m.setMatrixAt(i, dummy.matrix);
      m.instanceMatrix.needsUpdate = true;
    }
  };
  const plant = (parts: [THREE.BufferGeometry, THREE.Material][], spots: THREE.Vector4[], shadows = true) => {
    const meshes = parts.map(([geo, mat]) => {
      const m = new THREE.InstancedMesh(geo, mat, spots.length);
      m.castShadow = shadows;
      m.receiveShadow = true;
      m.frustumCulled = false;
      scene.add(m);
      return m;
    });
    spots.forEach((s, i) => place(meshes, i, s, s.w));
    if (shadows) groves.push({ meshes, spots, hidden: [] });
  };

  const rough = (geo: THREE.BufferGeometry, amount: number) => {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const k = 1 + amount * Math.sin(x * 7) * Math.sin(y * 6) * Math.sin(z * 8);
      p.setXYZ(i, x * k, y * k, z * k);
    }
    geo.computeVertexNormals();
    return geo;
  };
  const bark = std({ map: wood, color: 0x8a6a50 });
  const trunk = new THREE.CylinderGeometry(0.2, 0.36, 2.6, 8).translate(0, 1.3, 0);
  const crown = mergeGeometries(
    [[0, 3.2, 0, 1.3], [0.9, 2.7, 0.2, 0.85], [-0.7, 2.9, 0.4, 0.9], [-0.2, 4.1, -0.4, 0.85], [0.3, 3.1, -0.9, 0.8]]
      .map(([x, y, z, r]) => rough(new THREE.IcosahedronGeometry(r, 3), 0.28).translate(x, y, z)),
  );
  const open = (x: number, z: number, gap: number) => toPath(x, z) > gap && toHouse(x, z) > gap + 3 && Math.hypot(x, z) > 9;
  for (const [color, count] of [[0x3f6b25, 110], [0x55802b, 90]])
    plant([[trunk, bark], [crown, std({ color })]], scatter(count, (x, z, h) => h > 0.8 && h < 4 && open(x, z, 4) && fbm(x * 0.06 + 5, z * 0.06) > 0.45));
  const pine = mergeGeometries([0, 1, 2, 3].map((i) => new THREE.ConeGeometry(1.5 - i * 0.3, 1.8, 10).translate(0, 2 + i * 0.85, 0)));
  plant([[trunk, bark], [pine, std({ color: 0x24462c })]], scatter(160, (x, z, h) => h > 2.5 && h < 11 && open(x, z, 4)));

  const stem = new THREE.CylinderGeometry(0.14, 0.24, 4.4, 8, 6).translate(0, 2.2, 0);
  const sp = stem.attributes.position;
  for (let i = 0; i < sp.count; i++) sp.setX(i, sp.getX(i) + (sp.getY(i) / 4.4) ** 2 * 1.1);
  const fronds = mergeGeometries([0, 1, 2, 3, 4, 5, 6, 7].map((n) => {
    const leaf = new THREE.PlaneGeometry(2.8, 0.75, 10, 1).translate(1.4, 0, 0).rotateX(-Math.PI / 2);
    const p = leaf.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const t = p.getX(i) / 2.8;
      p.setY(i, Math.sin(t * 2.6) * 0.7 - t * t * 0.9);
      p.setZ(i, p.getZ(i) * (1 - t) * (i % 2 ? 1 : 0.7));
    }
    leaf.computeVertexNormals();
    return leaf.rotateY((n / 8) * Math.PI * 2).translate(1.1, 4.4, 0);
  }));
  plant([[stem, bark], [fronds, std({ color: 0x4f8a2e, side: THREE.DoubleSide })]], scatter(70, (x, z, h) => h > 0.15 && h < 0.9 && open(x, z, 4)));

  const stone = std({ color: 0x827d75, flatShading: true });
  plant([[rough(new THREE.IcosahedronGeometry(0.6, 1), 0.35), stone]], scatter(220, (x, z, h) => h > -0.5 && toPath(x, z) > 2 && toHouse(x, z) > 5), false);
  const tuft = mergeGeometries([-1, 0, 1].map((i) => new THREE.ConeGeometry(0.035, 0.5, 3).translate(0, 0.24, 0).rotateZ(i * 0.35)));
  plant([[tuft, std({ color: 0x739c36 })]], scatter(9000, (x, z, h) => h > 0.7 && h < 5 && toPath(x, z) > 1.3 && toHouse(x, z) > 3.5), false);

  // wooden dock on the south shore and a lighthouse on the east one
  let shore = 0;
  while (height(0, shore) > 0.3 && shore < 95) shore += 0.5;
  for (let i = 0; i < 22; i++) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(3, 0.18, 0.7), bark);
    plank.position.set(0, 0.55, shore - 3 + i * 0.75);
    plank.castShadow = true;
    scene.add(plank);
    if (i % 5 === 0)
      for (const x of [-1.4, 1.4]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 3), bark);
        post.position.set(x, -0.2, plank.position.z);
        scene.add(post);
      }
  }
  let east = 40;
  while (height(east, 8) > 0.8 && east < 95) east += 0.5;
  for (let i = 0; i < 5; i++) {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.5 - (i + 1) * 0.14, 1.5 - i * 0.14, 2.2, 20), std({ color: i % 2 ? 0xb23a30 : 0xf1ece0 }));
    ring.position.set(east - 3, height(east - 3, 8) + 1.1 + i * 2.2, 8);
    ring.castShadow = true;
    scene.add(ring);
  }
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.8), std({ color: 0xfff2b0, emissive: 0xffe680, emissiveIntensity: 2 }));
  lamp.position.set(east - 3, height(east - 3, 8) + 11.8, 8);
  scene.add(lamp);

  const puff = document.createElement("canvas");
  puff.width = puff.height = 128;
  const g = puff.getContext("2d")!;
  const fade = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  fade.addColorStop(0, "rgba(255,255,255,.9)");
  fade.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = fade;
  g.fillRect(0, 0, 128, 128);
  const cloud = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(puff), fog: false, opacity: 0.55, depthWrite: false });
  for (let i = 0; i < 60; i++) {
    const s = new THREE.Sprite(cloud);
    const a = Math.floor(i / 5) * 0.55, r = 260;
    s.position.set(Math.cos(a) * r + (i % 5) * 16 - 32, 55 + hash(i, 1) * 14 + (Math.floor(i / 5) % 3) * 12, Math.sin(a) * r);
    s.scale.set(55, 22, 1);
    scene.add(s);
  }

  const animate = createLife(scene, places, height, wood);

  // hide anything tall that stands between the camera and the player
  const clearView = (hero: THREE.Vector3) => {
    animate();
    for (const grove of groves)
      grove.spots.forEach((s, i) => {
        const ahead = s.z - hero.z;
        const hide = ahead > -1 && ahead < 17 && Math.abs(s.x - hero.x) < 4;
        if (hide === !!grove.hidden[i]) return;
        grove.hidden[i] = hide;
        place(grove.meshes, i, s, hide ? 0 : s.w);
      });
  };

  return { height, clearView };
}
