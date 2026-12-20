/* value47: jump palette and keyboard shortcuts. The site works without this file;
   it only adds faster ways to move around.
   - Cmd/Ctrl K or "/" opens the jump palette (a native <dialog> of plain links).
   - Left / Right switch to the previous / next sibling (BTC ⇄ ETH, Short ⇄ Long term).
   - Esc goes up one level when nothing is open. */
(function () {
  "use strict";
  var data = document.getElementById("v47-pages");
  var pages = [];
  try { pages = data ? JSON.parse(data.textContent) : []; } catch (_) { pages = []; }
  var dlg, input, list, items = [], active = 0;

  function isTyping(el) {
    if (!el) return false;
    var tag = el.tagName;
    return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || el.isContentEditable;
  }

  function words(s) { return String(s).toLowerCase().split(/[^a-z0-9]+/).filter(Boolean); }

  // Each typed word must start a word of the page ("eth lo" finds Ethereum, Long term);
  // pages whose title matches come first, otherwise the site order is kept.
  function score(it, typed) {
    var total = 0;
    for (var j = 0; j < typed.length; j++) {
      var w = typed[j], pre = function (h) { return h.indexOf(w) === 0; };
      if (it.title.some(pre)) total += 2;
      else if (it.hay.some(pre)) total += 1;
      else return -1;
    }
    return total;
  }

  function build() {
    dlg = document.createElement("dialog");
    dlg.className = "palette";
    dlg.setAttribute("aria-label", "Jump to a page");
    dlg.innerHTML =
      '<form method="dialog" class="palette-form" role="search">' +
      '<label class="visually-hidden" for="palette-q">Jump to</label>' +
      '<input id="palette-q" class="palette-input" type="text" autocomplete="off" spellcheck="false" ' +
      'placeholder="Jump to… (try “eth long”)" role="combobox" aria-expanded="true" ' +
      'aria-controls="palette-list" aria-autocomplete="list">' +
      '<kbd class="palette-esc" aria-hidden="true">esc</kbd>' +
      "</form>" +
      '<ul id="palette-list" class="palette-list" role="listbox" aria-label="Pages"></ul>' +
      '<p class="palette-empty" hidden>No page matches.</p>' +
      '<p class="palette-help" aria-hidden="true"><kbd>↑</kbd><kbd>↓</kbd> choose <kbd>↵</kbd> open ' +
      '<span class="sep"></span><kbd>←</kbd><kbd>→</kbd> siblings <kbd>esc</kbd> up a level</p>';
    document.body.appendChild(dlg);
    input = dlg.querySelector("input");
    list = dlg.querySelector("ul");
    pages.forEach(function (p, i) {
      var li = document.createElement("li");
      li.setAttribute("role", "option");
      li.id = "palette-opt-" + i;
      var a = document.createElement("a");
      a.href = p.url;
      a.tabIndex = -1;
      a.innerHTML = '<span class="palette-title"></span><span class="palette-where"></span>';
      a.firstChild.textContent = p.title;
      a.lastChild.textContent = p.where;
      if (p.state) {
        var chip = document.createElement("span");
        chip.className = "chip chip-" + p.state.key;
        chip.innerHTML = '<span aria-hidden="true"></span>';
        chip.firstChild.textContent = p.state.mark;
        chip.appendChild(document.createTextNode(" " + p.state.label));
        a.appendChild(chip);
      }
      if (p.url === location.pathname) li.className = "is-here";
      li.appendChild(a);
      li.addEventListener("mousemove", function () { if (!li.hidden) setActive(visible().indexOf(li)); });
      list.appendChild(li);
      items.push({ li: li, i: i, title: words(p.title),
                   hay: words(p.title + " " + p.where + " " + (p.keys || "")) });
    });
    input.addEventListener("input", filter);
    input.addEventListener("keydown", onInputKey);
    dlg.addEventListener("click", function (ev) { if (ev.target === dlg) dlg.close(); });
    dlg.addEventListener("close", function () { input.value = ""; });
  }

  function visible() {
    return items.filter(function (it) { return !it.li.hidden; })
      .sort(function (a, b) { return a.rank - b.rank; })
      .map(function (it) { return it.li; });
  }

  function setActive(i) {
    var vis = visible();
    vis.forEach(function (li) { li.removeAttribute("aria-selected"); });
    if (!vis.length) { input.removeAttribute("aria-activedescendant"); return; }
    active = (i + vis.length) % vis.length;
    vis[active].setAttribute("aria-selected", "true");
    input.setAttribute("aria-activedescendant", vis[active].id);
    vis[active].scrollIntoView({ block: "nearest" });
  }

  function filter() {
    var typed = words(input.value);
    var shown = 0;
    items.forEach(function (it) {
      var sc = score(it, typed);
      it.li.hidden = sc < 0;
      it.rank = -sc * 1000 + it.i;
      it.li.style.order = it.rank;
      if (sc >= 0) shown++;
    });
    dlg.querySelector(".palette-empty").hidden = shown !== 0;
    setActive(0);
  }

  function onInputKey(ev) {
    if (ev.key === "ArrowDown") { ev.preventDefault(); setActive(active + 1); }
    else if (ev.key === "ArrowUp") { ev.preventDefault(); setActive(active - 1); }
    else if (ev.key === "Enter") {
      ev.preventDefault();
      var li = visible()[active];
      if (li) location.href = li.firstChild.href;
    }
  }

  function open() {
    if (!dlg) build();
    if (dlg.open) return;
    dlg.showModal();
    filter();
    var vis = visible();
    var here = vis.indexOf(list.querySelector(".is-here"));
    setActive(here > -1 ? here : 0);
    input.focus();
  }

  function go(link) { if (link && link.href) location.href = link.href; }

  document.addEventListener("keydown", function (ev) {
    var k = ev.key;
    if ((ev.metaKey || ev.ctrlKey) && !ev.altKey && !ev.shiftKey && (k === "k" || k === "K")) {
      ev.preventDefault();
      if (dlg && dlg.open) dlg.close(); else open();
      return;
    }
    if (ev.metaKey || ev.ctrlKey || ev.altKey || ev.defaultPrevented) return;
    if (dlg && dlg.open) return;
    if (isTyping(document.activeElement)) return;
    if (k === "/") { ev.preventDefault(); open(); return; }
    var focus = document.activeElement;
    var idle = !focus || focus === document.body || focus === document.documentElement;
    if (k === "Escape" && idle) {
      var up = document.querySelectorAll(".crumbs a");
      go(up[up.length - 1]);
      return;
    }
    if ((k === "ArrowLeft" || k === "ArrowRight") && idle && !ev.shiftKey) {
      var sw = document.querySelector(".page-title .switch");
      if (!sw) return;
      var links = Array.prototype.slice.call(sw.querySelectorAll("a"));
      var cur = links.findIndex(function (a) { return a.getAttribute("aria-current") === "page"; });
      if (cur < 0 || links.length < 2) return;
      ev.preventDefault();
      go(links[(cur + (k === "ArrowRight" ? 1 : -1) + links.length) % links.length]);
    }
  });

  // On narrow screens a long trail scrolls sideways; start at its end, where the current page is.
  var trail = document.querySelector(".crumbs ol");
  if (trail && trail.scrollWidth > trail.clientWidth) trail.scrollLeft = trail.scrollWidth;

  var btn = document.querySelector(".jump");
  if (btn && typeof HTMLDialogElement === "function") {
    var mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
    var hint = btn.querySelector(".jump-key");
    if (hint) hint.textContent = mac ? "⌘K" : "Ctrl K";
    btn.hidden = false;
    btn.addEventListener("click", open);
  }
})();
