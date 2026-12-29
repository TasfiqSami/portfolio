import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Place } from "./world";

// which Blender model replaces which placeholder, keyed by the placeholder's colour
const plants: Record<string, string> = { "3f6b25": "Tree", "55802b": "Tree", "24462c": "Pine", "4f8a2e": "Palm", "827d75": "Rock" };

/** Swap the code-built shapes for the models in /public/models/island.glb. Without the file, nothing changes. */
export async function upgradeScenery(scene: THREE.Object3D, places: Place[]) {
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
