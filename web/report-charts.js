/* Vẽ biểu đồ trong báo cáo in (SVG, không hiệu ứng) - dùng chung cho xem trước và PDF. 5 màu chủ đạo. */
(function () {
  var C = { lam: '#1E4797', cam: '#F89522', do: '#EB3537', luc: '#4FA956', xam: '#818182' };
  var PAL = [C.lam, C.cam, C.do, C.luc, C.xam];
  // Bản in PDF (pdf.ts chèn style#pdf-font): chữ biểu đồ cùng phông Averta CY với trang, chờ phông nạp xong mới vẽ để đo chữ đúng
  var PDF = !!document.getElementById('pdf-font');
  var FONT = PDF ? "PdfAverta, 'Averta CY', 'Segoe UI', sans-serif" : "MontserratR, Montserrat, 'Segoe UI', sans-serif";
  function short(v) {
    if (v == null) return '';
    if (Math.abs(v) >= 1e9) return (v / 1e9).toLocaleString('en-US', { maximumFractionDigits: 2 }) + ' tỷ';
    if (Math.abs(v) >= 1e6) return Math.round(v / 1e6).toLocaleString('en-US') + ' tr';
    return v.toLocaleString('en-US');
  }
  var AX = { axisTick: { show: false }, axisLine: { lineStyle: { color: '#CBD5E1' } }, axisLabel: { fontSize: 7.5, color: '#334155' } };
  /* David 09/12/2026 (báo cáo tháng chữ đè chữ): biểu đồ biến động - cột ở nửa dưới (trục trái max = 2,2 × cột cao nhất),
     đường tổng nhân sự ở nửa trên (trục phải) -> số trên cột và số trên đường không chồng nhau */
  function LINE_MIN(v) { var r = (v.max - v.min) || v.max * 0.1 || 1; return Math.max(0, Math.floor(v.min - r * 1.6)); }
  function LINE_MAX(v) { var r = (v.max - v.min) || v.max * 0.1 || 1; return Math.ceil(v.max + r * 0.3); }
  /* David 09/12/2026: nhãn trục dài cắt theo số chữ + dấu … (cắt theo bề rộng đo trước khi phông nạp làm chữ lòi ra ngoài khung, mất chữ đầu) */
  function cut(n) { return function (v) { v = String(v); return v.length > n ? v.slice(0, Math.max(1, n - 1)) + '…' : v; }; }
  function base(s) {
    return { animation: false, textStyle: { fontFamily: FONT, fontSize: 8 }, color: PAL,
      grid: { left: 2, right: 8, top: s.legend ? 20 : 12, bottom: 0, containLabel: true } };
  }
  function lbl(pos) { return { show: true, position: pos || 'top', fontSize: 9, fontWeight: 800, color: '#0F172A' }; }
  function draw() { document.querySelectorAll('[data-chart]').forEach(function (el) {
    var s = JSON.parse(el.getAttribute('data-chart'));
    var old = echarts.getInstanceByDom(el); if (old) old.dispose();
    var c = echarts.init(el, null, { renderer: 'svg' });
    var o;
    if (s.kind === 'bar') {
      o = Object.assign(base(s), { xAxis: Object.assign({ type: 'category', data: s.cats }, AX), yAxis: { type: 'value', show: false },
        series: [{ type: 'bar', barMaxWidth: 22, label: lbl(),
          data: s.vals.map(function (v, i) { return { value: v, itemStyle: { color: s.colors ? s.colors[i % s.colors.length] : C.lam, borderRadius: [2, 2, 0, 0] } }; }) }] });
    } else if (s.kind === 'hbar') {
      o = Object.assign(base(s), { xAxis: { type: 'value', show: false },
        yAxis: Object.assign({ type: 'category', data: s.cats, inverse: true }, AX, { axisLabel: { fontSize: s.labelSize || 7, color: '#334155', width: s.labelW || 170, overflow: 'truncate', formatter: cut(Math.floor((s.labelW || 170) / ((s.labelSize || 7) * 0.62))) } }),
        series: [{ type: 'bar', barMaxWidth: 11, label: lbl('right'), itemStyle: { color: s.colors ? s.colors[0] : C.lam, borderRadius: [0, 2, 2, 0] }, data: s.vals }] });
      o.grid.right = 26;                 // chừa chỗ cho số ở đầu thanh
      // 09/12/2026 (mục 5): containLabel đo nhãn trước khi phông nạp xong -> chữ đầu nhãn bị cắt mép trái; chừa sẵn đúng bề rộng nhãn
      o.grid.containLabel = false; o.grid.left = (s.labelW || 170) + 6;
    } else if (s.kind === 'donut') {
      o = Object.assign(base(s), {
        title: { text: String(s.total), subtext: 'nhân sự', left: 'center', top: '36%', textStyle: { fontSize: 15, fontWeight: 900, color: C.lam, fontFamily: FONT },
          subtextStyle: { fontSize: 7, color: C.xam }, itemGap: 0 },
        legend: { bottom: 0, itemWidth: 8, itemHeight: 8, icon: 'circle', textStyle: { fontSize: 7.5 } },
        series: [{ type: 'pie', radius: ['50%', '74%'], center: ['50%', '45%'], label: { show: true, formatter: '{c}', fontSize: 7.5, fontWeight: 700 },
          labelLine: { length: 4, length2: 4 },
          data: s.items.map(function (x) { return { name: x.name, value: x.value, itemStyle: { color: x.color } }; }) }] });
    } else if (s.kind === 'donut2') {
      /* spec Yêu cầu 7: số in thẳng trên lát (chữ trắng, bóng mờ), chú thích bên phải */
      o = Object.assign(base(s), {
        legend: { orient: 'vertical', right: 0, top: 'middle', itemWidth: 7, itemHeight: 7, itemGap: 4, icon: 'rect',
          textStyle: { fontSize: 7.8, fontWeight: 700, color: '#0F172A', fontFamily: FONT } },
        series: [{ type: 'pie', radius: ['42%', '88%'], center: ['30%', '52%'], avoidLabelOverlap: false,
          label: { show: true, position: 'inside', formatter: '{c}', fontSize: 9.5, fontWeight: 800, color: '#fff',
            textShadowColor: 'rgba(0,0,0,0.6)', textShadowBlur: 2, fontFamily: FONT },
          labelLine: { show: false }, itemStyle: { borderColor: '#fff', borderWidth: 1 },
          data: s.items.map(function (x) { return { name: x.name, value: x.value, itemStyle: { color: x.color } }; }) }] });
      /* David 09/12/2026 (chữ đè chữ): khung hẹp (thẻ 4 cột) thì vòng to đè lên chú thích bên phải -> vòng nhỏ lại theo bề ngang còn trống */
      /* 09/12/2026 (mục 5): lát < 4% không đủ chỗ in số (số đè nhau) -> số đưa sang chú thích, vd 'Thử việc (16)' (như Power BI ẩn nhãn không vừa) */
      (function () { var tot = s.items.reduce(function (a, x) { return a + (Number(x.value) || 0); }, 0) || 1; var small = {}; s.items.forEach(function (x) { if ((Number(x.value) || 0) / tot < 0.04) small[x.name] = x.value; });
        o.series[0].label.formatter = function (p) { return p.name in small ? '' : p.value; };
        o.legend.formatter = function (n) { return n in small ? n + ' (' + small[n] + ')' : n; }; })();
      if (el.clientWidth && el.clientHeight && el.clientWidth < el.clientHeight * 2.3) { var rr = Math.max(40, Math.round(88 * (el.clientWidth * 0.56) / el.clientHeight)); o.series[0].radius = [Math.round(rr * 0.48) + '%', rr + '%']; o.series[0].center = ['28%', '52%']; }
      /* MyHRM-03.19: chữ giữa vòng (vd. tỷ lệ nghỉ việc cả năm) */
      if (s.center) o.title = { text: s.center, subtext: s.centerSub || '', left: '30%', top: '52%', textAlign: 'center', textVerticalAlign: 'middle', itemGap: 1,
        textStyle: { fontSize: 12, fontWeight: 900, color: C.do, fontFamily: FONT }, subtextStyle: { fontSize: 6, fontWeight: 700, color: '#475569', fontFamily: FONT } };
    } else if (s.kind === 'trend12') {
      o = Object.assign(base({ legend: 1 }), { legend: { top: 0, right: 0, itemWidth: 10, itemHeight: 6, textStyle: { fontSize: 7 } },
        grid: { left: 2, right: 4, top: 18, bottom: 0, containLabel: true },
        xAxis: Object.assign({ type: 'category', data: s.cats }, AX),
        yAxis: [{ type: 'value', axisLabel: { fontSize: 6.5 }, splitLine: { lineStyle: { color: '#EEF2F7' } }, max: function (v) { return Math.max(4, Math.ceil(v.max * 2.2)); } },
          { type: 'value', axisLabel: { fontSize: 6.5 }, splitLine: { show: false }, min: LINE_MIN, max: LINE_MAX }],
        series: [
          { name: 'Nhận việc', type: 'bar', barMaxWidth: 9, labelLayout: { hideOverlap: true }, itemStyle: { color: C.luc, borderRadius: [2, 2, 0, 0] }, data: s.hires,
            label: { show: true, position: 'top', fontSize: 8, fontWeight: 700, formatter: function (p) { return p.value || ''; } } },
          { name: 'Thôi việc', type: 'bar', barMaxWidth: 9, labelLayout: { hideOverlap: true }, itemStyle: { color: C.do, borderRadius: [2, 2, 0, 0] }, data: s.resigns,
            label: { show: true, position: 'top', fontSize: 8, fontWeight: 700, formatter: function (p) { return p.value || ''; } } },
          { name: 'Tổng nhân sự', type: 'line', labelLayout: { hideOverlap: true }, yAxisIndex: 1, data: s.hc, symbolSize: 4, connectNulls: false, lineStyle: { width: 2, color: C.lam },
            itemStyle: { color: C.lam }, areaStyle: { color: 'rgba(30,71,151,0.08)' },
            label: { show: true, position: 'top', fontSize: 8, color: C.lam, fontWeight: 800 } }] });
    } else if (s.kind === 'money12') {
      o = Object.assign(base(s), { grid: { left: 2, right: 2, top: 10, bottom: 0, containLabel: true },
        xAxis: Object.assign({ type: 'category', data: s.cats }, AX, { axisLabel: { fontSize: 6.5, color: '#334155' } }),
        yAxis: { type: 'value', axisLabel: { fontSize: 6, color: '#64748B', formatter: short }, splitLine: { lineStyle: { color: '#EEF2F7' } } },
        series: [{ type: 'bar', barMaxWidth: 12, itemStyle: { color: s.color, borderRadius: [2, 2, 0, 0] }, data: s.vals,
          label: { show: true, position: 'top', fontSize: 7, fontWeight: 700, color: '#334155', formatter: function (p) { return p.value ? short(p.value) : ''; } } }] });
    } else if (s.kind === 'stackV') {
      var series = (s.series || []).filter(function (x) { return x.name && x.name !== 'Chưa xếp loại'; });
      o = Object.assign(base({ legend: 1 }), { legend: { data: series.map(function (x) { return x.name; }), top: 0, itemWidth: 8, itemHeight: 6, textStyle: { fontSize: 7.5 } },
        grid: { left: 2, right: 4, top: 18, bottom: 0, containLabel: true },
        xAxis: Object.assign({ type: 'category', data: s.cats }, AX, { axisLabel: { fontSize: 7, color: '#334155', interval: 0 } }),
        yAxis: { type: 'value', show: false },
        series: series.map(function (x) {
          return { name: x.name, type: 'bar', stack: 'a', barMaxWidth: 26, itemStyle: { color: x.color },
            label: { show: true, fontSize: 8.5, fontWeight: 800, color: '#fff', textShadowColor: 'rgba(0,0,0,0.5)', textShadowBlur: 2,
              formatter: function (p) { return p.value >= 3 ? p.value : ''; } }, data: x.vals };
        }) });
    } else if (s.kind === 'stackH') {
      o = Object.assign(base({ legend: 1 }), { legend: { top: 0, itemWidth: 8, itemHeight: 6, textStyle: { fontSize: 7 } },
        xAxis: { type: 'value', show: false }, yAxis: Object.assign({ type: 'category', data: s.cats, inverse: true }, AX, { axisLabel: { fontSize: s.labelSize || 8, color: '#334155', width: s.labelW || 92, overflow: 'truncate' } }),
        series: s.series.map(function (x) {
          return { name: x.name, type: 'bar', stack: 'a', barMaxWidth: 16, itemStyle: { color: x.color },
            label: { show: true, fontSize: 7, color: '#fff', formatter: function (p) { return p.value >= 4 ? p.value : ''; } }, data: x.vals };
        }) });
      o.grid.containLabel = false; o.grid.left = (s.labelW || 92) + 6; o.grid.right = 8; o.grid.bottom = 4;   /* 09/12/2026 (mục 5): nhãn đơn vị dài bị cắt mép trái */
    } else if (s.kind === 'pyramid') {
      o = Object.assign(base({ legend: 1 }), { legend: { top: 0, itemWidth: 8, itemHeight: 6, textStyle: { fontSize: 7 } },
        xAxis: { type: 'value', show: false }, yAxis: Object.assign({ type: 'category', data: s.cats }, AX),
        series: [
          { name: 'Nam', type: 'bar', stack: 'g', barMaxWidth: 14, itemStyle: { color: C.lam }, data: s.male.map(function (v) { return -v; }),
            label: { show: true, position: 'left', fontSize: 8.5, fontWeight: 700, formatter: function (p) { return p.value ? -p.value : ''; } } },
          { name: 'Nữ', type: 'bar', stack: 'g', barMaxWidth: 14, itemStyle: { color: C.cam }, data: s.female,
            label: { show: true, position: 'right', fontSize: 8.5, fontWeight: 700, formatter: function (p) { return p.value || ''; } } }] });
    } else if (s.kind === 'trend') {
      o = Object.assign(base({ legend: 1 }), { legend: { top: 0, itemWidth: 10, itemHeight: 6, textStyle: { fontSize: 7.5 } },
        xAxis: Object.assign({ type: 'category', data: s.cats }, AX),
        yAxis: [{ type: 'value', axisLabel: { fontSize: 7 }, splitLine: { lineStyle: { color: '#EEF2F7' } }, max: function (v) { return Math.max(4, Math.ceil(v.max * 2.2)); } },
          { type: 'value', axisLabel: { fontSize: 7 }, splitLine: { show: false }, min: LINE_MIN, max: LINE_MAX }],
        series: [
          { name: 'Tuyển mới', type: 'bar', barMaxWidth: 9, labelLayout: { hideOverlap: true }, itemStyle: { color: C.luc, borderRadius: [2, 2, 0, 0] }, data: s.hires,
            label: { show: true, position: 'top', fontSize: 8, fontWeight: 700, formatter: function (p) { return p.value || ''; } } },
          { name: 'Nghỉ việc', type: 'bar', barMaxWidth: 9, labelLayout: { hideOverlap: true }, itemStyle: { color: C.do, borderRadius: [2, 2, 0, 0] }, data: s.resigns,
            label: { show: true, position: 'top', fontSize: 8, fontWeight: 700, formatter: function (p) { return p.value || ''; } } },
          { name: 'Nhân sự cuối tuần', type: 'line', labelLayout: { hideOverlap: true }, yAxisIndex: 1, data: s.hc, symbolSize: 4, lineStyle: { width: 2, color: C.lam },
            itemStyle: { color: C.lam }, areaStyle: { color: 'rgba(30,71,151,0.08)' },
            label: { show: true, position: 'top', fontSize: 8, color: C.lam, fontWeight: 800 } }] });
    } else {
      /* combo cũ (báo cáo tháng / năm) */
      o = Object.assign(base({ legend: 1 }), { legend: { top: 0, itemWidth: 10, itemHeight: 6, textStyle: { fontSize: 7.5 } },
        xAxis: Object.assign({ type: 'category', data: s.cats }, AX),
        yAxis: [{ type: 'value', axisLabel: { fontSize: 7 }, splitLine: { lineStyle: { color: '#EEF2F7' } } },
          { type: 'value', axisLabel: { fontSize: 7 }, splitLine: { show: false } }],
        series: s.series.map(function (x, i) {
          return i === 0 ? { name: x.name, type: 'bar', data: x.vals, barMaxWidth: 16, itemStyle: { color: C.lam, borderRadius: [2, 2, 0, 0] } }
            : { name: x.name, type: 'line', yAxisIndex: 1, data: x.vals, symbolSize: 4, itemStyle: { color: i === 1 ? C.luc : C.do },
                lineStyle: { width: 1.5, color: i === 1 ? C.luc : C.do }, label: { show: true, fontSize: 7, position: 'top' } };
        }) });
    }
    c.setOption(o);
  }); }
  // nhãn số ECharts tự thêm viền trắng (stroke) cho chữ: Edge in chữ có viền thành Type 3 -> bản PDF bỏ viền chữ
  function unstroke() { document.querySelectorAll('[data-chart] svg text[stroke]').forEach(function (t) { t.removeAttribute('stroke'); t.removeAttribute('stroke-width'); t.removeAttribute('paint-order'); }); }
  if (PDF && document.fonts && document.fonts.load) Promise.all(['400', '700', '900'].map(function (w) { return document.fonts.load(w + ' 8px PdfAverta'); })).then(draw, draw).then(unstroke);
  else {
    draw();
    /* 09/12/2026 (mục 5 chữ đè / cụt): lần vẽ đầu đo nhãn bằng phông dự phòng (Averta chưa nạp xong) -> nhãn trục bị cắt mép. Phông nạp xong thì vẽ lại 1 lần */
    if (document.fonts && document.fonts.ready && document.fonts.status !== 'loaded') document.fonts.ready.then(draw);
  }
})();
