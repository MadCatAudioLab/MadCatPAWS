# MadCatPAWS

🌐 **English** | [Português](README.pt-BR.md)

*Purrs After Wicked Sessions*

An open, browser-based configurator for Sparklink (星闪悦动) magnetic keyboards, qmk.top, MADLIONS, AULA and VGN keyboards, plus a modified firmware, for the Sparklink ones, with functions the keyboard can do but the official software does not offer. The reference keyboard is the **MorkBlade MK60**.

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
| Characters | º, ª, §, em dash and others on any key, using macros (Windows, Num Lock on) |
| Macros and profiles | Macro recording, profile export and import, one at a time or all at once in a .zip (accepts official files) |
| Firmware | Flashing from the app, checking the file, the model and every block |

This table is about the Sparklink keyboards. The app accepts the 586 models of the official hub (list from Dec 23, 2026), plus 2 from v2; **of these, only the MK60, the AE64 Pro and the VGN Flash Extreme have been used for real.** Keyboards from the older Sparklink family (230 models listed by hub.sparklinkplayjoy.com) are recognized too, but not yet tested on a real one.

Keyboards from qmk.top (GearHub, made by RongYuan: Akko, Epomaker, MonsGeek, Attack Shark and others) have the same areas as the site: keys (combos, macros, DKS, MT, TGL, Snap), rapid trigger, lighting, profiles, calibration and other settings. On the Fn layer, the app also lets you change the functions the site keeps fixed. **Under test: apart from the G84 HE, not proven on a real keyboard yet.** Firmware updates, screen images and wireless-only models are not covered.

MADLIONS keyboards (hub.fgg.com.cn: MAD60, MAD63, MAD68, FIRE68, NANO68, MAG68, Z60, Z68, MAD Smart and FGG MIX68; 96 models) have keys on the 4 layers, actuation, rapid trigger, dead zone, Travel Test, calibration, lighting, per-key color, side light, SOCD, RS, OKS, MT, TGL, DKS, macros, export and import. The app also writes official firmware on most models; the MIX68 and the 32 models that use the NANO68 protocol are not covered. **Under test: not proven with this app on a real keyboard yet, firmware updates above all.**

AULA magnetic keyboards speak six different protocols, and the app picks the right one by itself. They have keys, actuation, rapid trigger, dead zone, Travel Test, lighting, export and import; most also have SOCD, MT, TGL, DKS, macros, per-key color and calibration. **Under test: not proven with this app on a real AULA yet.** The full list is below. Mechanical models, mice, headsets, wireless receivers and AULA firmware updates are not covered.

VGN magnetic keyboards (hub.vgnlab.com) speak four protocols the app already knew: Sparklink v1 and v2, the qmk.top one and the NANO68 one. The FLASH68 also has the keyboard's four profiles, side light, per-key dead zone and switch model, and 16 macros per profile. **Under test: apart from the Flash Extreme, not proven with this app on a real VGN yet.** Mechanical models (V98 Pro, V87, V108, S99, S87, N75, N87, VXE75 and FLASH68+), mice, headsets, wireless receivers and FLASH68 firmware updates are not covered.

## Tested keyboards
| Keyboard | VID:PID | Protocol | Firmware | Status |
|---|---|---|---|---|
| MorkBlade MK60 | 0x1CA6:0x1504 | 1.2.1.0 | 2.0.5.0 and 2.0.9.0 | Tested ✔ with the official and the modified firmware |
| AE64 Pro | 0x1CA6:0x300A | Sparklink v2 | official | Connects and works ✔ (Dec 23, 2026). The modified firmware has not been flashed on it yet |
| Epomaker G84 HE (qmk.top, model 2959) | 0x3151:0x5030 | gen2 | 405 | Tested ✔ (Dec 24, 2026): keys, the Fn key moved to another place, the Fn layer, profiles and lighting. Not proven yet: actuation, advanced keys, macros, calibration, export and import |
| VGN Flash Extreme | 0x1CA6:0x0103 | Sparklink v2 | 1.1.3.2 (official) | Connects and works ✔ (Dec 26, 2026): layout, actuation read the same as in VGN HUB, and light effects. Not proven yet: macros and advanced keys, which the tester does not use, plus key remapping, calibration, export and import. The modified firmware has not been flashed on it yet |

## Send a report
The **Send report** button is on the connect screen and above the version, on every keyboard. Use it for errors, test results, suggestions and keyboards the app did not recognize. No account is needed. You see everything before sending, nothing is sent by itself, and the serial number is removed. The report goes to the project's Google account.

## Supported in theory, not tested
These models are in the app, and the protocol was checked only on simulated keyboards. The app shows a **not tested** tag for them. If you own one, tell us how it went with **Send report**, in the app.

| Brand or family | Models | Protocol | Status |
|---|---|---|---|
| Sparklink v2 | The other 585 models of hub.sparklinkplayjoy.com and v2-dev | Sparklink v2 | Not tested |
| Sparklink v1 | 230 models of the older family | Sparklink v1 | Not tested |
| qmk.top (RongYuan) | Akko, Epomaker, MonsGeek, Attack Shark and others | yc500, gen2 | Not tested, except the G84 HE |
| MADLIONS / FGG | MAD60, MAD63, MAD68, MAG68, Z60, Z68, MAD Smart, FGG MIX68 (64 models) | FGG | Not tested |
| MADLIONS | FIRE68, MAD68 R, MAD68 Pro R, NANO68 (32 models) | NANO68 | Not tested |
| AULA HERO | HERO 68 HE (also the wireless one, on the cable), 68 HE NEO, 68 HE JIS, 68 MINI, 68 MINI Air, 68 Air, 68 XS, 75 HE, 75 AIR, 84 HE, 84 HE JIS, 87 HE, 99, 99 HE, 108; WIN68HE Ultra | HERO | Not tested |
| AULA MINI and F75 | MINI 60 HE, MINI60HE MAX, MINI 60 HE PRO, MINI 68 HE, MINI 68 HE PRO, MINI68 HE MAX, F75 HE | MINI | Not tested |
| AULA WIN (Standard) | WIN 60 HE, WIN 68 HE: also media, mouse, shortcut and light keys | WIN | Not tested |
| AULA WIN SE | WIN 60 SE with firmware 0.1.0.1: keys, actuation, rapid trigger, lighting and profiles. Media, mouse and key combinations are experimental. Other versions are read only | WIN SE | Not tested |
| AULA on Sparklink v2 | AG60, AG60 PRO, AG60 MAX, AG63, AG63 PRO, AG75, AG75 PRO, AG75 Ultra/MAX, AULA 60, AULA 66, GALAXY 600, F68RX, WIN 60 EVO, WIN 68 EVO, BOX 63, BOX 63 MAX | Sparklink v2 | Not tested |
| AULA on Sparklink v1 | HERO 68 HE PRO, HERO 68 HE ULTRA, WIN 60 HE PRO/MAX, WIN 68 HE PRO/MAX | Sparklink v1 | Not tested |
| VGN FLASH68 | FLASH68 (0x391D:0x2007 and 0x2011) | NANO68, with 4 profiles | Not tested |
| VGN on qmk.top | Neon68 Extreme, Neon68 Turbo, Neon75, Neon75 HE, Neon75 Extreme (Tri-mode), Neon75 Air, Neon75 Turbo | gen2 | Not tested |
| VGN on Sparklink | Flash75 (v1); wired Neon75 and Neon75 Extreme, Neon68 Extreme+ (v2) | Sparklink v1 and v2 | Not tested |

The AULA WIN60 V2 and WIN60 V2 SE are recognized but not supported yet: the app only reads their number, which helps us if you send a report with the Log.

Features that need protocol 1.3.1.0 or newer, such as two-color lighting, do not apply to the MK60.

## What the modified firmware adds
| Function | Status |
|---|---|
| Caps Lock and Fn layer colors | Approved on the MK60 |
| Profile indicator: keys of your choice, up to 4 colors, blinking or effects, along with the lighting or before it | In use on the MK60 |
| Capture and Save: the EchoRGB pattern stored in the keyboard, as lighting or as the profile indicator (MK60 only) | In use on the MK60 |
| SOCD and RS fixed: the right key always counts, RS releases at the normal point, and SOCD can let both keys count when fully pressed (MK60 only) | Approved on the MK60 |
| Light on/off shortcut: choose what the OnOff key lights up before turning off (both, upper only, lower only), for the whole keyboard (MK60 only) | In use on the MK60 |
| Mouse keys with constant speed and adjustable DPI | Approved on the MK60 |
| Sticky keys: tap Shift, release it, and the next letter is a capital | Approved on the MK60 |
| Advanced tap/hold: tap, hold and double tap with any key, character, shortcut, Fn layer, profile or macro | Approved on the MK60 |
| Fn modes: momentary, one-shot or toggle on/off (only where they fit in the firmware) | Approved on the MK60 |
| Colemak-DH and QWERTY presets, on every family. With the patch: letters, Fn1 to Fn3 and tap/hold on Caps and Enter. With factory firmware: letters only, keeping Esc and the original Fn layers | Tested on the simulated keyboard |

None of this is on by default. What already existed keeps working: if two functions conflict, the app tells you and you choose one.

## How to get the modified firmware
We do not distribute firmware files. In the app, under Settings, there is a skill for Claude: you send the official .bin of your keyboard and get the modified file back.
- **MK60 with 2.0.9.0:** the skill builds the file with every function plus the Combine fix. Approved on the MK60. It then tells you the free space and, if you want, adds the factory reset fix, the SOCD and RS fix, the Fn modes and the lighting functions (firmware v18, also approved on the MK60).
- **MK60, next version (v19):** has the functions of v18, with the code rebuilt in C instead of patches, and fixes defects of the official firmware, such as a key change being lost when you switch profiles right after it. **In testing:** it has been in use on one MK60 since Dec 30, 2026 (it starts, types and switches profiles), and the other functions are still being checked. The skill still builds v18; the app already recognizes the v19 file.
- **AE64 Pro with V0.0.5.0:** the skill builds the file with every function. It passed in the simulator and has not been flashed on a real keyboard yet.
- **VGN Flash Extreme with 2.0.0.2 or 1.1.3.2:** the skill builds the file with every function. It passed in the simulator and has not been flashed on a real keyboard yet.
- **AULA WIN 60 HE MAX and WIN 68 HE MAX with 1.1.1:** the skill builds the file with every function plus the Fn modes. On it, Windows or Mac becomes a button in the app, and the profile key switches instantly. SOCD responds without the factory delay, with an option for both keys to count when fully pressed, and RS no longer releases both keys when they are at the same depth. Key reading is faster and more precise, with protection against ghost presses, any switch in the list can be chosen (one at a time), the app shows the LED colors live, and Rapid Trigger can be continuous or normal (from the factory, only continuous exists). The previous version (v8) was flashed on a real WIN 68 HE MAX on Dec 27, 2026, and its lights stuttered. The simulator then showed why: after each key's first press, reading that key got heavier for good, leaving little time for the lights. Since v10 that is fixed, and idle keys are read by a shorter path, with less than half the work of v9. v11 also recognizes a real press sooner when the actuation point is shallow. v12 got stuck while being flashed on a real keyboard, which came back with the official firmware, and was withdrawn; the cause is not proven. v13 keeps idle keys on the short path all the time (in v11 this was lost after about 10 seconds) and has the same transfer size as v8, the last one that flashed. The current one (v14) also notices sooner when a key turns back in Rapid Trigger. It has only passed in the simulator; on the WIN 60 HE MAX none has been flashed yet. The app can now flash firmware on these two models (Settings, with the MadCat switch on): its commands match, one by one, those the official hub used to flash a real WIN 68 HE MAX, and flashing by the app itself is still to be confirmed.
- **MonsGeek FUN60 Pro (2304, wired only, firmware 3.09) and FUN60 Ultra (2307, firmware 3.06):** the skill builds the file from the qmk.top `.pacote`, with Fn1, Fn2 and Fn3 belonging to each profile and placed on any key (momentary, one-shot and toggle), SOCD and RS with every rule, advanced tap/hold, sticky keys, own lighting per profile, a Caps Lock color per profile, mouse keys with DPI, △ that falls through one layer at a time, Windows/Mac from the app (Pro only), QWERTY and Colemak-DH presets and an alert when you switch profiles (on the Ultra, connections too). The app shows the keyboard's live lighting on the drawing. It passed in the simulator and has never been written to a real keyboard. On the FUN60 Pro, the app writes the firmware in More > Firmware, also proven only in a simulator; on the Ultra, it cannot yet. Other FUN60 models have different firmware and will not work.
- **Other models and versions:** the skill has the step-by-step for Claude to port the patch to the .bin you send. It is long work, it only delivers a file that passes in the simulator, and it has not been proven on any other keyboard yet.

## Risks
- Flashing a modified firmware is at your own risk. Keep the official one so you can go back.
- We do not know how to recover a keyboard that no longer turns on.
- Independent project, not affiliated with Sparklink, MorkBlade, MADLIONS (FGG), AULA or the qmk.top manufacturers.

## Acknowledgments
- A huge, huge thank you to my brother **Pedro Vasconcelos**. Without him I could not have tested the **Epomaker G84 HE (tested ✔)** or tuned the interface for the qmk.top family of keyboards. And thank you for walking the road of life with me.
- **DanDan Tech**, for help testing the keyboards and for always being so willing to support the community. Channel on [YouTube](https://www.youtube.com/@dandantech) and group on [Telegram](https://t.me/dandantechdesconto).
- **Ryan Tech**, for help with testing and for the photos and information about the VGN Flash Extreme. Channel on [YouTube](https://www.youtube.com/@ryantechofc) and, on Telegram, [Ryan Tech News](https://t.me/RYANTECHNEWS) and [Ryan Tech Promos](https://t.me/RYANTECHPROMOS).
- **S7ØRMΞX**, from the MechKeys Discord server, for testing the MK60 and reporting errors in the app: the minimum values that did not show in the travel settings and the missing continuous Rapid Trigger.
- **[hanew](https://youtube.com/@haneww)**, from the MechKeys Discord server, for flashing the official firmware on a WIN 68 HE MAX through the official hub and capturing every step. That capture is what let us check the flashing in this app against a real keyboard.

## Credits
- Sparklink keyboards: communication through the `@sparklinkplayjoy/sdk-keyboard-v2` SDK (MIT license).
- qmk.top keyboards (RongYuan): protocol facts from the public notes of sharkfin, by dniminenn, and from the qmk.top site. None of their code was used.
- MADLIONS keyboards: protocol facts from the projects madlions-control, by NasirA1991, mad68-linux, by m3lonxd, OpenMAD, by acciaw, keyboard-protocol, by the OpenMouse Project, and LibreLions, by wmrasw, and from hub.fgg.com.cn. None of their code was used.
- AULA keyboards: protocol facts from hub.aulacn.com, observed with simulated keyboards, and from the projects hero68-config, by MeWeGo, aula-hero-configurator, by nadsuus, aula-hero68-webdriver, by b9rnardo, aula-hero68-he-config, by adroyyyyy, OpenAula, by shizunavn, keyboard-protocol, by OpenMouse Project, Aether-HE, by MrWhosNexus, aula-he-socd-switcher, by henwasd, AulaControl, by sgtflixy, reaula, by MizProject and Opentility, by foiledgd. None of their code was used.
- Sticky keys: idea from EPKL, by DreymaR. None of its code was used.

## Repository structure
- `app/`: the configurator (Vite, plain JS and the official SDK from npm). Add `?demo` to the address to see the interface with a simulated keyboard, `?demo&paws` for one with the modified firmware, `?demo&v1` for a WIN 60 HE MAX, `?demo&v1=paws` for the same one with the modified firmware, `?demo&v1=win68` for a WIN 68 HE MAX, `?demo&v1=paws68` for the same one with the modified firmware, `?demo&v3=gen2zero` for a qmk.top one, `?demo&v3=fun60` for a FUN60 Ultra, `?demo&v3=fun60pro` / `?demo&v3=fun60propaws` (FUN60 Pro), `?demo&v3=fun60paws` for the same one with the modified firmware, `?demo&fgg` for a MADLIONS one, `?demo&fgg=nano` for a NANO68 or `?demo&aula=hero`, `=mini60`, `=f75`, `=win60` and `=win60se` for the AULA ones.
  - `src/main.js`: page logic
  - `src/i18n.js` and `src/en.js`: language. Texts are written in Portuguese in the code; English lives in the dictionary
  - `src/devices.js`: accepted Sparklink VID/PID (the same as the official webdriver; usagePage 0xFFB0, usage 0x01)
  - `src/v3*.js` and `src/telav3.js`: qmk.top keyboards
  - `src/fgg*.js`, `src/arbiter.js` and `src/telafgg.js`: MADLIONS keyboards
  - `src/relato.js`: the Send report screen
  - `src/hero.js`, `src/hfd.js`, `src/rlw.js`, `src/photon.js` and `src/aulamodelos.js`: AULA keyboards, on the same screens as the MADLIONS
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
