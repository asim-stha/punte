#!/bin/bash
cd "$(dirname "$0")/.."
mkdir -p place
# every printed part and every board/motor, in its place on the robot (pan 0, tilt 0)
ALL="shaft body_tub back_panel lid shelf turntable head_bracket head_shell head_cover oled_clamp ear antenna servo speaker battery converter switch perfboard esp32 amp capacitor uln2003 esp32_cam pir dht11 stepper oled mic ir_sensor hub horn"
for p in $ALL; do
  openscad -q -o place/$p.stl -D "part=\"$p\"" -D 'mode="place"' punte_print.scad 2>&1 | grep -v "^$" | sed "s/^/[$p] /" &
done
wait
