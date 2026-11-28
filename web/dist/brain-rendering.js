import * as THREE from './vendor/three.module.js';

// Supersampling improves raster edges, not anatomical resolution. Keep source
// vertices, normals, labels and registration intact; never displace the cortex.
export const BRAIN_QUALITY = Object.freeze({
  balanced: {minimumScale: 1, nativeMultiplier: 1, maxPixels: 3840 * 1080, shadowSize: 0},
  high: {minimumScale: 2, nativeMultiplier: 1.5, maxPixels: 3840 * 2160, shadowSize: 2048},
  maximum: {minimumScale: 3, nativeMultiplier: 2, maxPixels: 3840 * 4320, shadowSize: 4096}
});

export function brainBufferSize({width, height, dpr = 1, quality = 'high', maxDimension = 8192}) {
  const preset = BRAIN_QUALITY[Object.hasOwn(BRAIN_QUALITY, quality) ? quality : 'high'];
  const cssWidth = Number.isFinite(width) && width > 0 ? width : 1;
  const cssHeight = Number.isFinite(height) && height > 0 ? height : 1;
  const density = Number.isFinite(dpr) && dpr > 0 ? dpr : 1;
  const limit = Math.max(1, Math.floor(Number.isFinite(maxDimension) ? maxDimension : 8192));
  const requestedScale = Math.max(preset.minimumScale, density * preset.nativeMultiplier);
  const scale = Math.min(requestedScale, Math.sqrt(preset.maxPixels / (cssWidth * cssHeight)), limit / cssWidth, limit / cssHeight);
  return {
    width: Math.max(1, Math.floor(cssWidth * scale)),
    height: Math.max(1, Math.floor(cssHeight * scale)),
    cssWidth, cssHeight, scale, requestedScale,
    limited: scale < requestedScale - 0.001
  };
}

export function resizeBrainBuffer(renderer, camera, viewport, options) {
  const rect = viewport.getBoundingClientRect();
  const size = brainBufferSize({...options, width: rect.width, height: rect.height});
  // The projection follows CSS aspect, not the rounded raster dimensions.
  const aspect = size.cssWidth / size.cssHeight;
  if (camera.aspect !== aspect) {
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
  }
  if (renderer.domElement.width !== size.width || renderer.domElement.height !== size.height) {
    // Pixel ratio stays 1: width and height are explicit physical pixel counts.
    // Do not write inline CSS sizes, which would fight the responsive viewport.
    renderer.setSize(size.width, size.height, false);
  }
  return size;
}

export function fitBrainShadow(light, meshes) {
  light.updateMatrixWorld(true);
  light.target.updateMatrixWorld(true);
  light.shadow.updateMatrices(light);
  const camera = light.shadow.camera;
  const bounds = new THREE.Box3(), box = new THREE.Box3();
  for (const mesh of meshes) {
    if (!mesh.visible || !mesh.castShadow) continue;
    mesh.updateWorldMatrix(true, false);
    if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
    bounds.union(box.copy(mesh.geometry.boundingBox).applyMatrix4(mesh.matrixWorld).applyMatrix4(camera.matrixWorldInverse));
  }
  if (bounds.isEmpty()) return;
  const margin = 0.15;
  camera.left = bounds.min.x - margin;
  camera.right = bounds.max.x + margin;
  camera.bottom = bounds.min.y - margin;
  camera.top = bounds.max.y + margin;
  camera.near = Math.max(0.01, -bounds.max.z - margin);
  camera.far = Math.max(camera.near + 0.1, -bounds.min.z + margin);
  camera.updateProjectionMatrix();
  light.shadow.updateMatrices(light);
}

export function createBrainGraphics({renderer, camera, scene, controls, viewport, keyLight, meshes, update, quality = 'high'}) {
  const gl = renderer.getContext();
  const maxViewport = gl.getParameter(gl.MAX_VIEWPORT_DIMS);
  const maxDimension = Math.min(renderer.capabilities.maxTextureSize, gl.getParameter(gl.MAX_RENDERBUFFER_SIZE), ...maxViewport);
  let selectedQuality = Object.hasOwn(BRAIN_QUALITY, quality) ? quality : 'high';
  let frame = 0, previousTime = 0, disposed = false, shadowDirty = true, densityQuery, size;
  renderer.setPixelRatio(1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  // Modest geometry-derived shading clarifies folds without painting fake sulci.
  keyLight.shadow.intensity = 0.48;
  keyLight.shadow.bias = -0.00008;
  keyLight.shadow.normalBias = 0.003;

  function applyQuality() {
    const shadowSize = Math.min(BRAIN_QUALITY[selectedQuality].shadowSize, maxDimension);
    keyLight.castShadow = shadowSize > 0;
    if (shadowSize && keyLight.shadow.mapSize.x !== shadowSize) {
      keyLight.shadow.map?.dispose();
      keyLight.shadow.map = null;
      keyLight.shadow.mapSize.set(shadowSize, shadowSize);
    }
    shadowDirty = true;
  }
  function resize() {
    size = resizeBrainBuffer(renderer, camera, viewport, {
      dpr: (window.devicePixelRatio || 1) * (window.visualViewport?.scale || 1),
      quality: selectedQuality, maxDimension
    });
  }
  function invalidate() {
    if (!disposed && !document.hidden && !frame) frame = requestAnimationFrame(tick);
  }
  const originalLight=keyLight.position.clone(), lastDirection=new THREE.Vector3();
  let foldLight=false;
  function render() {
    if(foldLight){
      const direction=new THREE.Vector3(-.9,.38,.36).normalize().applyQuaternion(camera.quaternion);
      if(direction.distanceToSquared(lastDirection)>1e-8){keyLight.position.copy(direction).multiplyScalar(14);lastDirection.copy(direction);shadowDirty=true;}
    }
    resize();
    if (shadowDirty && keyLight.castShadow) {
      fitBrainShadow(keyLight, meshes);
      renderer.shadowMap.needsUpdate = true;
    }
    shadowDirty = false;
    renderer.render(scene, camera);
  }
  function tick(time) {
    frame = 0;
    if (disposed || document.hidden) return;
    const dt = previousTime ? Math.min((time - previousTime) / 1000, 0.05) : 1 / 60;
    previousTime = time;
    const moving = update(dt);
    if (moving) shadowDirty = true;
    controls.update(dt);
    render();
    // A static study view does not redraw 1.38M triangles sixty times a second.
    // OrbitControls emits change while damping; those events schedule the tail.
    if (moving || controls.autoRotate) invalidate();
  }
  function watchDensity() {
    densityQuery?.removeEventListener('change', onDensityChange);
    densityQuery = window.matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
    densityQuery.addEventListener('change', onDensityChange);
  }
  function onDensityChange() { watchDensity(); invalidate(); }
  function onVisibility() {
    if (document.hidden) {
      cancelAnimationFrame(frame); frame = 0; previousTime = 0;
    } else invalidate();
  }
  function onContextRestored() { applyQuality(); invalidate(); }
  const observer = new ResizeObserver(invalidate);
  observer.observe(viewport);
  controls.addEventListener('change', invalidate);
  window.addEventListener('resize', invalidate);
  window.visualViewport?.addEventListener('resize', invalidate);
  document.addEventListener('visibilitychange', onVisibility);
  renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);
  watchDensity(); applyQuality(); invalidate();

  return {
    invalidate,
    setFoldLight(value){foldLight=!!value;lastDirection.set(0,0,0);keyLight.position.copy(originalLight);keyLight.shadow.intensity=foldLight?.65:.48;shadowDirty=true;invalidate();},
    invalidateShadows() { shadowDirty = true; invalidate(); },
    setQuality(value) {
      if (!Object.hasOwn(BRAIN_QUALITY, value)) return;
      selectedQuality = value; applyQuality(); invalidate();
    },
    get quality() { return selectedQuality; },
    get size() { return size; },
    renderNow() { if (update(1 / 60)) shadowDirty = true; controls.update(); render(); },
    dispose() {
      disposed = true; cancelAnimationFrame(frame); observer.disconnect();
      densityQuery?.removeEventListener('change', onDensityChange);
      controls.removeEventListener('change', invalidate);
      window.removeEventListener('resize', invalidate);
      window.visualViewport?.removeEventListener('resize', invalidate);
      document.removeEventListener('visibilitychange', onVisibility);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      keyLight.shadow.map?.dispose();
    }
  };
}
