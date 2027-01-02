import * as THREE from "three";

const dhakaHour = () => Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone: "Asia/Dhaka" }).format(new Date()));

/** Night falls when it is night in Dhaka. The HUD buttons can change both settings. */
export const mood = {
  night: dhakaHour() < 6 || dhakaHour() >= 18,
  // phones start with lighter graphics
  lite: typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches,
};

/** Where the player stands, read by the minimap. */
export const player = { x: 0, z: 0 };

let audio: AudioContext | null = null;

/** Surf made from filtered noise, so there is no sound file to host. */
export function setSound(on: boolean) {
  audio?.close();
  audio = null;
  if (!on) return;
  audio = new AudioContext();
  const buffer = audio.createBuffer(1, audio.sampleRate * 4, audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0, last = 0; i < data.length; i++) data[i] = last = last * 0.97 + (Math.random() * 2 - 1) * 0.03;
  const source = audio.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  const gain = audio.createGain();
  gain.gain.value = 0.55;
  const swell = audio.createOscillator();
  swell.frequency.value = 0.13;
  const depth = audio.createGain();
  depth.gain.value = 0.35;
  swell.connect(depth).connect(gain.gain);
  source.connect(gain).connect(audio.destination);
  source.start();
  swell.start();
}

export function addAtmosphere(scene: THREE.Scene) {
  const sun = scene.children.find((o) => o instanceof THREE.DirectionalLight) as THREE.DirectionalLight;
  const fill = scene.children.find((o) => o instanceof THREE.HemisphereLight) as THREE.HemisphereLight;
  const meshes = scene.children.filter((o): o is THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> => o instanceof THREE.Mesh);
  const sky = meshes.find((m) => m.material.uniforms?.turbidity);
  const water = meshes.find((m) => m.material.uniforms?.waterColor);
  const fog = scene.fog as THREE.Fog;

  const points = (count: number, size: number, color: number, place: () => number[]) => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(Array.from({ length: count }, place).flat(), 3));
    const cloud = new THREE.Points(geometry, new THREE.PointsMaterial({ color, size, transparent: true, fog: false, depthWrite: false }));
    cloud.frustumCulled = false;
    scene.add(cloud);
    return cloud;
  };
  const stars = points(900, 2.2, 0xffffff, () => {
    const a = Math.random() * Math.PI * 2, r = 500 + Math.random() * 100;
    return [Math.cos(a) * r, 20 + Math.random() * 300, Math.sin(a) * r];
  });
  const flies = points(260, 0.16, 0xd8ff7a, () => [Math.random() * 90 - 45, 1.4 + Math.random() * 2.5, Math.random() * 90 - 45]);

  const day = { sun: sun.color.clone(), fog: fog.color.clone() };
  const night = { sun: new THREE.Color(0x8fb0ff), fog: new THREE.Color(0x0b1830) };
  let k = mood.night ? 1 : 0;
  let last = performance.now();
  let lite: boolean | null = null;
  const update = (renderer: THREE.WebGLRenderer) => {
    if (lite !== mood.lite) {
      lite = mood.lite;
      sun.castShadow = !lite;
      // thousands of grass tufts are the cheapest thing to lose
      for (const o of scene.children) if (o instanceof THREE.InstancedMesh && o.count >= 8000) o.visible = !lite;
      // resizing has to wait until this frame has been drawn
      queueMicrotask(() => renderer.setPixelRatio(lite ? 1 : Math.min(devicePixelRatio, 1.75)));
    }
    // the sun follows the player, so its target is their position
    player.x = sun.target.position.x;
    player.z = sun.target.position.z;
    const now = performance.now();
    k = THREE.MathUtils.damp(k, mood.night ? 1 : 0, 1.5, Math.min((now - last) / 1000, 0.1));
    last = now;
    sun.color.lerpColors(day.sun, night.sun, k);
    sun.intensity = THREE.MathUtils.lerp(3.2, 1.7, k);
    fill.intensity = THREE.MathUtils.lerp(0.6, 0.55, k);
    scene.environmentIntensity = THREE.MathUtils.lerp(0.6, 0.22, k);
    fog.color.lerpColors(day.fog, night.fog, k);
    scene.background = night.fog;
    if (sky) sky.visible = k < 0.5;
    water?.material.uniforms.sunColor.value.lerpColors(day.sun, night.fog, k);
    (stars.material as THREE.PointsMaterial).opacity = k;
    (flies.material as THREE.PointsMaterial).opacity = k * (0.6 + Math.sin(now / 300) * 0.4);
    flies.position.set(Math.sin(now / 1700) * 0.8, Math.sin(now / 900) * 0.3, Math.cos(now / 2100) * 0.8);
  };
  scene.onBeforeRender = update;
}
