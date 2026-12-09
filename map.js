// Locations map for the home page.
// To add a place, add a line to PLACES: [name, latitude, longitude, optional detail].
// (Right-click a spot in Google Maps and click the numbers to copy its latitude, longitude.)
(function () {
  if (!window.WORLD) return;
  var Wd = window.WORLD, W = Wd.w, H = Wd.h;

  var PLACES = [
    ['Oakville, Ontario', 43.4675, -79.6893],
    ['Bay Area, California', 37.48, -121.95, 'Fremont, Milpitas and San Jose'],
    ['Sacramento, California', 38.5816, -121.4937],
    ['Austin, Texas', 30.2643, -97.7475],
    ['Shreveport, Louisiana', 32.5133, -93.751],
    ['Florida', 28.9445, -82.0336],
    ['Virginia', 37.5408, -77.4339],
    ['England', 52.3815, -0.6762],
    ['Africa', 12.2031, 19.011],
    ['Gurgaon, Haryana', 28.4777, 77.0678],
    ['Jaipur, Rajasthan', 26.9179, 75.8013],
    ['Vidisha, Madhya Pradesh', 23.5249, 77.8087],
    ['Bengaluru, Karnataka', 12.9774, 77.5742],
    ['China', 35.86, 104.1658]
  ];

  var VIEWS = [
    { name: 'World', lon: 8, lat: 20, z: 1 },
    { name: 'North America', lon: -98, lat: 40, z: 2.9 },
    { name: 'India', lon: 78, lat: 21, z: 5.5 }
  ];

  // Natural Earth projection, same as the one used to draw the outline.
  function project(lon, lat) {
    var l = lon * Math.PI / 180, p = lat * Math.PI / 180, p2 = p * p, p4 = p2 * p2;
    var x = l * (0.8707 - 0.131979 * p2 + p4 * (-0.013791 + p4 * (0.003971 * p2 - 0.001529 * p4)));
    var y = p * (1.007226 + p2 * (0.015085 + p4 * (-0.044475 + 0.028874 * p2 - 0.005916 * p4)));
    return [Wd.tx + Wd.k * x, Wd.ty - Wd.k * y];
  }
  window.yobeaProject = project;

  var root = document.getElementById('map-root');
  if (!root) return;
  var NS = 'http://www.w3.org/2000/svg';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Markup
  root.innerHTML =
    '<div class="mapbar" role="group" aria-label="Map view"></div>' +
    '<svg viewBox="0 0 ' + W + ' ' + H + '" role="group" aria-label="Map of Yobea locations">' +
    '<path class="land" d="' + Wd.d + '"/><g class="rings"></g><g class="dots"></g></svg>' +
    '<div class="maptip" role="status"></div>' +
    '<ul class="sr">' + PLACES.map(function (p) { return '<li>' + p[0] + (p[3] ? ' (' + p[3] + ')' : '') + '</li>'; }).join('') + '</ul>';

  var svg = root.querySelector('svg'), dotsG = root.querySelector('.dots'), ringsG = root.querySelector('.rings');
  var bar = root.querySelector('.mapbar'), tip = root.querySelector('.maptip');
  var dots = [], rings = [], active = null;

  PLACES.forEach(function (p, i) {
    var xy = project(p[2], p[1]);
    var ring = document.createElementNS(NS, 'circle');
    ring.setAttribute('class', 'ring');
    ring.setAttribute('cx', xy[0]); ring.setAttribute('cy', xy[1]);
    ring.style.animationDelay = (i % 7) * 0.35 + 's';
    ringsG.appendChild(ring); rings.push(ring);

    var c = document.createElementNS(NS, 'circle');
    c.setAttribute('class', 'dot');
    c.setAttribute('cx', xy[0]); c.setAttribute('cy', xy[1]);
    c.setAttribute('tabindex', '0');
    c.setAttribute('role', 'img');
    c.setAttribute('aria-label', p[0] + (p[3] ? ': ' + p[3] : ''));
    c.addEventListener('mouseenter', function () { show(i); });
    c.addEventListener('focus', function () { show(i); });
    c.addEventListener('mouseleave', hide);
    c.addEventListener('blur', hide);
    c.addEventListener('click', function (e) { e.stopPropagation(); active === i ? hide() : show(i); });
    dotsG.appendChild(c); dots.push(c);
  });

  function show(i) {
    active = i;
    var p = PLACES[i], r = dots[i].getBoundingClientRect(), b = root.getBoundingClientRect();
    tip.innerHTML = '<b>' + p[0] + '</b>' + (p[3] ? '<span>' + p[3] + '</span>' : '');
    tip.style.left = Math.min(Math.max(r.left - b.left + r.width / 2, 70), b.width - 70) + 'px';
    tip.style.top = (r.top - b.top) + 'px';
    tip.classList.add('show');
  }
  function hide() { active = null; tip.classList.remove('show'); }
  document.addEventListener('click', hide);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') hide(); });

  // View / zoom
  var view = { cx: W / 2, cy: H / 2, z: 1 };
  function apply(v) {
    var w = W / v.z, h = H / v.z;
    var x = Math.min(Math.max(v.cx - w / 2, 0), W - w), y = Math.min(Math.max(v.cy - h / 2, 0), H - h);
    svg.setAttribute('viewBox', x + ' ' + y + ' ' + w + ' ' + h);
    var px = (svg.clientWidth || 600) * v.z / W;       // screen pixels per map unit
    var base = Math.max(3.6, Math.min(6.5, (svg.clientWidth || 600) / 150));   // smaller dots on phones
    var r = base / px;
    dots.forEach(function (d) { d.setAttribute('r', r); d.setAttribute('stroke-width', r * 0.35); });
    rings.forEach(function (d) { d.setAttribute('r', r); });
  }
  function goto(i) {
    hide();
    [].forEach.call(bar.children, function (b, j) { b.setAttribute('aria-pressed', i === j); });
    var xy = project(VIEWS[i].lon, VIEWS[i].lat), to = { cx: xy[0], cy: xy[1], z: VIEWS[i].z };
    if (VIEWS[i].z === 1) { to.cx = W / 2; to.cy = H / 2; }
    if (reduce) { view = to; apply(view); return; }
    var from = { cx: view.cx, cy: view.cy, z: view.z }, t0 = null, dur = 700;
    function step(t) {
      if (t0 === null) t0 = t;
      var k = Math.min((t - t0) / dur, 1), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      // zoom in log space so it feels even
      var z = Math.exp(Math.log(from.z) + (Math.log(to.z) - Math.log(from.z)) * e);
      view = { cx: from.cx + (to.cx - from.cx) * e, cy: from.cy + (to.cy - from.cy) * e, z: z };
      apply(view);
      if (k < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  VIEWS.forEach(function (v, i) {
    var b = document.createElement('button');
    b.type = 'button'; b.textContent = v.name;
    b.setAttribute('aria-pressed', i === 0);
    b.addEventListener('click', function () { goto(i); });
    bar.appendChild(b);
  });

  apply(view);
  var rt;
  window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { apply(view); hide(); }, 120); });
})();