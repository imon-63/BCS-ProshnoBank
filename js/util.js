/* ছোট সহায়ক ফাংশন — সব ফাইল এগুলো ব্যবহার করে */
(function () {
  var BN = '০১২৩৪৫৬৭৮৯';
  var U = {};
  U.$ = function (id) { return document.getElementById(id); };
  U.bn = function (n) { return String(n).replace(/\d/g, function (d) { return BN[+d]; }); };
  U.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  /* ইনলাইন মার্কআপ: ==চিহ্নিত== ও **মোটা** */
  U.inl = function (s) {
    return U.esc(s)
      .replace(/==(?!=)(.+?)==/g, '<mark>$1</mark>')
      .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  };
  U.by = function (k, k2) {
    return function (a, b) {
      var x = (a[k] == null ? 999 : a[k]) - (b[k] == null ? 999 : b[k]);
      if (x) return x;
      return String(a[k2] || '').localeCompare(String(b[k2] || ''), 'bn');
    };
  };
  /* হ্যাশ শুধু অক্ষর, সংখ্যা ও হাইফেন নেয় */
  U.toHash = function (id) { return id.replace(/_/g, '-'); };
  U.store = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  U.toast = function (msg) {
    var el = U.$('toast'); if (!el) return;
    el.textContent = msg; el.hidden = false;
    clearTimeout(U.toast._t); U.toast._t = setTimeout(function () { el.hidden = true; }, 2400);
  };
  window.U = U;
})();
