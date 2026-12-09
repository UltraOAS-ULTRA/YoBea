// One blog page for every post: blog.html shows the list, blog.html#post-name shows a post.
// Posts live in posts.js.
(function () {
  var P = window.POSTS || [];
  var root = document.getElementById('blog');
  var title = document.getElementById('bt');
  var lead = document.getElementById('bl');
  var crumbs = document.getElementById('crumbs');
  var LEAD = lead.textContent;

  function render() {
    var slug = decodeURIComponent(location.hash.slice(1));
    var i = P.findIndex(function (p) { return p.slug === slug; });
    if (i < 0) return list();
    var p = P[i], older = P[i + 1], newer = P[i - 1];
    document.title = p.title + ' · YoBea';
    title.textContent = p.title;
    lead.style.display = 'none';
    crumbs.innerHTML = '<a href="index.html">Home</a> / <a href="blog.html">Blog</a> / ' + p.title;
    root.innerHTML =
      '<div class="prose"><p class="meta"><span class="tag">' + p.tag + '</span> &nbsp; ' + p.date + ' · Posted by anikamohan</p>' +
      p.body +
      '<div class="pnav">' +
        (older ? '<a href="#' + older.slug + '">&larr; ' + older.title + '</a>' : '<span></span>') +
        (newer ? '<a href="#' + newer.slug + '" style="text-align:right">' + newer.title + ' &rarr;</a>' : '') +
      '</div><p><a href="blog.html">&larr; All posts</a></p></div>';
    window.scrollTo(0, 0);
  }

  function list() {
    document.title = 'Blog · YoBea';
    title.textContent = 'Blog';
    lead.style.display = '';
    lead.textContent = LEAD;
    crumbs.innerHTML = '';
    root.innerHTML = '<div class="plist">' + P.map(function (p) {
      return '<a class="post" href="#' + p.slug + '"><span class="tag">' + p.tag + '</span> <span class="meta">&nbsp;' + p.date +
        '</span><h2>' + p.title + '</h2><p>' + p.excerpt + '</p></a>';
    }).join('') + '</div>';
  }

  window.addEventListener('hashchange', render);
  render();
})();