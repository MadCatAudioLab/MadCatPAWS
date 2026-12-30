# MadCatPAWS: project summary

*Purrs After Wicked Sessions*. Updated Dec 30, 2026, app 0.9.49 and firmware v18 (MK60), with v19 in testing.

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
| Characters | º, ª, §, em dash and others on any key, using macros (Windows, Num Lock on) |
| Macros and profiles | Macro recording, profile export and import (one at a time or all in a .zip), with decorative lights (accepts official files) |
| Firmware | Flashing from the app, checking the file, the model and every block |

The app accepts the 586 models of the official hub (list from Dec 23, 2026), plus 2 from v2. **Of these, only the MK60, the AE64 Pro and the VGN Flash Extreme have been used for real.** Keyboards from the older Sparklink family (230 models listed by hub.sparklinkplayjoy.com) are recognized too, but not yet tested on a real one.

Keyboards from qmk.top (GearHub, made by RongYuan: Akko, Epomaker, MonsGeek, Attack Shark and others) are supported with the same groups as the site: key settings (combos, macros, DKS, MT, TGL, Snap), rapid trigger, lighting, local profile, calibration and other settings. **Under test: not proven on a real keyboard yet.** Firmware updates, screen images and wireless-only models are not covered.

AULA magnetic keyboards (HERO, MINI, F75 HE, WIN and the Sparklink ones): keys, actuation, rapid trigger, lighting and, on most, SOCD, MT, TGL, DKS, macros and calibration. **Under test: not proven on a real keyboard yet.** The README has the list.

MADLIONS keyboards (hub.fgg.com.cn, 96 models): keys, actuation, rapid trigger, calibration, lighting, side light, SOCD, RS, OKS, MT, TGL, DKS, macros, export and import. **Under test: not proven on a real keyboard yet.**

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

These screens show up with the **MadCat switch** (the one with the paw, at the top of the app), which is off by default. **A patched MK60 has no switch:** the app recognizes the keyboard, enables everything and shows the MadCat tag instead. With the official firmware the switch does not turn on and shows how to get the patch. Turning it off only hides the screens: what is saved in the keyboard keeps working.

No function is active on the keyboard by default. What already existed keeps working: if two functions conflict, the app tells you and you choose one.

## How to get the modified firmware
We do not distribute firmware files. In the app, under Settings, there is a skill for Claude: you send the official .bin of your keyboard and get the modified file back.
- **The official .bin:** the MadCat switch guide shows how to save it from the Sparklink hub.
- **MK60 with 2.0.9.0:** the skill builds the file with every function plus the Combine fix. Approved on the MK60. It then tells you the free space and, if you want, adds the factory reset fix, the SOCD and RS fix, the Fn modes and the lighting functions (firmware v18, also approved on the MK60).
- **MK60, next version (v19):** has the functions of v18, with the code rebuilt in C instead of patches, and fixes defects of the official firmware, such as a key change being lost when you switch profiles right after it. **In testing:** it has been in use on one MK60 since Dec 30, 2026 (it starts, types and switches profiles), and the other functions are still being checked. The skill still builds v18; the app already recognizes the v19 file.
- **AE64 Pro with V0.0.5.0:** the skill builds the file with every function. It passed in the simulator and has not been flashed on a real keyboard yet.
- **VGN Flash Extreme with 2.0.0.2 or 1.1.3.2:** the skill builds the file with every function. It passed in the simulator and has not been flashed on a real keyboard yet.
- **AULA WIN 60 HE MAX and WIN 68 HE MAX with 1.1.1:** the skill builds the file with every function plus the Fn modes. On it, Windows or Mac becomes a button in the app, and the profile key switches instantly. SOCD responds without the factory delay, with an option for both keys to count when fully pressed, and RS no longer releases both keys when they are at the same depth. Key reading is faster and more precise, with protection against ghost presses, any switch in the list can be chosen (one at a time), the app shows the LED colors live, and Rapid Trigger can be continuous or normal (from the factory, only continuous exists). The previous version (v8) was flashed on a real WIN 68 HE MAX on Dec 27, 2026, and its lights stuttered. The simulator then showed why: after each key's first press, reading that key got heavier for good, leaving little time for the lights. Since v10 that is fixed, and idle keys are read by a shorter path, with less than half the work of v9. v11 also recognizes a real press sooner when the actuation point is shallow. v12 got stuck while being flashed on a real keyboard, which came back with the official firmware, and was withdrawn; the cause is not proven. v13 keeps idle keys on the short path all the time (in v11 this was lost after about 10 seconds) and has the same transfer size as v8, the last one that flashed. The current one (v14) also notices sooner when a key turns back in Rapid Trigger. It has only passed in the simulator; on the WIN 60 HE MAX none has been flashed yet. The app can now flash firmware on these two models (Settings, with the MadCat switch on): its commands match, one by one, those the official hub used to flash a real WIN 68 HE MAX, and flashing by the app itself is still to be confirmed.
- **Shortcuts (Combine) that only type the letter:** a defect of the official firmware in some newer versions, such as 2.0.9.0 on the MK60. The skill looks for it and fixes it. Approved on the MK60; not proven on other models yet.
- **MonsGeek FUN60 Pro (2304, wired only, firmware 3.09) and FUN60 Ultra (2307, firmware 3.06):** the skill builds the file from the qmk.top `.pacote`, with Fn1, Fn2 and Fn3 belonging to each profile and placed on any key (momentary, one-shot and toggle), SOCD and RS with every rule, advanced tap/hold, sticky keys, own lighting per profile, a Caps Lock color per profile, mouse keys with DPI, △ that falls through one layer at a time, Windows/Mac from the app (Pro only), QWERTY and Colemak-DH presets and an alert when you switch profiles (on the Ultra, connections too). The app shows the keyboard's live lighting on the drawing. It passed in the simulator and has never been written to a real keyboard. On the FUN60 Pro, the app writes the firmware in More > Firmware, also proven only in a simulator; on the Ultra, it cannot yet. Other FUN60 models have different firmware and will not work.
- **Other models and versions:** the skill has the step-by-step for Claude to port the patch to the .bin you send. It is long work, it only delivers a file that passes in the simulator, and it has not been proven on any other keyboard yet.

## Risks
- Flashing a modified firmware is at your own risk. Keep the official one so you can go back.
- We do not know how to recover a keyboard that no longer turns on.
- Independent project, not affiliated with Sparklink or MorkBlade.

## Credits
- Keyboard communication: the `@sparklinkplayjoy/sdk-keyboard-v2` SDK (MIT license).
- Sticky keys: idea from EPKL, by DreymaR. None of its code was used.
