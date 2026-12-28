# Regras do Repositório MadCatPAWS (Claude + Antigravity)

1. **Fonte única de contexto e histórico:** leia sempre o topo (`## Regras`) e as últimas ~80 linhas de `CLAUDE.md` antes de qualquer tarefa, e rode `git pull --rebase` antes de editar arquivos.
2. **Identidade obrigatória do Antigravity neste repositório:**
   - Git local já configurado com `user.name = "Antigravity"`, `user.email = "antigravity@google.com"` e `core.autocrlf = input` (manter quebras de linha `LF`).
   - Mensagens de commit devem incluir `[AGY]` (ex.: `0.9.39 [AGY]: WIN 60 e WIN 68 HE MAX v12, ...`).
   - Entradas novas no fim do `CLAUDE.md` devem incluir `[Antigravity]` junto à data/hora, SHA-256 dos `.bin`, espaço livre e resultados do simulador (`FALHAS 0`).
3. **Trava de publicação (`main` → GitHub Pages):**
   - **Nunca** execute `git push origin main` sem pedir e receber o "ok" explícito do Victor na conversa.
   - **Nunca** adicione arquivos `.bin`, `.fwr`, `.exe` ou capturas com número de série ao repositório.
   - Sempre que alterar arquivos em `skill/madcatpaws-firmware/`, atualize também o pacote `app/public/madcatpaws-firmware.skill` e os hashes conhecidos em `app/src/v1gravador.js` (quando houver nova versão de firmware v1).
4. **Pasta parceira de engenharia reversa e binários locais (fora do Git):**
   - `C:\Users\Victor Nery\Desktop\Antigravity Keyboard Firmwares` (contém os `.bin` oficiais/modificados, `.fwr` de referência da Wooting e `PROXIMO_PASSO_V12.md`).
