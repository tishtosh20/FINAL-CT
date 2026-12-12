import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

// The eye mesh in this asset is oversized and floats in front of the snout.
// Fit each eye to the actual head surface, then attach both to the head bone.
// This repairs the exported asset at runtime without changing its body skinning.
function fitEyesToHead(model) {
  const eyes = model.getObjectByName("Circle001_0");
  const body = model.getObjectByName("Circle_0");
  const head = model.getObjectByName("Bone025_Armature");
  if (!eyes || !body || !head) return;

  model.updateMatrixWorld(true);
  eyes.skeleton.update();
  body.skeleton.update();
  const headPosition = head.getWorldPosition(new THREE.Vector3());
  const left = new THREE.Box3();
  const right = new THREE.Box3();
  const points = [];
  const point = new THREE.Vector3();

  for (let i = 0; i < eyes.geometry.attributes.position.count; i++) {
    eyes.getVertexPosition(i, point);
    point.applyMatrix4(eyes.matrixWorld);
    points.push(point.clone());
    (point.x < headPosition.x ? left : right).expandByPoint(point);
  }

  // Measure a narrow slice of the head where the eyes should sit.
  const headSurface = new THREE.Box3();
  for (let i = 0; i < body.geometry.attributes.position.count; i++) {
    body.getVertexPosition(i, point);
    point.applyMatrix4(body.matrixWorld);
    if (Math.abs(point.z - headPosition.z) < 0.16)
      headSurface.expandByPoint(point);
  }
  if (headSurface.isEmpty()) return;
  const headSize = headSurface.getSize(new THREE.Vector3());
  const headCenter = headSurface.getCenter(new THREE.Vector3());
  const eyeDiameter = headSize.y * 0.44;
  const leftCenter = left.getCenter(new THREE.Vector3());
  const rightCenter = right.getCenter(new THREE.Vector3());
  const oldSize = right.getSize(new THREE.Vector3());
  const scale = eyeDiameter / Math.max(oldSize.y, oldSize.z);
  const headInverse = head.matrixWorld.clone().invert();
  const geometry = eyes.geometry.clone();

  for (let i = 0; i < points.length; i++) {
    const side = points[i].x < headPosition.x ? -1 : 1;
    const center = side < 0 ? leftCenter : rightCenter;
    point.copy(points[i]).sub(center).multiplyScalar(scale);
    point.add(
      new THREE.Vector3(
        headCenter.x + side * headSize.x * 0.58,
        headCenter.y + headSize.y * 0.1,
        headPosition.z,
      ),
    );
    point.applyMatrix4(headInverse);
    geometry.attributes.position.setXYZ(i, point.x, point.y, point.z);
  }

  geometry.deleteAttribute("skinIndex");
  geometry.deleteAttribute("skinWeight");
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  const fittedEyes = new THREE.Mesh(geometry, eyes.material);
  fittedEyes.name = "HeadEyes";
  head.add(fittedEyes);
  eyes.removeFromParent();
  eyes.geometry.dispose();
  model.updateMatrixWorld(true);
}

// One fish, one scene, one animation loop. The original model stays unchanged.
export default function Fish({ paused }) {
  const container = useRef(null);
  const pause = useRef(paused);
  pause.current = paused;

  useEffect(() => {
    const element = container.current;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    camera.position.z = 10;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    } catch {
      // The title and entry link still work without WebGL.
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 3));
    renderer.setClearColor(0x000000, 0);
    element.appendChild(renderer.domElement);
    scene.add(new THREE.AmbientLight(0xffffff, 0.3));
    const light = new THREE.DirectionalLight(0xffffff, 2);
    light.position.set(3, 5, 6);
    scene.add(light);
    const fill = new THREE.DirectionalLight(0xd9e6f0, 0.8);
    fill.position.set(-4, 1, 3);
    scene.add(fill);

    const fish = new THREE.Group();
    scene.add(fish);
    let mixer;
    let model;
    let stopped = false;
    let frame;
    let time = 0;
    let lastTime = 0;
    let width = 5;
    let height = 3;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    function resize() {
      width = element.clientWidth;
      height = element.clientHeight;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    }
    const observer = new ResizeObserver(resize);
    observer.observe(element);
    resize();

    function dispose(object) {
      object.traverse((part) => {
        if (!part.isMesh) return;
        part.geometry.dispose();
        const materials = Array.isArray(part.material)
          ? part.material
          : [part.material];
        for (const material of materials) {
          for (const value of Object.values(material)) {
            if (value?.isTexture) value.dispose();
          }
          material.dispose();
        }
      });
    }

    new GLTFLoader().load(
      `${import.meta.env.BASE_URL}guppy_fish.glb`,
      (gltf) => {
        model = gltf.scene;
        if (stopped) {
          dispose(model);
          return;
        }
        model.traverse((part) => {
          if (part.isLight || part.isCamera) part.visible = false;
        });
        mixer = new THREE.AnimationMixer(model);
        for (const clip of gltf.animations) mixer.clipAction(clip).play();
        mixer.update(0);
        fitEyesToHead(model);
        const box = new THREE.Box3().setFromObject(model);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        model.position.sub(center);
        const normalized = new THREE.Group();
        // Normalize the imported model before the parent group follows its path.
        normalized.scale.setScalar(1.5 / Math.max(size.x, size.y, size.z));
        normalized.add(model);
        fish.add(normalized);
      },
      undefined,
      () => {
        element.setAttribute(
          "aria-label",
          "The fish could not load. You can still scroll to enter Khama.",
        );
      },
    );

    function animate(now) {
      frame = requestAnimationFrame(animate);
      const delta = lastTime ? Math.min((now - lastTime) / 1000, 0.05) : 0;
      lastTime = now;
      if (!pause.current && !reducedMotion.matches) {
        time += delta;
        if (mixer) mixer.update(delta * 0.65);
      }
      // Two gentle crossings, joined only while the whole fish is off-screen.
      const visibleHeight = 2 * Math.tan(THREE.MathUtils.degToRad(20)) * 11;
      const edge = visibleHeight * camera.aspect * 0.5 + 2.2;
      const passSeconds = 22;
      const turnSeconds = 0.75;
      const cycle = 2 * (passSeconds + turnSeconds);
      // Start just inside the top-right edge instead of partway across the page.
      const startProgress = 1.6 / (2 * edge);
      const phase = (time + passSeconds * startProgress) % cycle;
      let x, y, dx, dy, depth;

      if (phase < passSeconds) {
        // Top-right to middle-left, along a shallow quadratic curve.
        const t = phase / passSeconds;
        const startY = visibleHeight * 0.28;
        const controlY = visibleHeight * 0.18;
        const endY = 0.25;
        x = edge * (1 - 2 * t);
        y = (1 - t) ** 2 * startY + 2 * (1 - t) * t * controlY + t * t * endY;
        dx = -2 * edge;
        dy = 2 * (1 - t) * (controlY - startY) + 2 * t * (endY - controlY);
        depth = 0.7;
      } else if (phase < passSeconds + turnSeconds) {
        // Reposition below the left edge. The turn is completely hidden.
        const t = (phase - passSeconds) / turnSeconds;
        x = -edge;
        y = 0.25 * (1 - t) - visibleHeight * 0.28 * t;
        dx = 1;
        dy = 0;
        depth = -0.7;
      } else if (phase < 2 * passSeconds + turnSeconds) {
        // Bottom-left to middle-right, behind the title.
        const t = (phase - passSeconds - turnSeconds) / passSeconds;
        const startY = -visibleHeight * 0.28;
        const controlY = -visibleHeight * 0.13;
        const endY = 0.25;
        x = edge * (2 * t - 1);
        y = (1 - t) ** 2 * startY + 2 * (1 - t) * t * controlY + t * t * endY;
        dx = 2 * edge;
        dy = 2 * (1 - t) * (controlY - startY) + 2 * t * (endY - controlY);
        depth = -0.7;
      } else {
        // Return to the top-right start, out of sight.
        const t = (phase - 2 * passSeconds - turnSeconds) / turnSeconds;
        x = edge;
        y = 0.25 * (1 - t) + visibleHeight * 0.28 * t;
        dx = -1;
        dy = 0;
        depth = 0.7;
      }

      // A small, slow depth drift keeps the same front/behind-title layer.
      const depthDrift = Math.sin(time * 0.32) * 0.28;
      fish.position.set(x, y, depth + depthDrift);
      const movingRight = dx > 0;
      fish.rotation.set(
        0,
        movingRight ? -Math.PI / 2 : Math.PI / 2,
        Math.atan2(dy, Math.abs(dx)) * (movingRight ? 1 : -1),
      );
      element.style.zIndex = depth > 0 ? "3" : "1";
      renderer.render(scene, camera);
    }
    frame = requestAnimationFrame(animate);

    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      if (mixer) mixer.stopAllAction();
      if (model) dispose(model);
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return (
    <div
      ref={container}
      className="scene"
      role="img"
      aria-label="One 3D guppy swimming around Khama"
    />
  );
}
