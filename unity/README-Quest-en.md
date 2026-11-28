# Brain Atlas Quest — English native Unity edition

Version 1.1.0 · Package `dev.humanatlas.brain.quest`

This is a native ARM64 Unity/OpenXR application for Meta Quest 2. It also lists Quest Pro, Quest 3 and Quest 3S as supported devices. It is a separate app from the earlier browser-based Brain Atlas wrapper. Open **Brain Atlas Quest** after installation.

The brain model and English explanations are included in the APK. Independent study works without opening a browser or sending a link. The instructor classroom requires an internet connection.

## Install from your Mac

1. Enable Developer Mode on the headset using [Meta's official device setup instructions](https://developers.meta.com/vr/documentation/native/android/mobile-device-setup/), if it is not enabled already.
2. Connect the Quest to the Mac with a USB **data** cable. Put on the headset and approve the USB debugging prompt for this computer.
3. Unzip `Brain-Atlas-Quest-Install-Kit.zip`. Keep `Install-Quest.command` beside `Brain-Atlas-Quest-Unity.apk`.
4. Open Terminal in that folder and run `zsh Install-Quest.command`. The helper requires exactly one connected Quest and installs the APK with ADB. It uses platform-tools already available on this Mac; it does not download additional software.
5. Open **Brain Atlas Quest** from the headset app library under **Unknown Sources**. You can disconnect the USB cable after installation.

Alternatively, install the same APK with Meta Quest Developer Hub or SideQuest. For a manual ADB installation, run:

```sh
adb install -r Brain-Atlas-Quest-Unity.apk
```

[Meta's ADB documentation](https://developers.meta.com/vr/documentation/native/android/ts-adb/) explains device discovery and installation. If ADB reports `unauthorized`, approve the debugging prompt inside the headset. If no device appears, check Developer Mode and the data cable.

## Headset controls

| Control | Action |
| --- | --- |
| Trigger | Select a structure or press a panel button |
| Grip | Grab and move a parcel; rotate the controller to rotate the parcel |
| Release grip near the anatomical home | Snap back within a 6 cm world-space radius |
| Left X | Hide or show both side panels |
| Left Y | Reassemble anatomy during independent study |
| Right A | Place the specimen and panels in front of you |
| Right thumbstick left/right | Turn the specimen in 30-degree steps |
| Left thumbstick up/down | Change specimen size |
| Physical head and body movement | Inspect the world-anchored specimen from different sides within the headset boundary |

**Explore** searches all 437 source structures with an in-headset keyboard and provides anatomical layer and side controls. Selecting a structure opens its English anatomy, function and local notes in the explanation panel.

**Dissect** opens seven cortical and limbic chapters with 27 colored subgroups. The source parcels can be moved independently and returned either to anatomy or to their bench slots.

**Views** includes vasculature, Circle of Willis, ventricles, limbic structures, deep grey, basal ganglia, thalamic nuclei, cranial nerves and meninges. It also controls explosion, cortex transparency, teaching colors, placement, size and rotation.

The explanation panel has reading-page controls, Return to anatomy, Isolate/show group, Focus selected and local notes. Structure geometry is retained when enlarging a parcel; microscopic detail beyond the source segmentation is not added.

## Instructor on Mac, student in Quest

1. Open the English **Brain Atlas** Mac application.
2. In **Instructor / Quest classroom**, choose **Selected part only**, **Visible structures**, or **Whole brain**. Select a parcel if using Selected part only.
3. Press **Start class**. Read or copy the 16-character headset pairing code.
4. In the headset, choose **Class → Enter class code**, enter the hexadecimal code with the controller keyboard, and press **Done**.
5. The headset shows only the published structure IDs. The instructor's camera is not applied to the student's head pose. The student can walk around the specimen locally.
6. **Blank / resume student view** controls whether a shared specimen is displayed. **End class** ends the session. **Leave class / study independently** returns the headset to independent study.

The classroom uses the same encrypted prototype relay protocol as the web atlas. Native-to-native and native-to-existing-web-student message delivery were tested through a local test relay. The public internet relay was not verified in this release environment. If a shared session becomes stale or disconnected, the shared specimen is hidden.

## Release checks and limits

- The APK is signed with a dedicated persistent app key; APK Signature Schemes v2 and v3 are verified.
- The package contains ARM64 native Unity, IL2CPP and OpenXR libraries, a VR launcher category and the Quest 2 device declaration.
- Android minimum API: 32; target API: 35. The ZIP/native-library placement alignment is checked for 16 KB pages.
- All 437 source IDs and 1,383,522 source triangles are retained. Anatomical side registration, chapter layout, drag/snap behavior, rotation reset and snap distance at different model scales pass the Editor checks.
- The interface, names, anatomical explanations and functions are English. Notes are stored locally in the app.
- No camera or microphone permission is requested.
- Physical Quest installation, controller interaction and frame rate have **not** yet been tested on a headset. The application targets 72 frames per second; this is a target, not a measured performance result.
- This is an educational anatomical model, not a patient-specific scan or a diagnostic/surgical planning tool. Source attribution and licenses are embedded in the APK.

## Rebuild

See [the repository build guide](../docs/BUILDING.md) for Editor/SDK/JDK overrides.

Use Unity 6000.3.29f1 with Android Build Support and run `Scripts/build-quest.command`. `Scripts/package-quest.py` signs and verifies the result and creates the install kit. Keep the private signing files in `.private/` securely backed up for future updates; they are excluded from source control and the install kit.
