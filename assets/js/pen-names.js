/* The hero names are written by pen once the invitation opens: each word's outline
   is drawn, then filled with ink, and the real text takes over again. */
(function () {
  "use strict";
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var names = document.querySelector(".hero .names");
  if (!names || !window.CSS || !CSS.supports("stroke-dashoffset", "1px")) return;

  var SVG_NS = "http://www.w3.org/2000/svg";
  var START_DELAY_MS = 450;
  var WORD_GAP_MS = 420;
  var DRAW_MS = 1700;
  var FILL_MS = 700;
  var measureCtx = document.createElement("canvas").getContext("2d");
  var svg = null;
  var finishTimer = 0;

  function textNodes(el) {
    var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    var nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    return nodes;
  }

  function fontOf(style) {
    return [style.fontStyle, style.fontWeight, style.fontSize, style.fontFamily].join(" ");
  }

  // a range's box spans the font's ascent + descent, so the baseline sits ascent below its top
  function baselineIn(rect, style) {
    measureCtx.font = fontOf(style);
    var m = measureCtx.measureText("Hg");
    var contentHeight = m.fontBoundingBoxAscent + m.fontBoundingBoxDescent;
    return rect.top + (rect.height - contentHeight) / 2 + m.fontBoundingBoxAscent;
  }

  function words() {
    var origin = names.getBoundingClientRect();
    var list = [];
    textNodes(names).forEach(function (node) {
      var style = getComputedStyle(node.parentElement);
      var match, pattern = /\S+/g;
      while ((match = pattern.exec(node.nodeValue))) {
        var range = document.createRange();
        range.setStart(node, match.index);
        range.setEnd(node, match.index + match[0].length);
        var rect = range.getBoundingClientRect();
        list.push({
          text: match[0], style: style, color: style.color,
          x: rect.left - origin.left, y: baselineIn(rect, style) - origin.top
        });
      }
    });
    return list;
  }

  function wordElement(word, index) {
    var size = parseFloat(word.style.fontSize);
    var outline = size * 7;
    var el = document.createElementNS(SVG_NS, "text");
    el.textContent = word.text;
    el.setAttribute("x", word.x.toFixed(1));
    el.setAttribute("y", word.y.toFixed(1));
    el.style.font = fontOf(word.style);
    el.style.fill = word.color;
    el.style.stroke = word.color;
    el.style.strokeWidth = Math.max(0.8, size / 55).toFixed(2);
    el.style.setProperty("--outline", outline.toFixed(0));
    el.style.setProperty("--start", (index * WORD_GAP_MS) + "ms");
    return el;
  }

  function finish() {
    clearTimeout(finishTimer);
    names.classList.remove("pen");
    if (svg) svg.remove();
    svg = null;
  }

  function write() {
    var list = words();
    if (!list.length) return;
    svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("class", "pen-ink");
    svg.setAttribute("aria-hidden", "true");
    list.forEach(function (word, i) { svg.appendChild(wordElement(word, i)); });
    svg.style.setProperty("--draw", DRAW_MS + "ms");
    svg.style.setProperty("--fill", FILL_MS + "ms");
    names.appendChild(svg);
    names.classList.add("pen");
    finishTimer = setTimeout(finish, (list.length - 1) * WORD_GAP_MS + DRAW_MS + FILL_MS);
  }

  function begin() {
    document.fonts.ready.then(function () {
      setTimeout(function () {
        try { write(); } catch (e) { finish(); }
      }, START_DELAY_MS);
    });
  }

  document.addEventListener("invite:lang", finish);
  var widthAtStart = innerWidth;
  window.addEventListener("resize", function () { if (innerWidth !== widthAtStart) finish(); });
  if (document.body.classList.contains("opened")) begin();
  else document.addEventListener("invite:open", begin, { once: true });
})();
