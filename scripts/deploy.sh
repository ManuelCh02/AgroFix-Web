#!/usr/bin/env bash
# Copia a htdocs de XAMPP los archivos que necesita el servidor para ejecutar la aplicación.
set -euo pipefail

project_dir="$(cd "$(dirname "$0")/.." && pwd)"
target_dir="${1:-/mnt/c/xampp/htdocs/agrofix}"

mkdir -p "$target_dir"
rsync -rt --delete --no-perms \
    "$project_dir/index.php" "$project_dir/frontend" "$project_dir/backend" \
    "$target_dir/"

echo "Aplicación publicada en $target_dir"
