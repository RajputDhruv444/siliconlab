#!/usr/bin/env bash
# Assemble only the files needed by the isolated runtime.
set -euo pipefail
root=$1
mkdir -p "$root"
chmod 755 "$root"
umask 022
mkdir -p "$root/bin" "$root/work"
ivl=$(dirname "$(realpath "$(command -v iverilog)")")/../lib/$(uname -m)-linux-gnu/ivl
cp -r "$ivl" "$root/ivl"
for tool in iverilog vvp dash cat base64; do
  cp "$(command -v "$tool")" "$root/bin/"
done
ln -s dash "$root/bin/sh"
for file in "$root"/bin/* "$root"/ivl/{ivl,ivlpp,*.vpi,*.tgt}; do
  ldd "$file" | awk '/=> \// {print $3} /^[[:space:]]*\// {print $1}'
done | sort -u | while read -r lib; do cp -L --parents "$lib" "$root"; done
cp run.sh "$root/"
chmod -R a+rX "$root"
