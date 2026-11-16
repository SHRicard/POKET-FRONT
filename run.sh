#!/usr/bin/env bash
# Menú para levantar la app.
#
# Uso:
#   bash run.sh        -> muestra el menú
#   bash run.sh 1      -> elige directamente la opción 1 (sin menú)

set -euo pipefail

cd "$(dirname "$0")"

# --- Entorno -----------------------------------------------------------------
# React Native necesita un JDK completo (con javac). En este equipo solo el 17 lo tiene.
export JAVA_HOME="/usr/lib/jvm/java-17-openjdk-amd64"
export ANDROID_HOME="${ANDROID_HOME:-$HOME/Android/Sdk}"
export PATH="$JAVA_HOME/bin:$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$PATH"

PORT=8081

info()  { printf '\033[1;34m▶ %s\033[0m\n' "$*"; }
error() { printf '\033[1;31m✖ %s\033[0m\n' "$*" >&2; }

check_deps() {
  if [[ ! -d node_modules ]]; then
    info "Instalando dependencias..."
    npm install
  fi
}

check_android() {
  if [[ ! -x "$JAVA_HOME/bin/javac" ]]; then
    error "No se encontró javac en $JAVA_HOME. Instala el JDK 17: sudo apt install openjdk-17-jdk"
    exit 1
  fi
  if [[ ! -d "$ANDROID_HOME" ]]; then
    error "No se encontró el Android SDK en $ANDROID_HOME"
    exit 1
  fi
  if ! adb get-state >/dev/null 2>&1; then
    error "No hay ningún teléfono/emulador conectado. Conéctalo por USB con la depuración USB activada."
    exit 1
  fi
  info "Dispositivo: $(adb devices | awk 'NR>1 && $2=="device"{print $1}' | head -1)"
}

run_android() {
  check_android
  info "Compilando e instalando en Android..."
  npx expo run:android --port "$PORT"
}

clean_android() {
  info "Limpiando caché de Android..."
  if [[ -d android ]]; then
    (cd android && ./gradlew --stop >/dev/null 2>&1; ./gradlew clean) || true
  fi
  rm -rf node_modules/.cache
}

show_menu() {
  echo
  echo "  ==============================="
  echo "     useTeam Pocket  -  run"
  echo "  ==============================="
  echo "   1) Android"
  echo "   2) Android (limpiando caché)"
  echo "   0) Salir"
  echo
  read -rp "  Selecciona una opción: " OPCION
}

OPCION="${1:-}"
[[ -z "$OPCION" ]] && show_menu

check_deps

case "$OPCION" in
  1) run_android ;;
  2) clean_android; run_android ;;
  0) echo "Adiós"; exit 0 ;;
  *) error "Opción no válida: $OPCION"; exit 1 ;;
esac
