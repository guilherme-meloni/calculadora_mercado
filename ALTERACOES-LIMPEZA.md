# Limpeza — 28/12/2026

Apagar do versionamento (feito localmente, ver abaixo): `node_modules/`, `dist/`, `mercado-api/data/mercado.db*`. O `.gitignore` já cobria quase tudo; faltavam os bancos da API.

## Pendente (rodar no clone local, nesta branch)

A API do GitHub apaga um arquivo por vez, então pastas grandes saem com um comando local:

```bash
git checkout frajo-limpeza
git rm -r --cached node_modules dist mercado-api/data
git commit -m "Limpeza: tira arquivos gerados/banco do versionamento"
git push
```

Isso tira do Git sem apagar do disco.
