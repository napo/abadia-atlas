# Rights and provenance

The original Abadía Atlas software is licensed under the GNU Affero General Public License, version 3 or (at your option) any later version. SPDX identifier `AGPL-3.0-or-later`. The [license text](LICENSE) includes the warranty disclaimer. The original SVG favicon is included under these terms. The source download in the viewer is generated at build time. Keep it current when changing the application.

## Third-party components and inputs

- Three.js 0.160.0 retains its [MIT notice](vendor/THREE-LICENSE.txt).
- The original game, its graphics, the novel and other third-party works are outside this licensing grant.
- The build accepts an authorised matching disk supplied locally. It reads numerical data using the Python decoder. No third-party game source files or generated probes are required. Older calibration data and regression signatures are retained.
- The optional reference tool records dimensions and hashes. The README shows browser captures of Atlas. The viewer does not require the original room PNGs.
- The visitor models of William and Adso (`assets/characters/*-3d.glb`, copied to `docs/assets/characters/`) were generated with Hyper3D Rodin from reference images made for this project, on a free account using pre-existing credits. Hyper3D's terms (checked 2026-12-17, https://hyper3d.ai/legal/terms) state that Hyper3D will not limit use of Rodin output, but tie private/commercial use to the subscription plan without explicitly covering the free-account case, and make no statement of output ownership. These models are therefore distributed for visiting the atlas and are **not** covered by the AGPL licence of the original software, pending written clarification from Hyper3D.

## Release review

The full release contains reconstructed layouts, movement grids, inferred meshes, comparisons and screenshots. Those outputs may reflect protected third-party expression. No blanket redistribution permission or separate open-data license is claimed for them. Assess each output before publishing or obtain permission. The software source archive omits the generated viewer, models, reference pictures and game media. It includes scripts, calibration tables and the vendored renderer. The disk must be supplied separately for a rebuild.

References for review include [Directive 2009/24/EC, Articles 4–6](https://eur-lex.europa.eu/eli/dir/2009/24/oj), [CJEU C-355/12](https://curia.europa.eu/juris/liste.jsf?num=C-355/12) and [AGPL section 13](https://spdx.org/licenses/AGPL-3.0-or-later.html).
