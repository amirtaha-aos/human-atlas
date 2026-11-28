# Development and builds

## Requirements

| Component | Version / requirement |
| --- | --- |
| Web server | Python 3; no web build step required |
| Validation / generators | Node.js 22+ and Python 3.11+ |
| Native editor | Unity 6000.3.29f1, active local Unity license |
| Mac build | macOS, Unity Mac build support, Metal-capable Mac |
| Quest build | Unity Android Build Support; OpenXR dependencies in `unity/Packages` |
| Android toolchain used for the verified build | JDK 17, NDK r27c / 27.2.12479018, API 35, build-tools 36.0.0 |
| Unity SDK checks | Platform-tools 37+ and command-line tools 16+ |

The checked-in `.fbx`, `.glb`, fonts, catalogs and Unity `.meta` files are part of the source. Keep them when cloning. Unity recreates `Library`, `Temp`, `Logs` and platform build outputs locally. SDKs and Editor installers are installed with Unity Hub or the official Android tools, rather than committed to Git.

## Web: serve and validate

From the repository root:

```sh
python3 -m http.server 8766 --bind 127.0.0.1 --directory web/dist
```

Open `http://127.0.0.1:8766/`. A Node installation is needed for validation and content generation, not for serving the already generated site.

```sh
cd web
npm run validate
npm run validate:organs
npm run validate:controls
npm run validate:integration
npm run validate:eye
npm run validate:learning
npm run validate:learning:3d
npm run validate:brain:rendering
npm run validate:dissection
npm run validate:dissection:drag
npm run validate:brain:class
node scripts/validate-quest-app.mjs
```

Deeper checks decode the reference geometry and exercise application state with a renderer stub:

```sh
npm run validate:brain:runtime
npm run validate:learning:runtime
```

Those checks establish data/state behavior. They do not replace browser or headset rendering tests.

### Content regeneration

The generated JSON and models are included. Regenerate only the part being edited, then run its corresponding checks:

```sh
npm run content
npm run organs
npm run eye
npm run learning
npm run learning:assets
```

`web/scripts/research` and `web/scripts/reference` retain content inputs and the eye source reference. Some scripts update generated files in `web/dist`; review those changes before committing. The brain geometry is kept unchanged from its reference assembly.

### Cloudflare Pages

The static publish directory is `web/dist`. There is no npm build command for hosting this snapshot. To produce the Direct Upload ZIP:

```sh
cd web
python3 scripts/package-cloudflare.py
```

This creates `human-atlas-cloudflare-pages.zip` at repository root. Uploading or running Wrangler requires your own authenticated Cloudflare account. No account ID, API token or Wrangler authentication cache is included. The current live deployment is not changed by source validation or GitHub Actions.

## Native Unity project

Open `unity/` through Unity Hub with Editor **6000.3.29f1**. Let the Package Manager restore the pinned packages and finish asset import. Activate a local Unity license using your own account.

The supplied build launchers target macOS hosts. Set an Editor override if Unity is installed elsewhere:

```sh
export HUMAN_ATLAS_UNITY_EDITOR="/path/to/Unity.app/Contents/MacOS/Unity"
```

### Mac application

```sh
cd unity
zsh Scripts/build-mac.command
python3 Scripts/package-mac.py
```

Output: `unity/Build/Brain Atlas.app` and `unity/Build/Brain-Atlas-Mac.zip`.

The Editor entry point `HumanAtlas.Editor.BuildMacAtlas.Build` prepares the desktop scene and runs anatomy/dissection checks before building. The packager verifies the native architecture and local code signature. The existing Mac artifact is not notarized for general macOS distribution.

### Native Quest application

Install Android Build Support and its tools in Unity Hub, or configure your existing official toolchain under Unity's External Tools settings. The builder preserves configured Hub tools unless explicit overrides or the original local toolchain exist.

Optional overrides are listed in `unity/.env.example`. Export only the variables needed by your machine:

```sh
export HUMAN_ATLAS_ANDROID_SDK="/path/to/android-sdk"
export HUMAN_ATLAS_ANDROID_NDK="/path/to/android-ndk-r27c"
export HUMAN_ATLAS_JDK="/path/to/jdk17/Contents/Home"
cd unity
zsh Scripts/build-quest.command
```

The script runs `HumanAtlas.Editor.BuildQuestAtlas.Build`, then `Scripts/package-quest.py`. Outputs:

- `unity/Build/Brain-Atlas-Quest-Unity.apk`
- `unity/Build/Brain-Atlas-Quest-Install-Kit.zip`
- `unity/Build/Brain-Atlas-Quest-SHA256.txt`
- Local build/package reports under `unity/Reports/`

The app ID is `dev.humanatlas.brain.quest`, version 1.1.0 / code 110, minimum API 32, target API 35, ARM64 / IL2CPP and Vulkan. OpenXR Meta Quest support and the Touch controller profile are enabled. The build uses 4x MSAA and a mobile renderer without the desktop ambient-occlusion/shadow workload. Physical performance still needs profiling on the target headset.

The checked-in Gradle settings add Google's official distribution CDN as a repository because the canonical Google Maven endpoint was unavailable in the original build environment. HTTPS certificate checks remain enabled.

### Signing and existing installations

Private signing files are deliberately absent from this repository. The packager uses `unity/.private/` by default or `HUMAN_ATLAS_SIGNING_DIR` when configured. It creates a dedicated key for a new installation if no key exists.

**To update an already installed release, restore the original signing files locally first.** The original development copy keeps them outside this Git snapshot. Back up that directory securely and never attach it to an issue, release or commit. Generating a different key produces a separately signed app that cannot update the existing installed package.

`HUMAN_ATLAS_BUILD_TOOLS` selects the Android build-tools directory; the default is `36.0.0`. `JAVA_HOME` / `ANDROID_SDK_ROOT` / `ANDROID_HOME` are also supported by the Python packager when explicit project overrides are absent.

The public signing certificate fingerprint in the release-validation material is not a private key. The older WebXR shell has a different app ID and different signing/website association.

## Native classroom test

Install the small pinned development dependency:

```sh
cd unity
npm ci
node Scripts/test-classroom-broker.cjs
```

The broker listens only on `127.0.0.1:18894` and automatically exits after five minutes. It also runs the existing web student's code against that loopback relay. In another terminal, from `unity/`, run:

```sh
"$HUMAN_ATLAS_UNITY_EDITOR" -batchmode -quit -projectPath "$PWD" \
  -executeMethod HumanAtlas.Editor.VerifyClassroom.LocalRelay \
  -logFile "$PWD/Reports/classroom-loopback.log"
```

Use the actual Editor path if the override is unset. The test checks native-to-native encrypted delivery and produces evidence for native-to-web compatibility. Its fixed pairing code is a local test fixture. Production builds always use the configured public WSS endpoint; the loopback constructor is Editor-only.

## Earlier WebXR Android shell

`web/quest-app/` preserves the earlier Meta Bubblewrap 1.24.1 Android project. It launches the hosted brain WebXR experience and requires internet. The current recommended native download is the Unity APK.

Regenerating or signing that archived shell requires its npm dependencies, Android SDK/JDK and the original private signing files. A newly signed fork must update its host/domain, certificate metadata and Digital Asset Links consistently. See `web/dist/.well-known/assetlinks.json` and `web/quest-app/signing-certificate.json`; both contain public association data, not credentials.
