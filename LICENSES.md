# Third-party assets and attribution

This is an unofficial, independent browser adaptation using a small subset of
Space Station 14 resources. No endorsement by Space Wizards or the resource
authors is claimed. No original SS14 C# code or RobustToolbox code is included.
New browser code is MIT licensed; see LICENSE.

## Attribution and provenance

Every included asset is listed individually in `assets/credits.json`, including
the full original copyright field, source, license identifier, changes and
SHA-256 of the source bytes. The in-game **Авторы и лицензии** button displays
these records and links to each license. Preserve this file, the credits,
and original metadata when redistributing. Do not apply DRM or additional
restrictions to the Creative Commons material.

The resources were read from an existing local launcher cache for the
`wizards` content version recorded in `assets/credits.json`. Original RSIC
files and embedded metadata are retained in `assets/originals/`. RSIC files
are PNG atlases with embedded `robusttoolbox_rsic_meta` JSON. Converted PNG
atlases are re-encodings of those files. Attribution source strings are
preserved verbatim. Source links indicate provenance, not a claim that this
package is a complete or identical checkout of the source repository.

## Licenses

- CC0 1.0: https://creativecommons.org/publicdomain/zero/1.0/
  Legal text: https://creativecommons.org/publicdomain/zero/1.0/legalcode
- CC BY 3.0: https://creativecommons.org/licenses/by/3.0/
  Legal text: https://creativecommons.org/licenses/by/3.0/legalcode
- CC BY 4.0: https://creativecommons.org/licenses/by/4.0/
  Legal text: https://creativecommons.org/licenses/by/4.0/legalcode
- CC BY-SA 3.0: https://creativecommons.org/licenses/by-sa/3.0/
  Legal text: https://creativecommons.org/licenses/by-sa/3.0/legalcode
- CC BY-SA 4.0: https://creativecommons.org/licenses/by-sa/4.0/
  Legal text: https://creativecommons.org/licenses/by-sa/4.0/legalcode

For the initial game asset subset, only assets with explicit copyright metadata and an allowlisted license were
exported. No NC assets or assets with unknown licenses are included. The
license for each included asset remains that recorded in its metadata.
Converted graphics and any runtime character-layer adaptations are provided
under that same asset license, including ShareAlike where applicable. New
browser code is separate from those resources and uses the MIT license.

The floor PNG is unmodified, CC0 1.0 by AftrLite. Its original directory
attribution file is retained; that file also lists other tiles which are
not part of this package. Only `gray.png` is included.

## Source project

https://github.com/space-wizards/space-station-14

The original UI migration adds resources enumerated separately in
`assets/ui/credits.json`. Default UI family metadata is retained in
`assets/ui/default.meta.json` with its full copyright field and
**CC-BY-NC-SA-3.0**. These files are distributed noncommercially, with
attribution and ShareAlike; the code's MIT license does not remove those terms.

- CC BY-NC-SA 3.0: https://creativecommons.org/licenses/by-nc-sa/3.0/
  Legal text: https://creativecommons.org/licenses/by-nc-sa/3.0/legalcode
- Logo: CC-BY-SA-4.0 by AftrLite, see `assets/ui/logo-attribution.yml`.
- Snowball background: CC-BY-3.0 by ketufaispikinut, see
  `assets/ui/parallax-attributions.yml`.
- Original Noto Sans fonts retain their embedded copyright and Apache 2.0
  license in `assets/ui/FONT-LICENSE.txt`. Original bytes are embedded unchanged.
- Original UI code is MIT, with the notice in `third_party/SS14-MIT.txt`.
  Source snapshots and provenance are under `upstream-ui/`.

No unattributed Nano texture or toolbar icon has been silently replaced with
invented artwork. Missing icons and exact theme rendering are outstanding work,
recorded in PORT_STATUS.md.

This package includes only the resources enumerated in the credits. It does
not claim a license audit of the full upstream game or any other server fork.
