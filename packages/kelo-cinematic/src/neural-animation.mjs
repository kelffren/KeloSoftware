// Bohan Liu / Concept Canvas MIT. See ../../licenses/ConceptCanvas-MIT.txt.
// Minimal local helpers replace the upstream global CCH; no external script execution.
const CCH = {
  easing: t => t < .5 ? 2*t*t : 1-(-2*t+2)**2/2,
  pal: (light, dark) => dark,
  lerp: (a,b,t) => a+(b-a)*t,
  txt(c,str,x,y,size=14,align='center') {
    c.font = size+'px system-ui'; c.textAlign=align; c.textBaseline='middle'; c.fillText(str,x,y);
  }
};
// Adaptación: elimina registro global; el anfitrión controla tiempo y contexto.
export const neuralAnimation = {
    title: "Neural Networks: Forward & Backprop",
    draw(c, W, H, t, s) {
      const sg = z => 1 / (1 + Math.exp(-z));
      const cl = v => Math.min(1, Math.max(0, v));
      const E = CCH.easing;
      s.nn = s.nn || (function(){
        const zh = [0.8*0.8 + 0.3*0.6 + 0.1, 0.8*-0.5 + 0.3*0.9 - 0.2, 0.8*1.2 + 0.3*-0.7 + 0.3];
        const ah = zh.map(sg);
        const zO = ah[0]*0.9 + ah[1]*-0.6 + ah[2]*0.5;
        return {
          N: [{x:.24,y:.27},{x:.24,y:.49},{x:.5,y:.245},{x:.5,y:.375},{x:.5,y:.505},{x:.76,y:.375}],
          Ed: [
            {a:0,b:2,w:0.8,i:0,h:0},{a:0,b:3,w:-0.5,i:0,h:1},{a:1,b:2,w:0.6,i:1,h:0},
            {a:1,b:3,w:0.9,i:1,h:1},{a:0,b:4,w:1.2,i:0,h:2},{a:1,b:4,w:-0.7,i:1,h:2},
            {a:2,b:5,w:0.9,h:0},{a:3,b:5,w:-0.6,h:1},{a:4,b:5,w:0.5,h:2}
          ],
          zh: zh, ah: ah, zO: zO, aO: sg(zO)
        };
      })();
      const P = CCH.pal(["#f6f8fc","#1c2534","#8b95a5","#2f6fe4","#e0662e","#d64040"],
                        ["#0d1117","#e8eef5","#667082","#4d9fff","#ffab70","#ff7b72"]);
      const tm = t % 12;
      const ga = E(cl(tm / 0.6)) * E(cl((12 - tm) / 0.55));
      c.fillStyle = P[0]; c.fillRect(0, 0, W, H);
      const N = s.nn.N.map(n => ({x: n.x * W, y: n.y * H}));
      const R = Math.max(9, H * 0.024);
      const sp = Math.min(W, H) * 0.03;
      function rr(x, y, w, h, r){
        c.beginPath(); c.moveTo(x + r, y);
        c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
        c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
      }
      // ---- sigmoid panel ----
      const py0 = H * 0.70, py1 = H * 0.925;
      const sx0 = W * 0.07, sx1 = W * 0.46;
      rr(sx0, py0, sx1 - sx0, py1 - py0, 8);
      c.fillStyle = P[0]; c.fill(); c.strokeStyle = P[2]; c.globalAlpha = ga * 0.5; c.lineWidth = 1; c.stroke();
      const zx = z => sx0 + sp + (z + 3) / 6 * (sx1 - sx0 - 2 * sp);
      const zy = a => py1 - sp - a * (py1 - py0 - 2 * sp);
      c.strokeStyle = P[2]; c.globalAlpha = ga * 0.8; c.lineWidth = 2; c.beginPath();
      for (let i = 0; i <= 40; i++){
        const z = -3 + i * 6 / 40, x = zx(z), y = zy(sg(z));
        i ? c.lineTo(x, y) : c.moveTo(x, y);
      }
      c.stroke();
      let fz = 0, fA = 0.5, fLab = "";
      for (let h = 0; h < 3; h++){
        const u = (tm - (3.0 + h * 0.5 + 0.25)) / 0.9;
        if (u > 0 && u < 1){ fz = s.nn.zh[h]; fA = Math.sin(Math.PI * u); fLab = "z " + s.nn.zh[h].toFixed(2) + "  ->  " + s.nn.ah[h].toFixed(2); }
      }
      {
        const u = (tm - 6.05) / 0.9;
        if (u > 0 && u < 1){ fz = s.nn.zO; fA = Math.sin(Math.PI * u); fLab = "z " + s.nn.zO.toFixed(2) + "  ->  " + s.nn.aO.toFixed(2); }
      }
      const fa = sg(fz), dx = zx(fz), dy = zy(fa);
      if (fA > 0.03){
        c.strokeStyle = P[3]; c.globalAlpha = ga * fA * 0.4; c.lineWidth = 1;
        c.beginPath(); c.moveTo(dx, zy(0)); c.lineTo(dx, dy); c.moveTo(zx(0), dy); c.lineTo(dx, dy); c.stroke();
        c.fillStyle = P[3]; c.globalAlpha = ga * fA; c.beginPath(); c.arc(dx, dy, 6, 0, 7); c.fill();
        if (fLab){ c.fillStyle = P[3]; CCH.txt(c, fLab, sx0 + sp, py1 - 10, 13, "left"); }
      }
      c.fillStyle = P[1]; c.globalAlpha = ga * 0.85;
      CCH.txt(c, "activation σ(z)", sx0 + sp, py0 + 16, 13, "left");
      // ---- loss panel ----
      const lx0 = W * 0.54, lx1 = W * 0.93;
      rr(lx0, py0, lx1 - lx0, py1 - py0, 8);
      c.fillStyle = P[0]; c.fill(); c.strokeStyle = P[2]; c.globalAlpha = ga * 0.5; c.lineWidth = 1; c.stroke();
      const LV = u => 0.42 - 0.11 * E(cl((u - 0.82) / 0.14));
      const lxp = u => lx0 + sp + u * (lx1 - lx0 - 2 * sp);
      const lyp = v => py1 - sp - (v - 0.28) / 0.18 * (py1 - py0 - 2 * sp);
      c.strokeStyle = P[2]; c.globalAlpha = ga * 0.8; c.lineWidth = 2; c.beginPath();
      for (let i = 0; i <= 48; i++){
        const u = i / 48;
        i ? c.lineTo(lxp(u), lyp(LV(u))) : c.moveTo(lxp(u), lyp(LV(u)));
      }
      c.stroke();
      const lu = cl(tm / 12);
      c.fillStyle = P[5]; c.globalAlpha = ga; c.beginPath(); c.arc(lxp(lu), lyp(LV(lu)), 5, 0, 7); c.fill();
      c.fillStyle = P[1]; c.globalAlpha = ga * 0.85;
      CCH.txt(c, "loss", lx0 + sp, py0 + 16, 13, "left");
      CCH.txt(c, LV(lu).toFixed(2), lx1 - sp, py0 + 16, 13, "right");
      // ---- edges ----
      for (const e of s.nn.Ed){
        const an = N[e.a], bn = N[e.b];
        c.strokeStyle = e.w > 0 ? P[3] : P[4]; c.globalAlpha = ga * 0.30;
        c.lineWidth = 1.5 + Math.abs(e.w) * 2.2;
        c.beginPath(); c.moveTo(an.x, an.y); c.lineTo(bn.x, bn.y); c.stroke();
      }
      const fl = cl((tm - 9.8) / 0.3) * (1 - cl((tm - 10.9) / 0.3));
      if (fl > 0){
        for (const e of s.nn.Ed){
          const an = N[e.a], bn = N[e.b];
          c.strokeStyle = P[5]; c.globalAlpha = ga * 0.55 * fl;
          c.lineWidth = 1.5 + Math.abs(e.w) * 2.2 + 1.5 * fl;
          c.beginPath(); c.moveTo(an.x, an.y); c.lineTo(bn.x, bn.y); c.stroke();
        }
      }
      // ---- pulses ----
      function pulse(a, b, u, w, col, r){
        if (u <= 0 || u >= 1) return;
        const e = E(u), x = CCH.lerp(a.x, b.x, e), y = CCH.lerp(a.y, b.y, e);
        c.strokeStyle = col; c.globalAlpha = ga * 0.85; c.lineWidth = Math.max(1.5, Math.abs(w) * 2.2);
        c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(x, y); c.stroke();
        c.fillStyle = col; c.globalAlpha = ga; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
      }
      for (const e of s.nn.Ed){
        if (e.i !== undefined){
          pulse(N[e.a], N[e.b], (tm - (1.6 + e.i * 0.3 + e.h * 0.22)) / 0.6, e.w, e.w > 0 ? P[3] : P[4], 3 + Math.abs(e.w) * 2.4);
          pulse(N[e.b], N[e.a], (tm - (9.5 + e.i * 0.2 + e.h * 0.12)) / 0.45, e.w, P[5], 3);
        } else {
          pulse(N[e.a], N[e.b], (tm - (4.6 + e.h * 0.22)) / 0.6, e.w, e.w > 0 ? P[3] : P[4], 3 + Math.abs(e.w) * 2.4);
          pulse(N[e.b], N[e.a], (tm - (8.8 + e.h * 0.15)) / 0.5, e.w, P[5], 3.5);
        }
      }
      // ---- firing rings ----
      function ring(x, y, r0, u, col){
        if (u <= 0 || u >= 1) return;
        c.strokeStyle = col; c.globalAlpha = ga * (1 - u) * 0.8; c.lineWidth = 2.5;
        c.beginPath(); c.arc(x, y, r0 + H * 0.035 * E(u), 0, 7); c.stroke();
      }
      for (let h = 0; h < 3; h++){
        ring(N[2 + h].x, N[2 + h].y, R, (tm - (3.0 + h * 0.5)) / 0.9, P[3]);
        ring(N[2 + h].x, N[2 + h].y, R, (tm - (9.3 + h * 0.15)) / 0.5, P[5]);
      }
      ring(N[5].x, N[5].y, R + 2, (tm - 5.8) / 0.9, P[3]);
      ring(N[5].x, N[5].y, R + 2, (tm - 8.8) / 0.5, P[5]);
      // ---- node bodies ----
      for (let i = 0; i < 2; i++){
        c.fillStyle = P[1]; c.globalAlpha = ga; c.beginPath(); c.arc(N[i].x, N[i].y, R, 0, 7); c.fill();
      }
      for (let h = 0; h < 3; h++){
        const fired = tm >= 3.0 + h * 0.5;
        c.globalAlpha = ga; c.beginPath(); c.arc(N[2 + h].x, N[2 + h].y, R, 0, 7);
        c.fillStyle = fired ? P[3] : P[0]; c.fill();
        c.strokeStyle = fired ? P[3] : P[1]; c.lineWidth = 2; c.stroke();
      }
      {
        const fired = tm >= 5.8;
        c.globalAlpha = ga; c.beginPath(); c.arc(N[5].x, N[5].y, R + 2, 0, 7);
        c.fillStyle = fired ? P[3] : P[0]; c.fill();
        c.strokeStyle = fired ? P[3] : P[2]; c.lineWidth = 2; c.stroke();
      }
      // ---- value readouts ----
      const inA = cl((tm - 0.9) / 0.3);
      c.fillStyle = P[1]; c.globalAlpha = ga * inA;
      CCH.txt(c, "x1 = 0.8", N[0].x - R - 8, N[0].y + 4, 13, "right");
      CCH.txt(c, "x2 = 0.3", N[1].x - R - 8, N[1].y + 4, 13, "right");
      for (let h = 0; h < 3; h++){
        const a = cl((tm - (3.0 + h * 0.5)) / 0.3);
        if (a > 0){ c.fillStyle = P[1]; c.globalAlpha = ga * a; CCH.txt(c, s.nn.ah[h].toFixed(2), N[2 + h].x, N[2 + h].y + R + 16, 13, "center"); }
      }
      const outA = cl((tm - 5.8) / 0.3);
      const outV = CCH.lerp(s.nn.aO, 0.76, E(cl((tm - 9.8) / 1.2)));
      if (outA > 0){
        c.fillStyle = P[1]; c.globalAlpha = ga * outA;
        CCH.txt(c, "out " + outV.toFixed(2), N[5].x + R + 10, N[5].y + 4, 13, "left");
      }
      // ---- target gauge ----
      const gA = cl((tm - 7.0) / 0.35);
      if (gA > 0){
        const gx0 = N[5].x - W * 0.09, gx1 = N[5].x + W * 0.09, gy = H * 0.465;
        const mx = CCH.lerp(gx0, gx1, outV);
        c.strokeStyle = P[2]; c.globalAlpha = ga * gA * 0.9; c.lineWidth = 3;
        c.beginPath(); c.moveTo(gx0, gy); c.lineTo(gx1, gy); c.stroke();
        c.strokeStyle = P[1]; c.lineWidth = 2;
        c.beginPath(); c.moveTo(gx1, gy - 6); c.lineTo(gx1, gy + 6); c.stroke();
        c.fillStyle = P[1]; c.globalAlpha = ga * gA * 0.85;
        CCH.txt(c, "target 1.0", gx1, gy + 22, 13, "center");
        c.fillStyle = P[3]; c.globalAlpha = ga * gA; c.beginPath(); c.arc(mx, gy, 5, 0, 7); c.fill();
        c.strokeStyle = P[5]; c.lineWidth = 2;
        c.beginPath(); c.moveTo(mx, gy - 10); c.lineTo(gx1, gy - 10); c.stroke();
        c.fillStyle = P[5]; CCH.txt(c, "e = " + (1 - outV).toFixed(2), (mx + gx1) / 2, gy - 16, 13, "center");
      }
      // ---- phase caption ----
      let pl;
      if (tm < 1.6) pl = "feed the inputs";
      else if (tm < 7.0) pl = "forward pass: w·x, then σ";
      else if (tm < 8.8) pl = "compare output to target";
      else if (tm < 10.8) pl = "backprop: nudge the weights";
      else pl = "loss drops — repeat";
      c.fillStyle = P[1]; c.globalAlpha = ga * 0.9;
      CCH.txt(c, pl, W / 2, H * 0.07, 16, "center");
      c.globalAlpha = 1;
    }
};