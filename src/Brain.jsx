import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import './brain.css';

// Standalone Three.js viewer embedded by the Science page. OrbitControls handles
// rotation and zoom; the effect cleanup releases every GPU and browser resource.
function Brain() {
  const mount = useRef(null);
  const [status, setStatus] = useState('Loading brain model…');
  useEffect(() => {
    const element = mount.current;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.01, 100);
    camera.position.set(0, 0.4, 5);
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true }); }
    catch { setStatus('3D viewing is unavailable in this browser.'); return; }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    element.appendChild(renderer.domElement);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.autoRotate = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    controls.autoRotateSpeed = 0.5;
    controls.minDistance = 2;
    controls.maxDistance = 9;
    scene.add(new THREE.HemisphereLight(0xffeee5, 0x493149, 2));
    const light = new THREE.DirectionalLight(0xffffff, 3);
    light.position.set(3, 4, 5);
    scene.add(light);
    let model, disposed = false, frame;
    // Three.js does not automatically release GPU buffers or texture memory.
    function dispose(object) {
      object.traverse(part => {
        if (!part.isMesh) return;
        part.geometry.dispose();
        for (const material of Array.isArray(part.material) ? part.material : [part.material]) {
          for (const value of Object.values(material)) if (value?.isTexture) value.dispose();
          material.dispose();
        }
      });
    }
    new GLTFLoader().load(`${import.meta.env.BASE_URL}brain.glb`, gltf => {
      if (disposed) { dispose(gltf.scene); return; }
      model = gltf.scene;
      const bounds = new THREE.Box3().setFromObject(model);
      const size = bounds.getSize(new THREE.Vector3());
      const center = bounds.getCenter(new THREE.Vector3());
      model.position.sub(center);
      const group = new THREE.Group();
      group.add(model);
      group.scale.setScalar(2.6 / Math.max(size.x, size.y, size.z));
      scene.add(group);
      setStatus('');
    }, undefined, () => {
      if (!disposed) setStatus('The brain model could not load. Please refresh to try again.');
    });
    function resize() {
      camera.aspect = element.clientWidth / element.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(element.clientWidth, element.clientHeight);
    }
    const observer = new ResizeObserver(resize);
    observer.observe(element);
    resize();
    function animate() { frame = requestAnimationFrame(animate); controls.update(); renderer.render(scene, camera); }
    animate();
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      controls.dispose();
      if (model) dispose(model);
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);
  return <><div className="brain-scene" ref={mount} />{status && <p className="brain-status" role="status">{status}</p>}</>;
}
createRoot(document.getElementById('root')).render(<Brain />);
