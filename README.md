# Human Atlas

An educational 3D anatomy atlas for the web, macOS and Meta Quest. Explore the body, study a 437-structure brain, separate anatomical parcels on a dissection bench, and present selected brain structures from a Mac instructor panel to a headset.

**[فارسی](README.fa.md) · [Downloads](https://github.com/amirtaha-aos/human-atlas/releases) · [Live web atlas](https://human-atlas-amir.pages.dev/) · [Build guide](docs/BUILDING.md)**

This public repository contains the complete active web atlas, the English Unity brain application for Mac and Quest, and the earlier WebXR Android shell for reference. The native Unity applications focus on the **brain**; the full-body atlas and physiology/disease learning lab are in the **web application**.

![Web dissection bench with colored temporal-lobe subgroups](docs/images/dissection-preview.jpg)

*Web application screenshot. Physical-headset screenshots are not included because headset testing remains outstanding.*

## Applications and current scope

| Application | Coverage | Interface | How it runs |
| --- | --- | --- | --- |
| Web atlas | Whole body, organ pages, detailed brain and eye, learning lab | Persian / English | Static HTML, JavaScript and Three.js |
| Native Mac app | Brain atlas and dissection bench; instructor classroom | English | Unity 6000.3.29f1, URP, Metal |
| Native Quest app | Brain atlas, dissection, controller interaction and classroom student | English | Unity, OpenXR, ARM64 / IL2CPP |
| Earlier Quest shell | Hosted brain WebXR viewer | Persian / English | Android web shell; internet required |

### Web atlas

- **2,827 body structures** across seven anatomical systems, with organ and regional navigation.
- A separately registered brain reference with **437 stable structure IDs**, 563 rendering primitives and **1,383,522 source triangles**.
- Search, anatomical side/layer filters, isolation, hide/show, detach/attach, exploded views, opacity controls, anatomical camera views and screenshots.
- Seven cortical/limbic chapters and 27 colored subgroups, with a dedicated dissection page, drag/snap behavior and local notes.
- A sourced eye reference retaining 23 original mesh nodes, plus educational composition and schematic microscopic topics. A knowledge-table entry does not imply an independently segmented 3D cell model.
- A learning lab with 11 physiological processes, 100 disease entries, staged explanations and questions. The 3D motions are qualitative teaching illustrations on source organ geometry.
- A prototype instructor/student brain classroom with a 16-character pairing code and encrypted selection messages.

### Native brain applications

- The same 437 canonical brain IDs and original triangle count, registered into Unity coordinates.
- English names, anatomy/function descriptions, search, layers, side controls, source-based system presets, local notes and reversible dissection.
- A Mac inspector with detach, isolate, focus, reassembly, camera controls, transparency, exploded views, rendering-quality choices and instructor controls.
- A Quest world-anchored specimen with head-position tracking, controller selection, grab/move/rotate, haptics, scale and placement controls.
- Quest dissection chapters with colored subgroups and separate anatomical-home / bench-slot return actions. Snap distance stays 6 cm in world space when the specimen is enlarged.
- Native Quest classroom modes show the whole brain, visible published structures, or only an instructor-selected parcel. Student head motion remains local.

## Quick start: web

Python 3 is sufficient to serve the included static assets:

```sh
git clone https://github.com/amirtaha-aos/human-atlas.git
cd human-atlas
python3 -m http.server 8766 --bind 127.0.0.1 --directory web/dist
```

Open [localhost:8766](http://127.0.0.1:8766/). Use HTTP rather than opening HTML files directly. Native Quest study is offline after installing the APK; browser WebXR sessions require a secure context such as HTTPS.

Useful local routes:

| Route | Purpose |
| --- | --- |
| `/` | Whole-body atlas |
| `/organ.html?organ=brain` | Integrated brain atlas |
| `/organ.html?organ=eye` | Eye reference and educational topics |
| `/organ.html?organ=heart` | Example organ page |
| `/dissection.html?chapter=frontal` | Brain dissection bench |
| `/learn.html?mode=process&id=circulation` | Learning lab example |
| `/brain-vr.html` | WebXR brain student viewer |

For native applications, download the signed APK or Mac archive from [Releases](https://github.com/amirtaha-aos/human-atlas/releases). The Quest install kit includes an English guide and a Mac USB installer. See [Quest installation and controls](unity/README-Quest-en.md) and [Mac controls](unity/README-en.md).

## Repository layout

```text
web/
  dist/                 Static application, anatomical data, models and vendor code
  scripts/              Data-generation, packaging and validation utilities
  quest-app/            Earlier Android/WebXR shell source; signing keys excluded
unity/
  Assets/               Brain geometry, catalogs, materials, fonts, scenes and C#
  Packages/             Pinned Unity dependencies
  ProjectSettings/      Unity project configuration
  Scripts/              Build, signing, packaging and local classroom-test tools
  README-Quest-en.md    Native headset install and controls
  README-en.md          Native Mac controls
  README-fa.md          Persian native-project guide
docs/
  BUILDING.md           Local development and native build requirements
  ARCHITECTURE.md       Data flow, coordinate systems and classroom protocol
  VALIDATION.md         Checks, evidence and testing limits
  THIRD_PARTY.md        Attribution and asset-license index
  validation/           Selected sanitized validation evidence
scripts/
  verify-repository.py  Source-tree hygiene and documentation checks
.github/workflows/      Web/source validation; no automatic deployment
```

## Development and validation

Use Node.js **22 or later** for web validation, Python **3.11 or later** for the included packaging tools, and Unity **6000.3.29f1** for native builds. Web assets and Three.js loaders are vendored; serving the website does not require npm installation.

```sh
python3 scripts/verify-repository.py
cd web
npm run validate
npm run validate:organs
npm run validate:integration
npm run validate:eye
npm run validate:learning
npm run validate:brain:rendering
npm run validate:dissection
npm run validate:dissection:drag
npm run validate:brain:class
```

The GitHub Actions workflow runs source checks and selected web validations. Unity builds run locally with an activated Unity license; no license or signing credential is stored in the repository. See [building](docs/BUILDING.md) for native commands, SDK/JDK configuration and signing-key handling.

## Instructor / student workflow

1. Open the brain viewer on the web, or the native English Mac application.
2. Choose **Selected part only**, **Visible structures**, or **Whole brain** and start a class.
3. Enter the displayed 16-character hexadecimal pairing code in the native Quest **Class** panel or the WebXR student viewer.
4. Select anatomy from the instructor panel. The headset receives only the published anatomy IDs; the instructor camera is not imposed on the student's head pose.
5. Use blank/resume or end-class controls when finished.

The current transport is a **prototype public MQTT/WebSocket relay** with AES-GCM payload encryption. It requires internet/broker availability and does not provide dedicated institutional classroom hosting or separately authenticated instructor/student roles. Codes and live class links should be shared only with intended participants. [Protocol details](docs/ARCHITECTURE.md#classroom-protocol).

## Validation status

- Canonical brain IDs, source triangle count, anatomical side registration, chapter layout, drag/snap logic and rotation reset have automated checks.
- Native Quest package signing, ARM64/OpenXR libraries, VR launcher configuration, Quest 2 declaration and ZIP alignment were verified.
- Native-to-native and native-to-existing-web-student selection delivery passed through a **local test relay**.
- English Mac rendering was observed in the native Metal player; selected web pages have recorded browser checks.
- **Physical Quest installation, controller behavior and sustained headset frame rate remain unverified. Public internet classroom reliability was not confirmed.** A 72 FPS setting is a target, not a measured result.

See [validation](docs/VALIDATION.md) for the scope of each check and the evidence files.

## Anatomy, interpretation and reuse

This is an educational reference with source-dependent segmentation. Body organs have different levels of detail. The body model is an adult male reference; external skin and a complete female reference are not included. Source boundaries, placements and tissue colors are illustrative and do not encode every microscopic structure or individual variation. Some registered fine brain additions have approximate placement. The registration residual recorded by the importer measures agreement with source coordinates, **not clinical anatomical accuracy**.

The atlas has no diagnostic, treatment-planning or surgical validation. Physiological/disease animations illustrate mechanisms; they are not patient-specific or quantitative biological simulations.

Model, font and software licenses are **separate**. Brain geometry is primarily CC BY-SA 4.0, the combined body package includes noncommercial licenses, and the HRA eye reference is CC BY 4.0. Original application code has no additional public reuse license in this repository. Read [LICENSE.md](LICENSE.md) and [third-party attribution](docs/THIRD_PARTY.md) before redistributing assets or using the combined dataset commercially.

## Releases and deployment

Release assets contain signed/native installable files and the static Cloudflare bundle. Source commits exclude private signing keys, passwords, SDKs, Unity caches, local notes, deployment credentials and build logs. Restore the original private signing material locally when producing updates for an existing installed app; a different key cannot update the same signed app.

The live website remains hosted on Cloudflare Pages at [human-atlas-amir.pages.dev](https://human-atlas-amir.pages.dev/). Publishing this repository does not change that deployment. The project supports Direct Upload of `web/dist`; the packaged web ZIP is also included in Releases.

[Update and release process](docs/RELEASING.md) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [Release notes](CHANGELOG.md)
