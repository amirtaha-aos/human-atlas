# Brain Atlas for Mac — English edition

Open `Build/Brain Atlas.app`, or unzip `Build/Brain-Atlas-Mac.zip` and open the app. This build uses an English interface, English structure names, descriptions and functions. A saved Persian preference from an earlier build is ignored. Your per-structure notes are retained.

## Explore

Search the 437 segmented brain structures. Filter by anatomical layer or anatomical side. Click a structure on the model or in the search results to read its anatomy and function. Use Focus, Detach, Isolate or Return to anatomy in the inspector.

Right-drag to orbit, scroll to zoom, and Shift-drag or middle-drag to pan. Use the anatomical view buttons or Fit visible structures to reset the framing. The inspector contains explosion, cortex transparency, teaching colors and three rendering-quality levels.

## Dissection

Choose Dissection bench or one of the seven cortical and limbic chapters. The chapter's source parcels are laid out and colored by subgroup. Choose a subgroup in the inspector, drag a piece with the left mouse button, and release near its anatomical home to snap it back. Return to anatomy and Return to bench slot are separate actions. Escape cancels an active drag. Notes are saved locally for each structure.

## Scope and validation

The Mac build contains 437 original segmentation IDs and 1,383,522 source triangles. Seven chapters and 27 subgroups are retained. Anatomical registration, source geometry, bench layout, dragging and snapping are validated by the Editor build checks. The English main screen was also inspected in the native Metal player. Native computer control could not complete a mouse-interaction check in this run.

This is an educational model; the geometry ends at the segmentation boundaries of its source assets. Zoom preserves those surfaces, without inventing microscopic detail. Tissue colors and lighting are illustrative. The app is locally code-signed and is not notarized for public macOS distribution.

This archive is a Mac application. It is not a native Quest APK. The earlier WebXR Quest wrapper remains a separate artifact.

## Build

For portable toolchain configuration, see [the repository build guide](../docs/BUILDING.md).

Unity 6000.3.29f1: run `Scripts/build-mac.command`, then `python3 Scripts/package-mac.py`. Reports are written under `Reports/`. Source attribution and font licensing are included under `Assets/StreamingAssets/Licenses/`.
