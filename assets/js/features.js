/* Optional page sections. Anything marked data-feature="<name>" is removed while its flag
   here is false; set it to true to bring it back. Load before the other page scripts. */
(function () {
  "use strict";

  var FEATURES = {
    gift: false,
    designs: false
  };

  Object.keys(FEATURES).forEach(function (name) {
    if (FEATURES[name]) return;
    document.querySelectorAll('[data-feature="' + name + '"]').forEach(function (el) { el.remove(); });
  });
})();
