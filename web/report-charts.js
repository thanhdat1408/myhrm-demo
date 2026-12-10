/* Vẽ biểu đồ trong báo cáo in (SVG, không hiệu ứng) - dùng chung cho xem trước và PDF. 5 màu chủ đạo. */
(function () {
  var C = { lam: '#1E4797', cam: '#F89522', do: '#EB3537', luc: '#4FA956', xam: '#818182' };
  var PAL = [C.lam, C.cam, C.do, C.luc, C.xam];
  var FONT = "MontserratR, Montserrat, 'Segoe UI', sans-serif";
  function short(v) {
    if (v == null) return '';
    if (Math.abs(v) >= 1e9) return (v / 1e9).toLocaleString('en-US', { maximumFractionDigits: 2 }) + ' tỷ';
    if (Math.abs(v) >= 1e6) return Math.round(v / 1e6).toLocaleString('en-US') + ' tr';
    return v.toLocaleString('en-US');
  }
  var AX = { axisTick: { show: false }, axisLine: { lineStyle: { color: '#CBD5E1' } }, axisLabel: { fontSize: 7.5, color: '#334155' } };
  function base(s) {
    return { animation: false, textStyle: { fontFamily: FONT, fontSize: 8 }, color: PAL,
      grid: { left: 2, right: 8, top: s.legend ? 20 : 12, bottom: 0, containLabel: true } };
  }
  function lbl(pos) { return { show: true, position: pos || 'top', fontSize: 9, fontWeight: 800, color: '#0F172A' }; }
  document.querySelectorAll('[data-chart]').forEach(function (el) {
    var s = JSON.parse(el.getAttribute('data-chart'));
    var c = echarts.init(el, null, { renderer: 'svg' });
    var o;
    if (s.kind === 'bar') {
      o = Object.assign(base(s), { xAxis: Object.assign({ type: 'category', data: s.cats }, AX), yAxis: { type: 'value', show: false },
        series: [{ type: 'bar', barMaxWidth: 22, label: lbl(),
          data: s.vals.map(function (v, i) { return { value: v, itemStyle: { color: s.colors ? s.colors[i % s.colors.length] : C.lam, borderRadius: [2, 2, 0, 0] } }; }) }] });
    } else if (s.kind === 'hbar') {
      o = Object.assign(base(s), { xAxis: { type: 'value', show: false },
        yAxis: Object.assign({ type: 'category', data: s.cats, inverse: true }, AX, { axisLabel: { fontSize: s.labelSize || 7, color: '#334155', width: s.labelW || 170, overflow: 'truncate' } }),
        series: [{ type: 'bar', barMaxWidth: 11, label: lbl('right'), itemStyle: { color: s.colors ? s.colors[0] : C.lam, borderRadius: [0, 2, 2, 0] }, data: s.vals }] });
      o.grid.right = 26;                 // chừa chỗ cho số ở đầu thanh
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
      /* MyHRM-03.19: chữ giữa vòng (vd. tỷ lệ nghỉ việc cả năm) */
      if (s.center) o.title = { text: s.center, subtext: s.centerSub || '', left: '30%', top: '52%', textAlign: 'center', textVerticalAlign: 'middle', itemGap: 1,
        textStyle: { fontSize: 12, fontWeight: 900, color: C.do, fontFamily: FONT }, subtextStyle: { fontSize: 6, fontWeight: 700, color: '#475569', fontFamily: FONT } };
    } else if (s.kind === 'trend12') {
      o = Object.assign(base({ legend: 1 }), { legend: { top: 0, right: 0, itemWidth: 10, itemHeight: 6, textStyle: { fontSize: 7 } },
        grid: { left: 2, right: 4, top: 18, bottom: 0, containLabel: true },
        xAxis: Object.assign({ type: 'category', data: s.cats }, AX),
        yAxis: [{ type: 'value', axisLabel: { fontSize: 6.5 }, splitLine: { lineStyle: { color: '#EEF2F7' } } },
          { type: 'value', axisLabel: { fontSize: 6.5 }, splitLine: { show: false }, min: function (v) { return Math.max(0, Math.floor(v.min * 0.8)); } }],
        series: [
          { name: 'Nhận việc', type: 'bar', barMaxWidth: 9, itemStyle: { color: C.luc, borderRadius: [2, 2, 0, 0] }, data: s.hires,
            label: { show: true, position: 'top', fontSize: 8, fontWeight: 700, formatter: function (p) { return p.value || ''; } } },
          { name: 'Thôi việc', type: 'bar', barMaxWidth: 9, itemStyle: { color: C.do, borderRadius: [2, 2, 0, 0] }, data: s.resigns,
            label: { show: true, position: 'top', fontSize: 8, fontWeight: 700, formatter: function (p) { return p.value || ''; } } },
          { name: 'Tổng nhân sự', type: 'line', yAxisIndex: 1, data: s.hc, symbolSize: 4, connectNulls: false, lineStyle: { width: 2, color: C.lam },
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
        xAxis: { type: 'value', show: false }, yAxis: Object.assign({ type: 'category', data: s.cats, inverse: true }, AX, s.labelSize ? { axisLabel: { fontSize: s.labelSize, color: '#334155' } } : {}),
        series: s.series.map(function (x) {
          return { name: x.name, type: 'bar', stack: 'a', barMaxWidth: 16, itemStyle: { color: x.color },
            label: { show: true, fontSize: 7, color: '#fff', formatter: function (p) { return p.value >= 4 ? p.value : ''; } }, data: x.vals };
        }) });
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
        yAxis: [{ type: 'value', axisLabel: { fontSize: 7 }, splitLine: { lineStyle: { color: '#EEF2F7' } } },
          { type: 'value', axisLabel: { fontSize: 7 }, splitLine: { show: false }, min: function (v) { return Math.max(0, Math.floor(v.min * 0.9)); } }],
        series: [
          { name: 'Tuyển mới', type: 'bar', barMaxWidth: 9, itemStyle: { color: C.luc, borderRadius: [2, 2, 0, 0] }, data: s.hires,
            label: { show: true, position: 'top', fontSize: 8, fontWeight: 700, formatter: function (p) { return p.value || ''; } } },
          { name: 'Nghỉ việc', type: 'bar', barMaxWidth: 9, itemStyle: { color: C.do, borderRadius: [2, 2, 0, 0] }, data: s.resigns,
            label: { show: true, position: 'top', fontSize: 8, fontWeight: 700, formatter: function (p) { return p.value || ''; } } },
          { name: 'Nhân sự cuối tuần', type: 'line', yAxisIndex: 1, data: s.hc, symbolSize: 4, lineStyle: { width: 2, color: C.lam },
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
  });
})();
