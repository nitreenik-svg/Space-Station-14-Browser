# SS14 browser port — work in progress

This is NOT a complete copy of Space Station 14. No completion of the project,
gameplay port, or pixel-identical UI is claimed.

## Accepted direction

Use original SS14 UI, HUD, content and mechanics. Do not substitute a custom
dashboard, repair mission, player identity, map or gameplay system. The previous
custom sandbox is excluded from the new entry point.

## Current UI work

- Original XAML sources are retained under `upstream-ui/` with MIT notice.
- Main menu control order and labels are generated from upstream XAML and FTL.
- Original 300×149 logo, Noto Sans regular/bold fonts, slot icons and item-status
  textures are embedded without modifying their source bytes.
- Main menu panel anchoring follows MainMenuControl.xaml.cs: top 30, right 25.
- HUD anchoring and slot sizes follow DefaultGameScreen and SlotControl sources.
- Human equipment slots and hotbar groups are read from the original inventory
  template, rather than a made-up six-slot backpack.
- Original Options layouts are included. Unported renderer/audio/gameplay
  settings remain disabled. Fullscreen and reduced motion have browser bindings.
- The HUD developer fixture is available at `ui-port.html?screen=hud`.
  It has no server state and no invented items, character, oxygen or health.
- The browser tests exercise the menu, all six settings tabs, mouse and
  keyboard dismissal, inventory toggle and Escape menu at 1920×1080,
  1366×768 and 800×600. Download the browser-ui artifact from the UI
  workflow for screenshots. They have no paired native reference frames yet.
- The asset check matches every embedded UI resource to a unique credit,
  recalculates SHA-256 and compares Nano resources with historical Git IDs.
  These checks detect byte changes. They cannot verify the terms of a grant.
- Window hierarchy now uses the original FancyWindow.xaml, Boxfont Round title
  font and original close texture, rather than a manually constructed header.
- Guidebook importer preserves all 205 original documents. Thirteen use native
  pseudo-XAML that a strict XML parser rejects; their raw markup is retained.

## Still blocking original UI parity

- Seven toolbar icons are now sourced from original files, with historical
  source-blob evidence, public-domain attribution, or Lorc CC-BY-3.0 provenance.
- Original Nano button/window/input/checkbox/slider textures now replace the
  approximate button shapes. Matching historical Git blobs and notices are
  retained. Exact raster/UI scaling and visual equivalence still need testing.
- [WebAssembly run 50044784668](https://github.com/nitreenik-svg/Space-Station-14-Browser/actions/runs/50044784668)
  compared the JavaScript palette with the retained C# ColorPalette and
  ColorExtensions sources. Maximum absolute error across 150 channels
  was 0.000577 on a 0–255 scale. Font metrics and final pixels remain unchecked.
- [Chromium run 50045317711](https://github.com/nitreenik-svg/Space-Station-14-Browser/actions/runs/50045317711)
  passed at all three resolutions, including reduced motion and tile scale.
- Main-menu parallax uses one attributed Snowball background layer.
  The layout supplies scale and speed. Each axis repeats after one full tile.
  Additional layers and random scene selection are still missing.
- Server/lobby, character editor, construction, guidebook, storage, alerts,
  actions, emotes, character and other original windows are not yet ported.
- Current browser controls have not yet undergone visual comparison against
  the same native SS14 revision.

## Game/engine not yet ported

The complete original content repository and its matching RobustToolbox revision
are pinned in reference-lock.json and an original source submodule. The reference
build workflow builds the original native client/server; this is a baseline check,
not a browser port. Both pinned native client/server baseline builds passed.

The developer-only browser-host references the unmodified Content.Shared
project directly. Its .NET 10 WebAssembly publish and actual Chromium runtime
checks passed on GitHub Actions run 48990079630. The original GasMixture class
returned standard pressure 101.325 kPa; conservation after RemoveRatio(0.25),
quarter pressure and immutable mixture checks all passed. These are calls to
original Content.Shared methods, not reimplemented atmosphere equations.
This host is not the actual SS14 client and is not connected to a server.

RobustToolbox client/server systems, network transport and authentication,
original map loading, full prototype resolution, rendering layers, lighting,
physics, atmosphere, electricity, damage/medicine, chemistry, construction,
roles, antagonist systems, rounds and multiplayer remain outstanding.
Direct Connect is disabled until transport exists; it never pretends that a
local UI fixture is an authenticated or connected SS14 session.

The original Saltern map was obtained for later importer development, but
is not presented as a working station or integrated game.

## Licensing boundary

Default UI family assets carry CC-BY-NC-SA-3.0 in the supplied family metadata.
They are carried with that attribution and noncommercial restriction. This
version must not be commercially distributed using those assets.
The logo is CC-BY-SA-4.0 by AftrLite. The included Snowball background is
CC-BY-3.0 by ketufaispikinut. Noto Sans retains Apache 2.0 and embedded
copyright. Boxfont Round carries the CC0 notice in FONT-TITLE-CREDITS.txt.
See assets/ui/credits.json and original attribution/metadata files.

This is a migration checkpoint, not a release-completion report.
