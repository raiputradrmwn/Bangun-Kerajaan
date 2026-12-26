#!/usr/bin/env bash
# Peluang bertahan tiap malam: banyak permainan tiruan, 6 sekaligus (atau PAR=2), dengan jeda di antaranya supaya laptopnya tidak kepanasan.
# Permainan yang hasilnya sudah ada di folder dilewati, jadi bisa dilanjutkan kalau berhenti di tengah.
# Petanya Peta benua, atau yang ditulis di PETA. Pakai: peluang.sh <html> <folder hasil> <malam terakhir> <detik per permainan> <banyak bot> "<gaya:benih> ..."
export PETA=${PETA:-benua}
html=$1; dir=$2; malam=$3; batas=$4; bot=$5; n=0; mkdir -p "$dir"; cd "$(dirname "$0")"
for x in $6; do
  f="$dir/${x/:/-}.txt"
  grep -q 'error:' "$f" 2>/dev/null && continue
  [ $n -ge ${PAR:-6} ] && { wait -n; sleep 6; }
  (timeout $((batas + 60)) nice -n 10 node malam.mjs "$html" "${x#*:}" "$malam" "${x%:*}" "$batas" "$bot" > "$f" 2>&1) &
  n=$((n + 1))
done; wait
