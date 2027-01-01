import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Place } from "./world";

// which Blender model replaces which placeholder, keyed by the placeholder's colour
const plants: Record<string, string> = { "3f6b25": "Tree", "55802b": "Tree", "24462c": "Pine", "4f8a2e": "Palm", "827d75": "Rock" };

/** Bumps for the ground, generated here so there is no file to host. */
function groundNormals() {
  const size = 256;
  const height = new Float32Array(size * size);
  for (const [cells, weight] of [[8, 0.5], [32, 0.3], [96, 0.35]]) {
    const grid = Array.from({ length: cells * cells }, Math.random);
    const at = (x: number, y: number) => grid[(y % cells) * cells + (x % cells)];
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const u = (x * cells) / size, v = (y * cells) / size;
        const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j;
        height[y * size + x] += weight * ((at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b);
      }
  }
  const data = new Uint8Array(size * size * 4);
  const h = (x: number, y: number) => height[((y + size) % size) * size + ((x + size) % size)];
  const n = new THREE.Vector3();
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      n.set((h(x - 1, y) - h(x + 1, y)) * 5, (h(x, y - 1) - h(x, y + 1)) * 5, 1).normalize();
      data.set([n.x * 127 + 128, n.y * 127 + 128, n.z * 127 + 128, 255], (y * size + x) * 4);
    }
  const texture = new THREE.DataTexture(data, size, size);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(40, 40);
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

const time = { value: 0 };

/** Bend instanced leaves and grass a little, more the higher they are. */
function sway(material: THREE.Material) {
  if (material.userData.sways) return;
  material.userData.sways = true;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.time = time;
    shader.vertexShader = "uniform float time;\n" + shader.vertexShader.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\n#ifdef USE_INSTANCING\ntransformed.x += sin(time * 1.6 + instanceMatrix[3].x * 0.35 + instanceMatrix[3].z * 0.27 + position.y) * 0.035 * max(position.y, 0.0);\n#endif",
    );
  };
  material.needsUpdate = true;
}

/** Swap the code-built shapes for the models in /public/models/island.glb. Without the file, nothing changes. */
export async function upgradeScenery(scene: THREE.Object3D, places: Place[]) {
  for (const thing of scene.children) {
    if (thing instanceof THREE.InstancedMesh) {
      const material = thing.material as THREE.MeshStandardMaterial;
      if (material.color?.getHexString() === "739c36") sway(material);
    } else if (thing instanceof THREE.Mesh && thing.geometry.type === "PlaneGeometry" && thing.material.vertexColors) {
      thing.material.normalMap = groundNormals();
      thing.material.normalScale.set(0.5, 0.5);
      thing.material.needsUpdate = true;
      thing.onBeforeRender = () => (time.value = performance.now() / 1000);
    }
  }

  const gltf = await new GLTFLoader().loadAsync("/models/island.glb").catch(() => null);
  if (!gltf) return;
  const model = (name: string) => gltf.scene.getObjectByName(name)!;
  const parts = (name: string) => {
    const meshes: THREE.Mesh[] = [];
    model(name).traverse((o) => o instanceof THREE.Mesh && meshes.push(o));
    return meshes;
  };
  const copy = (name: string) => {
    const object = model(name).clone();
    object.position.set(0, 0, 0);
    object.traverse((o) => (o.castShadow = o.receiveShadow = true));
    return object;
  };
  const hide = (objects: THREE.Object3D[]) => objects.forEach((o) => (o.visible = false));

  const things = [...scene.children];
  things.forEach((thing, i) => {
    if (thing instanceof THREE.InstancedMesh) {
      const name = plants[(thing.material as THREE.MeshStandardMaterial).color?.getHexString()];
      if (!name) return;
      const meshes = parts(name);
      thing.geometry = mergeGeometries(meshes.map((m) => m.geometry), true)!;
      thing.material = meshes.map((m) => m.material as THREE.Material);
      thing.material.forEach((m: THREE.Material) => /Leaf|Needle|Frond/.test(m.name) && sway(m));
      // trees and palms had a separate trunk, which the model already includes
      if (name !== "Rock") things[i - 1].visible = false;
    } else if (thing instanceof THREE.Group) {
      const place = places.find((p) => Math.abs(p.x - thing.position.x) < 0.01 && Math.abs(p.z - thing.position.z) < 0.01);
      const first = thing.children[0];
      if (place) {
        // keep the name label, flag pole and flag
        hide(thing.children.filter((c) => c instanceof THREE.Mesh && c.position.x !== -2.8));
        const house = copy("Cottage");
        house.traverse((o) => {
          if (o instanceof THREE.Mesh && o.material.name === "Glow") {
            o.material = o.material.clone();
            o.material.color.set(place.color);
            o.material.emissive.set(place.color);
            o.material.emissiveIntensity = 0.6;
          }
        });
        thing.add(house);
      } else if (first instanceof THREE.Mesh && first.geometry.type === "SphereGeometry" && thing.children.length === 3) {
        hide(thing.children);
        thing.add(copy("Boat"));
      }
    }
  });

  const rings = things.filter((o) => o instanceof THREE.Mesh && o.geometry.type === "CylinderGeometry" && o.geometry.parameters.height === 2.2);
  if (rings.length) {
    const tower = copy("Lighthouse");
    tower.position.copy(rings[0].position).y -= 1.1;
    scene.add(tower);
    hide([...rings, ...things.filter((o) => o instanceof THREE.Mesh && o.geometry.type === "SphereGeometry" && o.geometry.parameters.radius === 0.8)]);
  }
}
