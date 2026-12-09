// Punte desktop robot - 3D printed body
// units: mm   robot frame: x to the right, y toward the back, z up
// export one part:  openscad -o part.stl -D 'part="head_shell"' punte_print.scad

/* [What to show] */
part = "assembly";   // body_tub, back_panel, lid, shelf, turntable, head_bracket, head_shell, head_cover, oled_clamp, ear, antenna, assembly, components
mode = "print";      // print = laid out for the printer, place = in its place on the robot
pan  = 0;            // head turn in the assembly view (-120 .. 120)
tilt = 0;            // head tilt in the assembly view (-25 .. 25), + looks up

$fn = 64;

/* [Print fit] */
tol      = 0.3;    // gap for parts that slide together
wall     = 2.4;    // walls: 6 lines with a 0.4 nozzle
floor_t  = 2.4;
pilot_m3 = 2.6;    // hole for an M3 self-tapping screw
clear_m3 = 3.4;
pilot_m2 = 1.7;
clear_m2 = 2.4;

/* [Body] */
BW = 120; BD = 90; BH = 130;      // outside size with the lid on
lid_t = 3;
TUB_H = BH - lid_t;               // 127
CR  = 6;                          // front corner radius
CRB = 1;                          // back corner radius (the back panel slides in there)
panel_t  = 2.4;
groove_d = 1.2;
g1 = BD/2 - 1.6;                  // back end of the panel groove
g0 = g1 - (panel_t + 2*tol);      // front end of the panel groove
panel_y0 = g0 + tol;              // inside face of the back panel
shelf_z = 47.6;                   // underside of the shelf
shelf_t = 2.4;
col_r = 3.5;                      // corner columns for the lid screws
cols = [[ 54.2, -39.2], [-54.2, -39.2], [ 54.2, g0 - col_r - 0.3], [-54.2, g0 - col_r - 0.3]];   // they overlap the walls a little

/* [Parts that go inside] */
spk  = [66, 17, 30];      // speaker width, depth, height
bat  = [80, 42, 22];      // 2x18650 holder with its lid
bat_c = [-16, 0];
conv = [23, 54, 15];      // XL4015 board
conv_c = [38.5, 6];
perf = [90, 70, 1.6];     // 9 x 7 cm perfboard
perf_post_h = 4;
perf_c = [0, g0 - tol - 35];
uln = [35, 32];           // ULN2003 board width (y) and height (z)
uln_yc = -5; uln_z0 = 74;
cam = [27, 40.5];         // ESP32-CAM board
cam_y = -36.6;            // ESP32-CAM board front face
lens_d = 8.2; lens_sq = 8.8; lens_z = 112;
pir_hole = 23.4; pir_z = 62;    // PIR board sits on the shelf
dht = [12, 15.5];         // DHT11 sensor body (blue part)
dht_c = [28, 104.5];
sw_hole = [13.2, 8.6];    // KCD11 mini rocker switch cutout
sw_c = [40, 30];
// 28BYJ-48 stepper
st_r = 14; st_h = 19; st_tab = 35; st_off = 8;     // shaft sits 8 mm in front of the motor center
shaft_d = 5.2; shaft_flat = 3.2;
// SG90 servo
sv_len = 22.8; sv_w = 12.2; sv_h = 22.5; sv_tab_h = 15.9;
sv_tab_len = 32.3; sv_tab_pitch = 27.8; sv_shaft_end = 5.9; sv_shaft_top = 26.7;

/* [Neck] */
disc_d = 60; disc_t = 5; disc_gap = 0.8;
disc_z = BH + disc_gap;           // underside of the turntable
hub_d = 14; hub_h = 2;
sw_x = 1.65; sw_t = 3; sw_hw = 11;    // servo wall: x of its inner face, thickness, half width
sv_bottom = 143;                  // lower end of the servo case
PIV = sv_bottom + sv_len - sv_shaft_end;    // tilt axis height
tab_x = sw_x + sw_t;              // servo ears sit on this face
sw_top = sv_bottom + sv_len/2 + sv_tab_len/2 + 0.5;
br_x = tab_x + 11;                // inner face of the head bracket (horn face)
br_t = 4;

/* [Head] */
HW = 90; HD = 70; HH = 64; HR = 10;
head_bot = 180;
HZ = head_bot + HH/2;
face_z = HZ + 4;                  // center of the OLED
// 0.96" SSD1306 OLED module
oled_pcb   = [27.3, 27.8, 1.2];
oled_glass = [26.7, 19.3];
oled_stack = 1.8;                 // glass and tape in front of the board
oled_proud = 0.4;                 // glass sticks out of the face by this much
oled_pf = -HD/2 - oled_proud + oled_stack;    // front face of the OLED board
oled_pb = oled_pf + oled_pcb[2];               // back face of the OLED board
cb_x = 18.5;                      // OLED clamp screws
hb = [[38, 24.9], [-38, 24.9], [38, -24.9], [-38, -24.9]];   // head cover screws (x, z from the head center)
ir_y = 34.2;                      // IR board center line (it clips to the head cover)

// ---------- shapes ----------
module rbox(w, d, rf, rb, h) {    // box with rounded front and back corners
  hull() for (sx = [-1, 1]) {
    translate([sx*(w/2 - rf), -(d/2 - rf), 0]) cylinder(r = rf, h = h);
    translate([sx*(w/2 - rb),  (d/2 - rb), 0]) cylinder(r = rb, h = h);
  }
}
module rr2d(w, h, r) { hull() for (sx = [-1, 1], sy = [-1, 1]) translate([sx*(w/2 - r), sy*(h/2 - r)]) circle(r = r); }
module teardrop2d(d, top = 0) {       // round hole that prints without support; top > 0 cuts the point flat
  intersection() {
    hull() { circle(d = d); translate([0, d/2*1.414]) square(0.01, center = true); }
    if (top > 0) translate([-d, -d]) square([2*d, d + top]); else circle(d = 3*d);
  }
}
module hole_y(d, x, z, y0, y1) { translate([x, y1, z]) rotate([90, 0, 0]) cylinder(d = d, h = y1 - y0); }
module tear_y(d, x, z, y0, y1, top = 0) { translate([x, y1, z]) rotate([90, 0, 0]) linear_extrude(y1 - y0) teardrop2d(d, top); }
module hole_x(d, y, z, x0, x1) { translate([x0, y, z]) rotate([0, 90, 0]) cylinder(d = d, h = x1 - x0); }
module head_prism(y0, y1, w, h, r) { translate([0, y1, HZ]) rotate([90, 0, 0]) linear_extrude(y1 - y0) rr2d(w, h, r); }

// ---------- body ----------
module body_tub() {
  iw = BW - 2*wall;
  difference() {
    union() {
      difference() {
        rbox(BW, BD, CR, CRB, TUB_H);
        translate([0, 0, floor_t]) rbox(iw, BD - 2*wall, CR - wall, 0.5, TUB_H);
        translate([-iw/2, g0 - 1, floor_t]) cube([iw, BD, TUB_H]);      // open back
      }
      // corner columns for the lid screws
      for (c = cols) translate([c[0], c[1], 0]) cylinder(r = col_r, h = TUB_H);
      // shelf ledges with a 45 degree underside
      for (sx = [-1, 1]) mirror([sx < 0 ? 1 : 0, 0, 0])
        translate([0, -35, 0]) rotate([90, 0, 0]) mirror([0, 0, 1]) linear_extrude(68)
          polygon([[iw/2 + 0.5, shelf_z], [iw/2 - 3, shelf_z], [iw/2 - 3, shelf_z - 1], [iw/2 + 0.5, shelf_z - 4.5]]);
      speaker_cradle();
      battery_fence();
      converter_fence();
      cam_rails();
      uln_rails();
    }
    // back panel groove in the side walls and the floor
    for (sx = [-1, 1]) translate([sx > 0 ? iw/2 - 0.01 : -iw/2 - groove_d + 0.01, g0, floor_t - groove_d]) cube([groove_d, g1 - g0, TUB_H]);
    translate([-iw/2 - groove_d + 0.01, g0, floor_t - groove_d]) cube([iw + 2*groove_d - 0.02, g1 - g0, groove_d + 0.01]);
    // lid screw holes
    for (c = cols) translate([c[0], c[1], TUB_H - 12]) cylinder(d = pilot_m3, h = 13);
    // front: camera lens, PIR, speaker grille
    hole_y(lens_d, 0, lens_z, -BD/2 - 1, -BD/2 + wall + 1);
    translate([-lens_sq/2, -BD/2 + wall - 1.5, lens_z - lens_sq/2]) cube([lens_sq, 1.51, lens_sq]);
    tear_y(pir_hole, 0, pir_z, -BD/2 - 1, -BD/2 + wall + 1, pir_hole/2 + 1.3);
    for (x = [-27 : 9 : 27], z = [7.4, 17.4, 27.4]) hole_y(5, x, z, -BD/2 - 1, -BD/2 + wall + 1);
    // side vents: camera at the front top, converter low on the right
    for (sx = [-1, 1], y = [-32, -27, -22]) translate([sx > 0 ? iw/2 - 0.01 : -BW/2 - 1, y - 1.5, 100]) cube([wall + 1.01, 3, 18]);
    for (z = [5.5, 10, 14.5]) translate([iw/2 - 0.01, conv_c[1] - 9, z]) cube([wall + 1.01, 18, 3]);
    // strap slots for the battery holder
    for (y = [-bat[1]/2 - 2, bat[1]/2 + 2]) translate([bat_c[0] + 7 - 11, y - 1.5, -1]) cube([22, 3, floor_t + 2]);
  }
}
module speaker_cradle() {
  yb = -BD/2 + wall + spk[1];
  for (sx = [-1, 1]) translate([sx > 0 ? spk[0]/2 + tol : -spk[0]/2 - tol - 2, -BD/2 + wall - 0.01, floor_t - 0.01]) cube([2, spk[1] + 2.4, 20]);
  for (sx = [-1, 1]) translate([sx > 0 ? 26 : -32, yb + tol, floor_t - 0.01]) cube([6, 2, 12]);
}
module battery_fence() {
  x0 = bat_c[0] - bat[0]/2 - 0.5; x1 = bat_c[0] + bat[0]/2 + 0.5;
  y0 = bat_c[1] - bat[1]/2 - 0.5; y1 = bat_c[1] + bat[1]/2 + 0.5;
  for (p = [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]])
    translate([p[0], p[1], floor_t - 0.01]) {
      translate([p[2] > 0 ? -1.6 : 0, p[3] > 0 ? -1.6 : 0, 0]) cube([1.6, 1.6, 6]);
      translate([p[2] > 0 ? 0 : -8, p[3] > 0 ? -1.6 : 0, 0]) cube([8, 1.6, 6]);
      translate([p[2] > 0 ? -1.6 : 0, p[3] > 0 ? 0 : -8, 0]) cube([1.6, 8, 6]);
    }
}
module converter_fence() {
  translate([conv_c[0], conv_c[1], floor_t - 0.01]) difference() {
    translate([-conv[0]/2 - 1.7, -conv[1]/2 - 1.7, 0]) cube([conv[0] + 3.4, conv[1] + 3.4, 3]);
    translate([-conv[0]/2 - 0.5, -conv[1]/2 - 0.5, -1]) cube([conv[0] + 1, conv[1] + 1, 5]);
    translate([-conv[0]/2 + 3, -conv[1]/2 - 3, -1]) cube([conv[0] - 6, conv[1] + 6, 5]);   // gaps for the screw terminals
  }
}
module cam_rails() {          // the ESP32-CAM board slides down into two grooves
  d = cam_y - (-BD/2 + wall) + 3;
  y0 = -BD/2 + wall - 0.01;
  for (sx = [-1, 1]) {
    x0 = sx > 0 ? cam[0]/2 - 1.5 : -cam[0]/2 - 2.8;
    difference() {
      union() {
        translate([x0, y0, 84]) cube([4.3, d, 38]);
        hull() {                       // 45 degree support under the rail
          translate([x0, y0, 84]) cube([4.3, d, 0.01]);
          translate([x0, y0, 84 - d]) cube([4.3, 0.01, 0.01]);
        }
      }
      translate([sx > 0 ? cam[0]/2 - 2 : -cam[0]/2 - 0.5 - tol, cam_y - 0.2, 84.5]) cube([2.5 + tol, 2.0, 40]);
    }
  }
}
module uln_rails() {          // the ULN2003 board slides down against the left wall
  xw = -(BW/2 - wall);
  for (sy = [-1, 1]) {
    ye = uln_yc + sy*(uln[0]/2 + tol);
    translate([xw - 0.01, sy > 0 ? ye : ye - 2, uln_z0]) cube([5.7, 2, 36]);
    translate([xw + 4.2, sy > 0 ? ye - 1.5 : ye, uln_z0]) cube([1.5, 1.5, 36]);
    hull() {                           // 45 degree support under the rail
      translate([xw - 0.01, sy > 0 ? ye - 1.5 : ye - 2, uln_z0]) cube([5.7, 3.5, 0.01]);
      translate([xw - 0.01, sy > 0 ? ye - 1.5 : ye - 2, uln_z0 - 5.7]) cube([0.01, 3.5, 0.01]);
    }
  }
  translate([xw - 0.01, uln_yc - uln[0]/2, uln_z0 - 2]) hull() {      // stop under the board
    cube([4.0, uln[0], 2]);
    translate([0, 0, -4]) cube([0.01, uln[0], 0.01]);
  }
}
module back_panel() {
  w = BW - 2*wall + 2*groove_d - 2*tol;
  z0 = floor_t - groove_d; z1 = TUB_H - tol;
  difference() {
    union() {
      translate([-w/2, panel_y0, z0]) cube([w, panel_t, z1 - z0]);
      // rim that holds the DHT11 sensor over its vents
      translate([dht_c[0], panel_y0, dht_c[1]]) difference() {
        translate([-dht[0]/2 - 1.5, -1.5, -dht[1]/2 - 1.5]) cube([dht[0] + 3, 1.51, dht[1] + 3]);
        translate([-dht[0]/2 - 0.3, -2, -dht[1]/2 - 0.3]) cube([dht[0] + 0.6, 3, dht[1] + 0.6]);
      }
    }
    translate([sw_c[0] - sw_hole[0]/2, panel_y0 - 1, sw_c[1] - sw_hole[1]/2]) cube([sw_hole[0], panel_t + 2, sw_hole[1]]);
    for (dx = [-4.5, -1.5, 1.5, 4.5]) translate([dht_c[0] + dx - 1, panel_y0 - 1, dht_c[1] - 6]) cube([2, panel_t + 2, 12]);
    translate([0, panel_y0 - 1, z1]) rotate([-90, 0, 0]) cylinder(r = 7, h = panel_t + 2);       // finger notch to pull it out
  }
}
module lid() {
  difference() {
    translate([0, 0, TUB_H]) rbox(BW, BD, CR, CRB, lid_t);
    for (c = cols) {
      translate([c[0], c[1], TUB_H - 1]) cylinder(d = clear_m3, h = 10);
      translate([c[0], c[1], BH - 1.7]) cylinder(d1 = clear_m3, d2 = 6.6, h = 1.71);
    }
    translate([0, 0, TUB_H - 1]) cylinder(d = 9.8, h = 10);                                  // stepper shaft and bushing
    for (sx = [-1, 1]) translate([sx*st_tab/2, st_off, TUB_H - 1]) cylinder(d = clear_m3, h = 10);   // stepper screws
    translate([0, 35, TUB_H - 1]) cylinder(d = 10, h = 10);                                  // wires to the head
  }
}
module shelf() {
  y0 = -BD/2 + wall + tol; y1 = g0 - tol;
  w = BW - 2*wall - 2*tol;
  difference() {
    union() {
      translate([-w/2, y0, shelf_z]) cube([w, y1 - y0, shelf_t]);
      for (sx = [-1, 1], sy = [-1, 1]) translate([perf_c[0] + sx*(perf[0]/2 - 3.5), perf_c[1] + sy*(perf[1]/2 - 3.5), shelf_z + shelf_t - 0.01])
        cylinder(d = 6, h = perf_post_h + 0.01);
    }
    for (c = cols) translate([c[0], c[1], shelf_z - 1]) cylinder(r = col_r + 1.2, h = 10);   // room for the corner columns
    for (sx = [-1, 1], sy = [-1, 1]) translate([perf_c[0] + sx*(perf[0]/2 - 3.5), perf_c[1] + sy*(perf[1]/2 - 3.5), shelf_z]) cylinder(d = pilot_m3 - 0.1, h = 10);
    translate([51, -8, shelf_z - 1]) cylinder(d = 10, h = 5);       // power wires
    translate([-30, -37, shelf_z - 1]) cylinder(d = 10, h = 5);     // speaker wires
  }
}

// ---------- neck ----------
module turntable() {
  difference() {
    union() {
      translate([0, 0, disc_z]) cylinder(d = disc_d, h = disc_t);
      translate([0, 0, disc_z]) cylinder(d = hub_d, h = disc_t + hub_h);
      translate([sw_x, -sw_hw, disc_z + disc_t - 0.01]) cube([sw_t, 2*sw_hw, sw_top - disc_z - disc_t]);
      for (sy = [-1, 1]) translate([0, sy > 0 ? sw_hw - 1.5 : -sw_hw, 0])
        rotate([90, 0, 0]) mirror([0, 0, 1]) linear_extrude(1.5)
          polygon([[sw_x + 0.01, disc_z + disc_t - 0.01], [sw_x - 12, disc_z + disc_t - 0.01], [sw_x + 0.01, disc_z + disc_t + 12]]);
    }
    translate([0, 0, disc_z - 1]) intersection() {             // double D hole for the stepper shaft
      cylinder(d = shaft_d, h = 20);
      translate([-shaft_flat/2, -5, 0]) cube([shaft_flat, 10, 20]);
    }
    translate([sw_x - 1, -sv_w/2 - tol, sv_bottom - tol]) cube([sw_t + 2, sv_w + 2*tol, sv_len + 2*tol]);
    for (dz = [-1, 1]) hole_x(pilot_m2, 0, sv_bottom + sv_len/2 + dz*sv_tab_pitch/2, sw_x - 1, tab_x + 1);
  }
}
module horn2d() { hull() { circle(d = 7.6); translate([-15, 0]) circle(d = 4.6); } }
module head_bracket() {
  difference() {
    union() {
      translate([br_x, -10, PIV - 10]) cube([br_t, 20, head_bot - PIV + 10]);
      translate([8, -10, head_bot - 5]) cube([br_x + br_t - 8, 20, 5]);
    }
    translate([br_x - 0.01, 0, PIV]) rotate([0, 90, 0]) linear_extrude(2.01) horn2d();   // pocket for the servo horn
    hole_x(5.5, 0, PIV, br_x - 1, br_x + br_t + 1);                                           // reach the horn screw
    for (dz = [9, 12.5]) hole_x(1.4, 0, PIV + dz, br_x - 0.01, br_x + 3.5);                   // horn screws
    for (sy = [-1, 1]) translate([14, sy*6, head_bot - 6]) cylinder(d = pilot_m3, h = 7);
  }
}

// ---------- head ----------
module head_shell() {
  difference() {
    union() {
      difference() {
        head_prism(-HD/2, HD/2, HW, HH, HR);
        head_prism(-HD/2 + wall, HD/2 + 1, HW - 2*wall, HH - 2*wall, HR - wall);
      }
      // rim that places the OLED board
      translate([0, 0, face_z]) difference() {
        translate([-oled_pcb[0]/2 - tol - 1.2, -HD/2 + wall - 0.01, -oled_pcb[1]/2 - tol - 1.2]) cube([oled_pcb[0] + 2*tol + 2.4, 3, oled_pcb[1] + 2*tol + 1.2]);
        translate([-oled_pcb[0]/2 - tol, -HD/2, -oled_pcb[1]/2 - tol]) cube([oled_pcb[0] + 2*tol, 10, oled_pcb[1] + 2*tol + 5]);
      }
      // posts for the OLED clamp
      for (sx = [-1, 1]) translate([sx*cb_x, -HD/2 + wall - 0.01, face_z]) rotate([-90, 0, 0]) cylinder(d = 6, h = -27 - (-HD/2 + wall) + 0.01);
      // posts for the cover screws
      for (p = hb) translate([p[0], -HD/2 + wall - 0.01, HZ + p[1]]) rotate([-90, 0, 0]) cylinder(d = 7, h = HD - wall + 0.01);
      mic_rails();
    }
    // OLED: window for the glass, pocket for the board, room for the folded ribbon
    translate([-oled_glass[0]/2 - tol, -HD/2 - 1, face_z - oled_glass[1]/2 - tol]) cube([oled_glass[0] + 2*tol, wall + 2, oled_glass[1] + 2*tol]);
    translate([-oled_pcb[0]/2 - tol, oled_pf, face_z - oled_pcb[1]/2 - tol]) cube([oled_pcb[0] + 2*tol, 5, oled_pcb[1] + 2*tol]);
    translate([-10, oled_pf - 0.8, face_z - oled_glass[1]/2 - tol - 4.5]) cube([20, 1, 4.5]);
    for (sx = [-1, 1]) translate([sx*cb_x, -27 - 5, face_z]) rotate([-90, 0, 0]) cylinder(d = pilot_m2, h = 6);
    // cover screws
    for (p = hb) translate([p[0], HD/2 - 12, HZ + p[1]]) rotate([-90, 0, 0]) cylinder(d = pilot_m3, h = 13);
    // ears (the right one is also the mic hole)
    for (sx = [-1, 1]) hole_x(6.3, 0, face_z, sx > 0 ? HW/2 - wall - 0.5 : -HW/2 - 1, sx > 0 ? HW/2 + 1 : -HW/2 + wall + 0.5);
    // IR LEDs: slot open at the back so they slide in with the cover
    translate([-6.75, ir_y - 6.8, HZ + HH/2 - wall - 1]) cube([13.5, HD, wall + 2]);
    // antennas
    for (sx = [-1, 1]) translate([sx*30, 10, HZ + HH/2 - wall - 1]) cylinder(d = 4.4, h = wall + 2);
    // floor: wires in, bracket screws
    translate([-15, 20, head_bot - 1]) linear_extrude(wall + 2) teardrop2d(12);
    for (sy = [-1, 1]) translate([14, sy*6, head_bot - 1]) cylinder(d = clear_m3, h = wall + 2);
  }
}
module mic_rails() {          // the INMP441 board slides in from the back against the right wall
  xw = HW/2 - wall;
  for (sz = [-1, 1]) {
    ze = face_z + sz*(7 + tol);
    translate([xw - 3.4, -8.5, sz > 0 ? ze : ze - 1.2]) cube([3.41, HD/2 + 8.5 - 2, 1.2]);
    translate([xw - 3.4, -8.5, sz > 0 ? ze - 1.2 : ze]) cube([1.2, HD/2 + 8.5 - 2, 1.2]);
  }
  translate([xw - 3.4, -8.5, face_z - 7]) cube([3.41, 1.2, 14]);     // stop: the mic port lines up with the hole
}
module head_cover() {
  difference() {
    union() {
      head_prism(HD/2, HD/2 + wall, HW, HH, HR);
      // clip for the IR sensor board
      for (sx = [-1, 1]) translate([sx > 0 ? 7 + tol : -7 - tol - 1.2, HD/2 - 4, ir_z0()]) cube([1.2, 4.01, 32]);
      for (sx = [-1, 1]) translate([sx > 0 ? 7 + tol - 1 : -7 - tol, HD/2 - 1.6 - tol - 1, ir_z0()]) cube([1, 1, 32]);
    }
    for (p = hb) {
      translate([p[0], HD/2 - 1, HZ + p[1]]) rotate([-90, 0, 0]) cylinder(d = clear_m3, h = wall + 2);
      translate([p[0], HD/2 + wall - 1.7, HZ + p[1]]) rotate([-90, 0, 0]) cylinder(d1 = clear_m3, d2 = 6.6, h = 1.71);
    }
  }
}
function ir_z0() = HZ + HH/2 - 8 - 32;    // bottom of the IR board
module oled_clamp() {
  difference() {
    union() {
      translate([-cb_x - 3, -27, face_z - 4]) cube([2*cb_x + 6, 3, 8]);
      for (sx = [-1, 1]) translate([sx > 0 ? 12 : -13.6, oled_pb, face_z - 4]) cube([1.6, -27 - oled_pb + 0.01, 8]);
    }
    for (sx = [-1, 1]) hole_y(clear_m2, sx*cb_x, face_z, -28, -23);
  }
}
module ear() {                // print shape: disc on the bed, plug on top
  difference() {
    union() {
      cylinder(d1 = 28.4, d2 = 30, h = 0.8);
      translate([0, 0, 0.8]) cylinder(d = 30, h = 3.2);
      cylinder(d = 6, h = 4 + wall);
    }
    translate([0, 0, -1]) cylinder(d = 3, h = 10);
  }
}
module antenna() {            // print shape: standing on its plug
  cylinder(d = 4.0, h = wall);
  translate([0, 0, wall]) cylinder(d1 = 4, d2 = 10, h = 3);
  translate([0, 0, wall + 3]) cylinder(d = 4, h = 24.6);
  translate([0, 0, wall + 27.6]) cylinder(d1 = 4, d2 = 8, h = 2);
  translate([0, 0, wall + 33]) sphere(d = 9);
}

// ---------- the boards and motors, only for checking the fit ----------
module stepper_dummy() {
  translate([0, st_off, TUB_H - st_h]) cylinder(r = st_r, h = st_h);
  translate([-st_tab/2 - 3.5, st_off - 3.5, TUB_H - 0.8]) cube([st_tab + 7, 7, 0.8]);
  translate([-8.5, st_off + st_r - 0.5, TUB_H - st_h + 0.5]) cube([17, 5.5, 15]);
  translate([0, 0, TUB_H]) cylinder(d = 9, h = 1.5);
}
module shaft_dummy() { translate([0, 0, TUB_H + 1.5]) intersection() { cylinder(d = 5, h = 8.5); translate([-1.5, -3, 0]) cube([3, 6, 9]); } }
module servo_dummy() {
  translate([tab_x - sv_tab_h, -sv_w/2, sv_bottom]) cube([sv_h, sv_w, sv_len]);
  translate([tab_x, -sv_w/2, sv_bottom + sv_len/2 - sv_tab_len/2]) cube([2.5, sv_w, sv_tab_len]);
  hole_x(5, 0, PIV, tab_x - sv_tab_h + sv_h, tab_x - sv_tab_h + sv_shaft_top);
}
module horn_dummy() {
  translate([br_x, 0, PIV]) rotate([0, 90, 0]) linear_extrude(1.7) offset(-0.3) horn2d();
  hole_x(7, 0, PIV, tab_x - sv_tab_h + sv_shaft_top, br_x + 0.01);
}
STATIC = ["speaker", "battery", "converter", "switch", "perfboard", "esp32", "amp", "capacitor", "uln2003", "esp32_cam", "pir", "dht11", "stepper"];
TILT = ["oled", "mic", "ir_sensor", "hub", "horn"];
module comp(n) {
  pz = shelf_z + shelf_t + perf_post_h;
  if (n == "speaker")   translate([-spk[0]/2, -BD/2 + wall, floor_t]) cube(spk);
  if (n == "battery")   translate([bat_c[0] - bat[0]/2, bat_c[1] - bat[1]/2, floor_t]) cube(bat);
  if (n == "converter") translate([conv_c[0] - conv[0]/2, conv_c[1] - conv[1]/2, floor_t]) cube(conv);
  if (n == "switch")    translate([sw_c[0] - 6.45, panel_y0 - 15, sw_c[1] - 4.15]) cube([12.9, 15 + panel_t + 2, 8.3]);
  if (n == "perfboard") translate([perf_c[0] - perf[0]/2, perf_c[1] - perf[1]/2, pz]) cube(perf);
  if (n == "esp32")     translate([-34, perf_c[1] + perf[1]/2 - 1 - 55, pz + perf[2]]) cube([28, 55, 16]);
  if (n == "amp")       translate([3, -5, pz + perf[2]]) cube([18, 18, 5]);
  if (n == "capacitor") translate([30, -15, pz + perf[2]]) cylinder(d = 10, h = 13);
  if (n == "uln2003") {
    translate([-(BW/2 - wall) + 2.4, uln_yc - uln[0]/2, uln_z0]) cube([1.6, uln[0], uln[1]]);
    translate([-(BW/2 - wall) + 4, uln_yc - 10, uln_z0 + 2]) cube([12, 20, 26]);
  }
  if (n == "esp32_cam") {
    translate([-cam[0]/2, cam_y, lens_z - 27.5]) cube([cam[0], 1.6, cam[1]]);
    translate([-cam[0]/2 + 2, cam_y + 1.6, lens_z - 27.5]) cube([cam[0] - 4, 3, cam[1] - 6]);
    translate([-4.25, -BD/2 + wall - 1.5, lens_z - 4.25]) cube([8.5, cam_y - (-BD/2 + wall) + 1.5, 8.5]);
    hole_y(7.8, 0, lens_z, -BD/2 + 0.3, -BD/2 + wall - 1.4);
  }
  if (n == "pir") {
    translate([-16, -BD/2 + wall, pir_z - 12]) cube([32, 1.6, 24]);
    translate([-12, -BD/2 + wall + 1.6, pir_z - 10]) cube([24, 6, 20]);
    translate([0, -BD/2 + wall + 0.01, pir_z]) rotate([90, 0, 0]) cylinder(d = 23, h = 8);
  }
  if (n == "dht11") {
    translate([dht_c[0] - dht[0]/2 + 0.1, panel_y0 - 5.5, dht_c[1] - dht[1]/2 + 0.1]) cube([dht[0] - 0.2, 5.5, dht[1] - 0.2]);
    translate([dht_c[0] - 7.5, panel_y0 - 5.5 - 1.6, dht_c[1] - 12.5]) cube([15, 1.6, 25]);
  }
  if (n == "stepper") stepper_dummy();
  if (n == "oled") {
    translate([-oled_glass[0]/2, -HD/2 - oled_proud, face_z - oled_glass[1]/2]) cube([oled_glass[0], oled_stack, oled_glass[1]]);
    translate([-oled_pcb[0]/2, oled_pf, face_z - oled_pcb[1]/2]) cube(oled_pcb);
    translate([-10, oled_pb - 0.01, face_z - 9]) cube([20, 1.5, 16]);
    translate([-5, oled_pb - 0.01, face_z + oled_pcb[1]/2 - 2.5]) cube([10, 8, 2.5]);
  }
  if (n == "mic")       translate([HW/2 - wall - 1.2, -7, face_z - 7]) cube([1.2, 14, 14]);
  if (n == "ir_sensor") {
    translate([-7, ir_y - 0.8, ir_z0()]) cube([14, 1.6, 32]);
    for (sx = [-1, 1]) translate([sx*3.3, ir_y - 3.4, ir_z0() + 31.99]) cylinder(d = 5, h = 10);
  }
  if (n == "hub")       translate([-26, -3, head_bot + wall]) cube([22, 16, 1.6]);
  if (n == "horn")      horn_dummy();
}
module static_parts() { for (n = STATIC) comp(n); }
module pan_parts() { servo_dummy(); shaft_dummy(); }
module tilt_parts() { for (n = TILT) comp(n); }
module components() { static_parts(); pan_parts(); tilt_parts(); }

// ---------- putting it together ----------
module pan_group() { rotate([0, 0, pan]) children(); }
module tilt_group() { pan_group() translate([0, 0, PIV]) rotate([-tilt, 0, 0]) translate([0, 0, -PIV]) children(); }

module assembly() {
  color("#e9e4da") { body_tub(); lid(); }
  color("#d9d2c4") back_panel();
  color("#c9c0ae") shelf();
  color("#e9e4da") pan_group() turntable();
  color("#c9c0ae") tilt_group() head_bracket();
  color("#f3f1ec") tilt_group() { head_shell(); head_cover(); }
  color("#5ef0ff") tilt_group() {
    translate([HW/2 + 4, 0, face_z]) rotate([0, -90, 0]) ear();
    translate([-HW/2 - 4, 0, face_z]) rotate([0, 90, 0]) ear();
    for (sx = [-1, 1]) translate([sx*30, 10, HZ + HH/2 - wall]) antenna();
  }
  color("#3a3f4a") tilt_group() oled_clamp();
  color("#2f6fd0", 0.6) { static_parts(); pan_group() pan_parts(); tilt_group() tilt_parts(); }
}

// each part laid down the way it prints best (slicers drop it onto the bed)
module print_layout(p) {
  if (p == "body_tub") body_tub();
  if (p == "back_panel") rotate([-90, 0, 0]) back_panel();                 // outside face down
  if (p == "lid") lid();
  if (p == "shelf") shelf();
  if (p == "turntable") turntable();
  if (p == "head_bracket") rotate([90, 0, 0]) head_bracket();             // L profile on the bed
  if (p == "head_shell") rotate([90, 0, 0]) head_shell();                 // face down: clean face, no supports
  if (p == "head_cover") rotate([-90, 0, 0]) head_cover();                // outside face down
  if (p == "oled_clamp") rotate([-90, 0, 0]) oled_clamp();
  if (p == "ear") ear();
  if (p == "antenna") antenna();
}
module place(p) {
  if (p == "body_tub") body_tub();
  if (p == "back_panel") back_panel();
  if (p == "lid") lid();
  if (p == "shelf") shelf();
  if (p == "turntable") pan_group() turntable();
  if (p == "head_bracket") tilt_group() head_bracket();
  if (p == "head_shell") tilt_group() head_shell();
  if (p == "head_cover") tilt_group() head_cover();
  if (p == "oled_clamp") tilt_group() oled_clamp();
  if (p == "ear") tilt_group() { translate([HW/2 + 4, 0, face_z]) rotate([0, -90, 0]) ear(); translate([-HW/2 - 4, 0, face_z]) rotate([0, 90, 0]) ear(); }
  if (p == "antenna") tilt_group() for (sx = [-1, 1]) translate([sx*30, 10, HZ + HH/2 - wall]) antenna();
  if (p == "static_parts") static_parts();
  if (search([p], STATIC)[0] != []) comp(p);
  if (search([p], TILT)[0] != []) tilt_group() comp(p);
  if (p == "servo") pan_group() servo_dummy();
  if (p == "shaft") pan_group() shaft_dummy();
  if (p == "pan_parts") pan_group() pan_parts();
  if (p == "tilt_parts") tilt_group() tilt_parts();
}

if (part == "assembly") assembly();
else if (part == "components") components();
else if (mode == "place") place(part);
else print_layout(part);
