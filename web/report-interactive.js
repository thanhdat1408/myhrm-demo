/* Báo cáo tuần - chế độ xem trong phần mềm (?edit=1):
   - thu phóng trang A4 vừa khung xem trước (chỉ trên màn hình, bản in không đổi)
   - gõ trực tiếp mục V (ô nhận xét + bảng Tình trạng dự án), tự lưu SQL ~1 giây sau lần gõ cuối
   - nút "Ẩn" trên dòng biến động nhân sự -> lưu SQL, tải lại; hiện lại dòng từ thanh công cụ của màn hình Báo cáo */
(function () {
  var body = document.body;
  var api = body.getAttribute('data-api');
  var editing = body.getAttribute('data-edit') === '1';
  function tell(msg) { try { window.parent.postMessage(msg, window.location.origin); } catch (e) { /* bỏ qua */ } }

  function fit() {
    body.style.zoom = '';
    var pg = document.querySelector('.page');
    if (!pg) return;
    var w = pg.getBoundingClientRect().width + 24;
    body.style.zoom = String(Math.max(0.2, Math.min(1, window.innerWidth / w)));
  }
  window.addEventListener('resize', fit);
  fit();

  function put(url, data) {
    return fetch(url, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data), credentials: 'same-origin' })
      .then(function (r) { if (r.status === 401) tell({ type: 'myhrm-unauthorized' }); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
  }

  // ---- ẩn dòng biến động
  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('button.hide') : null;
    if (!b) return;
    var tr = b.closest('tr');
    put(api + '/hidden', { section: tr.getAttribute('data-sec'), rowKey: tr.getAttribute('data-key'), hidden: true })
      .then(function () { tell({ type: 'myhrm-report-changed' }); window.location.reload(); })
      .catch(function (err) { alert('Không ẩn được dòng: ' + err.message); });
  });
  if (!editing) return;

  // ---- tự lưu phần nhập tay
  var pending = {}; var timer = null;
  function flush() {
    var data = pending; pending = {}; timer = null;
    tell({ type: 'myhrm-saving' });
    put(api + '/notes', data)
      .then(function () { tell({ type: 'myhrm-saved', at: new Date().toLocaleTimeString('vi-VN', { hour12: false }) }); })
      .catch(function (err) { tell({ type: 'myhrm-save-error', message: err.message }); });
  }
  function esc(s) {
    return String(s ?? '').replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; });
  }
  function mdToHtml(s) {
    if (s == null) return '';
    var str = esc(s);
    str = str.replace(/\*\*(\s*)([^\s*](?:[\s\S]*?[^\s*])?)(\s*)\*\*/g, '$1<b>$2</b>$3');
    str = str.replace(/(^|[^*])\*(\s*)([^\s*](?:[^*\n]*?[^\s*])?)(\s*)\*(?!\*)/g, '$1$2<b>$3</b>$4');
    str = str.replace(/(^|[^_])_(\s*)([^\s_](?:[^_\n]*?[^\s_])?)(\s*)_(?!_)/g, '$1$2<i>$3</i>$4');
    return str;
  }
  function mdToParas(s) {
    if (!s) return '';
    return String(s).split('\n').map(function (l) { return '<div>' + (mdToHtml(l) || '<br>') + '</div>'; }).join('');
  }
  function htmlToMd(html) {
    if (!html) return '';
    var str = html;
    str = str.replace(/&nbsp;/g, ' ');
    str = str.replace(/<div><br\s*\/?><\/div>/gi, '\n');
    str = str.replace(/<br\s*\/?>/gi, '\n');
    str = str.replace(/<div>/gi, '\n').replace(/<\/div>/gi, '');
    str = str.replace(/<p>/gi, '\n').replace(/<\/p>/gi, '');
    str = str.replace(/<(?:b|strong)[^>]*>([\s\S]*?)<\/(?:b|strong)>/gi, function (_, c) {
      var lead = c.match(/^\s*/)[0];
      var trail = c.match(/\s*$/)[0];
      var text = c.slice(lead.length, c.length - trail.length);
      return text ? (lead + '*' + text + '*' + trail) : c;
    });
    str = str.replace(/<(?:i|em)[^>]*>([\s\S]*?)<\/(?:i|em)>/gi, function (_, c) {
      var lead = c.match(/^\s*/)[0];
      var trail = c.match(/\s*$/)[0];
      var text = c.slice(lead.length, c.length - trail.length);
      return text ? (lead + '_' + text + '_' + trail) : c;
    });
    str = str.replace(/<[^>]+>/g, '');
    str = str.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
    return str.replace(/^\n+/, '').replace(/\n+$/, '');
  }
  function queue(k, v) { pending[k] = v; clearTimeout(timer); timer = setTimeout(flush, 1000); }
  function projectRows() {
    var out = [];
    Array.prototype.forEach.call(document.querySelectorAll('#pages tr'), function (tr) {
      var cells = tr.querySelectorAll('td[data-ps]');
      if (!cells.length) return;
      var r = {};
      Array.prototype.forEach.call(cells, function (td) {
        var f = td.getAttribute('data-ps');
        r[f] = (f === 'status' || f === 'solution') ? htmlToMd(td.innerHTML) : td.innerText.replace(/\n+$/, '');
      });
      out.push(r);
    });
    return out.filter(function (r) { return (r.project || '').trim() || (r.status || '').trim() || (r.solution || '').trim(); });
  }
  function anomRows() {
    var out = [];
    Array.prototype.forEach.call(document.querySelectorAll('#pages table.anom tbody tr'), function (tr) {
      var g = function (k) {
        var c = tr.querySelector('[data-anom="' + k + '"]');
        return c ? c.innerText.replace(/\n+$/, '').trim() : '';
      };
      var id = tr.getAttribute('data-anom-id') || '';
      var r = {
        id: id,
        criteria: g('criteria'),
        content: g('content'),
        qty: g('qty'),
        amt: g('amt'),
        note: g('note')
      };
      if (r.criteria || r.content || r.qty || r.amt || r.note) out.push(r);
    });
    return out;
  }
  function renumber() {
    ['td[data-ps]', 'td[data-oc]', 'td[data-anom]'].forEach(function (sel) {
      var i = 0;
      Array.prototype.forEach.call(document.querySelectorAll('#pages tr'), function (tr) {
        if (!tr.querySelector(sel)) return;
        var c = tr.firstElementChild; i++;
        c.firstChild && c.firstChild.nodeType === 3 ? (c.firstChild.nodeValue = String(i)) : c.insertBefore(document.createTextNode(String(i)), c.firstChild);
      });
    });
  }
  // ---- bảng "Biến động khác": chọn họ tên từ danh mục nhân viên -> tự điền Mã NV, Chức vụ, Đơn vị
  function ocRows() {
    var out = [];
    Array.prototype.forEach.call(document.querySelectorAll('#pages table.oc tbody tr'), function (tr) {
      var g = function (k) {
        var c = tr.querySelector('[data-oc="' + k + '"]');
        if (!c) return '';
        return k === 'note' ? htmlToMd(c.innerHTML) : c.innerText.replace(/\n+$/, '');
      };
      var eid = g('emp_id') || g('employee_code');
      var r = { emp_id: eid, employee_code: eid, full_name: g('full_name'), position: g('position'), unit: g('unit'), note: g('note') };
      if (r.emp_id || r.full_name.trim() || r.note.trim()) out.push(r);
    });
    return out;
  }
  var menu = null, menuFor = null, stimer = null;
  function closeMenu() { if (menu) menu.remove(); menu = null; menuFor = null; }
  function pick(td, p) {
    var tr = td.closest('tr');
    var set = function (k, v) { var c = tr.querySelector('[data-oc="' + k + '"]'); if (c) c.textContent = v || ''; };
    var empId = p.emp_id || p.employee_code || '';
    var pos = p.pos_name || p.job_position_name || '';
    var unit = p.unit_name || p.unit_display_name || '';
    set('emp_id', empId); set('employee_code', empId);
    td.textContent = p.full_name || '';
    set('position', pos); set('unit', unit);
    closeMenu(); queue('other_changes', ocRows());
  }
  // ô gợi ý dùng chung: danh sách hiện ngay dưới ô đang gõ
  function showMenu(td, list, title, sub, onPick) {
    closeMenu();
    if (!list.length) return;
    menu = document.createElement('div'); menu.className = 'oc-menu np'; menuFor = td;
    list.forEach(function (x) {
      var d = document.createElement('div');
      d.innerHTML = '<b></b> <small></small>';
      d.firstChild.textContent = title(x); d.lastChild.textContent = sub(x);
      d.addEventListener('mousedown', function (ev) { ev.preventDefault(); onPick(x); });
      menu.appendChild(d);
    });
    var rc = td.getBoundingClientRect(); var z = parseFloat(body.style.zoom || '1');
    menu.style.left = (rc.left / z + window.scrollX) + 'px'; menu.style.top = (rc.bottom / z + window.scrollY) + 'px';
    document.body.appendChild(menu);
  }
  // họ tên: tìm theo từng từ (không cần đúng thứ tự, không dấu, một phần của từ) - xử lý ở máy chủ
  function search(td) {
    var q = td.innerText.trim();
    if (q.length < 2) { closeMenu(); return; }
    fetch('/api/search?q=' + encodeURIComponent(q), { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (j) {
      showMenu(td, (j.results || []).slice(0, 15), function (p) { return (p.emp_id || p.employee_code || '') + ' - ' + (p.full_name || ''); },
        function (p) { return ' · ' + (p.pos_name || p.job_position_name || '') + ' · ' + (p.unit_name || p.unit_display_name || '') + (p.employment_status === 'RESIGNED' ? ' (đã nghỉ)' : ''); },
        function (p) { pick(td, p); });
    }).catch(function () { closeMenu(); });
  }
  // dự án: gợi ý từ danh mục phòng ban / dự án; không chọn thì giữ nguyên chữ tự gõ
  function searchUnit(td) {
    var q = td.innerText.trim();
    if (q.length < 2) { closeMenu(); return; }
    fetch('/api/lookup/units?q=' + encodeURIComponent(q), { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (j) {
      showMenu(td, (j.results || []).slice(0, 15), function (u) { return u.code; }, function (u) { return ' – ' + (u.name || ''); },
        function (u) { td.textContent = u.code + ' – ' + (u.name || ''); closeMenu(); queue('project_status', projectRows()); });
    }).catch(function () { closeMenu(); });
  }
  document.addEventListener('input', function (e) {
    var el = e.target;
    if (el.hasAttribute && el.hasAttribute('data-field')) queue(el.getAttribute('data-field'), htmlToMd(el.innerHTML));
    else if (el.hasAttribute && el.hasAttribute('data-ps')) {
      queue('project_status', projectRows());
      if (el.getAttribute('data-ps') === 'project') { clearTimeout(stimer); stimer = setTimeout(function () { searchUnit(el); }, 250); }
    }
    else if (el.hasAttribute && el.getAttribute('data-oc') === 'full_name') {
      // gõ tên: xoá phần tự điền cũ, tìm lại trong danh mục
      var tr = el.closest('tr');
      ['emp_id', 'employee_code', 'position', 'unit'].forEach(function (k) { var c = tr.querySelector('[data-oc="' + k + '"]'); if (c) c.textContent = ''; });
      clearTimeout(stimer); stimer = setTimeout(function () { search(el); }, 250);
      queue('other_changes', ocRows());
    } else if (el.hasAttribute && el.getAttribute('data-oc') === 'note') queue('other_changes', ocRows());
    else if (el.hasAttribute && el.hasAttribute('data-anom')) queue('anomaly_rows', anomRows());
  });
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && (e.key === 'b' || e.key === 'B' || e.key === 'i' || e.key === 'I')) {
      var sel = window.getSelection();
      if (sel && sel.rangeCount) {
        var node = sel.anchorNode;
        var editable = node && (node.nodeType === 1 ? node : node.parentElement).closest('[contenteditable="true"]');
        if (editable) {
          e.preventDefault();
          var cmd = (e.key.toLowerCase() === 'b') ? 'bold' : 'italic';
          document.execCommand(cmd, false, null);
          editable.dispatchEvent(new Event('input', { bubbles: true }));
          return;
        }
      }
    }
    if (!menu) return;
    if (e.key === 'Escape') { closeMenu(); return; }
    if (e.key === 'Enter') { var f = menu.querySelector('div'); if (f) { e.preventDefault(); f.dispatchEvent(new MouseEvent('mousedown')); } }
  });
  document.addEventListener('paste', function (e) {
    var editable = e.target && e.target.closest && e.target.closest('[contenteditable="true"]');
    if (!editable) return;
    e.preventDefault();
    var text = (e.clipboardData || window.clipboardData).getData('text/plain') || '';
    document.execCommand('insertText', false, text);
  });
  document.addEventListener('focusout', function (e) {
    if (e.target === menuFor) setTimeout(closeMenu, 150);
    var el = e.target;
    if (el && el.closest && el.closest('[contenteditable="true"]')) {
      var target = el.closest('[contenteditable="true"]');
      var md = htmlToMd(target.innerHTML);
      // 05.04: mục V (.pg) - dựng lại thành đoạn <div> để giữ cách đoạn 4pt
      if (target.classList.contains('pg')) {
        target.innerHTML = mdToParas(md);
      } else if (/\*|_/.test(md)) {
        target.innerHTML = mdToHtml(md);
      }
    }
  });
  // xếp trang lại khi rời ô đang sửa (nội dung dài thêm có thể đẩy sang trang sau)
  // - chỉ xếp lại khi có sửa; giữ nguyên vị trí cuộn, ô đang gõ và con trỏ (không nhảy về đầu trang - MyHRM-04.32)
  var rp = null, dirty = false;
  document.addEventListener('input', function () { dirty = true; });
  function relayout() {
    if (!window.__paginate) return;
    var se = document.scrollingElement || document.documentElement;
    var x = se.scrollLeft, y = se.scrollTop;
    var act = document.activeElement, sel = window.getSelection(), rg = null;
    if (sel && sel.rangeCount) { var r0 = sel.getRangeAt(0); rg = [r0.startContainer, r0.startOffset, r0.endContainer, r0.endOffset]; }
    window.__paginate(); fit();
    se.scrollLeft = x; se.scrollTop = y;
    if (act && act !== document.body && act.isConnected && act.focus) {
      act.focus({ preventScroll: true });
      if (rg && rg[0].isConnected && act.contains(rg[0])) {
        try { var r1 = document.createRange(); r1.setStart(rg[0], rg[1]); r1.setEnd(rg[2], rg[3]); sel.removeAllRanges(); sel.addRange(r1); } catch (e) { /* bỏ qua */ }
      }
    }
  }
  document.addEventListener('focusout', function () {
    clearTimeout(rp);
    rp = setTimeout(function () { if (dirty) { dirty = false; relayout(); } }, 300);
  });

  // ---- 3 ô nhận xét: kéo tay ở cạnh dưới để tăng / giảm chiều cao, lưu SQL (mm) theo tuần
  var PX_MM = 96 / 25.4;
  function layout() {
    var out = {};
    Array.prototype.forEach.call(document.querySelectorAll('#pages .nb[data-field]'), function (nb) {
      var mm = parseFloat(nb.style.minHeight); if (mm) out[nb.getAttribute('data-field')] = mm;
    });
    return out;
  }
  document.addEventListener('mousedown', function (e) {
    var g = e.target.closest ? e.target.closest('.grip') : null;
    if (!g) return;
    e.preventDefault();
    var nb = g.parentNode.querySelector('.nb');
    var z = parseFloat(body.style.zoom) || 1;
    var y0 = e.clientY, h0 = nb.offsetHeight;          // chiều cao CSS px (không phụ thuộc thu phóng); chuột di chuyển theo px màn hình -> chia z
    function mv(ev) {
      var mm = Math.max(8, Math.min(180, (h0 + (ev.clientY - y0) / z) / PX_MM));   // tối thiểu ~2 dòng chữ
      nb.style.minHeight = mm.toFixed(1) + 'mm';
    }
    function up() {
      document.removeEventListener('mousemove', mv); document.removeEventListener('mouseup', up);
      queue('layout', layout());
      relayout();
    }
    document.addEventListener('mousemove', mv); document.addEventListener('mouseup', up);
  });

  function newRow() {
    var tr = document.createElement('tr');
    tr.innerHTML = '<td class="c mut">0<button class="del np" title="Xoá dòng">✕</button></td>' +
      '<td class="pick" contenteditable="plaintext-only" data-ps="project" data-ph="Gõ để chọn dự án…"></td><td contenteditable="true" data-ps="status"></td>' +
      '<td contenteditable="true" data-ps="solution"></td>';
    return tr;
  }
  document.addEventListener('click', function (e) {
    var add = e.target.closest ? e.target.closest('#psAdd') : null;
    if (add) {
      document.querySelectorAll('#pages #psEmpty, #flow #psEmpty').forEach(function (el) { el.style.display = 'none'; });
      document.querySelectorAll('#pages #ps, #flow #ps').forEach(function (el) { el.style.display = ''; });
      var tbodies = document.querySelectorAll('#pages table.ps tbody');
      var tb = tbodies[tbodies.length - 1];
      var tr = newRow(); tb.appendChild(tr); renumber();
      tr.children[1].focus();
      return;
    }
    var addOc = e.target.closest ? e.target.closest('#ocAdd') : null;
    if (addOc) {
      document.querySelectorAll('#pages #ocEmpty, #flow #ocEmpty').forEach(function (el) { el.style.display = 'none'; });
      document.querySelectorAll('#pages #oc, #flow #oc').forEach(function (el) { el.style.display = ''; });
      var tbs = document.querySelectorAll('#pages table.oc tbody');
      var r = document.createElement('tr');
      r.innerHTML = '<td class="c mut">0<button class="del np" title="Xoá dòng">✕</button></td><td class="code" data-oc="emp_id"></td>' +
        '<td class="pick" contenteditable="plaintext-only" data-oc="full_name" data-ph="Gõ tên để chọn…"></td><td data-oc="position"></td>' +
        '<td data-oc="unit"></td><td contenteditable="true" data-oc="note"></td>';
      tbs[tbs.length - 1].appendChild(r); renumber();
      r.children[2].focus();
      return;
    }
    var addAnom = e.target.closest ? e.target.closest('#anomAdd') : null;
    if (addAnom) {
      var anomTbs = document.querySelectorAll('#pages table.anom tbody');
      if (anomTbs.length) {
        var ar = document.createElement('tr');
        ar.setAttribute('data-anom-id', 'custom_' + Date.now());
        ar.innerHTML = '<td class="c mut">0<button class="del np" title="Xoá dòng">✕</button></td>' +
          '<td class="b" contenteditable="plaintext-only" data-anom="criteria" data-ph="Tiêu chí…"></td>' +
          '<td contenteditable="true" data-anom="content" data-ph="Nội dung bất thường…"></td>' +
          '<td class="num" contenteditable="plaintext-only" data-anom="qty" data-ph="-">-</td>' +
          '<td class="num" contenteditable="plaintext-only" data-anom="amt" data-ph="-">-</td>' +
          '<td contenteditable="true" data-anom="note" data-ph="Ghi chú…"></td>';
        anomTbs[anomTbs.length - 1].appendChild(ar); renumber();
        ar.children[1].focus();
        relayout();
      }
      return;
    }
    var del = e.target.closest ? e.target.closest('button.del') : null;
    if (del) {
      var row = del.closest('tr');
      var isOc = !!row.querySelector('[data-oc]');
      var isAnom = !!row.querySelector('[data-anom]');
      row.remove(); renumber();
      if (isOc) {
        var remainingOc = document.querySelectorAll('#pages table.oc tbody tr').length;
        if (remainingOc === 0) {
          document.querySelectorAll('#pages #ocEmpty, #flow #ocEmpty').forEach(function (el) { el.style.display = ''; });
          document.querySelectorAll('#pages #oc, #flow #oc').forEach(function (el) { el.style.display = 'none'; });
        }
        queue('other_changes', ocRows());
      } else if (isAnom) {
        queue('anomaly_rows', anomRows());
      } else {
        var remainingPs = document.querySelectorAll('#pages table.ps tbody tr').length;
        if (remainingPs === 0) {
          document.querySelectorAll('#pages #psEmpty, #flow #psEmpty').forEach(function (el) { el.style.display = ''; });
          document.querySelectorAll('#pages #ps, #flow #ps').forEach(function (el) { el.style.display = 'none'; });
        }
        queue('project_status', projectRows());
      }
      relayout();
    }
  });
})();
