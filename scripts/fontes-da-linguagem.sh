#!/usr/bin/env bash
# Baixa e abre as fontes da linguagem numa pasta: bash fontes-da-linguagem.sh <pasta>
set -euo pipefail
destino="$1"; mkdir -p "$destino" _baixado
if [ "${CANDIDATA:-false}" = true ]; then
  gh release download candidata --repo "$GITHUB_REPOSITORY" --pattern "alloy_language-$VERSAO.tar.gz" --dir _baixado
else
  python -m pip download -q --no-deps --no-binary :all: --dest _baixado "alloy-language${VERSAO:+==$VERSAO}"
fi
tar -xzf _baixado/alloy_language-*.tar.gz -C "$destino" --strip-components=1
echo "fontes: $(ls _baixado)"
