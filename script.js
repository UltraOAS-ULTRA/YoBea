// Mobile menu + contact form (mailto) shared by every page
(function () {
  var nav = document.querySelector('header nav');
  var btn = document.querySelector('.menu');
  if (nav && btn) {
    btn.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      btn.setAttribute('aria-expanded', open);
    });
  }
  var f = document.getElementById('cf');
  if (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var n = f.elements.name.value, m = f.elements.email.value, t = f.elements.message.value;
      location.href = 'mailto:yobea.youthbeacon@gmail.com?subject=' +
        encodeURIComponent('Message from ' + n) +
        '&body=' + encodeURIComponent(t + '\n\n' + n + '\n' + m);
    });
  }
})();

// Light / dark toggle. Remembers the choice; otherwise follows the device setting.
(function () {
  var root = document.documentElement;
  var btn = document.querySelector('.theme');
  if (!btn) return;
  var mq = window.matchMedia('(prefers-color-scheme: dark)');
  function current() {
    return root.getAttribute('data-theme') || (mq.matches ? 'dark' : 'light');
  }
  function paint() {
    var dark = current() === 'dark';
    btn.textContent = dark ? '\u2600' : '\u263E';
    btn.setAttribute('aria-pressed', dark);
    btn.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
  }
  btn.addEventListener('click', function () {
    var next = current() === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('yobea-theme', next); } catch (e) {}
    paint();
  });
  if (mq.addEventListener) mq.addEventListener('change', paint);
  paint();
})();

// Typing headline on the home page: types a word, pauses, backspaces it, types the next.
(function () {
  var h1 = document.getElementById('hero-title');
  var tw = h1 && h1.querySelector('.tw');
  var caret = h1 && h1.querySelector('.caret');
  if (!tw) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var words = ['scientist', 'engineer', 'programmer', 'inventor', 'innovator'];
  var TYPE = 85, ERASE = 45, HOLD = 1900, GAP = 350;

  // Reserve the height of the tallest version so the page never jumps while typing.
  function lockHeight() {
    h1.style.minHeight = '';
    var clone = h1.cloneNode(true);
    clone.removeAttribute('id');
    clone.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;min-height:0;width:' + h1.clientWidth + 'px';
    h1.parentNode.appendChild(clone);
    var t = clone.querySelector('.tw'), max = 0;
    words.forEach(function (w) { t.textContent = w; max = Math.max(max, clone.offsetHeight); });
    clone.remove();
    h1.style.minHeight = max + 'px';
  }
  lockHeight();
  var rt;
  window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(lockHeight, 150); });

  var wi = 0, text = words[0];
  function busy(on) { caret.classList.toggle('typing', on); }
  function erase() {
    busy(true);
    if (text.length > 0) {
      text = text.slice(0, -1);
      tw.textContent = text;
      setTimeout(erase, ERASE);
    } else {
      wi = (wi + 1) % words.length;
      busy(false);
      setTimeout(type, GAP);
    }
  }
  function type() {
    busy(true);
    var w = words[wi];
    if (text.length < w.length) {
      text = w.slice(0, text.length + 1);
      tw.textContent = text;
      setTimeout(type, TYPE);
    } else {
      busy(false);
      setTimeout(erase, HOLD);
    }
  }
  setTimeout(erase, HOLD);
})();

// Re-orderable code blocks on the home page. Drag a block up or down: the others
// slide aside to make room, and when you let go it settles into the new spot.
// The first ("when clicked") block is fixed and nothing can go above it.
(function () {
  var stack = document.querySelector('.stack');
  if (!stack || !window.DOMMatrixReadOnly) return;
  var drag = null, settle;

  function offset(el) {
    var m = new DOMMatrixReadOnly(getComputedStyle(el).transform);
    return { x: m.m41, y: m.m42 };
  }

  // Slide every other block to where it would sit if the dragged block were at position q.
  function layout() {
    var list = drag.others.slice();
    list.splice(drag.q, 0, drag.d);
    var t = drag.top0;
    list.forEach(function (it) {
      if (it !== drag.d) it.el.style.transform = 'translate(0,' + (t - it.top) + 'px)';
      it.slot = t;
      t += it.h - 1;   // blocks overlap by 1px
    });
  }

  [].forEach.call(stack.querySelectorAll('.blk'), function (b) {
    if (b.classList.contains('hat')) return;

    b.addEventListener('pointerdown', function (e) {
      if (drag || (e.pointerType === 'mouse' && e.button !== 0)) return;
      clearTimeout(settle);
      var grab = offset(b);                                  // re-grab mid-spring without a jump
      var order = [].slice.call(stack.querySelectorAll('.blk'));
      order.forEach(function (g) { g.style.transition = 'none'; g.style.transform = ''; });
      var info = order.map(function (g) {
        var r = g.getBoundingClientRect();
        return { el: g, top: r.top, h: r.height, left: r.left, right: r.right };
      });
      var d = info.filter(function (i) { return i.el === b; })[0];
      var vw = document.documentElement.clientWidth;
      drag = {
        id: e.pointerId, el: b, d: d,
        others: info.filter(function (i) { return i !== d; }),
        top0: info[0].top, q: info.indexOf(d),
        sx: e.clientX - grab.x, sy: e.clientY - grab.y,
        minX: -d.left, maxX: vw - d.right, x: grab.x, y: grab.y
      };
      b.style.transform = 'translate(' + grab.x + 'px,' + grab.y + 'px)';
      b.style.zIndex = 5;
      stack.classList.add('dragging');
      order.forEach(function (g) { if (g !== b) g.style.transition = ''; });
      layout();
      b.setPointerCapture(e.pointerId);
      e.preventDefault();
    });

    b.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      drag.x = Math.min(Math.max(e.clientX - drag.sx, drag.minX), drag.maxX);
      drag.y = e.clientY - drag.sy;
      b.style.transform = 'translate(' + drag.x + 'px,' + drag.y + 'px)';
      var centre = drag.d.top + drag.y + drag.d.h / 2;
      var q = drag.others.filter(function (o) { return o.top + o.h / 2 < centre; }).length;
      q = Math.max(q, 1);                                    // never above the first block
      if (q !== drag.q) { drag.q = q; layout(); }
    });

    function drop(e) {
      if (!drag || e.pointerId !== drag.id) return;
      var s = drag, all = [].slice.call(stack.querySelectorAll('.blk'));
      drag = null;
      stack.classList.remove('dragging');
      // Commit the new order in the DOM without any visible jump, then let the block settle.
      all.forEach(function (g) { g.style.transition = 'none'; });
      s.others.forEach(function (o) { o.el.style.transform = ''; });
      var ref = s.others[s.q] ? s.others[s.q].el : stack.querySelector('small');
      stack.insertBefore(s.el, ref);
      s.el.style.transform = 'translate(' + s.x + 'px,' + (s.d.top + s.y - s.d.slot) + 'px)';
      void stack.offsetHeight;                               // flush so the next change animates
      all.forEach(function (g) { g.style.transition = ''; });
      s.el.style.transform = '';
      settle = setTimeout(function () { all.forEach(function (g) { g.style.zIndex = ''; }); }, 700);
    }
    b.addEventListener('pointerup', drop);
    b.addEventListener('pointercancel', drop);
  });
})();