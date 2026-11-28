# Source updates and releases

The canonical public repository is [amirtaha-aos/human-atlas](https://github.com/amirtaha-aos/human-atlas). The owner requested ongoing synchronization of project changes and new Mac/Quest downloads on 2026-11-28. These instructions are also recorded in [AGENTS.md](../AGENTS.md).

## Every project change

1. Work in this monorepo, preserve unrelated edits and update relevant documentation.
2. Run the repository verifier and checks appropriate to the change; see [BUILDING.md](BUILDING.md).
3. Commit and push the completed source to this repository. Confirm that the GitHub source-validation workflow passes.
4. For native application changes, follow the versioned distribution process below. Documentation-only changes can be pushed without rebuilding identical applications.

## New application version

1. Update native app version names/codes consistently. Keep package IDs unchanged and restore the existing Quest signing material locally before signing an update.
2. Build and package both platforms using the commands in [BUILDING.md](BUILDING.md). Verify geometry/dissection checks, Mac architecture/signature and APK signing, ARM64/OpenXR configuration and alignment. Describe any hardware testing still outstanding.
3. Collect `Brain-Atlas-Mac.zip`, `Brain-Atlas-Quest-Unity.apk` and `Brain-Atlas-Quest-Install-Kit.zip` in an ignored local distribution directory. Add a newly packaged `human-atlas-cloudflare-pages.zip` when web assets change.
4. Generate `SHA256SUMS` for the actual files and prepare notes describing behavior changes, validation and known limitations.
5. Commit and push the matching source before creating its version tag/release. Use a new version tag, rather than overwriting an existing published version.
6. Create a draft release, upload the distributions/checksums and compare the remote sizes and SHA-256 digests with the local files. Publish the release only when the uploads are complete and its source/validation are correct.
7. Verify that the repository and release are publicly accessible. Provide the release link and describe any unfinished work accurately.

Native builds currently run locally with an activated Unity license and local signing material. The source-validation workflow does not build or publish native applications. Do not put Unity account credentials or signing material into the repository to bypass a build requirement. Do not upload old binaries under a new version label.

GitHub Releases and Cloudflare Pages are separate destinations. A source push or release upload does not update the live website.
