# Segmented anatomical brain assets

Downloaded 2026-10-25 from https://github.com/itayinbarr/brainproject/tree/main/brain-atlas/models

- `brain.glb`: 4,650,816 bytes, 437 separately selectable meshes, glTF binary with Draco compression. All are anatomically registered in a common space; no procedural replacement geometry.
- `manifest.json`: upstream anatomy metadata, `{nodes: [...], categories: {...}}`. Numeric `node.id` corresponds to `mesh.userData.bx_id` in Three GLTFLoader, NOT the GLB node index. Other extras: `bx_cat`, `bx_label`, `bx_side`, `bx_region`, `bx_core`, `bx_source`.
- `draco/`: local glTF Draco decoder JS / WASM / WASM wrapper. Point DRACOLoader at `./assets/draco/`.
- `LICENSE-brain.txt`: full upstream license notice. `SOURCE-README.md`: upstream coverage and licensing documentation, retained as source data only.

## Coordinates and presentation

Units approximately metres. +Y superior, +Z anterior, +X anatomical LEFT; right hemisphere has negative X. All GLB nodes have baked positions, no individual transforms. Cortex bounding box: min [-0.0688867569,1.5817887783,-0.0991320014], max [0.0688867867,1.6996346712,0.0815673247]. Core anatomy bounding box (bx_core): min [-0.0688867569,1.5388015509,-0.0991320014], max [0.0688867867,1.6996346712,0.0815673247]. Core center [0.0000000149,1.6192181110,-0.00878233835], radius 0.13919508645.

Center using core meshes, excluding descending nerves and vessels, then scale as desired. Upstream uses gltf.scene.position.sub(coreCenter), parent.scale = 1.7 / coreRadius, parent.rotation.y = Math.PI. The Y rotation is aesthetic orientation only; pick camera side for desired anterior/lateral view. Preserve original positions when attaching detached pieces; compute each piece centroid from its bounding box for explosion vectors.

Cortex sulci are separate anatomical ribbon patches that complete the full cortical surface. DO NOT hide sulci by default: this could make holes. There are 128 cortical pieces, including mixed gyrus-and-sulcus labels. Fine nuclei replace broad parent meshes in this version: thalamus, amygdala, globus pallidus and hypothalamus have no duplicated broad parent meshes, so show their subdivisions together. `parent` in manifest is semantic, not an extra overlapping mesh. Meninges may occlude the brain; hide meninges by default. Arteries/veins/cranial nerves/tracts may be separate toggled optional layers for clean tissue view.

## Attribution and limitations

3D anatomy model and derived metadata: Creative Commons Attribution-ShareAlike 4.0 (https://creativecommons.org/licenses/by-sa/4.0/), © Z-Anatomy contributors and BodyParts3D / The Database Center for Life Science (DBCLS). Source assembly: itayinbarr/brainproject. Keep attribution and CC BY-SA license with redistributed or adapted anatomy. Viewer code is independently Apache 2.0; this app does not copy upstream viewer code.

Imaging-registered additions: CIT168 subcortical atlas (Pauli, Nili & Tyszka 2018, CC BY 4.0); CIT168 amygdala atlas (Tyszka & Pauli 2016, CC BY-SA 4.0); Najdenovska et al. 2018 thalamic atlas (CC BY-SA 4.0); Neudorfer et al. 2020 hypothalamic atlas (CC BY 4.0); HCP1065 white-matter tract templates (Yeh 2022, CC BY-SA 4.0). These are registered approximate structures (~7 mm per upstream documentation), educational, not a clinically validated complete microscopic neuroanatomy model.

Colors assigned by this app approximate natural tissue appearance; source geometry does not contain photoreal photographic tissue color textures. 'All parts of the brain' is not claimed: 437 modeled pieces include bilateral anatomy and vessel/nerve branches, not every nucleus, cytoarchitectonic area or neural connection.

Coverage: cortex 128, white-matter tracts 54, arteries 48, cranial nerves 44, diencephalon 41, cerebellum 33, brainstem 30, deep grey 23, veins/sinuses 17, white matter 9, ventricles 7, meninges/dura 3.

## Important GLTFLoader multi-primitive handling

Many cortical nodes contain TWO glTF primitives (separate source materials). Three.js GLTFLoader creates a Group for that node and children Mesh objects. The `bx_id` and anatomy extras live on the PARENT GROUP for these meshes! For every mesh resolve `const ex = m.userData.bx_id != null ? m.userData : m.parent?.userData`, then map `ex.bx_id`. Otherwise the cortex is silently skipped and only the underlying white matter hemispheres are visible. There are 437 anatomical nodes but MORE rendering primitives. Store multiple meshes per anatomical ID and calculate focus bounds as their union. Both primitives must detach together using one shared anatomical centroid and displacement.

## Brain rendering update · 2026-11-02

The original GLB is unchanged. All 437 anatomical IDs (563 render primitives,
853,972 vertices and 1,383,522 triangles) retain their source positions, normals
and indices. There is no generated displacement, subdivision or synthetic
microscopic surface texture.

The viewer uses explicit drawing-buffer sizes, refreshed for device-density,
browser zoom and viewport changes. High and Maximum add supersampling, bounded
by pixel budgets and GPU size limits. Camera zoom does not switch to a lower
resolution. Geometry-derived directional shadows clarify existing folds;
transparent cortex is excluded from casting opaque shadows over deep structures.
Colors remain illustrative rather than measured tissue colors. Higher image
quality cannot recover anatomical detail absent from the reference dataset.

Rendering reference: https://threejs.org/manual/en/responsive.html

## Color chapter dissection bench · 2026-11-22

Chapter subgroups are teaching collections over named parcels, with explicit
memberships in brain-chapters.js. One chapter can share a boundary parcel with
another. The paracentral and insular source parcels are not split into fabricated
subdivisions. Neither hemispheric homologues nor source render primitives are
counted as newly invented anatomical subdivisions.

The brain and dissection bench share the exact geometry registration routine.
Separation only translates complete anatomical IDs. No simplification, remeshing,
displacement or texture upscaling is used during transfer or close inspection.
Subgroups share a hue; distinct named parcels use distinct shades, with matching
colors for left/right homologues. These are identification colors, not tissue
measurements. Annotations are browser-local and are not uploaded.

Cortical parcel naming reference:
Destrieux et al. (2010), https://pmc.ncbi.nlm.nih.gov/articles/PMC2937159/
This supports sulco-gyral nomenclature; the teaching families are not a new
validated functional or cytoarchitectonic parcellation.

## Brain VR classroom prototype · 2026-11-22
The teacher selects a single source anatomical ID. The student renderer only
enables primitives belonging to that ID; null, disconnect, and expired heartbeat
blank the specimen. Immersive mode uses WebXR immersive-vr (opaque background)
rather than AR/passthrough. No other organ, body mesh or classroom environment
is rendered. Source geometry is neither simplified nor subdivided.
The XR runtime controls stereo framebuffer sizing; the desktop resize path does
not alter it. A modest 1.25 framebuffer scale and foveation 0.4 are requested.

Prototype synchronization uses the public EMQX WebSocket MQTT broker, with
AES-GCM encryption before transmission, an ephemeral random room and a private
room key in the link fragment. No annotations or audio are transmitted.
The prototype requires internet and broker availability; this is not dedicated
production classroom hosting. Never publish or share a live class link publicly.
For institutional deployment use an authenticated dedicated broker.
References:
https://www.emqx.com/en/mqtt/public-mqtt5-broker
https://developers.meta.com/vr/documentation/web/webxr-overview/
https://developers.meta.com/vr/documentation/web/web-hosting/
Physical Quest 2 headset validation remains outstanding.
