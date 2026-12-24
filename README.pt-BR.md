# MadCatPAWS

🌐 [English](README.md) | **Português**

*Purrs After Wicked Sessions*

Webdriver para teclados Sparklink (星闪悦动), começando pelo MK60 (Morkblade).

**Abrir:** https://madcataudiolab.github.io/MadCatPAWS/
(Chrome ou Edge no computador; o WebHID não funciona no Firefox, no Safari nem no celular.)

**Resumo do que já funciona:** [MadCatPAWS-resumo.md](app/public/MadCatPAWS-resumo.md)

## Estrutura
- `app/` — o webdriver (Vite + JS puro + SDK oficial `@sparklinkplayjoy/sdk-keyboard-v2` via npm). Abra com `?demo` para ver a interface com um teclado simulado.
  - `src/main.js` — lógica da página
  - `src/i18n.js` e `src/en.js` — idioma: textos em português no código, inglês no dicionário
  - `src/devices.js` — VID/PID aceitos (os mesmos do webdriver oficial; usagePage 0xFFB0, usage 0x01)
- `skill/` — skill do Claude que prepara o firmware modificado; depois de mudar, rode `tools/empacotar-skill.sh`
- `referencia/vendor/` — pacotes npm oficiais (@sparklinkplayjoy/*, licença MIT) como publicados
- `referencia/vendor-pretty/` — os mesmos bundles formatados, para leitura
- `referencia/docs-upstream/` — docs do SDK (github.com/sparklinkplayjoy/keyboard-docs, em chinês)
- `tools/baixar-webdriver-console.js` — script que baixa o webdriver oficial completo (para estudo; o clone não fica neste repositório)

## Como editar
- Pelo GitHub: aperte `.` na página do repositório para abrir o editor, faça a alteração e dê commit em `main`.
  O GitHub Actions compila e publica sozinho (aba **Actions**, ~1–2 min).
- Localmente:
  ```bash
  cd app && npm install && npm run dev
  ```
  Abra http://localhost:5173 (WebHID exige localhost ou https).

No console do navegador (F12), o objeto `keyboard` dá acesso direto ao SDK para testes,
ex.: `await keyboard.getDevicesInfo()`.

## Achados do webdriver oficial (v2-dev.xsyd.top)
- Vite + Vue 3 + Pinia + vue-router + vue-i18n + TDesign; o SDK HID vem embutido no bundle principal.
- Instancia o SDK com `new XDKeyboardV2({ configs: <lista de VID/PID>, usage: 1, usagePage: [65456] })`.
- Rotas: /connect, /performance, /lighting, /customKey, /advancedKey, /macro, /settings, /handle, /threeD, /voice, /config.
- Parte da configuração vem criptografada (AES-CBC via WebCrypto), provavelmente perfis/layouts baixados do servidor.

## Teclados testados
| Teclado | VID:PID | Protocolo | Firmware (appVersion) | PCB | Polling | Status |
|---|---|---|---|---|---|---|
| MorkBlade mk60 | 0x1CA6:0x1504 | 1.2.1.0 | 2.0.5.0 | 1-0-0-0 | 8 kHz | conecta e lê infos ✔ (03/12/2026) |
| Epomaker G84 HE (qmk.top, modelo 2959) | 0x3151:0x5030 | gen2 | 405 | — | 8 kHz | testado ✔ (24/12/2026): teclas, tecla Fn mudada de lugar, camada Fn, perfis e iluminação |

Obs.: protocolo 1.2.x — recursos que exigem ≥ 1.3.1.0 (ex.: iluminação de duas cores) não se aplicam ao MK60.

No G84 HE ainda falta provar: acionamento, teclas avançadas, macros, calibração, exportar e importar.

## Agradecimentos
Um grande, grandíssimo obrigado ao meu irmão **Pedro Vasconcelos**. Sem ele eu não teria conseguido testar o **Epomaker G84 HE (testado ✔)** nem ajustar a interface para a família de teclados do qmk.top. E obrigado pela caminhada na estrada da vida.

## Créditos
- Teclados Sparklink: comunicação pelo SDK `@sparklinkplayjoy/sdk-keyboard-v2` (licença MIT).
- Teclados do qmk.top (RongYuan): informações do protocolo vindas das notas públicas do sharkfin, de dniminenn, e do site qmk.top. Nenhum código deles foi usado.
- Sticky keys: ideia do EPKL, de DreymaR. Nenhum código dele foi usado.
