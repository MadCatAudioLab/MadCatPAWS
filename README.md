# MadCatPAWS

🌐 **English** | [Português](README.pt-BR.md)

*Purrs After Wicked Sessions*

An open, browser-based configurator for Sparklink (星闪悦动) magnetic keyboards, plus a modified firmware with functions the keyboard can do but the official software does not offer. The reference keyboard is the **MorkBlade MK60**.

- **Use it:** https://madcataudiolab.github.io/MadCatPAWS/ (Chrome or Edge, on a computer)
- **Code:** https://github.com/MadCatAudioLab/MadCatPAWS

Everything is saved in the keyboard itself. No program has to stay open.

## What works with the official firmware
| Area | What it does |
|---|---|
| Keys | Remapping on 4 layers, shortcuts (Combine), drag and drop |
| Performance | Actuation, rapid trigger, dead zone, switches, calibration and travel test |
| Advanced keys | SOCD (snap tap), DKS, MPT, regular tap/hold, TGL, END and RS |
| Lighting | Effects, per-key color, RGB and HEX, live effect on the drawing |
| Macros and profiles | Macro recording, profile export and import (accepts official files) |
| Firmware | Flashing from the app, checking the file, the model and every block |

The app accepts the 586 models of the official hub (list from Dec 23, 2026), plus 2 from v2. **Of these, only the MK60 has been tested for real.** Keyboards from the older Sparklink family (230 models listed by hub.sparklinkplayjoy.com) are recognized too, but not yet tested on a real one.

Keyboards from qmk.top (GearHub, made by RongYuan: Akko, Epomaker, MonsGeek, Attack Shark and others) are supported with the same groups as the site: key settings (combos, macros, DKS, MT, TGL, Snap), rapid trigger, lighting, local profile, calibration and other settings. **Under test: apart from the G84 HE below, not proven on a real keyboard yet.** Firmware updates, screen images and wireless-only models are not covered.

**Epomaker G84 HE: tested on the real keyboard** (firmware 405, Dec 24, 2026): keys, the Fn key moved to another place, the Fn layer, profiles and lighting. Actuation, advanced keys, macros, calibration and import/export have not been proven on it yet.

## What the modified firmware adds
| Function | Status |
|---|---|
| Caps Lock and Fn layer colors | Approved on the MK60 |
| Profile light: keys of your choice, up to 4 colors, blinking or effects | In use on the MK60 |
| Mouse keys with constant speed and adjustable DPI | Approved on the MK60 |
| Sticky keys: tap Shift, release it, and the next letter is a capital | Approved on the MK60 |
| Advanced tap/hold: tap, hold and double tap with any key, character, shortcut, Fn layer, profile or macro | Approved on the MK60 |
| Colemak-DH and QWERTY presets: letters, Fn layers and Caps at once, for the MK60 | Tested on the simulated keyboard |

None of this is on by default. What already existed keeps working: if two functions conflict, the app tells you and you choose one.

## How to get the modified firmware
We do not distribute firmware files. In the app, under Settings, there is a skill for Claude: you send the official .bin of your keyboard and get the modified file back.
- **MK60 with 2.0.5.0:** ready.
- **MK60 with 2.0.9.0:** the skill builds the file with every function plus the Combine fix. Approved on the MK60.
- **AE64 Pro with V0.0.5.0:** the skill builds the file with every function. It passed in the simulator and has not been flashed on a real keyboard yet.
- **VGN Flash Extreme with 2.0.0.2 or 1.1.3.2:** the skill builds the file with every function. It passed in the simulator and has not been flashed on a real keyboard yet.
- **Other models and versions:** the skill has the step-by-step for Claude to port the patch to the .bin you send. It is long work, it only delivers a file that passes in the simulator, and it has not been proven on any other keyboard yet.

## Risks
- Flashing a modified firmware is at your own risk. Keep the official one so you can go back.
- We do not know how to recover a keyboard that no longer turns on.
- Independent project, not affiliated with Sparklink or MorkBlade.

## Acknowledgments
A huge, huge thank you to my brother **Pedro Vasconcelos**. Without him I could not have tested the **Epomaker G84 HE (tested ✔)** or tuned the interface for the qmk.top family of keyboards. And thank you for walking the road of life with me.

## Credits
- Sparklink keyboards: communication through the `@sparklinkplayjoy/sdk-keyboard-v2` SDK (MIT license).
- qmk.top keyboards (RongYuan): protocol facts from the public notes of sharkfin, by dniminenn, and from the qmk.top site. None of their code was used.
- Sticky keys: idea from EPKL, by DreymaR. None of its code was used.

## Repository
- `app/`: the configurator (Vite, plain JS and the official SDK from npm). Add `?demo` to the address to try the interface with a simulated keyboard, or `?demo&paws` for one with the modified firmware.
- `app/src/i18n.js` and `app/src/en.js`: language. Texts are written in Portuguese in the code; English lives in the dictionary.
- `skill/`: the Claude skill that prepares the modified firmware.
- Run locally: `cd app && npm install && npm run dev`, then open http://localhost:5173.
