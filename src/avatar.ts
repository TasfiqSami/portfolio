import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { addAtmosphere } from "./atmosphere";
import { upgradeScenery } from "./models";
import { places } from "./world";

const models = "https://cdn.jsdelivr.net/gh/mrdoob/three.js@r180/examples/models/gltf/";

/** A textured human, moved with the idle and run clips of a second model that shares its bone names. */
export function createAvatar() {
  const group = new THREE.Group();
  const loader = new GLTFLoader();
  let mixer: THREE.AnimationMixer | null = null;
  let idle: THREE.AnimationAction | null = null;
  let run: THREE.AnimationAction | null = null;

  Promise.all([loader.loadAsync(`${models}readyplayer.me.glb`), loader.loadAsync(`${models}Xbot.glb`)]).then(([body, moves]) => {
    body.scene.scale.setScalar(1.45);
    body.scene.traverse((o) => {
      o.castShadow = o.receiveShadow = true;
      o.frustumCulled = false;
      // drop the costume moustache and dress him in navy
      if (o.name === "Wolf3D_Beard") o.visible = false;
      if (o instanceof THREE.Mesh && /Outfit_(Top|Bottom)/.test(o.name)) (o.material as THREE.MeshStandardMaterial).color.set(0x4a6288);
    });
    body.scene.updateMatrixWorld(true);
    moves.scene.updateMatrixWorld(true);
    const world = (o: THREE.Object3D) => o.getWorldQuaternion(new THREE.Quaternion());

    // rest orientation of the new model's bone, with its limb first turned to point the way the source's does
    const aligned = (a: THREE.Object3D, b: THREE.Object3D) => {
      const childB = b.children[0];
      const childA = childB && moves.scene.getObjectByName(`mixamorig${childB.name}`);
      if (!childA || !/(Arm|Leg)$/.test(b.name)) return world(b);
      const dir = (from: THREE.Object3D, to: THREE.Object3D) =>
        to.getWorldPosition(new THREE.Vector3()).sub(from.getWorldPosition(new THREE.Vector3())).normalize();
      return new THREE.Quaternion().setFromUnitVectors(dir(b, childB), dir(a, childA)).multiply(world(b));
    };

    // the two skeletons rest with different bone axes, so every key is converted through world space
    const clip = (name: string) => {
      const source = THREE.AnimationClip.findByName(moves.animations, name)!;
      const tracks: THREE.KeyframeTrack[] = [];
      for (const track of source.tracks) {
        const [from, property] = track.name.split(".");
        const a = moves.scene.getObjectByName(from);
        const b = body.scene.getObjectByName(from.replace("mixamorig", ""));
        if (!a || !b) continue;
        if (property === "quaternion") {
          const parentA = moves.scene.getObjectByName(`mixamorig${b.parent!.name}`);
          const parentRest = parentA ? aligned(parentA, b.parent!) : world(b.parent!);
          const before = parentRest.invert().multiply(world(a.parent!));
          const after = world(a).invert().multiply(aligned(a, b));
          const q = new THREE.Quaternion();
          const values: number[] = [];
          for (let i = 0; i < track.values.length; i += 4) values.push(...q.fromArray(track.values, i).premultiply(before).multiply(after).toArray());
          tracks.push(new THREE.QuaternionKeyframeTrack(`${b.name}.quaternion`, Array.from(track.times), values));
        } else if (property === "position" && b.name === "Hips") {
          const turn = world(b.parent!).invert().multiply(world(a.parent!));
          const scale = b.position.length() / a.position.length();
          const v = new THREE.Vector3();
          const values: number[] = [];
          for (let i = 0; i < track.values.length; i += 3) values.push(...v.fromArray(track.values, i).applyQuaternion(turn).multiplyScalar(scale).toArray());
          tracks.push(new THREE.VectorKeyframeTrack("Hips.position", Array.from(track.times), values));
        }
      }
      return mixer!.clipAction(new THREE.AnimationClip(name, source.duration, tracks));
    };
    mixer = new THREE.AnimationMixer(body.scene);
    const clips = { idle: clip("idle"), run: clip("run") };
    group.add(body.scene);
    idle = clips.idle.play();
    run = clips.run.play();
    run.weight = 0;
  });

  // by the next tick the player has joined the scene, so the scenery around it can be upgraded
  setTimeout(() => {
    const scene = group.parent as THREE.Scene | null;
    if (!scene) return;
    addAtmosphere(scene);
    upgradeScenery(scene, places);
  });

  const update = (dt: number, walking: boolean) => {
    if (!mixer || !idle || !run) return;
    run.weight = THREE.MathUtils.damp(run.weight, walking ? 1 : 0, 10, dt);
    idle.weight = 1 - run.weight;
    mixer.update(dt);
  };

  return { group, update };
}
