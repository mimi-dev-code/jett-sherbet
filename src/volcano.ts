import type Phaser from 'phaser';
import { LW, SS, circle, gloss, lin, oval, poly, rad, rng, rr, swirl, tex, wrap, type C } from './art';

const TAU = Math.PI * 2;
/** Everything painted for the Cocoa Volcano, and King Mallowmaw. */
export function volcanoArt(s: Phaser.Scene): void {
  tex(s, 'v-sky', 1280, 720, 1, (c) => {
    c.fillStyle = lin(c, 0, 0, 0, 720, '#12082e', '#3a0f45', '#7d1c48', '#d0443c', '#ff8a3c', '#ffd27a'); c.fillRect(0, 0, 1280, 720);
    const r = rng(31);
    for (let i = 0; i < 130; i++) circle(c, r() * 1280, r() * r() * 380, 0.5 + r() * 1.5, `rgba(255,225,190,${0.2 + r() * 0.7})`);
    c.globalCompositeOperation = 'lighter';
    circle(c, 330, 200, 400, rad(c, 330, 200, 400, 'rgba(255,190,110,.5)', 'rgba(255,120,60,.15)', 'rgba(255,120,60,0)'));
    for (let i = 0; i < 9; i++) { const y = 250 + r() * 210; oval(c, r() * 1280, y, 200 + r() * 190, 12 + r() * 16, 0, 'rgba(255,120,80,.10)'); }
    c.globalCompositeOperation = 'source-over';
    // a cookie moon with a bite taken out of it
    c.save(); c.translate(330, 200); c.beginPath(); c.arc(0, 0, 122, 0, TAU); c.closePath();
    const bite = new Path2D(); bite.rect(-200, -200, 400, 400); for (const [x, y, q] of [[104, -80, 44], [128, -28, 32], [60, -122, 32]]) { bite.moveTo(x + q, y); bite.arc(x, y, q, 0, TAU, true); }
    c.clip(bite, 'evenodd');
    circle(c, 0, 0, 122, rad(c, -35, -40, 190, '#ffe3a8', '#e8a552', '#9a4f34')); c.strokeStyle = 'rgba(120,50,30,.35)'; c.lineWidth = 7; c.beginPath(); c.arc(0, 0, 118, 0, TAU); c.stroke();
    for (let i = 0; i < 70; i++) { const a = r() * TAU, q = r() * 112; circle(c, Math.cos(a) * q, Math.sin(a) * q, 1 + r() * 2.5, 'rgba(120,50,30,.28)'); }
    for (const [x, y, q] of [[-60, -40, 19], [-8, -72, 14], [18, -10, 21], [-72, 34, 16], [-18, 52, 20], [48, 58, 17], [72, 14, 13], [-40, 92, 12]]) gloss(c, x, y, q, '#a8664a', '#5a2a22', '#2a1016');
    c.restore();
  });
  tex(s, 'v-far', LW, 720, 1, (c) => {
    const r = rng(14);
    for (let i = 0; i < 9; i++) {
      const x = (i / 9) * LW + r() * 90, h = 230 + r() * 210, w = 190 + r() * 90, top = 650 - h, m = 26 + r() * 20;
      wrap(c, x, w + 90, () => {
        circle(c, 0, top, 95, rad(c, 0, top, 95, 'rgba(255,190,80,.75)', 'rgba(255,110,50,.22)', 'rgba(255,110,50,0)'));
        c.beginPath(); c.moveTo(-w, 650); c.quadraticCurveTo(-w * 0.35, 650 - h * 0.35, -m, top); c.lineTo(m, top); c.quadraticCurveTo(w * 0.35, 650 - h * 0.35, w, 650); c.closePath(); c.fillStyle = lin(c, -w, 0, w, 0, '#a8485a', '#6b2448', '#34113a'); c.fill();
        // glowing caramel running down from the crater
        c.fillStyle = lin(c, 0, top, 0, top + h * 0.75, '#fff3b0', '#ffb52e', '#ff5a2a', 'rgba(200,40,40,0)'); c.beginPath(); c.moveTo(-m, top - 3);
        for (const [dx, dy, ww] of [[-0.18, 0.5, 13], [0.03, 0.72, 16], [0.2, 0.42, 11]]) { c.quadraticCurveTo(w * dx - ww, top + h * dy * 0.4, w * dx - ww * 0.5, top + h * dy); c.quadraticCurveTo(w * dx, top + h * dy + 14, w * dx + ww * 0.5, top + h * dy); c.quadraticCurveTo(w * dx + ww, top + h * dy * 0.4, w * dx + ww + 6, top + 22); }
        c.lineTo(m, top - 3); c.fill(); oval(c, 0, top - 1, m + 2, 7, 0, '#fff0b0');
      });
    }
    c.fillStyle = lin(c, 0, 340, 0, 720, 'rgba(255,120,60,0)', 'rgba(255,130,70,.6)', 'rgba(255,180,100,.9)'); c.fillRect(0, 340, LW, 380);
  });
  tex(s, 'v-mid', LW, 720, 1, (c) => {
    const r = rng(77);
    // fortresses built from chocolate bars, with toasted marshmallow roofs
    for (const [cx, k] of [[620, 1], [1640, 0.82]] as const) wrap(c, cx, 290, () => {
      for (const [x, w, h] of [[-150, 66, 170], [150, 66, 190], [-76, 70, 250], [80, 70, 235], [0, 92, 320]]) {
        const X = x * k, W = w * k, H = h * k, top = 600 - H;
        rr(c, X - W / 2, top, W, H + 60, 5, lin(c, X - W / 2, 0, X + W / 2, 0, '#8a3f46', '#542036', '#2c1028'));
        for (let y = top + 8; y < 590; y += 34) for (const d of [-1, 1]) { rr(c, X + d * W * 0.23 - W * 0.19, y, W * 0.38, 26, 4, 'rgba(255,170,130,.13)'); }
        rr(c, X - W * 0.62, top - 34 * k, W * 1.24, 44 * k, 16 * k, lin(c, 0, top - 34 * k, 0, top + 10, '#b8683a', '#ffe6c8', '#f0b890'));
        circle(c, X, top + 40, 25, rad(c, X, top + 40, 25, 'rgba(255,200,90,.7)', 'rgba(255,200,90,0)')); rr(c, X - 6, top + 28, 12, 22, 6, '#ffe08a');
      }
    });
    // toasting-fork flags and stacked marshmallows
    for (let i = 0; i < 12; i++) { const x = (i / 12) * LW + r() * 90, n = 2 + Math.floor(r() * 3), q = 25 + r() * 14; wrap(c, x, 70, () => { rr(c, -3, 590 - n * q * 1.5 - 34, 6, n * q * 1.5 + 80, 3, '#5a2238'); for (let j = 0; j < n; j++) rr(c, -q, 590 - (j + 1) * q * 1.5, q * 2, q * 1.4, q * 0.45, lin(c, -q, 0, q, 0, '#fff0dc', j % 2 ? '#ffb9a8' : '#f0c090', '#a85a5a')); }); }
    c.fillStyle = lin(c, 0, 550, 0, 720, '#7a2a48', '#4a1838', '#2c0e2a'); c.beginPath(); c.moveTo(0, 720); for (let x = 0; x <= LW; x += 8) c.lineTo(x, 598 + Math.sin((x / LW) * TAU * 4) * 20 + Math.sin((x / LW) * TAU * 9) * 9); c.lineTo(LW, 720); c.fill();
  });
  tex(s, 'v-near', LW, 720, 1, (c) => {
    const r = rng(40);
    // twisted liquorice trees with caramel fruit
    for (let i = 0; i < 8; i++) { const x = (i / 8) * LW + r() * 110, h = 210 + r() * 170, d = r() > 0.5 ? 1 : -1; wrap(c, x, 160, () => {
      c.scale(d, 1); c.lineCap = 'round';
      for (const [col, o, w] of [['#1c0a20', 0, 1], ['#6b2a4a', -5, 0.3]] as const) { c.strokeStyle = col; for (const [ex, ey, ww] of [[34, -h, 26], [96, -h * 0.82, 14], [-66, -h * 0.72, 13]]) { c.lineWidth = ww * w; c.beginPath(); c.moveTo(o, 720); c.bezierCurveTo(-30 + o, 720 - h * 0.4, 26 + o, 720 - h * 0.55, ex + o, 700 + ey); c.stroke(); } }
      for (const [ex, ey] of [[34, -h], [96, -h * 0.82], [-66, -h * 0.72]]) { circle(c, ex, 700 + ey, 40, rad(c, ex, 700 + ey, 40, 'rgba(255,180,60,.6)', 'rgba(255,180,60,0)')); gloss(c, ex, 700 + ey, 17, '#fff3b8', '#ffab2e', '#a8401a'); }
    }); }
    // giant chocolate chips
    for (let i = 0; i < 24; i++) { const x = (i / 24) * LW + r() * 60, q = 46 + r() * 60; wrap(c, x, q + 8, () => { c.beginPath(); c.moveTo(-q, 722); c.quadraticCurveTo(-q * 0.9, 722 - q * 0.55, -q * 0.22, 722 - q * 0.95); c.quadraticCurveTo(q * 0.05, 722 - q * 1.3, q * 0.12, 722 - q * 0.95); c.quadraticCurveTo(q * 0.9, 722 - q * 0.55, q, 722); c.closePath(); c.fillStyle = lin(c, -q, 0, q, 0, i % 3 ? '#a5524a' : '#ffe0c0', i % 3 ? '#5c2434' : '#d8967a', i % 3 ? '#2a0e24' : '#7a3a4a'); c.fill(); oval(c, -q * 0.36, 722 - q * 0.5, q * 0.06, q * 0.2, 0.7, 'rgba(255,220,190,.5)'); }); }
  });
  // a sea of toasty clouds that you climb through
  tex(s, 'v-cloud', LW, 420, 1, (c) => {
    const r = rng(52);
    for (const [col, y0, q0] of [['rgba(150,60,110,.55)', 150, 62], ['rgba(235,120,120,.6)', 215, 56], ['rgba(255,196,160,.8)', 285, 50]] as const) for (let i = 0; i < 46; i++) { const x = (i / 46) * LW + r() * 40, q = q0 * (0.6 + r() * 0.7), y = y0 + r() * 46; wrap(c, x, q, () => { circle(c, 0, y, q, col); }); }
    c.globalCompositeOperation = 'destination-in'; c.fillStyle = lin(c, 0, 40, 0, 420, 'rgba(0,0,0,.2)', '#000', '#000', 'rgba(0,0,0,0)'); c.fillRect(0, 0, LW, 420);
  });
  tex(s, 'beam', 128, 256, 1, (c) => {
    c.fillStyle = lin(c, 0, 0, 128, 0, 'rgba(255,255,255,.95)', 'rgba(255,120,220,.5)', 'rgba(130,240,255,.28)', 'rgba(255,120,220,.5)', 'rgba(255,255,255,.95)'); c.fillRect(0, 0, 128, 256);
  });
  tex(s, 'chevron', 90, 50, SS, (c) => { c.strokeStyle = '#fff'; c.lineWidth = 9; c.beginPath(); c.moveTo(10, 40); c.lineTo(45, 12); c.lineTo(80, 40); c.stroke(); });
  tex(s, 'flood', 1280, 90, 1, (c) => { c.fillStyle = lin(c, 0, 0, 0, 90, '#fff6b8', '#ffb52e', '#f2701e'); c.beginPath(); c.moveTo(0, 90); for (let x = 0; x <= 1280; x += 8) c.lineTo(x, 13 + Math.sin(x / 38) * 6 + Math.sin(x / 17) * 3); c.lineTo(1280, 90); c.fill(); c.strokeStyle = '#fffde8'; c.lineWidth = 4; c.beginPath(); for (let x = 0; x <= 1280; x += 8) c.lineTo(x, 14 + Math.sin(x / 38) * 6 + Math.sin(x / 17) * 3); c.stroke(); });
  tex(s, 'v-syrup', LW, 270, 1, (c) => {
    const wave = (x: number) => 16 + Math.sin((x / LW) * TAU * 12) * 6 + Math.sin((x / LW) * TAU * 5) * 4;
    c.fillStyle = lin(c, 0, 8, 0, 270, '#fff0a0', '#ffb52e', '#f2701e', '#a82a1a'); c.beginPath(); c.moveTo(0, 270); for (let x = 0; x <= LW; x += 8) c.lineTo(x, wave(x)); c.lineTo(LW, 270); c.fill();
    c.strokeStyle = '#fffbe0'; c.lineWidth = 4; c.beginPath(); for (let x = 0; x <= LW; x += 8) c.lineTo(x, wave(x) + 2); c.stroke();
    const r = rng(8); for (let i = 0; i < 60; i++) circle(c, 14 + r() * (LW - 28), 40 + r() * 200, 2 + r() * 8, 'rgba(255,240,170,.35)');
  });

  const mallow = (c: C, x: number, y: number, w: number, h: number, q: number) => { rr(c, x, y, w, h, q, lin(c, x, 0, x + w, 0, '#ffffff', '#ffe9dc', '#e0a8a8')); c.save(); c.beginPath(); c.roundRect(x, y, w, h, q); c.clip(); c.fillStyle = lin(c, 0, y, 0, y + h * 0.42, '#8a4422', '#d98a4a', 'rgba(255,225,200,0)'); c.fillRect(x, y, w, h * 0.42); c.restore(); };
  tex(s, 'mallow', 62, 66, SS, (c) => {
    circle(c, 17, 60, 6.5, '#d98a6a'); circle(c, 45, 60, 6.5, '#d98a6a'); mallow(c, 7, 9, 48, 50, 14); oval(c, 17, 30, 3, 8, 0.1, 'rgba(255,255,255,.9)');
    for (const [x, k] of [[24, 1], [40, -1]]) { circle(c, x, 33, 4.6, '#2a0a1c'); circle(c, x + 1.2, 31.6, 1.6, '#ffb52e'); c.strokeStyle = '#5a2016'; c.lineWidth = 3; c.beginPath(); c.moveTo(x - 6, 26 - k * 2.4); c.lineTo(x + 6, 26 + k * 2.4); c.stroke(); }
    c.beginPath(); c.arc(32, 46, 5.5, Math.PI + 0.3, -0.3); c.stroke();
  });
  tex(s, 'cinder', 60, 50, SS, (c) => {
    circle(c, 30, 26, 25, rad(c, 30, 26, 25, 'rgba(255,190,70,.9)', 'rgba(255,90,40,.25)', 'rgba(255,90,40,0)'));
    c.beginPath(); for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU, q = i % 2 ? 15 : 20; c.lineTo(30 + Math.cos(a) * q, 26 + Math.sin(a) * q); } c.closePath(); c.fillStyle = rad(c, 24, 19, 28, '#8a4a44', '#4a1c2c', '#220a1c'); c.fill();
    c.strokeStyle = '#ffb52e'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(16, 33); c.lineTo(23, 37); c.lineTo(28, 34); c.moveTo(40, 14); c.lineTo(36, 11); c.stroke();
    for (const [x, k] of [[24, 1], [37, -1]]) { circle(c, x, 25, 4.4, '#ffe14d'); circle(c, x, 25.6, 1.9, '#5a0a10'); c.strokeStyle = '#220a1c'; c.lineWidth = 3; c.beginPath(); c.moveTo(x - 6, 19 - k * 2); c.lineTo(x + 6, 19 + k * 2); c.stroke(); }
  });
  tex(s, 'vent', 72, 26, SS, (c) => { c.beginPath(); c.moveTo(2, 26); c.quadraticCurveTo(12, 6, 22, 6); c.lineTo(50, 6); c.quadraticCurveTo(60, 6, 70, 26); c.closePath(); c.fillStyle = lin(c, 0, 0, 72, 0, '#8a3f46', '#4a1a30', '#2a0e24'); c.fill(); oval(c, 36, 7, 15, 4.5, 0, '#ffcf5a'); oval(c, 36, 7, 9, 2.4, 0, '#fff6c8'); });
  tex(s, 'geyser', 64, 240, SS, (c) => {
    c.beginPath(); c.moveTo(18, 240); c.bezierCurveTo(24, 160, 10, 90, 8, 44); c.bezierCurveTo(4, 10, 24, 22, 32, 4); c.bezierCurveTo(40, 22, 60, 10, 56, 44); c.bezierCurveTo(54, 90, 40, 160, 46, 240); c.closePath();
    c.shadowColor = '#ff8a2a'; c.shadowBlur = 16; c.fillStyle = lin(c, 8, 0, 56, 0, '#ff9a2e', '#fff3b0', '#ff7a1e'); c.fill(); c.shadowBlur = 0; c.strokeStyle = 'rgba(255,255,240,.8)'; c.lineWidth = 3; c.beginPath(); c.moveTo(24, 40); c.bezierCurveTo(26, 110, 30, 160, 28, 230); c.stroke();
  });
  tex(s, 'blob', 44, 44, SS, (c) => { circle(c, 22, 22, 21, rad(c, 22, 22, 21, 'rgba(255,190,60,.8)', 'rgba(255,130,40,0)')); gloss(c, 22, 22, 13, '#fff6c0', '#ffa42a', '#b8461a'); });
  tex(s, 'puddle', 96, 24, SS, (c) => { oval(c, 48, 14, 47, 10, 0, 'rgba(255,170,50,.45)'); oval(c, 48, 14, 38, 7, 0, lin(c, 0, 6, 0, 22, '#fff0a0', '#ffa42a', '#d9561a')); oval(c, 36, 11, 10, 2, 0, '#fffbe0'); });
  tex(s, 'mark', 80, 26, SS, (c) => { oval(c, 40, 13, 38, 11, 0, 'rgba(255,60,60,.45)'); c.strokeStyle = '#fff0b0'; c.lineWidth = 3; c.beginPath(); c.ellipse(40, 13, 32, 8, 0, 0, TAU); c.stroke(); });
  tex(s, 'skyfork', 50, 150, SS, (c) => { rr(c, 21, 0, 8, 96, 4, lin(c, 21, 0, 29, 0, '#fff', '#b8a8c8')); rr(c, 8, 90, 34, 8, 4, '#e8dff0'); for (const x of [8, 22, 36]) poly(c, [x, 94, x + 6, 94, x + 3, 148], lin(c, x, 0, x + 6, 0, '#fff', '#a894bc')); });

  tex(s, 'm-body', 240, 250, SS, (c) => {
    // crown of toasted biscuit
    for (const [x, h] of [[66, 40], [93, 54], [120, 62], [147, 54], [174, 40]]) { poly(c, [x - 15, 66, x, 66 - h, x + 15, 66], lin(c, x - 15, 66 - h, x + 15, 66, '#ffe3a0', '#e8963a', '#8a3a20')); gloss(c, x, 66 - h + 3, 5, '#ffc0d0', '#ff2f5e', '#7c0d38'); }
    const shape = () => { c.beginPath(); c.moveTo(34, 84); c.quadraticCurveTo(36, 54, 76, 54); c.lineTo(164, 54); c.quadraticCurveTo(204, 54, 206, 84); c.quadraticCurveTo(222, 150, 212, 214); c.quadraticCurveTo(206, 246, 168, 246); c.lineTo(72, 246); c.quadraticCurveTo(34, 246, 28, 214); c.quadraticCurveTo(18, 150, 34, 84); c.closePath(); };
    shape(); c.fillStyle = lin(c, 24, 0, 216, 0, '#ffffff', '#fff0e6', '#f0c4b8', '#c48a94'); c.fill();
    c.save(); shape(); c.clip(); c.fillStyle = lin(c, 0, 50, 0, 140, '#6e2f1a', '#b8662e', '#e8a868', 'rgba(255,225,200,0)'); c.fillRect(0, 50, 240, 92); c.fillStyle = lin(c, 0, 200, 0, 250, 'rgba(180,90,60,0)', 'rgba(150,70,40,.75)'); c.fillRect(0, 200, 240, 50);
    const r = rng(5); for (let i = 0; i < 60; i++) circle(c, 30 + r() * 180, 56 + r() * 50, 1 + r() * 3, 'rgba(70,25,15,.3)');
    // molten caramel showing through the cracks
    c.shadowColor = '#ff8a2a'; c.shadowBlur = 12; for (const [col, w] of [['#ff7a1e', 7], ['#fff0a0', 2.6]] as const) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(30, 176); c.lineTo(48, 188); c.lineTo(44, 206); c.lineTo(62, 222); c.moveTo(212, 150); c.lineTo(194, 164); c.lineTo(200, 184); c.lineTo(182, 200); c.moveTo(168, 58); c.lineTo(160, 76); c.lineTo(172, 88); c.stroke(); } c.restore();
    oval(c, 48, 120, 7, 24, 0.08, 'rgba(255,255,255,.8)');
    for (const [x, d] of [[86, 1], [152, -1]]) {
      circle(c, x, 134, 28, rad(c, x, 134, 28, 'rgba(255,150,40,.7)', 'rgba(255,150,40,0)')); poly(c, [x - 20, 126 - d * 9, x + 20, 126 + d * 9, x + 13, 147, x - 13, 147], '#2a0814'); circle(c, x + 1, 136, 7.5, '#ffe14d'); circle(c, x + 2.5, 136, 3.2, '#d8200a');
      c.strokeStyle = '#5a2414'; c.lineWidth = 10; c.beginPath(); c.moveTo(x - 24, 116 - d * 11); c.lineTo(x + 24, 116 + d * 11); c.stroke();
    }
    // huge mouth full of caramel
    c.fillStyle = '#2a0814'; c.beginPath(); c.moveTo(66, 168); c.quadraticCurveTo(120, 158, 174, 168); c.quadraticCurveTo(166, 226, 120, 228); c.quadraticCurveTo(74, 226, 66, 168); c.fill();
    c.fillStyle = lin(c, 0, 196, 0, 228, '#ffd35a', '#ff8a2a'); c.beginPath(); c.moveTo(77, 204); c.quadraticCurveTo(98, 194, 120, 203); c.quadraticCurveTo(142, 212, 164, 202); c.quadraticCurveTo(150, 227, 120, 228); c.quadraticCurveTo(90, 227, 77, 204); c.fill();
    for (let i = 0; i < 6; i++) poly(c, [72 + i * 17, 166, 86 + i * 17, 165, 79 + i * 17, 183], '#fffaf0');
    c.fillStyle = '#ffb52e'; c.beginPath(); c.moveTo(146, 214); c.quadraticCurveTo(149, 240, 153, 243); c.quadraticCurveTo(160, 240, 157, 208); c.fill();
  });
  tex(s, 'm-hand', 56, 56, SS, (c) => { mallow(c, 6, 6, 44, 44, 19); oval(c, 17, 27, 3, 8, 0.2, 'rgba(255,255,255,.9)'); });
  tex(s, 'm-fork', 300, 70, SS, (c) => { rr(c, 4, 30, 200, 10, 5, lin(c, 0, 30, 0, 40, '#fff', '#c9b8d8', '#6a5080')); rr(c, 4, 27, 54, 16, 7, lin(c, 0, 27, 0, 43, '#ff7a9a', '#a81a4a')); c.shadowColor = '#ff9a3d'; c.shadowBlur = 8; rr(c, 200, 8, 10, 54, 5, '#efe6f6'); for (const y of [8, 30, 52]) poly(c, [206, y, 296, y + 5, 206, y + 10], lin(c, 206, 0, 296, 0, '#efe6f6', '#ffffff', '#ffb04a')); });
  tex(s, 'm-fire', 220, 130, SS, (c) => { for (const [k, col] of [[1, 'rgba(255,70,30,.85)'], [0.72, 'rgba(255,160,40,.95)'], [0.42, '#fff3b0']] as const) { c.fillStyle = col; c.beginPath(); c.moveTo(110 - 96 * k, 130); for (const [x, y] of [[-78, 56], [-56, 86], [-38, 22], [-14, 72], [4, 4], [24, 70], [44, 26], [60, 84], [80, 52]]) c.lineTo(110 + x * k, 130 - (130 - y) * k); c.lineTo(110 + 96 * k, 130); c.fill(); } });
  void swirl;
}
