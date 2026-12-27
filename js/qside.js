/* ডেস্কটপ: প্রশ্নের প্যানেল শুরুতে লুকানো, নোট পুরো পাতা জুড়ে; ডান কিনারার ট্যাবে চাপলে প্যানেল খোলে, নোট আগের মতো ছোট হয় */
(function () {
  var KEY = 'qb_qside', tab = null;
  function isOpen() { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; } }
  function setOpen(v) {
    try { localStorage.setItem(KEY, v ? '1' : '0'); } catch (e) {}
    document.documentElement.classList.toggle('qside', v);
    paint(); setTimeout(function () { window.dispatchEvent(new Event('resize')); }, 320);
  }
  function count() { var c = document.querySelector('main .notes .chip.t'); return c ? c.textContent.replace(/টি প্রশ্ন.*/, '') : ''; }
  function paint() {
    var qs = document.querySelector('main .panes .qs'), has = !!qs;
    if (!tab) {
      tab = document.createElement('button'); tab.type = 'button'; tab.className = 'qtab';
      tab.addEventListener('click', function () { setOpen(true); });
      document.body.appendChild(tab);
    }
    var n = count(), open = document.documentElement.classList.contains('qside');
    tab.hidden = !has || open || n === '০';
    tab.innerHTML = '<span class="qtab-i">‹</span><span class="qtab-t">প্রশ্ন<br>অনুশীলন</span>' + (n && n !== '০' ? '<b>' + n + '</b>' : '');
    tab.setAttribute('aria-label', 'প্রশ্নের প্যানেল খুলুন');
    if (qs && !qs.querySelector('.qside-x')) {
      var x = document.createElement('button'); x.type = 'button'; x.className = 'qside-x'; x.textContent = 'বন্ধ করুন ›';
      x.setAttribute('aria-label', 'প্রশ্নের প্যানেল বন্ধ করুন'); x.addEventListener('click', function () { setOpen(false); });
      qs.insertBefore(x, qs.firstChild);
    }
  }
  function init() {
    document.documentElement.classList.toggle('qside', isOpen());
    var main = document.querySelector('main');
    if (main) new MutationObserver(function () { paint(); }).observe(main, { childList: true, subtree: true });
    paint();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
