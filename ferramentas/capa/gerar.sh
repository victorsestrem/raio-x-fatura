#!/bin/sh
# Gera a capa da prévia de link (img/capa.png, 1200x630) e o ícone (img/icone-180.png, 180x180)
# a partir dos HTML desta pasta, com o Chrome instalado em modo invisível. Rodar da raiz do repositório.
set -e
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
AQUI="$(cd "$(dirname "$0")" && pwd)"
RAIZ="$(cd "$AQUI/../.." && pwd)"
PERFIL="$(mktemp -d)"
foto() { "$CHROME" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 \
  --user-data-dir="$PERFIL" --window-size="$2" --screenshot="$3" "file://$AQUI/$1" >/dev/null 2>&1; }
foto capa.html 1200,630 "$RAIZ/img/capa.png"
foto icone.html 180,180 "$RAIZ/img/icone-180.png"
rm -r "$PERFIL"
sips -g pixelWidth -g pixelHeight "$RAIZ/img/capa.png" "$RAIZ/img/icone-180.png"
