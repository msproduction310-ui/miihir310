/* MS Production — home page */
(function () {
  "use strict";

  var MS = window.MS, UI = window.MSUI;
  var $ = UI.$, $$ = UI.$$, el = UI.el;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var HOME_LIMIT = 9;

  UI.trackSections(["work", "results", "services", "process", "about", "contact"]);

  /* ---------- Editable text from the admin panel ---------- */
  function applyText(settings) {
    if (!settings) return;
    $$("[data-bind]").forEach(function (n) {
      var path = n.getAttribute("data-bind").split(".");
      var v = settings;
      path.forEach(function (k) { v = v && v[k]; });
      if (typeof v === "string" && v.trim()) n.textContent = v;
    });
  }

  function renderServices(services) {
    if (!services || !services.length) return;
    var list = $(".service-list");
    list.innerHTML = "";
    services.forEach(function (s) {
      var li = el("li", { "class": "service" });
      li.appendChild(el("h3", null, s.title));
      if (s.description) li.appendChild(el("p", null, s.description));
      if (s.tags) li.appendChild(el("p", { "class": "service__for" }, s.tags));
      list.appendChild(li);
    });
  }

  function renderProof(settings) {
    var section = $("#results"), track = $("#proof-track"), title = $("#proof-title"), intro = $("#proof-intro");
    if (!section || !track) return;
    var proof = settings && settings.proof || {};
    var clients = Array.isArray(proof.clients) ? proof.clients : [];
    function profileInfo(value) {
      try {
        var url = new URL(String(value || "").trim());
        if (url.protocol !== "https:" || !["instagram.com", "www.instagram.com"].includes(url.hostname.toLowerCase())) return null;
        var handle = url.pathname.split("/").filter(Boolean)[0] || "";
        if (!/^[A-Za-z0-9._]{1,30}$/.test(handle) || ["p", "reel", "reels", "tv", "stories", "explore"].includes(handle.toLowerCase())) return null;
        return { href: "https://www.instagram.com/" + encodeURIComponent(handle) + "/", handle: "@" + handle };
      } catch (_) { return null; }
    }
    clients = clients.filter(function (client) {
      return client && String(client.clientName || "").trim() && profileInfo(client.instagramUrl) &&
        (String(client.resultValue || "").trim() || String(client.description || "").trim());
    });
    if (title) title.textContent = String(proof.heading || "Results from the work").trim();
    if (intro) {
      intro.textContent = String(proof.intro || "").trim();
      intro.hidden = !intro.textContent;
    }
    track.innerHTML = "";
    clients.forEach(function (client) {
      var card = el("li", { "class": "proof-card" });
      var head = el("div", { "class": "proof-card__head" });
      head.appendChild(el("h3", { "class": "proof-card__client" }, String(client.clientName).trim()));
      var profile = profileInfo(client.instagramUrl);
      if (profile) head.appendChild(el("a", {
        "class": "proof-card__profile", href: profile.href, target: "_blank", rel: "noopener noreferrer",
        "aria-label": "Instagram profile for " + String(client.clientName).trim()
      }, profile.handle));
      card.appendChild(head);

      var value = String(client.resultValue || "").trim();
      var label = String(client.resultLabel || "").trim();
      if (value || label) {
        var result = el("div", { "class": "proof-card__result" });
        if (value) result.appendChild(el("strong", { "class": "proof-card__value" }, value));
        if (label) result.appendChild(el("span", { "class": "proof-card__label" }, label));
        card.appendChild(result);
      }
      var description = String(client.description || "").trim();
      if (description) card.appendChild(el("p", { "class": "proof-card__description" }, description));
      var period = String(client.period || "").trim();
      if (period) card.appendChild(el("small", { "class": "proof-card__period" }, period));
      track.appendChild(card);
    });
    section.hidden = clients.length === 0;
    initProofSlider(clients);
  }

  function initProofSlider(clients) {
    var track = $("#proof-track"), controls = $("#proof-controls");
    if (!track || !controls) return;
    var cards = $$(".proof-card", track);
    var previous = $("#proof-prev"), next = $("#proof-next"), toggle = $("#proof-toggle");
    var status = $("#proof-slider-status");
    controls.hidden = cards.length < 2;
    if (cards.length < 2) return;

    var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var pausedByUser = reducedMotion;
    var hovered = false, focused = false, timer = null;

    function nearestIndex() {
      var left = track.getBoundingClientRect().left, closest = 0, distance = Infinity;
      cards.forEach(function (card, index) {
        var nextDistance = Math.abs(card.getBoundingClientRect().left - left);
        if (nextDistance < distance) { closest = index; distance = nextDistance; }
      });
      return closest;
    }
    function go(direction, announce) {
      var current = nearestIndex();
      var targetIndex = (current + direction + cards.length) % cards.length;
      var targetLeft = track.scrollLeft + cards[targetIndex].getBoundingClientRect().left - track.getBoundingClientRect().left;
      track.scrollTo({ left: targetLeft, behavior: reducedMotion ? "auto" : "smooth" });
      if (announce && status) status.textContent = "Showing " + String(clients[targetIndex].clientName || "client") + " result, " + (targetIndex + 1) + " of " + cards.length + ".";
    }
    function tick() { if (!pausedByUser && !hovered && !focused && !document.hidden) go(1, false); }
    function updateTimer() {
      if (timer) window.clearInterval(timer);
      timer = pausedByUser ? null : window.setInterval(tick, 6000);
      toggle.textContent = pausedByUser ? "Play" : "Pause";
      toggle.setAttribute("aria-pressed", String(pausedByUser));
      toggle.setAttribute("aria-label", pausedByUser ? "Play automatic client results" : "Pause automatic client results");
    }

    previous.addEventListener("click", function () { go(-1, true); });
    next.addEventListener("click", function () { go(1, true); });
    toggle.addEventListener("click", function () { pausedByUser = !pausedByUser; updateTimer(); });
    track.addEventListener("mouseenter", function () { hovered = true; });
    track.addEventListener("mouseleave", function () { hovered = false; });
    track.addEventListener("focusin", function () { focused = true; });
    track.addEventListener("focusout", function () { window.setTimeout(function () { focused = track.contains(document.activeElement); }, 0); });
    controls.addEventListener("focusin", function () { focused = true; });
    controls.addEventListener("focusout", function () { window.setTimeout(function () { focused = controls.contains(document.activeElement); }, 0); });
    updateTimer();
  }

  /* ---------- Hero reel ---------- */
  function initReel(items, mode) {
    var reel = $(".reel");
    if (!reel) return;
    var slidesWrap = $(".reel__slides", reel);
    var barsWrap = $(".reel__bars", reel);
    var title = $(".reel__title", reel);
    var pauseBtn = $(".reel__pause", reel);

    if (mode !== "demo") {
      // Live: use real posters, never the samples.
      var withPoster = items.filter(function (i) { return i.poster; });
      var pick = withPoster.filter(function (i) { return i.format === "reel"; }).concat(withPoster.filter(function (i) { return i.format !== "reel"; })).slice(0, 3);
      slidesWrap.innerHTML = "";
      barsWrap.innerHTML = "";
      if (!pick.length) {
        reel.classList.add("is-brand");
        var logo = el("img", { "class": "is-active reel__brand", src: "assets/img/logo-white.webp", alt: "MS Production", width: 818, height: 900 });
        slidesWrap.appendChild(logo);
        if (title) title.textContent = "New work on the way";
        pauseBtn.hidden = true;
        barsWrap.hidden = true;
        reel.classList.add("is-ready");
        return;
      }
      pick.forEach(function (p, k) {
        slidesWrap.appendChild(el("img", { src: p.poster, alt: p.alt || p.title, "data-title": p.title, width: 540, height: 960, "class": k === 0 ? "is-active" : null }));
        var s = el("span"); s.appendChild(el("i")); barsWrap.appendChild(s);
      });
      if (pick.length < 2) { pauseBtn.hidden = true; barsWrap.hidden = true; }
    }
    reel.classList.add("is-ready");

    var slides = $$("img", slidesWrap);
    var bars = $$("span", barsWrap);
    var i = 0;
    var paused = reduceMotion || slides.length < 2;

    function show(n) {
      i = (n + slides.length) % slides.length;
      slides.forEach(function (s, k) { s.classList.toggle("is-active", k === i); });
      if (title) title.textContent = slides[i].getAttribute("data-title") || "";
      if (!bars.length) return;
      bars.forEach(function (b, k) { b.classList.remove("is-active", "is-done"); if (k < i) b.classList.add("is-done"); });
      var bar = bars[i];
      void bar.offsetWidth;
      bar.classList.add(paused ? "is-done" : "is-active");
    }
    bars.forEach(function (b) {
      b.querySelector("i").addEventListener("animationend", function () { if (!paused) show(i + 1); });
    });
    pauseBtn.addEventListener("click", function () {
      if (reduceMotion) { show(i + 1); return; }
      paused = !paused;
      reel.classList.toggle("is-paused", paused);
      pauseBtn.setAttribute("aria-pressed", String(paused));
      pauseBtn.setAttribute("aria-label", paused ? "Play slideshow" : "Pause slideshow");
    });
    if (reduceMotion) {
      pauseBtn.setAttribute("aria-label", "Next slide");
      pauseBtn.removeAttribute("aria-pressed");
      pauseBtn.classList.add("is-step");
    }
    show(0);
  }

  /* ---------- Selected work ---------- */
  function renderWork(items, settings, mode) {
    var grid = $("#work-grid");
    var countEl = $("#work-count");
    var empty = $("#work-empty");
    var featured = items.filter(function (i) { return i.featured; });
    var list = (featured.length ? featured : items).slice(0, HOME_LIMIT);

    grid.innerHTML = "";
    if (!list.length) {
      empty.hidden = false;
      empty.textContent = mode === "offline"
        ? "The portfolio couldn't load right now. Please refresh the page in a moment."
        : "New work is on its way. Check back soon.";
      $("#work-filters").hidden = true;
      $("#work-more").hidden = true;
      return;
    }
    empty.hidden = true;
    var frag = document.createDocumentFragment();
    list.forEach(function (it, idx) { frag.appendChild(UI.buildCard(it, idx)); });
    grid.appendChild(frag);
    $("#work-more").hidden = items.length <= list.length && mode !== "demo";

    var visible = list;
    UI.buildFilters($("#work-filters"), MS.categoriesFor(settings, list), function (cat) {
      var shown = 0;
      visible = [];
      $$(".work-item", grid).forEach(function (li, k) {
        var match = cat === "all" || li.getAttribute("data-category") === cat;
        li.hidden = !match;
        if (match) { shown++; visible.push(list[k]); }
      });
      countEl.textContent = "Showing " + shown + (shown === 1 ? " project" : " projects") + (cat === "all" ? "" : " in " + cat);
    });

    grid.addEventListener("click", function (e) {
      var card = e.target.closest(".work-card");
      if (!card) return;
      var item = list[Number(card.getAttribute("data-index"))];
      UI.openCase(visible, Math.max(0, visible.indexOf(item)), card);
    });
  }

  /* ---------- Contact form ---------- */
  function initForm(mode) {
    var form = $("#contact-form");
    if (!form) return;
    var status = $("#form-status");
    var submit = $("button[type=submit]", form);
    var rules = {
      name: function (v) { return v.trim() ? "" : "Enter your name."; },
      email: function (v) {
        if (!v.trim()) return "Enter your email address.";
        return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? "" : "Enter an email address like name@brand.com.";
      },
      message: function (v) { return v.trim().length >= 10 ? "" : "Tell us a little about the project (at least 10 characters)."; }
    };
    function check(field) {
      var msg = rules[field.name](field.value);
      field.closest(".field").classList.toggle("has-error", !!msg);
      field.setAttribute("aria-invalid", msg ? "true" : "false");
      $("#" + field.id + "-err").textContent = msg;
      return !msg;
    }
    Object.keys(rules).forEach(function (name) {
      var f = form.elements[name];
      f.addEventListener("blur", function () { if (f.value) check(f); });
      f.addEventListener("input", function () { if (f.closest(".field").classList.contains("has-error")) check(f); });
    });

    function mailto(data) {
      var email = UI.contact().email || "";
      var subject = "New project enquiry" + (data.brand ? " from " + data.brand : "");
      var body = ["Name: " + data.name, "Email: " + data.email, "Brand: " + (data.brand || "-"),
        "Service: " + data.service, "Start: " + data.timeline, "", data.message].join("\n");
      window.location.href = "mailto:" + email + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
      status.textContent = "Your email app should open with this message ready to send. If it doesn't, email us at " + (email || "the address on this page") + ".";
      status.classList.add("is-ok");
    }
    function sent(data) {
      form.reset();
      status.textContent = "Enquiry sent. We'll reply to " + data.email + " soon.";
      status.classList.add("is-ok");
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      status.classList.remove("is-ok");
      if (form.elements.website && form.elements.website.value) return; // spam trap
      var firstBad = null;
      Object.keys(rules).forEach(function (name) {
        var f = form.elements[name];
        if (!check(f) && !firstBad) firstBad = f;
      });
      if (firstBad) { status.textContent = "Check the highlighted fields and try again."; firstBad.focus(); return; }

      var data = {
        name: form.elements.name.value.trim(),
        email: form.elements.email.value.trim(),
        brand: form.elements.brand.value.trim(),
        service: form.elements.service.value,
        timeline: form.elements.timeline.value,
        message: form.elements.message.value.trim()
      };

      if (MS.configured) {
        submit.disabled = true;
        status.textContent = "Sending your enquiry…";
        MS.sendEnquiry(data).then(function () { sent(data); })
          .catch(function () { mailto(data); })
          .then(function () { submit.disabled = false; });
        return;
      }
      var endpoint = (window.SITE || {}).formEndpoint;
      if (endpoint) {
        submit.disabled = true;
        status.textContent = "Sending your enquiry…";
        fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(data) })
          .then(function (r) { if (!r.ok) throw new Error(r.status); sent(data); })
          .catch(function () { status.textContent = "The enquiry didn't send. Email us directly at " + (UI.contact().email || "our address above") + "."; })
          .then(function () { submit.disabled = false; });
        return;
      }
      mailto(data);
    });
  }

  /* ---------- Go ---------- */
  initForm();
  MS.getContent().then(function (content) {
    applyText(content.settings);
    renderProof(content.settings);
    UI.applyContact(content.settings);
    UI.applySeo(content.settings);
    renderServices(content.services);
    initReel(content.videos, content.mode);
    renderWork(content.videos, content.settings, content.mode);
    document.documentElement.classList.add("ms-ready");
  });
})();
