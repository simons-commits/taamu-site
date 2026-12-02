(() => {
  const root = document.getElementById("vlApp");
  if (!root) return;

  const dataUrl = root.getAttribute("data-src");
  const mode = root.getAttribute("data-mode") || "clips"; // "clips" | "shiurim"
  const filterKey = mode === "shiurim" ? "series" : "topic";
  const allLabel = mode === "shiurim" ? "All Series" : "All Topics";
  const unitSingular = mode === "shiurim" ? "shiur" : "short clip";
  const unitPlural = mode === "shiurim" ? "shiurim" : "short clips";

  const gridEl = document.getElementById("vlGrid");
  const filtersEl = document.getElementById("vlFilters");
  const searchInput = document.getElementById("vlSearch");
  const clearBtn = document.getElementById("vlClear");
  const countEl = document.getElementById("vlCount");

  const modal = document.getElementById("vlModal");
  const modalTitle = document.getElementById("vlModalTitle");
  const modalSub = document.getElementById("vlModalSub");
  const modalFrame = document.getElementById("vlModalFrame");
  const modalExt = document.getElementById("vlModalExt");
  const modalClose = document.getElementById("vlModalClose");

  let allVideos = [];
  let activeFilter = "ALL";
  let searchTerm = "";
  let lastTrigger = null;

  function escHtml(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function openModal(video, triggerEl) {
    if (!modal || !video) return;
    lastTrigger = triggerEl || null;
    modalTitle.textContent = video.title;
    const parts = [];
    if (video[filterKey] && video[filterKey] !== "General") parts.push(video[filterKey]);
    if (video.duration) parts.push(video.duration);
    parts.push("Rabbi Aryeh Royde");
    modalSub.textContent = parts.join(" \u00b7 ");
    modalExt.href = video.watch_url;
    modalFrame.src = video.preview_url;
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    if (history.replaceState) {
      history.replaceState(null, "", "#v=" + encodeURIComponent(video.id));
    }
    if (modalClose) modalClose.focus();
  }

  function closeModal() {
    if (!modal) return;
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    modalFrame.src = "about:blank";
    document.body.style.overflow = "";
    if (history.replaceState && location.hash.startsWith("#v=")) {
      history.replaceState(null, "", location.pathname + location.search);
    }
    if (lastTrigger && typeof lastTrigger.focus === "function") {
      lastTrigger.focus();
    }
  }

  if (modalClose) modalClose.addEventListener("click", closeModal);
  if (modal) {
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeModal();
    });
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal && modal.classList.contains("open")) {
      closeModal();
    }
  });

  function buildFilters() {
    if (!filtersEl) return;
    const counts = new Map();
    for (const v of allVideos) {
      const val = v[filterKey] || "General";
      counts.set(val, (counts.get(val) || 0) + 1);
    }
    // Order: featured/Shabbos first for clips, or JSON-provided series order for shiurim
    const keys = Array.from(counts.keys());
    const pills = [
      { key: "ALL", label: allLabel, n: allVideos.length },
      ...keys.map((k) => ({ key: k, label: k, n: counts.get(k) })),
    ];

    filtersEl.innerHTML = pills
      .map(
        (p) =>
          `<button type="button" class="vl-pill${p.key === activeFilter ? " active" : ""}" data-filter="${escHtml(p.key)}" aria-pressed="${p.key === activeFilter}">${escHtml(p.label)}<span class="vl-pill-n">(${p.n})</span></button>`
      )
      .join("");

    filtersEl.querySelectorAll(".vl-pill").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeFilter = btn.getAttribute("data-filter") || "ALL";
        filtersEl.querySelectorAll(".vl-pill").forEach((b) => {
          const isAct = b === btn;
          b.classList.toggle("active", isAct);
          b.setAttribute("aria-pressed", String(isAct));
        });
        renderGrid();
      });
    });
  }

  function renderGrid() {
    if (!gridEl) return;
    const q = searchTerm.trim().toLowerCase();
    const filtered = allVideos.filter((v) => {
      if (activeFilter !== "ALL" && (v[filterKey] || "General") !== activeFilter) {
        return false;
      }
      if (q) {
        const hay = `${v.title || ""} ${v.series || ""} ${v.topic || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (countEl) {
      const label = filtered.length === 1 ? unitSingular : unitPlural;
      countEl.textContent =
        filtered.length === allVideos.length
          ? `${allVideos.length} ${label}`
          : `Showing ${filtered.length} of ${allVideos.length} ${unitPlural}`;
    }

    if (filtered.length === 0) {
      gridEl.innerHTML = `
        <div class="vl-empty" style="grid-column: 1 / -1;">
          <h3>No matching videos found</h3>
          <p>Try a different keyword or switch back to <strong>${escHtml(allLabel)}</strong>.</p>
        </div>`;
      return;
    }

    const isShiur = mode === "shiurim";
    gridEl.innerHTML = filtered
      .map((v) => {
        const badgeText = v.featured ? "New" : (v[filterKey] && v[filterKey] !== "General" ? v[filterKey] : "");
        const badgeClass = v.featured ? "vl-badge-tl is-new" : "vl-badge-tl";
        const metaParts = [];
        if (v[filterKey] && v[filterKey] !== "General") metaParts.push(v[filterKey]);
        else metaParts.push("Rabbi Aryeh Royde");
        if (v.duration) metaParts.push(v.duration);

        return `
          <article class="vl-card${v.featured ? " is-featured" : ""}">
            <button type="button" class="vl-thumb-btn${isShiur ? " vl-thumb-shiur" : ""}" data-video-id="${escHtml(v.id)}" aria-label="Play ${escHtml(v.title)}">
              ${badgeText ? `<span class="${badgeClass}">${escHtml(badgeText)}</span>` : ""}
              <span class="vl-play-circle" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
              </span>
              ${v.duration ? `<span class="vl-badge-br">${escHtml(v.duration)}</span>` : ""}
            </button>
            <div class="vl-card-body">
              <h3 class="vl-card-title" dir="auto">${escHtml(v.title)}</h3>
              <div class="vl-card-meta">${escHtml(metaParts.join(" \u00b7 "))}</div>
              <div class="vl-card-actions">
                <button type="button" class="vl-watch-btn" data-video-id="${escHtml(v.id)}">Watch Now &#9654;</button>
                <a class="vl-ext-link" href="${escHtml(v.watch_url)}" target="_blank" rel="noopener">Open in Drive &#8599;</a>
              </div>
            </div>
          </article>`;
      })
      .join("");

    gridEl.querySelectorAll("[data-video-id]").forEach((el) => {
      el.addEventListener("click", () => {
        const vid = el.getAttribute("data-video-id");
        const found = allVideos.find((x) => x.id === vid);
        if (found) openModal(found, el);
      });
    });
  }

  if (searchInput) {
    searchInput.addEventListener("input", () => {
      searchTerm = searchInput.value;
      if (clearBtn) clearBtn.classList.toggle("show", searchTerm.length > 0);
      renderGrid();
    });
  }
  if (clearBtn && searchInput) {
    clearBtn.addEventListener("click", () => {
      searchInput.value = "";
      searchTerm = "";
      clearBtn.classList.remove("show");
      searchInput.focus();
      renderGrid();
    });
  }

  fetch(dataUrl, { cache: "no-cache" })
    .then((r) => {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    })
    .then((data) => {
      allVideos = Array.isArray(data.videos) ? data.videos : [];
      document.querySelectorAll(`[data-count="${mode === "shiurim" ? "shiurim" : "clips"}"]`).forEach((el) => {
        el.textContent = String(allVideos.length);
      });
      if (mode === "shiurim" && Array.isArray(data.series)) {
        document.querySelectorAll('[data-count="shiurim-series"]').forEach((el) => {
          el.textContent = String(data.series.length);
        });
      }
      buildFilters();
      renderGrid();

      // Deep-link support: #v=<drive_file_id>
      if (location.hash && location.hash.startsWith("#v=")) {
        const targetId = decodeURIComponent(location.hash.slice(3));
        const found = allVideos.find((x) => x.id === targetId);
        if (found) openModal(found, null);
      }
    })
    .catch(() => {
      if (gridEl) {
        gridEl.innerHTML = `<div class="vl-empty" style="grid-column: 1 / -1;"><h3>Unable to load videos right now</h3><p>Please refresh the page in a moment.</p></div>`;
      }
    });
})();
