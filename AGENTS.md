# Project maintenance instructions

## Canonical repository and ongoing publication

The owner explicitly requested on 2026-11-28 that all future project changes be synchronized to https://github.com/amirtaha-aos/human-atlas and that new Mac and Meta Quest distributions be uploaded to its GitHub Releases. The repository is public by the owner's request.

- Treat this monorepo as the canonical source for the web atlas and Unity Mac/Quest applications. Keep the existing repository; do not create a replacement repository.
- Complete the requested change and relevant validation, update documentation/release notes, commit and push to this repository before calling the work complete. Preserve unrelated user changes.
- For new native application versions, build and validate both Mac and Quest outputs, update version identifiers consistently, and publish a versioned GitHub Release with the matching Mac ZIP, signed Quest APK, Quest install kit and SHA256SUMS. Include a fresh web upload bundle when web assets change. Documentation-only changes do not require rebuilding unchanged native binaries.
- Verify remote release assets, checksums, public visibility and source-validation CI. Do not relabel stale binaries as a newly built version. Report any build/publish blocker and the exact unpublished work if completion is impossible.
- Keep the existing Quest package identity and original signing key for updates. Signing keys, passwords, credentials, SDKs, caches, user notes and logs remain local and must never be committed or uploaded.
- Preserve anatomical IDs, original asset licenses and Unity .meta GUIDs. Public visibility does not grant a new blanket software or asset license.
- GitHub publication does not by itself deploy Cloudflare Pages; describe hosting deployments separately and accurately.

See docs/RELEASING.md for the release process and docs/BUILDING.md for build requirements.
