#!/bin/bash
cd "$(dirname "$0")/.."
mkdir -p stl
# exports every part flat for printing (stl/) and in its place on the robot (place/)
P="body_tub back_panel lid shelf turntable head_bracket head_shell head_cover oled_clamp ear antenna"
for p in $P; do
  openscad -q -o stl/$p.stl -D "part=\"$p\"" punte_print.scad 2>&1 | grep -v "^$" | sed "s/^/[$p] /" &
done
wait
