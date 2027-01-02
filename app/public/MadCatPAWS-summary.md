# MadCatPAWS: project summary

*Purrs After Wicked Sessions*. Updated Jan 1, 2027, app 0.9.61 and firmware v20 (MK60), in testing.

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
We do not distribute firmware files. In the app, under Settings, there is a skill for Claude: you send the official .bin of your MK60 and get the modified file back.
- **The official .bin:** the MadCat switch guide shows how to save it from the Sparklink hub.
- **MK60 with 2.0.9.0:** the skill builds **v20, in testing**. It has every function above, with the code rebuilt in C instead of patches, and fixes defects of the official firmware, such as the shortcut (Combine) that only typed the letter, the key change that was lost when you switched profiles right after it, and keys that got stuck or dropped when using Fn. It passed in the simulator and has been in use on one MK60 since Jan 1, 2027, with no defects so far. That is a short time, and not every function has been checked there one by one.
- **Other keyboards:** the modified firmware for the AE64 Pro, VGN Flash Extreme, WIN 60 and WIN 68 HE MAX and MonsGeek FUN60 was withdrawn on Dec 30, 2026. If you already flashed it, the app still shows its screens.

## Risks
- Flashing a modified firmware is at your own risk. Keep the official one so you can go back.
- We do not know how to recover a keyboard that no longer turns on.
- Independent project, not affiliated with Sparklink or MorkBlade.

## Credits
- Keyboard communication: the `@sparklinkplayjoy/sdk-keyboard-v2` SDK (MIT license).
- Sticky keys: idea from EPKL, by DreymaR. None of its code was used.
