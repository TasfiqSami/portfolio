import * as THREE from "three";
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
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  box.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x071525);
  scene.fog = new THREE.Fog(0x071525, 30, 70);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 200);
  const sun = new THREE.DirectionalLight(0xffffff, 1.8);
  sun.position.set(10, 20, 8);
  scene.add(sun, new THREE.HemisphereLight(0x9fdcff, 0x0b2a3a, 1.4));

  const cube = new THREE.BoxGeometry(1, 1, 1);
  const mat = (color: number, glow = 0) => new THREE.MeshLambertMaterial({ color, emissive: color, emissiveIntensity: glow });
  const block = (color: number, x: number, y: number, z: number, w = 1, h = 1, d = 1, glow = 0, parent: THREE.Object3D = scene) => {
    const m = new THREE.Mesh(cube, mat(color, glow));
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    parent.add(m);
    return m;
  };

  // voxel island with stone paths leading out to every place
  const R = 30;
  const cells: [number, number][] = [];
  for (let x = -R; x <= R; x++) for (let z = -R; z <= R; z++) if (Math.hypot(x, z) < R) cells.push([x, z]);
  const ground = new THREE.InstancedMesh(cube, mat(0xffffff), cells.length);
  const m4 = new THREE.Matrix4();
  const color = new THREE.Color();
  cells.forEach(([x, z], i) => {
    const path = places.some((p) => {
      const t = Math.max(0, Math.min(1, (x * p.x + z * p.z) / (p.x * p.x + p.z * p.z)));
      return Math.hypot(x - p.x * t, z - p.z * t) < 0.9;
    });
    ground.setMatrixAt(i, m4.makeTranslation(x, -0.5 - (path ? 0.04 : Math.random() * 0.15), z));
    ground.setColorAt(i, color.set(path ? 0x5b7a8c : Math.random() > 0.5 ? 0x14594f : 0x17665a));
    if (!path && Math.hypot(x, z) > 9 && Math.random() < 0.03 && places.every((p) => Math.hypot(x - p.x, z - p.z) > 5)) {
      block(0x4a3426, x, 0.75, z, 0.5, 1.5, 0.5);
      block(0x0e7490, x, 2, z, 1.8, 1.4, 1.8);
    }
  });
  scene.add(ground);

  const spinners: THREE.Object3D[] = [];
  places.forEach((p) => {
    const g = new THREE.Group();
    g.position.set(p.x, 0, p.z);
    scene.add(g);
    for (const s of [-1.6, 1.6]) block(0x2b4a5e, s, 1.2, 0, 0.8, 2.4, 0.8, 0, g);
    block(0x2b4a5e, 0, 2.8, 0, 4, 0.8, 1, 0, g);
    block(p.color, 0, 1.2, -0.2, 2.4, 2.4, 0.2, 0.45, g);
    spinners.push(block(p.color, 0, 4.4, 0, 0.9, 0.9, 0.9, 0.7, g));
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 96;
    const t = c.getContext("2d")!;
    t.font = "600 42px system-ui";
    t.textAlign = "center";
    t.fillStyle = "#f4faff";
    t.fillText(p.name, 256, 60);
    const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c) }));
    label.position.y = 5.8;
    label.scale.set(6, 1.125, 1);
    g.add(label);
  });

  const hero = new THREE.Group();
  const legs = [-0.2, 0.2].map((x) => block(0x1e3a5f, x, 0.35, 0, 0.35, 0.7, 0.35, 0, hero));
  block(0x0e7490, 0, 1.15, 0, 0.8, 0.9, 0.45, 0, hero);
  block(0xc68d6b, 0, 1.95, 0, 0.65, 0.65, 0.65, 0, hero);
  block(0x1a1210, 0, 2.32, -0.04, 0.72, 0.2, 0.72, 0, hero);
  scene.add(hero);
  const egg = block(0x3b0764, -18, 0.8, 14, 0.8, 1.1, 0.8, 0.6);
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
  const clear = () => keys.clear();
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
  addEventListener("blur", clear);
  renderer.domElement.addEventListener("pointerdown", point);
  renderer.domElement.addEventListener("pointermove", point);

  let near: Place | null = null;
  let last = performance.now();
  const move = new THREE.Vector3();
  const view = new THREE.Vector3(0, 11, 14);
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
      hero.position.addScaledVector(move, 9 * dt).clampLength(0, R - 1.5);
      hero.rotation.y = Math.atan2(move.x, move.z);
    }
    legs.forEach((l, i) => (l.rotation.x = walking ? Math.sin(now / 90 + i * Math.PI) * 0.7 : 0));
    camera.position.lerp(move.copy(hero.position).add(view), 1 - Math.exp(-5 * dt));
    camera.lookAt(hero.position.x, 1.5, hero.position.z);
    spinners.forEach((s, i) => {
      s.rotation.y = now / 900 + i;
      s.position.y = 4.4 + Math.sin(now / 500 + i) * 0.2;
    });
    if (!carried && hero.position.distanceTo(egg.position) < 1.6) {
      carried = true;
      onEgg();
    }
    if (carried) egg.position.copy(hero.position).setY(3.3 + Math.sin(now / 250) * 0.15);
    egg.rotation.y = now / 700;
    const found = places.find((p) => Math.hypot(p.x - hero.position.x, p.z - hero.position.z) < 4) ?? null;
    if (found !== near) onNear((near = found));
    renderer.render(scene, camera);
  });

  return {
    travel: (p: Place) => {
      target = null;
      hero.position.set(p.x, 0, p.z + 2.5);
    },
    dispose: () => {
      removeEventListener("resize", size);
      removeEventListener("keydown", down);
      removeEventListener("keyup", up);
      removeEventListener("blur", clear);
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
