# Architecture

## Applications

The web application is a self-contained static site. Three.js, loaders, Draco decoder, fonts, models, educational JSON and UI modules are served from `web/dist`. Each page loads the relevant model/data rather than a single universal scene. The organ-entry route integrates the detailed brain into body navigation. Old brain URLs remain compatibility entry points.

The Unity project uses separate Mac and Quest scenes with a shared anatomical catalog and `BrainSpecimen`. Desktop UI Toolkit and the Quest world-space controller UI use the same canonical anatomy IDs and descriptions. The full-body web scene and learning lab are not included in the native brain build.

```mermaid
flowchart LR
  Body[Web body and organ navigation] --> Brain[Web brain / dissection]
  Brain --> Teacher[Web instructor]
  Mac[Native Mac brain app] --> TeacherMode[Native instructor]
  Teacher --> Relay[Prototype MQTT relay
encrypted selection payloads]
  TeacherMode --> Relay
  Relay --> WebXR[WebXR student]
  Relay --> Quest[Native Quest student]
  Shared[437-ID anatomy catalog and registered geometry] --> Brain
  Shared --> Mac
  Shared --> Quest
```

## Source and geometry boundaries

The brain's stable IDs are the integers **0–436**, not GLB node indices. A source anatomical node can have multiple rendering primitives. The web loader resolves `bx_id` from the anatomical parent group; all its surfaces move and return together. The Unity importer groups FBX surfaces by the same canonical ID and disables vertex welding so the reference triangle count remains unchanged.

Source coordinates use metres, +Y superior, +Z anterior and +X toward the subject's anatomical left. The Unity import fits an affine registration against all 437 source-centre landmarks, accounts for FBX axes/units, transforms normals and reverses winding when the basis is reflected. The presentation basis then gives anatomical-left structures negative Unity X. Side checks use known paired anatomy and reference registration, not viewer-left labels.

The importer residual measures numerical agreement with those source landmarks. It does not validate source anatomy against a patient or imply microscopic/clinical accuracy. Appearance changes do not create additional segmentation detail.

## Native components

| File | Responsibility |
| --- | --- |
| `BrainData.cs` | Catalog types, search normalization, categories and tissue colors |
| `BrainPart.cs` | Stable anatomy record, renderer set, home/bench pose and visibility state |
| `BrainSpecimen.cs` | Reference import/registration, grouping, materials, scope, explosion, dissection and snap |
| `BrainPresets.cs` | Source-based system/region selections |
| `AtlasApp.cs` | English Mac UI, inspector, local notes and instructor controls |
| `AtlasCamera.cs` | Desktop framing, orbit/pan/zoom, picking and plane dragging |
| `QuestAtlas.cs` | Stereo head rig, floor origin, controller rays/grabs, world-space English panels and code keyboard |
| `BrainClassRelay.cs` | MQTT framing, WebSocket lifecycle, pairing derivation and AES-GCM |
| `BrainClassroom.cs` | Instructor modes, revisions, presence/heartbeat and student visibility |
| `BuildMacAtlas.cs` / `BuildQuestAtlas.cs` | Reproducible scene/build preparation and validation entry points |

All reversible dissection acts on parcel transforms. Vertex arrays are not deformed by dragging, reassembly, isolation or camera zoom. Chapter subgroup colors are resolved within the currently selected chapter, since a source parcel can participate in more than one chapter.

## Classroom protocol

- A new classroom gets a random 16-character hexadecimal pairing code (64 bits of input entropy).
- Normalize uppercase and strip whitespace/hyphens.
- SHA-256 the UTF-8 string `human-atlas-brain-class-v1:` plus the normalized code.
- The first 24 hex characters form the room route; the next 32 hex characters form the AES-128 key.
- The MQTT topic is `human-atlas/brain/<room>`, with MQTT 3.1.1, clean sessions, QoS 0 and no retained messages.
- Production endpoint: `wss://broker.emqx.io:8084/mqtt`.
- Each payload uses a fresh 12-byte IV, AES-GCM and a 128-bit tag; wire bytes are `IV || ciphertext || tag`.

Selection messages use `type: brain-selection`, `v: 1`, `revision` and either a single `id` or an `ids` array with `id: null`. The student rejects out-of-range/duplicate IDs and uses only the published selection. Native messages use the array form, including an empty array for blanking.

Student hello messages use ephemeral random IDs. Heartbeats are about 10 seconds apart; the student blanks stale data after about 25 seconds. The native student keeps its own head pose and local object manipulation. A repeated unchanged selection heartbeat does not reset a user's pose. Notes and audio are not transmitted.

This is a prototype shared-code classroom. It has no separate instructor signing identity, enrollment service or authenticated institution-owned broker. The routing and encryption key are derived from the shared code; encryption does not convert it into a production access-control system. Public broker availability is an external dependency.

The local integration test redirects the existing web student's relay to loopback and exercises the native implementation. The test URI overload is compiled only in the Editor. Physical-headset networking remains a separate validation step.

## Local storage and hosting

Web language/preferences/notes use browser-local storage. Native per-structure notes use local PlayerPrefs. Signing keys stay in a local `.private/` directory and are not runtime content. Native code and models are embedded in the Quest APK; only classroom synchronization needs internet.

Cloudflare Pages serves the static web directory. The source snapshot contains no Cloudflare credentials or deployed user/session records. GitHub Releases stores the ready-to-install distributions separately from Git source history.
