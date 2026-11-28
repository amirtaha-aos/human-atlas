# Human Atlas — body anatomy assets

## Required attribution

- "BodyParts3D - The Database Center for Life Science - CC-BY-SA 2.1 Japan"
- "Z-Anatomy - The open source atlas of anatomy - CC-BY-SA 4.0"

Web-optimized GLB assembly: [nqwrc/3d-anatomy](https://github.com/nqwrc/3d-anatomy/tree/master/public/models). The seven GLBs are redistributed without geometry modification. The viewer applies tissue colors, region filtering and reversible visualization displacements; these do not change the downloaded mesh files.

The source package is distributed under **CC BY-NC-SA 4.0** due to included noncommercial components. It is suitable for noncommercial study and teaching; commercial reuse of the complete package is not permitted under these licenses. See [source license](LICENSE-source.txt), [source notices](NOTICE-source.txt) and [upstream model notice](License.txt), preserved verbatim.

Additional included models and their upstream attributions:

- "Brainder" and "White matter" from the University of Washington (no separate license asserted in the upstream notice).
- "Cranial Nerves and Foramina - by University of Dundee, CAHID - CC-BY 4.0"
- "Anatomy of the Inner Ear - by University of Dundee School of Medicine - CC-BY-NC-SA 4.0"
- "Kidney - by lissiecowley - CC-BY-NC 4.0"

The manifest is derived from the GLB extras (`za_name`), with computed world-space bounds and approximate body-region classification. It retains all 2,827 anatomy nodes: skeletal 277; joints 349; muscular 669; cardiovascular 676; lymphatic 158; nervous 580; visceral 118. Geometry has shared source meshes and nested node transforms. Node count differs from primitive and triangle counts.

## Scope

This is an adult male reference. The visceral set includes male reproductive structures. It does not include external skin or a complete female reference model. It is neither histology nor a claim to represent every anatomical structure, individual variation or pathological state. Segmentation depth varies between organs. The independent brain atlas retains its original 437 anatomical pieces and original notices.

World space uses metres, Y superior, Z anterior and X toward the subject's left. Anatomical left/right are taken from original `.l`/`.r` labels, not viewer orientation. Tissue colors are approximate procedural material choices and do not represent measured living-tissue colors.

English source names are preserved. Persian names are educational translations; dictionary-derived entries are marked and have not received an expert terminology review. Entries marked `coverage: system` contain general context, not a structure-specific anatomical description. No clinical or surgical validation is asserted.
