import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from '../dist/vendor/three.module.js';
import {BRAIN_QUALITY, brainBufferSize, resizeBrainBuffer, createBrainGraphics, fitBrainShadow} from '../dist/brain-rendering.js';

const cases = [];
for (const quality of Object.keys(BRAIN_QUALITY)) {
  for (const [width, height] of [[390, 640], [800, 900], [1920, 1080], [5120, 2880], [0, 0], [257.5, 809.25], [16384, 400]]) {
    for (const dpr of [1, 1.25, 2, 3, 4]) {
      for (const maxDimension of [2048, 4096, 16384]) {
        const size = brainBufferSize({width, height, dpr, quality, maxDimension});
        assert(size.width >= 1 && size.height >= 1);
        assert(size.width <= maxDimension && size.height <= maxDimension);
        assert(size.width * size.height <= BRAIN_QUALITY[quality].maxPixels);
        assert(Number.isFinite(size.scale));
        // Rounding error must be smaller than one pixel in each dimension.
        assert(Math.abs(size.width - size.cssWidth * size.scale) < 1.01);
        assert(Math.abs(size.height - size.cssHeight * size.scale) < 1.01);
        cases.push(size);
      }
    }
  }
}
assert.deepEqual(brainBufferSize({width: 800, height: 900, dpr: 1, quality: 'unknown'}), brainBufferSize({width: 800, height: 900}));
assert.equal(brainBufferSize({width: 800, height: 900, dpr: 2}).width, 2400);
assert.equal(brainBufferSize({width: 800, height: 900, dpr: 2, quality: 'maximum'}).width, 3200);

// Event/render stubs exercise the actual lifecycle without claiming GPU pixel QA.
class Events {
  listeners = new Map();
  addEventListener(type, fn) { if (!this.listeners.has(type)) this.listeners.set(type, new Set()); this.listeners.get(type).add(fn); }
  removeEventListener(type, fn) { this.listeners.get(type)?.delete(fn); }
  emit(type) { for (const fn of [...this.listeners.get(type) || []]) fn(); }
}
const media = [], frames = new Map(), observers = [];
let nextFrame = 1, time = 0;
globalThis.requestAnimationFrame = fn => { const id = nextFrame++; frames.set(id, fn); return id; };
globalThis.cancelAnimationFrame = id => frames.delete(id);
globalThis.ResizeObserver = class { constructor(fn) { this.fn = fn; observers.push(this); } observe() {} disconnect() { this.disconnected = true; } };
globalThis.window = Object.assign(new Events(), {devicePixelRatio: 1, visualViewport: Object.assign(new Events(), {scale: 1}), matchMedia(query) { const e = new Events(); e.query = query; media.push(e); return e; }});
globalThis.document = Object.assign(new Events(), {hidden: false});
let width = 800, height = 900, renderCalls = 0, sizeCalls = 0, moving = false;
const viewport = {getBoundingClientRect: () => ({width, height})};
const renderer = {
  domElement: Object.assign(new Events(), {width: 1, height: 1}),
  capabilities: {maxTextureSize: 8192}, shadowMap: {},
  getContext: () => ({MAX_VIEWPORT_DIMS: 1, MAX_RENDERBUFFER_SIZE: 2, getParameter: id => id === 1 ? [8192, 8192] : 4096}),
  setPixelRatio(value) { assert.equal(value, 1); },
  setSize(w, h, updateStyle) { assert.equal(updateStyle, false); this.domElement.width = w; this.domElement.height = h; sizeCalls++; },
  render() { renderCalls++; }
};
const camera = new THREE.PerspectiveCamera(36, 1, 0.01, 100);
const controls = Object.assign(new Events(), {autoRotate: false, update() {}});
const scene = new THREE.Scene(), light = new THREE.DirectionalLight(0xffffff, 2);
light.position.set(-6, 10, 8); scene.add(light, light.target);
const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), new THREE.MeshStandardMaterial());
mesh.geometry.computeBoundingBox(); mesh.castShadow = mesh.receiveShadow = true; scene.add(mesh);
const originalVertices = mesh.geometry.attributes.position.array.slice();
const graphics = createBrainGraphics({renderer, camera, scene, controls, viewport, keyLight: light, meshes: [mesh], update() { return moving; }});
function flush() { const queue = [...frames.values()]; frames.clear(); time += 16.67; for (const fn of queue) fn(time); }
flush();
assert.equal(renderCalls, 1);
assert.equal(frames.size, 0, 'A stationary view must stop drawing');
assert.equal(renderer.domElement.width, 1600);
assert.equal(camera.aspect, 800 / 900);
graphics.invalidate(); graphics.invalidate(); graphics.invalidate();
assert.equal(frames.size, 1, 'Events coalesce into one frame'); flush();
assert.equal(sizeCalls, 1, 'Do not reallocate an unchanged drawing buffer');

// Same CSS viewport, new monitor density / desktop browser zoom.
window.devicePixelRatio = 2; media.at(-1).emit('change'); flush();
assert.equal(renderer.domElement.width, 2400);
assert.equal(media.at(-1).query, '(resolution: 2dppx)');
assert.equal(media[0].listeners.get('change').size, 0);
width = 640.5; height = 740.25; observers[0].fn(); flush();
assert.equal(camera.aspect, width / height);
assert.equal(renderer.domElement.width, Math.floor(width * 3));
window.visualViewport.scale = 2; window.visualViewport.emit('resize'); flush();
assert(graphics.size.limited, 'Pinch zoom must respect the GPU pixel budget');
assert(renderer.domElement.width * renderer.domElement.height <= BRAIN_QUALITY.high.maxPixels);
assert(renderer.domElement.width <= 4096 && renderer.domElement.height <= 4096);

graphics.setQuality('balanced'); flush(); assert.equal(light.castShadow, false);
graphics.setQuality('maximum'); flush(); assert.equal(light.castShadow, true);
assert.equal(light.shadow.mapSize.x, 4096);
let disposedShadow = false;
light.shadow.map = {dispose() { disposedShadow = true; }};
graphics.setQuality('high'); flush(); assert(disposedShadow); assert.equal(light.shadow.map, null);
assert.equal(light.shadow.mapSize.x, 2048);

moving = true; graphics.invalidateShadows(); flush(); assert.equal(frames.size, 1);
moving = false; flush(); assert.equal(frames.size, 0);
controls.autoRotate = true; graphics.invalidate(); flush(); assert.equal(frames.size, 1);
controls.autoRotate = false; flush(); assert.equal(frames.size, 0);
controls.emit('change'); assert.equal(frames.size, 1); flush();
document.hidden = true; document.emit('visibilitychange'); graphics.invalidate();
assert.equal(frames.size, 0, 'A hidden tab must not keep rendering');
document.hidden = false; document.emit('visibilitychange'); flush();
const before = renderCalls; graphics.renderNow(); assert.equal(renderCalls, before + 1);

// Refit actual detached / exploded geometry. All caster vertices stay inside
// the light frustum; camera zoom itself does not alter the source surface.
for (const position of [[0, 0, 0], [3.2, 2, -2], [-3.7, 0.3, 0.7]]) {
  mesh.position.set(...position); fitBrainShadow(light, [mesh]);
  const point = new THREE.Vector3();
  for (let i = 0; i < originalVertices.length / 3; i++) {
    point.fromBufferAttribute(mesh.geometry.attributes.position, i).applyMatrix4(mesh.matrixWorld).project(light.shadow.camera);
    assert(Math.max(Math.abs(point.x), Math.abs(point.y), Math.abs(point.z)) <= 1.00001, 'Shadow clipping');
  }
}
assert.deepEqual(mesh.geometry.attributes.position.array, originalVertices, 'Graphics settings must not change anatomy');
graphics.dispose(); assert(observers[0].disconnected); assert.equal(frames.size, 0);
window.emit('resize'); controls.emit('change'); window.visualViewport.emit('resize');
assert.equal(frames.size, 0);

const report = {date: '2026-11-02', passed: true, bufferCases: cases.length, dynamicDpr: true, fractionalViewport: true, pinchZoom: true, gpuLimits: true, idleRenderingStops: true, hiddenRenderingStops: true, shadowFrustumContainsGeometry: true, sourceVerticesPreserved: true, browserVisualQA: 'Unavailable: Local browser use is disabled. These are sizing/lifecycle and geometry tests, not screenshot or GPU output validation.'};
fs.writeFileSync(new URL('../brain-rendering-validation.json', import.meta.url), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));
