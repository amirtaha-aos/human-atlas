# Attribution and third-party licensing

Licenses apply per component. This private source repository does not replace, relax or unify them. Original notices are retained alongside each dataset/library.

| Component | Source / authors | License and retained notice |
| --- | --- | --- |
| Brain reference | Z-Anatomy contributors; BodyParts3D / DBCLS; assembly from [itayinbarr/brainproject](https://github.com/itayinbarr/brainproject) | CC BY-SA 4.0; `web/dist/assets/LICENSE-brain.txt`, `ASSET-NOTES.md`, `unity/Assets/Resources/Anatomy/` |
| Registered fine brain additions | CIT168, amygdala, thalamic/hypothalamic atlases and HCP white-matter templates, as attributed by the source assembly | Mixed CC BY / CC BY-SA notices; see full brain provenance |
| Body GLB package and learning subsets | [nqwrc/3d-anatomy](https://github.com/nqwrc/3d-anatomy), Z-Anatomy, BodyParts3D / DBCLS and additional contributors | Combined package includes CC BY-NC-SA 4.0 and other component terms; `web/dist/assets/body/ATTRIBUTION.md`, `LICENSE-source.txt`, `NOTICE-source.txt`, `License.txt` |
| Eye reference | Kristen Browne and Heidi Schlehlein / HuBMAP HRA, male left eye v1.3; DOI [10.48539/HBM769.RWTZ.963](https://doi.org/10.48539/HBM769.RWTZ.963) | CC BY 4.0; `web/dist/assets/eye/ATTRIBUTION.md` and manifest |
| Eye knowledge table | Angela Kruse, Kevin Schey and Christine Curcio, ASCT+B Eye v1.5; DOI [10.48539/HBM564.BKPQ.873](https://doi.org/10.48539/HBM564.BKPQ.873) | CC BY 4.0; development references under `web/scripts/reference/eye/` |
| Three.js and included loaders | Three.js contributors, vendored runtime | MIT; retain vendor license headers/notices |
| Draco decoder | Google / Draco contributors | Apache 2.0; decoder source headers and upstream notices |
| Vazirmatn | Vazirmatn project authors / [rastikerdar/vazirmatn](https://github.com/rastikerdar/vazirmatn) | SIL OFL 1.1; web font assets and native `Assets/Resources/UI/` / StreamingAssets notices |
| Liberation Sans and TMP essential resources | Respective font authors and Unity package resources | Font OFL and Unity package resource notices under `unity/Assets/TextMesh Pro/` |
| Bouncy Castle Cryptography 2.7.0 | [Bouncy Castle](https://www.bouncycastle.org/); official NuGet distribution | MIT-style Bouncy Castle license retained at `unity/Assets/StreamingAssets/Licenses/BouncyCastle-LICENSE.md` |
| Unity, URP, Input System and OpenXR packages | Unity Technologies | Package-specific licenses and Unity terms; restored through Unity Package Manager |
| Earlier Meta Bubblewrap shell | Meta / Android browser-helper components | Upstream package notices; source under `web/quest-app/` |
| Development WebSocket test dependency | ws contributors, pinned in `unity/package-lock.json` | MIT; development-only npm dependency |

## Dataset-specific reuse

The combined body package includes noncommercial material and should not be presented as commercially unrestricted. Preserve the full upstream notices if redistributing any model/subset. Brain model share-alike terms apply to its adapted geometry and metadata; original program code is a separate licensing question. The HRA eye's attribution and educational limitations are retained independently.

The eye optimization repacks vertex colors while preserving the decoded original values and the source geometry. The brain renderers keep original source segmentation and triangles; coordinate registration, materials and reversible presentation transforms are described in their provenance documents.

Medical explanations and sources are listed in the web educational JSON/source files. Source references identify educational evidence; they do not establish endorsement, expert validation of the whole application, or permission to republish an external paper in full. User-supplied research PDFs are not bundled in this repository.

No additional public reuse license is granted for original application code by this private publication. Contact the repository owner before reusing it beyond applicable existing rights. See the repository [LICENSE.md](../LICENSE.md).
