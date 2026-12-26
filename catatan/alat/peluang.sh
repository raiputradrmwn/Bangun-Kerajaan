#!/usr/bin/env bash
# Peluang bertahan tiap malam: banyak permainan tiruan, 6 sekaligus, dengan jeda di antaranya supaya laptopnya tidak kepanasan.
# Petanya Peta benua, atau yang ditulis di PETA. Pakai: peluang.sh <html> <folder hasil> <malam terakhir> <detik per permainan> <banyak bot> "<gaya:benih> ..."
export PETA=${PETA:-benua}
html=$1; dir=$2; malam=$3; batas=$4; bot=$5; n=0; mkdir -p "$dir"; cd "$(dirname "$0")"
for x in $6; do
  (timeout $((batas + 25)) node malam.mjs "$html" "${x#*:}" "$malam" "${x%:*}" "$batas" "$bot" > "$dir/${x/:/-}.txt" 2>&1) &
  n=$((n + 1)); [ $((n % 6)) = 0 ] && { wait; sleep 6; }
done; wait
