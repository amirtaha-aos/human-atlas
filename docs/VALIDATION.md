# Validation and known limits

## Evidence

`docs/validation/` contains selected sanitized evidence from the development builds. Paths have been made repository-relative and no build logs or environment dumps are included. These reports record the tested snapshot, not continuous production-health guarantees.

| Check | Evidence / method | Result and scope |
| --- | --- | --- |
| Body/organ integration | Web JSON/model validations | Data consistency and entry routes |
| Brain geometry | Unity anatomy validation; web runtime geometry checks | 437 IDs, 1,383,522 source triangles; source grouping preserved |
| Anatomical side | Registered paired landmarks | Source-side consistency; not clinical placement accuracy |
| Dissection | Native and web tests | Chapter scopes, non-overlapping initial layout, dragging, snap, rotation reset |
| VR snap scaling | Native Editor checks | 6 cm world-space snap threshold remains meaningful at different scales |
| English UI data | Catalog/labels audit and native Mac observation | English names, anatomy and function; interface is fixed to English |
| Quest APK | Release packaging checks | Dedicated signature, ARM64 IL2CPP/OpenXR libraries, VR entry, Quest 2 declaration, ZIP alignment |
| Classroom crypto | NIST AES-GCM vector, tamper rejection and pairing cross-check | Cryptographic/message compatibility |
| Classroom transport | Loopback native-to-native plus actual web student | Encrypted selection delivery and schema compatibility |
| Install helper | Shell syntax and simulated ADB | Single-Quest install command; no physical installation implied |

## Checks run on a fresh source checkout

The repository verifier checks required assets/docs, model ID coverage, missing local Markdown links, oversized source files and forbidden credential/build-cache paths. The GitHub Actions workflow runs this and selected Node validations under `web/`.

Use the commands in [BUILDING.md](BUILDING.md). Web runtime tests use real decoded model geometry with renderer stubs, so they do not prove visual correctness in a browser. Native geometry checks run through Unity Editor build methods with a local license.

## Not yet established

- Installation and controller behavior on a physical Quest headset.
- Sustained Quest 2 frame rate, thermal behavior, memory pressure and visual comfort.
- End-to-end public-internet classroom availability/reliability.
- A complete current manual sweep of every web/native screen and interaction.
- Clinical accuracy, expert-reviewed terminology for every translated entry, or patient-specific anatomical correspondence.

The application target of 72 FPS is configuration, not a benchmark. Mac rendering was observed on Apple M3 / Metal; that observation is not a Quest GPU result. The Mac distribution uses a local signature and has not been notarized for general distribution.

## Anatomical and educational boundaries

The complete body reference has 2,827 source nodes across seven systems, with varying segmentation depth. The independent detailed brain has 437 parcels. Those counts include left/right counterparts and branching anatomy; they do not mean every microscopic structure, connection or cytoarchitectonic area is independently modeled.

The body reference represents an adult male. The eye reference supplies 23 original mesh nodes; additional educational tissue/cell topics are not automatically independent reference meshes. Body/eye microstructure displays and physiology/disease motions include illustrative schematics. Tissue colors are authored approximations.

Fine structures combined from registered atlases inherit the approximate placements described by their upstream sources. The very small Unity registration residual is a numerical transformation check against that combined reference, not an estimate of source anatomical accuracy.

## Release artifacts

The initial GitHub release carries the English Mac app rebuilt from this source snapshot, the signed native Quest APK/install kit, and a static web upload bundle. The Quest APK preserves its dedicated release signature. Signing material and account credentials are never release assets. SHA256SUMS records the exact uploaded artifacts.
