/* Fern Household Budget — charts.
   One job: draw the site's charts on <canvas> with plain 2D drawing.
   No chart library, no network: everything is computed from the data passed in. */

(function () {
  'use strict';

  function setupCanvas(canvas, cssHeight) {
    var dpr = window.devicePixelRatio || 1;
    var width = canvas.clientWidth || canvas.parentElement.clientWidth || 600;
    var height = cssHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.height = height + 'px';
    var ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx: ctx, width: width, height: height };
  }

  function niceMax(value) {
    if (value <= 0) return 100;
    var pow = Math.pow(10, Math.floor(Math.log10(value)));
    var scaled = value / pow;
    var nice = scaled <= 1 ? 1 : scaled <= 2 ? 2 : scaled <= 5 ? 5 : 10;
    return nice * pow;
  }

  /* Grouped bars: [{label, income, spending}] */
  function drawMonthlyBars(canvas, months) {
    var box = setupCanvas(canvas, 260);
    var ctx = box.ctx, W = box.width, H = box.height;
    var padL = 58, padR = 12, padT = 14, padB = 30;
    var max = niceMax(Math.max.apply(null, months.map(function (m) { return Math.max(m.income, m.spending); })));
    var plotW = W - padL - padR, plotH = H - padT - padB;
    var n = months.length;
    var slot = plotW / n;
    var barW = Math.min(26, slot / 3.4);

    ctx.clearRect(0, 0, W, H);
    ctx.font = '11px -apple-system, "Segoe UI", Roboto, sans-serif';
    ctx.fillStyle = '#5f6f6c';
    ctx.strokeStyle = '#d9d4c5';
    ctx.lineWidth = 1;

    /* gridlines + y labels */
    var steps = 4;
    for (var g = 0; g <= steps; g++) {
      var v = max * g / steps;
      var y = padT + plotH - (plotH * g / steps);
      ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(W - padR, y); ctx.stroke();
      ctx.textAlign = 'right';
      ctx.fillText('$' + Math.round(v).toLocaleString('en-US'), padL - 8, y + 4);
    }

    months.forEach(function (m, i) {
      var cx = padL + slot * i + slot / 2;
      var hInc = plotH * m.income / max;
      var hSpend = plotH * m.spending / max;
      ctx.fillStyle = '#14524f';
      ctx.fillRect(cx - barW - 3, padT + plotH - hInc, barW, hInc);
      ctx.fillStyle = '#e8a33d';
      ctx.fillRect(cx + 3, padT + plotH - hSpend, barW, hSpend);
      ctx.fillStyle = '#22302f';
      ctx.textAlign = 'center';
      ctx.fillText(m.label, cx, H - 10);
    });

    /* legend */
    ctx.textAlign = 'left';
    ctx.fillStyle = '#14524f'; ctx.fillRect(padL, 0, 12, 12);
    ctx.fillStyle = '#22302f'; ctx.fillText('Income', padL + 17, 10);
    ctx.fillStyle = '#e8a33d'; ctx.fillRect(padL + 78, 0, 12, 12);
    ctx.fillStyle = '#22302f'; ctx.fillText('Spending', padL + 95, 10);
  }

  /* Donut: [{label, value, color}] — values must sum > 0 */
  function drawDonut(canvas, slices) {
    var box = setupCanvas(canvas, 240);
    var ctx = box.ctx, W = box.width, H = box.height;
    var cx = W / 2, cy = H / 2;
    var radius = Math.min(W, H) / 2 - 14;
    var inner = radius * 0.58;
    var total = slices.reduce(function (s, x) { return s + x.value; }, 0);
    var start = -Math.PI / 2;

    ctx.clearRect(0, 0, W, H);
    slices.forEach(function (s) {
      var sweep = (s.value / total) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, radius, start, start + sweep);
      ctx.closePath();
      ctx.fillStyle = s.color;
      ctx.fill();
      start += sweep;
    });

    ctx.beginPath();
    ctx.arc(cx, cy, inner, 0, Math.PI * 2);
    ctx.fillStyle = '#fffdf8';
    ctx.fill();

    ctx.fillStyle = '#0c3835';
    ctx.font = 'bold 20px -apple-system, "Segoe UI", Roboto, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('$' + Math.round(total).toLocaleString('en-US'), cx, cy - 2);
    ctx.fillStyle = '#5f6f6c';
    ctx.font = '12px -apple-system, "Segoe UI", Roboto, sans-serif';
    ctx.fillText('spent this month', cx, cy + 16);
  }

  /* Simple single-series bars for the reports page: [{label, value}] */
  function drawCategoryBars(canvas, rows) {
    var box = setupCanvas(canvas, 300);
    var ctx = box.ctx, W = box.width, H = box.height;
    var padL = 110, padR = 60, padT = 10, padB = 10;
    var rowH = (H - padT - padB) / rows.length;
    var max = niceMax(Math.max.apply(null, rows.map(function (r) { return r.value; })));
    ctx.clearRect(0, 0, W, H);
    ctx.font = '12px -apple-system, "Segoe UI", Roboto, sans-serif';
    rows.forEach(function (r, i) {
      var y = padT + rowH * i + rowH / 2;
      var barLen = (W - padL - padR) * r.value / max;
      ctx.fillStyle = '#22302f';
      ctx.textAlign = 'right';
      ctx.fillText(r.label, padL - 8, y + 4);
      ctx.fillStyle = r.color;
      ctx.fillRect(padL, y - 9, Math.max(barLen, 2), 18);
      ctx.fillStyle = '#5f6f6c';
      ctx.textAlign = 'left';
      ctx.fillText('$' + Math.round(r.value).toLocaleString('en-US'), padL + barLen + 8, y + 4);
    });
  }

  window.FernCharts = {
    drawMonthlyBars: drawMonthlyBars,
    drawDonut: drawDonut,
    drawCategoryBars: drawCategoryBars
  };
})();
