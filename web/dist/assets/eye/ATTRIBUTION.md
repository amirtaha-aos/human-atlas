# Human Reference Atlas eye reference

**3D Reference Organ for Eye, Male, Left v1.3 (2024)** by **Kristen Browne and Heidi Schlehlein**, published by HuBMAP. DOI: [10.48539/HBM769.RWTZ.963](https://doi.org/10.48539/HBM769.RWTZ.963).

License: [Creative Commons Attribution 4.0 International (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/).

Official library: <https://humanatlas.io/3d-reference-library>

Downloaded 2026-10-27 from the official Human Reference Atlas Knowledge Graph repository:
<https://raw.githubusercontent.com/hubmapconsortium/hra-kg/main/digital-objects/ref-organ/eye-male-left/v1.3/raw/3d-vh-m-eye-l.glb>

The reference was created using the National Library of Medicine's Visible Human Male data. See the source metadata and DOI for author/reviewer and funding details. No endorsement of this application is implied.

## Changes for this application

The supplied GLB retains all 23 original anatomical mesh nodes, coordinates, normals, triangle topology, materials, and ontology metadata. Original vertex colors were float32 encodings of 8-bit RGBA. They were repacked as normalized unsigned bytes, with an exhaustive check that decoding recovers the original float32 values bit-for-bit. No geometric simplification or coordinate quantization was applied. This reduces the model from 27,462,616 to 22,431,104 bytes for web hosting.

The application may alter display materials, transparency, clipping, and positions for exploded educational views. Such presentation changes are not new anatomical measurements. See `manifest.json` for SHA256 provenance, mesh inventory, coordinate bounds and limitations. This male left-eye reference does not supply separate microscopic cell models or a complete orbit.

## Related knowledge table

The accompanying development reference is the official **ASCT+B Eye v1.5** CSV, dated June 15, 2026, by Angela Kruse, Kevin Schey, and Christine Curcio, also CC BY 4.0. DOI: <https://doi.org/10.48539/HBM564.BKPQ.873>. It is a separate table of anatomical structures, cell types and biomarkers, not a source of individual 3D cell geometry. Its raw metadata citation retains a v1.4 label although the CSV and published portal identify v1.5. Development audit notes record other source-label discrepancies.
