(function () {
  if (window.NativeReelLoaded) return;
  window.NativeReelLoaded = true;

  var RATIO = { RATIO_9_16: "9 / 16", RATIO_1_1: "1 / 1", RATIO_16_9: "16 / 9" };

  function parse(el) {
    if (!el) return null;
    try { return JSON.parse(el.textContent || "null"); } catch (e) { return null; }
  }

  function widgetsFrom(payload, mode) {
    var list = (payload && payload.widgets) || [];
    return list.filter(function (w) {
      if (!w || w.enabled === false || !w.videos || !w.videos.length) return false;
      if (mode === "bubble") return w.layoutStyle === "BUBBLE" || w.placement === "GLOBAL";
      if (mode === "carousel") return w.layoutStyle === "CAROUSEL" || w.placement === "HOMEPAGE";
      return w.layoutStyle !== "BUBBLE";
    });
  }

  function ratioOf(widget) {
    return RATIO[widget.aspectRatio] || "9 / 16";
  }

  function beacon(widgetId, event) {
    try {
      var body = "widgetId=" + encodeURIComponent(widgetId) + "&event=" + encodeURIComponent(event);
      if (navigator.sendBeacon) {
        navigator.sendBeacon("/apps/nativereel/stats?" + body);
      } else {
        fetch("/apps/nativereel/stats?" + body, { method: "POST", keepalive: true, credentials: "same-origin" });
      }
    } catch (e) {}
  }

  function addToCart(product, widgetId) {
    var id = (product.variantGid || "").split("/").pop();
    if (!id) return Promise.resolve();
    beacon(widgetId, "add_to_cart");
    return fetch("/cart/add.js", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ items: [{ id: Number(id), quantity: 1 }] })
    }).then(function () {
      document.documentElement.dispatchEvent(new CustomEvent("nativereel:added"));
    });
  }

  function attachVideo(videoEl, item) {
    if (videoEl.dataset.ready) return;
    videoEl.dataset.ready = "1";
    if (item.hlsUrl && videoEl.canPlayType("application/vnd.apple.mpegurl")) {
      videoEl.src = item.hlsUrl;
    } else if (item.mp4Url) {
      videoEl.src = item.mp4Url;
    } else if (item.hlsUrl) {
      videoEl.src = item.hlsUrl;
    }
  }

  function openPlayer(widget, settings, startIndex) {
    var index = startIndex || 0;
    var modal = document.createElement("div");
    modal.className = "nativereel__modal";
    modal.setAttribute("role", "dialog");
    modal.innerHTML =
      '<div class="nativereel__sheet">' +
      (settings && settings.watermarkEnabled ? '<span class="nativereel__mark">NativeReel</span>' : "") +
      '<video playsinline controls></video>' +
      '<div class="nativereel__bar">' +
      '<button type="button" class="nativereel__btn nativereel__btn--ghost" data-close>Close</button>' +
      '<button type="button" class="nativereel__btn" data-cart hidden>Add to cart</button>' +
      "</div></div>";
    document.body.appendChild(modal);
    var videoEl = modal.querySelector("video");
    var cartBtn = modal.querySelector("[data-cart]");

    function show(i) {
      index = (i + widget.videos.length) % widget.videos.length;
      var item = widget.videos[index];
      videoEl.pause();
      videoEl.removeAttribute("src");
      videoEl.poster = item.posterUrl || "";
      videoEl.muted = false;
      attachVideo(videoEl, item);
      videoEl.play().catch(function () {});
      beacon(widget.id, "play");
      var product = (item.products || [])[0];
      if (product && product.variantGid) {
        cartBtn.hidden = false;
        cartBtn.textContent = product.priceAmount
          ? "Add to cart · " + product.priceAmount
          : "Add to cart";
        cartBtn.onclick = function () { addToCart(product, widget.id); };
      } else {
        cartBtn.hidden = true;
      }
    }

    modal.addEventListener("click", function (ev) {
      if (ev.target === modal || ev.target.hasAttribute("data-close")) {
        videoEl.pause();
        modal.remove();
      }
    });
    videoEl.addEventListener("ended", function () { show(index + 1); });
    show(index);
  }

  function renderCards(root, widget, settings) {
    var track = root.querySelector("[data-nativereel-track]");
    if (!track) return;
    var ratio = ratioOf(widget);
    root.setAttribute("data-ratio", ratio);
    widget.videos.forEach(function (item, i) {
      var card = document.createElement("button");
      card.type = "button";
      card.className = "nativereel__card";
      card.setAttribute("data-ratio", ratio);
      var img = document.createElement("img");
      img.className = "nativereel__media";
      img.alt = widget.name || "Product video";
      img.width = 360;
      img.height = ratio === "1 / 1" ? 360 : ratio === "16 / 9" ? 203 : 640;
      img.loading = "lazy";
      img.decoding = "async";
      if (item.posterUrl) img.src = item.posterUrl;
      var badge = document.createElement("span");
      badge.className = "nativereel__play";
      badge.textContent = widget.autoplayMuted ? "Play" : "Watch";
      card.appendChild(img);
      card.appendChild(badge);
      if (settings && settings.watermarkEnabled) {
        var mark = document.createElement("span");
        mark.className = "nativereel__mark";
        mark.textContent = "NativeReel";
        card.appendChild(mark);
      }
      card.addEventListener("click", function () { openPlayer(widget, settings, i); });
      track.appendChild(card);

      if (widget.autoplayMuted && "IntersectionObserver" in window) {
        var preview = document.createElement("video");
        preview.className = "nativereel__media";
        preview.muted = true;
        preview.playsInline = true;
        preview.loop = true;
        preview.poster = item.posterUrl || "";
        preview.setAttribute("playsinline", "");
        preview.width = img.width;
        preview.height = img.height;
        var io = new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              attachVideo(preview, item);
              preview.play().catch(function () {});
            } else {
              preview.pause();
            }
          });
        }, { rootMargin: "80px" });
        io.observe(card);
        card.insertBefore(preview, badge);
        img.remove();
      }
    });
  }

  function boot(root) {
    var payload = parse(root.querySelector("[data-nativereel-config]"));
    var settings = parse(root.querySelector("[data-nativereel-settings]")) || (payload && payload.settings) || {};
    var mode = root.getAttribute("data-nativereel-mode") || "inline";
    var widgets = widgetsFrom(payload, mode);
    if (!widgets.length) return;
    var widget = widgets[0];
    if (settings.accentColor) root.style.setProperty("--nr-accent", settings.accentColor);

    if (mode === "bubble") {
      var poster = root.querySelector("[data-nativereel-fab-poster]");
      var first = widget.videos[0];
      if (poster && first && first.posterUrl) {
        var img = document.createElement("img");
        img.src = first.posterUrl;
        img.alt = "";
        img.width = 72;
        img.height = 72;
        poster.appendChild(img);
      }
      var open = root.querySelector("[data-nativereel-open]");
      if (open) open.addEventListener("click", function () { openPlayer(widget, settings, 0); });
      return;
    }
    renderCards(root, widget, settings);
  }

  function start() {
    document.querySelectorAll("[data-nativereel]").forEach(boot);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
