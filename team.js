// Team photos: looks for team/<name>.jpg (or .jpeg, .png, .webp).
// People without a photo keep their colored initials circle.
(function () {
  var exts = ['jpg', 'jpeg', 'png', 'webp'];
  [].forEach.call(document.querySelectorAll('.ph img'), function (img) {
    var slug = img.getAttribute('data-slug'), i = 0;
    function next() {
      if (i >= exts.length) { img.remove(); return; }
      img.src = 'team/' + slug + '.' + exts[i++];
    }
    img.addEventListener('error', next);
    next();
  });
})();