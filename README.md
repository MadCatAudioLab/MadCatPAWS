# MadCatPAWS

🌐 **English** | [Português](README.pt-BR.md)

*Purrs After Wicked Sessions*

An open, browser-based configurator for Sparklink (星闪悦动) magnetic keyboards, qmk.top keyboards and MADLIONS keyboards, plus a modified firmware, for the Sparklink ones, with functions the keyboard can do but the official software does not offer. The reference keyboard is the **MorkBlade MK60**.

- **Use it:** https://madcataudiolab.github.io/MadCatPAWS/ (Chrome or Edge, on a computer; WebHID does not work in Firefox, Safari or on phones)
- **Code:** https://github.com/MadCatAudioLab/MadCatPAWS
- **Project summary:** [MadCatPAWS-summary.md](app/public/MadCatPAWS-summary.md)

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

This table is about the Sparklink keyboards. The app accepts the 586 models of the official hub (list from Dec 23, 2026), plus 2 from v2; **of these, only the MK60 and the AE64 Pro have been used for real.** Keyboards from the older Sparklink family (230 models listed by hub.sparklinkplayjoy.com) are recognized too, but not yet tested on a real one.

Keyboards from qmk.top (GearHub, made by RongYuan: Akko, Epomaker, MonsGeek, Attack Shark and others) have the same areas as the site: keys (combos, macros, DKS, MT, TGL, Snap), rapid trigger, lighting, profiles, calibration and other settings. On the Fn layer, the app also lets you change the functions the site keeps fixed. **Under test: apart from the G84 HE, not proven on a real keyboard yet.** Firmware updates, screen images and wireless-only models are not covered.

MADLIONS keyboards (hub.fgg.com.cn: MAD60, MAD63, MAD68, FIRE68, NANO68, MAG68, Z60, Z68, MAD Smart and FGG MIX68; 96 models) have keys on the 4 layers, actuation, rapid trigger, dead zone, Travel Test, calibration, lighting, per-key color, side light, SOCD, RS, OKS, MT, TGL, DKS, macros, export and import. The app also writes official firmware on most models; the MIX68 and the 32 models that use the NANO68 protocol are not covered. **Under test: not proven with this app on a real keyboard yet, firmware updates above all.**

## Tested keyboards
| Keyboard | VID:PID | Protocol | Firmware | Status |
|---|---|---|---|---|
| MorkBlade MK60 | 0x1CA6:0x1504 | 1.2.1.0 | 2.0.5.0 and 2.0.9.0 | Tested ✔ with the official and the modified firmware |
| AE64 Pro | 0x1CA6:0x300A | Sparklink v2 | official | Connects and works ✔ (Dec 23, 2026). The modified firmware has not been flashed on it yet |
| Epomaker G84 HE (qmk.top, model 2959) | 0x3151:0x5030 | gen2 | 405 | Tested ✔ (Dec 24, 2026): keys, the Fn key moved to another place, the Fn layer, profiles and lighting. Not proven yet: actuation, advanced keys, macros, calibration, export and import |

Features that need protocol 1.3.1.0 or newer, such as two-color lighting, do not apply to the MK60.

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
- Independent project, not affiliated with Sparklink, MorkBlade, MADLIONS (FGG) or the qmk.top manufacturers.

## Acknowledgments
- A huge, huge thank you to my brother **Pedro Vasconcelos**. Without him I could not have tested the **Epomaker G84 HE (tested ✔)** or tuned the interface for the qmk.top family of keyboards. And thank you for walking the road of life with me.
- **DanDan Tech**, for help testing the keyboards and for always being so willing to support the community. Channel on [YouTube](https://www.youtube.com/@dandantech) and group on [Telegram](https://t.me/dandantechdesconto).
- **Ryan Tech**, for help with testing and for the photos and information about the VGN Flash Extreme. Channel on [YouTube](https://www.youtube.com/@ryantechofc) and, on Telegram, [Ryan Tech News](https://t.me/RYANTECHNEWS) and [Ryan Tech Promos](https://t.me/RYANTECHPROMOS).

## Credits
- Sparklink keyboards: communication through the `@sparklinkplayjoy/sdk-keyboard-v2` SDK (MIT license).
- qmk.top keyboards (RongYuan): protocol facts from the public notes of sharkfin, by dniminenn, and from the qmk.top site. None of their code was used.
- MADLIONS keyboards: protocol facts from the projects madlions-control, by NasirA1991, mad68-linux, by m3lonxd, OpenMAD, by acciaw, keyboard-protocol, by the OpenMouse Project, and LibreLions, by wmrasw, and from hub.fgg.com.cn. None of their code was used.
- Sticky keys: idea from EPKL, by DreymaR. None of its code was used.

## Repository structure
- `app/`: the configurator (Vite, plain JS and the official SDK from npm). Add `?demo` to the address to see the interface with a simulated keyboard, `?demo&paws` for one with the modified firmware, `?demo&v3=gen2zero` for a qmk.top one, `?demo&fgg` for a MADLIONS one or `?demo&fgg=nano` for a NANO68.
  - `src/main.js`: page logic
  - `src/i18n.js` and `src/en.js`: language. Texts are written in Portuguese in the code; English lives in the dictionary
  - `src/devices.js`: accepted Sparklink VID/PID (the same as the official webdriver; usagePage 0xFFB0, usage 0x01)
  - `src/v3*.js` and `src/telav3.js`: qmk.top keyboards
  - `src/fgg*.js`, `src/arbiter.js` and `src/telafgg.js`: MADLIONS keyboards
- `skill/`: the Claude skill that prepares the modified firmware. After changing it, run `tools/empacotar-skill.sh`
- `referencia/vendor/`: official npm packages (@sparklinkplayjoy/*, MIT license) as published
- `referencia/vendor-pretty/`: the same packages, formatted for reading
- `referencia/docs-upstream/`: SDK documentation (github.com/sparklinkplayjoy/keyboard-docs, in Chinese)
- `tools/baixar-webdriver-console.js`: script that downloads the complete official webdriver, for study; the copy is not kept in this repository

## How to edit
- **On GitHub:** press `.` on the repository page to open the editor, make the change and commit to `main`. GitHub Actions builds and publishes by itself (**Actions** tab, 1 to 2 minutes).
- **On your computer:** `cd app && npm install && npm run dev`, then open http://localhost:5173 (WebHID requires localhost or https).
- **For testing:** on Sparklink keyboards, the `keyboard` object in the browser Console (F12) gives direct access to the SDK, for example `await keyboard.getDevicesInfo()`.

## Findings about the official Sparklink webdriver (v2-dev.xsyd.top)
- Vite, Vue 3, Pinia, vue-router, vue-i18n and TDesign; the HID SDK is embedded in the main file.
- It creates the SDK with `new XDKeyboardV2({ configs: <VID/PID list>, usage: 1, usagePage: [65456] })`.
- Routes: /connect, /performance, /lighting, /customKey, /advancedKey, /macro, /settings, /handle, /threeD, /voice, /config.
- Part of the configuration comes encrypted (AES-CBC through WebCrypto), probably profiles and layouts downloaded from the server.
