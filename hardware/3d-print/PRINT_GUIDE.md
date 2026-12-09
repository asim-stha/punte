# Punte 3D Print Parts

Everything to print, buy and put together for the Punte robot body. All sizes are in mm.

## What is in this folder

- `stl/` the 11 parts, already laid the right way for printing
- `punte_print.scad` the model. Every size is a variable at the top, so a part can be changed and exported again
- `images/` pictures of every part, the full robot, the inside, the neck joint and the face
- `tools/` export.sh (makes the STL files, needs OpenSCAD), export_place.sh, check_fit.py (checks closed meshes, bed size, overhangs, collisions). Run them from this folder, for example `bash tools/export.sh`

## Overall size

- Body: 120 wide, 90 deep, 130 tall (lid included)
- Head: 90 wide, 70 deep, 64 tall
- Total height: about 244 to the top of the head, about 280 with the antennas

## Print list

13 prints from 11 files. No part needs supports.

- `body_tub.stl` (1x): 120 x 90 x 127. Prints standing up, open top. The biggest print.
- `back_panel.stl` (1x): 117 x 125.5 x 2.4. Prints flat, outside face down. It is also the back door.
- `lid.stl` (1x): 120 x 90 x 3. Prints flat.
- `shelf.stl` (1x): 114.6 x 82.4, with 4 posts for the perfboard. Prints flat, posts up.
- `turntable.stl` (1x): disc 60 across with the servo wall. Prints disc down.
- `head_bracket.stl` (1x): L shape 11.6 x 30 x 20. Prints with the L lying on the bed.
- `head_shell.stl` (1x): 90 x 64 x 70. Prints face down, so the face comes out smooth.
- `head_cover.stl` (1x): 90 x 64 x 2.4, with the IR sensor clip. Prints flat, outside face down.
- `oled_clamp.stl` (1x): 43 x 8. Prints flat.
- `ear.stl` (2x): disc 30 across. Prints flat.
- `antenna.stl` (2x): 40 tall. Prints standing. Use a 5 mm brim, because it is thin.

## Printer settings (PLA)

- Nozzle 0.4, layer height 0.2
- 3 walls (perimeters), 4 top and 4 bottom layers
- Infill 15 to 20 percent, gyroid or grid
- Supports: off
- Brim: only for the antennas (and the body tub if your bed does not hold well)
- Fits any printer with a bed of 180 x 180 x 180 or bigger (the tallest part is 127)
- Filament: about 300 to 400 g in total, less than half of a 1 kg roll

## Hardware to buy

- 4x M3 x 8 countersunk self-tapping screws: lid to body
- 4x M3 x 8 countersunk self-tapping screws: head cover to head
- 2x M3 x 8 self-tapping screws: head bracket to the head floor
- 2x M3 x 8 screws and 2 nuts: stepper motor under the lid
- 4x M3 x 6 self-tapping screws (or M2.5): perfboard to the shelf posts
- 2x M2 x 6 self-tapping screws: OLED clamp
- The small screws that come with the SG90 servo: 2 for its ears, 1 for the horn center, 2 for the horn arm
- Velcro strap, 20 mm wide or less: holds the battery holder through the two slots in the floor
- Double-sided foam tape: converter, DHT11, head hub board
- Hot glue: ears, antennas, PIR, and anything that rattles

## Check these sizes before you print

Most sizes come from the common modules. Measure yours with a ruler, and if one is different, change the variable in `punte_print.scad` and export again.

- OLED board 27.3 x 27.8, glass 26.7 x 19.3: `oled_pcb`, `oled_glass`. The glass must fit the face window.
- OLED glass thickness and tape, 1.8 together: `oled_stack`. Decides how far the glass sticks out of the face (`oled_proud`, now 0.4).
- Camera lens: round part 8, square base 8.5: `lens_d`, `lens_sq`
- On/off switch cutout 13.2 x 8.6 (KCD11 mini rocker): `sw_hole`
- DHT11 blue sensor body 12 x 15.5: `dht`
- ULN2003 board 35 x 32: `uln`
- Speaker 66 x 17 x 30 (you measured this one): `spk`
- Perfboard 90 x 70 (9 x 7 cm board) with corner holes 3.5 from the edges: `perf`
- SG90 single arm horn: the pocket in the head bracket is 7.6 at the hub and 15 long. If your horn is bigger, scale `horn2d()`.

## Put it together

The soldered perfboard and the plugs J1 to J7 are the same as in the cardboard version, so the tested electronics drop straight in.

1. Test the fits first: slide the back panel down its grooves, drop the shelf onto its ledges, and hold the lid on. Everything should go in by hand without forcing.
2. Base: push the speaker into its cradle behind the round holes. Set the battery holder in its corner guides and strap it with velcro through the two floor slots. Stick the converter in its frame with foam tape.
3. Drop the shelf onto the ledges. Put the power wires up through the round hole at the front right and the speaker wires up through the hole at the front left.
4. PIR: push the white dome through the big front hole from inside. The board rests on the shelf. Add a little hot glue on its edges.
5. ESP32-CAM (without the MB board): slide the board down into the two grooves behind the small front hole. Then press the camera forward into the square pocket in the wall, so the lens looks out of the hole.
6. ULN2003: slide it down into the two rails on the left wall until it stops.
7. Screw the perfboard onto the 4 shelf posts. Plug in J1 to J7.
8. Back panel: stick the DHT11 inside its little frame over the vents, fit the switch in its hole, then slide the panel down the grooves.
9. Stepper: screw it under the lid with 2 M3 screws and nuts, shaft up through the center hole. Plug it into the ULN2003. Put the head wires (J2 ribbon and J3 servo cable) up through the hole at the back of the lid.
10. Screw the lid on with 4 screws.
11. Push the turntable onto the stepper shaft (the hole has two flat sides, like the shaft).
12. Servo: put it through the window in the turntable wall from the side without the support triangles, so its body goes toward the triangles and its ears lie flat on the wall. Its shaft points away from the triangles. Fix the ears with the 2 servo screws.
13. Center the servo before the horn goes on: power the robot and send the head to level (h:0), so the horn goes on at the middle of its travel.
14. Head inside: put the OLED in from inside, glass into the face window, and hold it with the clamp and 2 M2 screws. Slide the mic board into its rails from the back until it stops (its sound hole lines up with the right ear). Stick the hub board on the floor. Glue the ears (the plug goes into the side hole) and the antennas.
15. Head bracket: press the servo horn into the pocket in the bracket and fix it with the 2 small horn screws. Screw the bracket under the head floor with 2 M3 screws from inside.
16. Fit the head: push the horn onto the servo shaft with the head level, then put the horn center screw in through the hole in the bracket.
17. IR sensor: clip its board into the clip on the head cover, LEDs up. Screw the cover on: the LEDs slide into the slot in the head top as the cover goes on.
18. Wire loop: the wires from the lid hole go up behind the neck and into the hole in the head floor. Leave a loose loop of about 12 cm and turn the head by hand from -120 to +120 degrees. It must never pull tight.

## What was checked

These were checked with `check_fit.py` on the exported files:

- Every part is one closed solid that a slicer can read
- Every part fits a 180 x 180 x 180 bed
- No part needs supports: only short bridges (vent tops, holes, the servo window) face down
- All the boards and motors fit inside without touching the walls or each other
- The head turns from -120 to +120 degrees and tilts from -25 to +25 degrees without hitting anything

The firmware should keep the head turn between -120 and +120 degrees, so the wire loop is never pulled.
