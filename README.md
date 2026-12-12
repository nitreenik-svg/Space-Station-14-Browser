# Space Station 14 — browser port in progress

**Not finished. Not yet a playable copy of SS14.** The previous custom repair-game
prototype was discarded. The current working branch starts transferring original
SS14 interfaces without an invented dashboard, mission or player statistics.

Open index.html for the main menu. ui-port.html?screen=hud is a developer HUD
layout fixture, not a connected game. START.bat or python serve.py starts the
local-only server. Direct Connect is disabled until transport exists.

Original XAML/C#, FTL and source records are under upstream-ui/. The browser
adapter consumes compiled original layout trees and original strings. Human
equipment and hotbar groups use the original inventory template. Original logo,
fonts, slots and item-status images are embedded without changing their bytes.

Code is MIT; upstream notice is in third_party/SS14-MIT.txt. Assets retain their
own licenses. This UI includes CC-BY-NC-SA resources, so the supplied version is
for noncommercial distribution with attribution and ShareAlike. See LICENSES.md
and assets/ui/credits.json. No official endorsement is claimed.

PORT_STATUS.md lists the remaining work, including exact theme rendering,
missing original icons, all other screens, transport, original game systems and
visual comparison. Pixel-identical and full-game parity are not claimed.

Run node tools/test_ui.cjs to check source-derived controls/order, original
strings, option tabs, inventory groups, unsupported behavior boundaries and
asset provenance. These checks are not native/browser screenshot comparison.

For extraction, install requirements-dev.txt and run python tools/import_ui.py
against an existing official launcher cache. Optional --cache, --zstd and
--version select a verified local install. The importer only reads the cache.
It must not relabel resources or invent missing license metadata.
