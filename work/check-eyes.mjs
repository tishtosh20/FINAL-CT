import fs from "node:fs";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
const b = fs.readFileSync("public/guppy_fish.glb");
const length = b.readUInt32LE(12);
const data = JSON.parse(b.subarray(20, 20 + length));
data.buffers[0].uri =
  "data:application/octet-stream;base64," +
  b.subarray(28 + length).toString("base64");
delete data.images;
delete data.textures;
delete data.materials;
for (const mesh of data.meshes)
  for (const primitive of mesh.primitives) delete primitive.material;
globalThis.ProgressEvent = class {};
const { scene, animations } = await new GLTFLoader().parseAsync(
  JSON.stringify(data),
  "",
);
const mixer = new THREE.AnimationMixer(scene);
for (const a of animations) mixer.clipAction(a).play();
mixer.update(0);
const source = fs.readFileSync("src/Fish.jsx", "utf8");
const helper = source.slice(
  source.indexOf("function fitEyesToHead"),
  source.indexOf("// One fish, one scene"),
);
new Function("THREE", "model", helper + "; fitEyesToHead(model);")(
  THREE,
  scene,
);
const eyes = scene.getObjectByName("HeadEyes");
if (!eyes) throw Error("Eyes missing");
if (eyes.parent.name !== "Bone025_Armature")
  throw Error("Eyes not attached to head");
if (scene.getObjectByName("Circle001_0"))
  throw Error("Floating eye mesh remains");
const center = eyes.geometry.boundingBox.getCenter(new THREE.Vector3());
for (const time of [0, 0.5, 1, 1.5, 2, 3, 4]) {
  mixer.setTime(time);
  scene.updateMatrixWorld(true);
  const p = center.clone().applyMatrix4(eyes.matrixWorld);
  const q = eyes.parent.worldToLocal(p);
  if (q.distanceTo(center) > 1e-6) throw Error("Eyes drift from head");
}
console.log(
  "Eye fit verified: original floating mesh removed, eye geometry follows head through seven animation samples.",
);
mixer.setTime(0);
scene.updateMatrixWorld(true);
const box = new THREE.Box3().setFromObject(eyes);
console.log("Fitted eye bounds:", box.min.toArray(), box.max.toArray());
