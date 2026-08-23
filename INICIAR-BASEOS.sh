#!/usr/bin/env sh

set -u

BASEOS_DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
cd "$BASEOS_DIR" || exit 1

if [ "${1:-}" = "--check-only" ]; then
  CHECK_ONLY=1
else
  CHECK_ONLY=0
fi

missing=""
for tool in node npm git; do
  if command -v "$tool" >/dev/null 2>&1; then
    version=$($tool --version 2>/dev/null | head -n 1)
    printf 'OK      %-5s %s\n' "$tool" "$version"
  else
    printf 'FALTA   %s\n' "$tool"
    missing="$missing $tool"
  fi
done

if [ "$CHECK_ONLY" -eq 1 ]; then
  exit 0
fi

if [ -n "$missing" ]; then
  printf '\nO BaseOS ainda não vai iniciar. Instale o que falta e execute este arquivo novamente.\n'
  case " $missing " in
    *" node "*|*" npm "*) printf 'Node.js LTS + npm: https://nodejs.org/en/download\n' ;;
  esac
  case " $missing " in
    *" git "*) printf 'Git: https://git-scm.com/downloads\n' ;;
  esac
  printf '\nNada foi instalado ou alterado sem a sua autorização.\n'
  exit 1
fi

printf '\nAmbiente pronto. Iniciando a configuração do cliente...\n\n'
exec npm run init:cliente

