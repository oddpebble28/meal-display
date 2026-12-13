/* ============================================================
   touch.js: stop the page bouncing or scrolling when touched.

   Same idea as Our Week: every drag on the page is blocked, so it
   feels like an app, not a web page. Two exceptions:
     - class "scroll-x" (the strip of days): sideways drags scroll it
     - class "scroll-y" (the ingredients list): up-down drags scroll it
   A drag the "wrong" way on those is still blocked, or the whole page
   would bounce.

   (This touchstart listener also makes :active "pressed" styles work on iOS.)
   ============================================================ */

(function () {
  var startX = 0, startY = 0, box = null, way = "", decided = false, allow = false;

  // The nearest scrollable box the touch started in, if any.
  function scrollBoxOf(node) {
    while (node && node.className !== undefined) {
      var c = " " + node.className + " ";
      if (c.indexOf(" scroll-x ") !== -1) { way = "x"; return node; }
      if (c.indexOf(" scroll-y ") !== -1) { way = "y"; return node; }
      node = node.parentNode;
    }
    return null;
  }

  document.addEventListener("touchstart", function (e) {
    var t = e.touches[0];
    startX = t.pageX;
    startY = t.pageY;
    box = scrollBoxOf(e.target);
    decided = false;

    // Old iOS trick: a list scrolled right to its top (or bottom) passes the
    // drag on to the page, which then bounces. Nudging it 1 pixel in
    // stops that.
    if (box && way === "y") {
      var max = box.scrollHeight - box.clientHeight;
      if (max > 0 && box.scrollTop <= 0) { box.scrollTop = 1; }
      else if (max > 0 && box.scrollTop >= max) { box.scrollTop = max - 1; }
    }
  }, false);

  document.addEventListener("touchmove", function (e) {
    if (!box) { e.preventDefault(); return; }
    if (!decided) {
      var t = e.touches[0];
      var dx = Math.abs(t.pageX - startX), dy = Math.abs(t.pageY - startY);
      if (way === "x") { allow = dx >= dy; }
      else { allow = dy > dx && box.scrollHeight > box.clientHeight; }
      decided = true;
    }
    if (!allow) { e.preventDefault(); }
  }, false);
})();
