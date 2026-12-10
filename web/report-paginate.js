/* Xếp các khối nội dung (#flow > .blk) vào từng trang A4 ngang (spec §7 - Continuous Packing), đo chiều cao THẬT:
   - khối thường (biểu đồ, thẻ, ô nhận xét) giữ nguyên khối, không vừa thì sang trang mới
   - khối .split (bảng) ngắt ngay tại dòng chạm footer; trang sau lặp tiêu đề bảng + "(tiếp theo)"; dòng TỔNG nằm ở phần cuối
   - tiêu đề mục (.keep-next) luôn đi cùng phần đầu của khối kế tiếp
   Gọi lại window.__paginate() để xếp lại (sau khi sửa nội dung trên màn hình). */
(function () {
  var flow = document.getElementById('flow');
  var pagesEl = document.getElementById('pages');
  var blocks = Array.prototype.slice.call(flow.children);
  var sid = 0;
  blocks.forEach(function (b) {
    if (!b.classList.contains('split')) return;
    b.setAttribute('data-src', 's' + (++sid));
    var t = b.querySelector('table');
    b._table = t;
    if (t) {
      b._tbody = t.tBodies[0]; b._tfoot = t.tFoot;
      b._after = []; var n = t.nextElementSibling;
      while (n) { b._after.push(n); n = n.nextElementSibling; }
    }
  });

  function tpl(id) { return document.getElementById(id).content.cloneNode(true); }
  function newPage(first) {
    var pg = document.createElement('div'); pg.className = 'page';
    pg.appendChild(tpl(first ? 'hdFirst' : 'hdNext'));
    var pb = document.createElement('div'); pb.className = 'pb'; pg.appendChild(pb);
    pg.appendChild(tpl('ft'));
    pagesEl.appendChild(pg);
    return pb;
  }
  function over(pb) { return pb.scrollHeight > pb.clientHeight + 1; }
  function contOf(b) {
    var c = b.cloneNode(false); c.removeAttribute('id');
    var sub = b.querySelector('.sub');
    if (sub) { var s = sub.cloneNode(true); var sp = s.querySelector('span'); if (sp) sp.textContent = sp.textContent + ' (tiếp theo)'; c.appendChild(s); }
    var t = b._table.cloneNode(false); t.removeAttribute('id');
    Array.prototype.forEach.call(b._table.children, function (ch) {
      if (ch.tagName === 'COLGROUP' || ch.tagName === 'THEAD') t.appendChild(ch.cloneNode(true));
    });
    t.appendChild(document.createElement('tbody'));
    c.appendChild(t);
    c.classList.add('cont');
    return c;
  }

  function paginate() {
    document.body.classList.add('measuring');
    try { run(); } finally { document.body.classList.remove('measuring'); }
  }
  function run() {
    // gom lại toàn bộ khối và dòng (kể cả dòng thêm / xoá khi sửa trực tiếp) về vị trí gốc
    blocks.forEach(function (b) {
      if (b._table) {
        var rows = Array.prototype.slice.call(document.querySelectorAll('[data-src="' + b.getAttribute('data-src') + '"] tbody > tr'));
        rows.forEach(function (r) { b._tbody.appendChild(r); });
        if (b._tfoot) b._table.appendChild(b._tfoot);
        b._after.forEach(function (a) { b.appendChild(a); });
      }
      flow.appendChild(b);
    });
    pagesEl.innerHTML = '';
    var pb = newPage(true);

    for (var i = 0; i < blocks.length; i++) {
      var b = blocks[i];
      if (b.classList.contains('break-before') && pb.children.length > 0) {
        pb = newPage(false);
      }
      if (b.classList.contains('keep-next')) {
        pb.appendChild(b);
        var nx = blocks[i + 1];
        if (nx && pb.children.length > 1) {
          var probe = nx.cloneNode(true);
          if (nx._table) { var pt = probe.querySelector('tbody'); while (pt && pt.children.length > 1) pt.removeChild(pt.lastElementChild); var pf = probe.querySelector('tfoot'); if (pf) pf.remove(); }
          pb.appendChild(probe);
          var bad = over(pb);
          pb.removeChild(probe);
          if (bad) { pb.removeChild(b); pb = newPage(false); pb.appendChild(b); }
        }
        continue;
      }
      if (!b._table) {
        pb.appendChild(b);
        if (over(pb) && pb.children.length > 1) { pb.removeChild(b); pb = newPage(false); pb.appendChild(b); }
        continue;
      }
      // ---- bảng ngắt dòng
      var rows = Array.prototype.slice.call(b._tbody.children);
      var chunk = b, tb = b._tbody;
      if (b._tfoot) b._tfoot.remove();
      b._after.forEach(function (a) { a.remove(); });
      while (tb.firstChild) tb.removeChild(tb.firstChild);
      pb.appendChild(chunk);
      var idx = 0;
      while (idx < rows.length) {
        tb.appendChild(rows[idx]);
        if (over(pb)) {
          // không để 1 dòng lẻ cuối trang (orphan): mảnh đầu của bảng cần ít nhất 2 dòng, không đủ thì cả bảng sang trang sau
          var pv0 = chunk.previousElementSibling;
          var others = pb.children.length - 1 - (pv0 && pv0.classList.contains('keep-next') ? 1 : 0);
          if (chunk === b && tb.children.length === 2 && rows.length > 1 && others > 0) {
            tb.removeChild(rows[idx]); idx--;
          }
          if (tb.children.length === 1) {
            // đầu bảng + 1 dòng không vừa: sang trang mới (kéo theo tiêu đề mục đứng ngay trước)
            var prev = chunk.previousElementSibling;
            var carry = prev && prev.classList.contains('keep-next') ? prev : null;
            if (pb.children.length - 1 - (carry ? 1 : 0) > 0) {
              pb.removeChild(chunk); if (carry) pb.removeChild(carry);
              pb = newPage(false); if (carry) pb.appendChild(carry); pb.appendChild(chunk); continue;
            }
            idx++; continue;                 // một dòng cao hơn cả trang: để tràn
          }
          tb.removeChild(rows[idx]);
          // không để 1 dòng lẻ sang trang sau (widow): kéo thêm 1 dòng xuống cùng
          if (rows.length - idx === 1 && tb.children.length > 2) { idx--; tb.removeChild(rows[idx]); }
          pb = newPage(false);
          chunk = contOf(b); tb = chunk.querySelector('tbody');
          pb.appendChild(chunk);
          continue;
        }
        idx++;
      }
      // dòng TỔNG + phần sau bảng ở mảnh cuối; không vừa thì kéo theo dòng cuối sang trang mới
      var t = chunk === b ? b._table : chunk.querySelector('table');
      if (b._tfoot) t.appendChild(b._tfoot);
      b._after.forEach(function (a) { chunk.appendChild(a); });
      if (over(pb) && tb.children.length > 1) {
        var last = tb.lastElementChild;
        if (b._tfoot) b._tfoot.remove();
        b._after.forEach(function (a) { a.remove(); });
        tb.removeChild(last);
        pb = newPage(false);
        chunk = contOf(b); tb = chunk.querySelector('tbody'); tb.appendChild(last);
        if (b._tfoot) chunk.querySelector('table').appendChild(b._tfoot);
        b._after.forEach(function (a) { chunk.appendChild(a); });
        pb.appendChild(chunk);
      }
    }
    var pages = pagesEl.querySelectorAll('.page');
    Array.prototype.forEach.call(pages, function (pg, i) { pg.querySelector('.pno').textContent = 'Trang ' + (i + 1) + '/' + pages.length; });
    document.body.setAttribute('data-pages', String(pages.length));
  }
  window.__paginate = paginate;
  paginate();
  // xếp lại khi font Montserrat nạp xong (chiều cao chữ thay đổi)
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { paginate(); });
})();
