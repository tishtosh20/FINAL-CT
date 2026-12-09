import fs from "node:fs";
import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
const bytes = fs.readFileSync("public/guppy_fish.glb");
const jsonLength = bytes.readUInt32LE(12);
const j = JSON.parse(bytes.subarray(20, 20 + jsonLength));
const binStart = 20 + jsonLength + 8;
j.buffers[0].uri =
  "data:application/octet-stream;base64," +
  bytes.subarray(binStart).toString("base64");
delete j.images;
delete j.textures;
delete j.materials;
for (const mesh of j.meshes) for (const p of mesh.primitives) delete p.material;
globalThis.ProgressEvent = class {};
const gltf = await new GLTFLoader().parseAsync(JSON.stringify(j), "");
const scene = gltf.scene;
const mixer = new T.AnimationMixer(scene);
for (const clip of gltf.animations) mixer.clipAction(clip).play();
for (const time of [0, 0.5, 1, 2]) {
  mixer.setTime(time);
  scene.updateMatrixWorld(true);
  console.log("TIME", time);
  scene.traverse((m) => {
    if (!m.isMesh) return;
    if (m.skeleton) m.skeleton.update();
    const box = new T.Box3();
    const v = new T.Vector3();
    const p = m.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      if (m.isSkinnedMesh) m.applyBoneTransform(i, v);
      v.applyMatrix4(m.matrixWorld);
      box.expandByPoint(v);
    }
    console.log(
      m.name,
      "center",
      box
        .getCenter(new T.Vector3())
        .toArray()
        .map((x) => +x.toFixed(3)),
      "size",
      box
        .getSize(new T.Vector3())
        .toArray()
        .map((x) => +x.toFixed(3)),
      "bind",
      m.bindMatrix?.elements,
    );
  });
}
console.log("nodes");
scene.traverse((n) => {
  if (n.isMesh || n.name === "Bone_Armature")
    console.log(n.name, n.position.toArray(), n.parent.name);
});
mixer.setTime(0);
scene.updateMatrixWorld(true);
const body = scene.getObjectByName("Circle_0");
body.skeleton.update();
const v = new T.Vector3();
const head = [];
for (let i = 0; i < body.geometry.attributes.position.count; i++) {
  v.fromBufferAttribute(body.geometry.attributes.position, i);
  body.applyBoneTransform(i, v);
  v.applyMatrix4(body.matrixWorld);
  if (v.z < -2.5) head.push(v.clone());
}
for (let z = -4.4; z < -2.6; z += 0.2) {
  const pts = head.filter((v) => Math.abs(v.z - z) < 0.11);
  if (!pts.length) continue;
  const b = new T.Box3().setFromPoints(pts);
  console.log(
    "HEAD",
    z.toFixed(1),
    b.min.toArray().map((x) => +x.toFixed(3)),
    b.max.toArray().map((x) => +x.toFixed(3)),
  );
}
const eyes = scene.getObjectByName("Circle001_0");
console.log(
  "EYE skin bones",
  eyes.skeleton.bones.map((b, i) => [i, b.name]).slice(0, 10),
);
const weights = eyes.geometry.attributes.skinWeight,
  indices = eyes.geometry.attributes.skinIndex;
let totals = {};
for (let i = 0; i < indices.count; i++)
  for (let k = 0; k < 4; k++) {
    let n = indices.getComponent(i, k),
      w = weights.getComponent(i, k);
    if (w > 0) totals[n] = (totals[n] || 0) + w;
  }
console.log("EYEWEIGHTS", totals);
console.log("EYEMATRIX", eyes.matrixWorld.elements);
for (let i = 24; i <= 30; i++) {
  const b = eyes.skeleton.bones[i];
  console.log(
    "BONE",
    i,
    b.name,
    b.parent.name,
    b.getWorldPosition(new T.Vector3()).toArray(),
  );
}
for (const side of [-1, 1]) {
  const box = new T.Box3();
  for (let i = 0; i < eyes.geometry.attributes.position.count; i++) {
    v.fromBufferAttribute(eyes.geometry.attributes.position, i);
    eyes.applyBoneTransform(i, v);
    v.applyMatrix4(eyes.matrixWorld);
    if (Math.sign(v.x) === side) box.expandByPoint(v);
  }
  console.log(
    "SIDE",
    side,
    box.getCenter(new T.Vector3()).toArray(),
    box.getSize(new T.Vector3()).toArray(),
  );
}
