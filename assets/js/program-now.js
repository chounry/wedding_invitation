/* On the wedding days, marks the program event that is happening now.
   Each .tl-item carries data-at, its start in Cambodia time. */
(function () {
  "use strict";
  var CAMBODIA_OFFSET = "+07:00";
  var LONGEST_EVENT_MS = 3 * 60 * 60 * 1000;
  var CHECK_EVERY_MS = 60 * 1000;

  var items = Array.prototype.slice.call(document.querySelectorAll(".tl-item[data-at]"));
  var badge = document.querySelector(".tl-now");
  if (!items.length || !badge) return;

  var starts = items.map(function (item) { return new Date(item.getAttribute("data-at") + CAMBODIA_OFFSET); });

  function endOf(i) {
    var capped = starts[i].getTime() + LONGEST_EVENT_MS;
    return i + 1 < starts.length ? Math.min(capped, starts[i + 1].getTime()) : capped;
  }

  function currentIndex(now) {
    for (var i = starts.length - 1; i >= 0; i--) {
      if (starts[i] <= now) return now < endOf(i) ? i : -1;
    }
    return -1;
  }

  function update() {
    var index = currentIndex(new Date());
    items.forEach(function (item, i) { item.classList.toggle("now", i === index); });
    badge.hidden = index < 0;
    if (index >= 0) items[index].querySelector(".tl-time").after(badge);
  }

  update();
  setInterval(update, CHECK_EVERY_MS);
})();
