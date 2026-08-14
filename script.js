(() => {
  "use strict";

  const projects = Array.isArray(window.PORTFOLIO_PROJECTS) ? window.PORTFOLIO_PROJECTS : [];
  const warframeOwnership = Array.isArray(window.WARFRAME_OWNERSHIP) ? window.WARFRAME_OWNERSHIP : [];
  const warframeAbilities = window.WARFRAME_ABILITIES && typeof window.WARFRAME_ABILITIES === "object"
    ? window.WARFRAME_ABILITIES
    : {};
  const professionalGrid = document.getElementById("professional-grid");
  const personalProjectList = document.getElementById("personal-project-list");

  const accentMap = {
    violet: ["#aa8cff", "rgba(170,140,255,.2)"],
    cyan: ["#7fe2ff", "rgba(127,226,255,.2)"],
    orange: ["#ffbd72", "rgba(255,189,114,.2)"],
    green: ["#73efb2", "rgba(115,239,178,.2)"],
    rose: ["#ff8fa9", "rgba(255,143,169,.2)"],
    blue: ["#87a9ff", "rgba(135,169,255,.2)"]
  };

  function escapeHtml(value) {
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function youtubeIdFromEmbed(embed) {
    try {
      const url = new URL(embed, window.location.href);
      if (!url.hostname.includes("youtube.com") && !url.hostname.includes("youtube-nocookie.com")) return "";
      const parts = url.pathname.split("/").filter(Boolean);
      const embedIndex = parts.indexOf("embed");
      return embedIndex >= 0 ? parts[embedIndex + 1] || "" : "";
    } catch {
      return "";
    }
  }

  function youtubeStartFromEmbed(embed) {
    try {
      const url = new URL(embed, window.location.href);
      const start = url.searchParams.get("start") || url.searchParams.get("t");
      if (!start) return "";
      const seconds = Number.parseInt(start.replace(/s$/i, ""), 10);
      return Number.isFinite(seconds) && seconds > 0 ? String(seconds) : "";
    } catch {
      return "";
    }
  }

  function youtubeLiteMarkup(videoId, title, poster = "", start = "") {
    const safeId = escapeHtml(videoId);
    const safeTitle = escapeHtml(title);
    const safeStart = escapeHtml(start);
    const posterSrc = poster || `https://i.ytimg.com/vi/${safeId}/maxresdefault.jpg`;
    const sdFallback = `https://i.ytimg.com/vi/${safeId}/sddefault.jpg`;
    const hqFallback = `https://i.ytimg.com/vi/${safeId}/hqdefault.jpg`;
    return `
      <div class="youtube-lite" data-youtube-id="${safeId}" data-youtube-title="${safeTitle}"${safeStart ? ` data-youtube-start="${safeStart}"` : ""}>
        <img src="${escapeHtml(posterSrc)}" data-fallback-src="${escapeHtml(sdFallback)}" data-final-fallback-src="${escapeHtml(hqFallback)}" alt="${safeTitle} poster" loading="lazy" referrerpolicy="no-referrer">
        <div class="youtube-lite-overlay">
          <button class="youtube-lite-play" type="button" aria-label="Play ${safeTitle}">
            <span aria-hidden="true">▶</span>
          </button>
        </div>
      </div>`;
  }

  function warframeIconUrl(item) {
    if (item.icon) return item.icon;
    const name = item.name;
    const filename = `${name.replaceAll(" ", "_")}Icon272.png`;
    return `https://wiki.warframe.com/Special:Redirect/file/${encodeURIComponent(filename)}`;
  }

  function warframeAssetSlug(name) {
    return String(name)
      .toLowerCase()
      .replaceAll("&", " ")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }

  function warframeDioramaUrl(item) {
    if (item.diorama) return item.diorama;
    return `https://www-static.warframe.com/images/warframes/diorama/${warframeAssetSlug(item.name)}.webm`;
  }

  function warframeAbilitiesForItem(item) {
    return Array.isArray(warframeAbilities[item.name]) ? warframeAbilities[item.name] : [];
  }

  function warframeAbilityMediaUrl(item, ability) {
    return ability?.video || warframeDioramaUrl(item);
  }

  function warframeAbilityIconUrl(ability) {
    if (ability.icon) return ability.icon;
    const filename = `${String(ability.name || "").replaceAll(" ", "")}130xWhite.png`;
    return `https://wiki.warframe.com/Special:Redirect/file/${encodeURIComponent(filename)}`;
  }

  function warframeAbilitySide(item, ability) {
    if (item.name !== "Sirius & Orion") return "";
    const name = ability?.name || "";
    if (["Gravitic Slash", "Astral Shell", "Event Horizon"].includes(name)) return "orion";
    return "sirius";
  }

  function warframeVisibleAbilities(item, abilities, selectedAbility) {
    if (item.name !== "Sirius & Orion") return abilities.map((ability, index) => ({ ability, index }));
    const activeSide = warframeAbilitySide(item, selectedAbility) || "sirius";
    const sideEntries = abilities
      .map((ability, index) => ({ ability, index }))
      .filter(entry => warframeAbilitySide(item, entry.ability) === activeSide && entry.ability.name !== "Celestial Clash");
    const sharedEntry = abilities
      .map((ability, index) => ({ ability, index }))
      .find(entry => entry.ability.name === "Celestial Clash");
    return sharedEntry ? [...sideEntries, sharedEntry] : sideEntries;
  }

  function warframeSiblingAbilityIndex(item, abilities, selectedAbility) {
    if (item.name !== "Sirius & Orion") return -1;
    const activeSide = warframeAbilitySide(item, selectedAbility) || "sirius";
    const targetSide = activeSide === "sirius" ? "orion" : "sirius";
    return abilities.findIndex(ability => warframeAbilitySide(item, ability) === targetSide);
  }

  function warframeOwnershipMarkup() {
    const items = warframeOwnership.length ? warframeOwnership : [];
    const first = items[0] || {};
    const detailMarkup = first.name ? warframeOwnershipDetailMarkup(first, 0) : "";
    const groups = [
      ["kit", "New Warframes"],
      ["rework", "Reworks"]
    ].map(([kind, label]) => {
      const groupTiles = items
        .map((item, index) => ({ item, index }))
        .filter(entry => entry.item.kind === kind)
        .map(({ item, index }) => warframeTileMarkup(item, index))
        .join("");
      return groupTiles
        ? `<div class="warframe-tile-group" data-warframe-kind="${kind}">
            <h4>${label}</h4>
            <div class="warframe-tile-list">${groupTiles}</div>
          </div>`
        : "";
    }).join("");

    return `
      <div class="warframe-ownership" aria-label="Warframe feature ownership explorer">
        <div class="warframe-grid">${groups}</div>
        <article class="warframe-detail" aria-live="polite">${detailMarkup}</article>
      </div>`;
  }

  function warframeTileMarkup(item, index) {
      const icon = item.unreleased
        ? `<span class="warframe-tile-question" aria-hidden="true">?</span>`
        : `<img src="${escapeHtml(warframeIconUrl(item))}" alt="" loading="lazy" referrerpolicy="no-referrer">`;
      return `
        <button class="warframe-tile${index === 0 ? " active" : ""}" type="button" data-warframe-index="${index}" data-warframe-kind="${escapeHtml(item.kind)}" aria-pressed="${index === 0 ? "true" : "false"}">
          <span class="warframe-tile-icon">${icon}</span>
          <span class="warframe-tile-copy">
            <strong>${escapeHtml(item.name)}</strong>
          </span>
        </button>`;
  }

  function warframeOwnershipDetailMarkup(item, itemIndex) {
    const abilities = warframeAbilitiesForItem(item);
    const link = abilities.length
      ? `<button class="warframe-detail-link warframe-abilities-open" type="button">View abilities</button>`
      : item.url
        ? `<a class="warframe-detail-link" href="${escapeHtml(item.url)}" target="_blank" rel="noreferrer">View abilities <span aria-hidden="true">↗</span></a>`
        : "";
    const release = item.release ? `<span class="warframe-detail-release">${escapeHtml(item.release)}</span>` : "";
    return `
      <div class="warframe-detail-inner" data-warframe-index="${itemIndex}" data-warframe-view="summary">
      <video class="warframe-detail-bg" autoplay muted loop playsinline preload="metadata" aria-hidden="true">
        <source src="${escapeHtml(warframeDioramaUrl(item))}" type="video/webm">
      </video>
      <div class="warframe-detail-shade" aria-hidden="true"></div>
      <div class="warframe-detail-content">
        <button class="warframe-detail-toggle" type="button" aria-label="Toggle ${escapeHtml(item.name)} description" aria-expanded="true">
          <div class="warframe-detail-heading">
            <div>
              <p class="warframe-detail-type">${escapeHtml(item.type)}</p>
              <h4>${escapeHtml(item.name)}</h4>
            </div>
          </div>
          <p class="warframe-detail-description">${escapeHtml(item.description)}</p>
        </button>
        <div class="warframe-detail-actions">
          ${link}
          ${release}
        </div>
      </div>
      </div>
      `;
  }

  function warframeAbilityDetailMarkup(item, itemIndex, abilityIndex = 0) {
    const abilities = warframeAbilitiesForItem(item);
    const ability = abilities[abilityIndex] || abilities[0];
    if (!ability) return warframeOwnershipDetailMarkup(item, itemIndex);
    const visibleAbilities = warframeVisibleAbilities(item, abilities, ability);
    const abilityButtons = visibleAbilities.map(({ ability: entry, index }) => `
      <button class="warframe-ability-button${entry === ability ? " active" : ""}" type="button" data-ability-index="${index}" aria-pressed="${entry === ability ? "true" : "false"}" aria-label="Show ${escapeHtml(entry.name)}" title="${escapeHtml(entry.name)}">
        <img src="${escapeHtml(warframeAbilityIconUrl(entry))}" alt="" loading="lazy" referrerpolicy="no-referrer">
      </button>`).join("");
    const siblingIndex = warframeSiblingAbilityIndex(item, abilities, ability);
    const activeSide = warframeAbilitySide(item, ability);
    const siblingLabel = activeSide === "sirius" ? "Show Orion abilities" : "Show Sirius abilities";
    const swapButton = siblingIndex >= 0
      ? `<button class="warframe-ability-swap" type="button" data-ability-index="${siblingIndex}" aria-label="${siblingLabel}" title="${siblingLabel}" data-tooltip="${siblingLabel}"><span aria-hidden="true">⇄</span></button>`
      : "";
    const poster = ability.poster ? ` poster="${escapeHtml(ability.poster)}"` : "";
    return `
      <div class="warframe-detail-inner" data-warframe-index="${itemIndex}" data-warframe-view="abilities" data-ability-index="${abilityIndex}">
        <video class="warframe-detail-bg" autoplay muted loop playsinline preload="metadata"${poster} aria-hidden="true">
          <source src="${escapeHtml(warframeAbilityMediaUrl(item, ability))}" type="video/webm">
        </video>
        <div class="warframe-detail-shade" aria-hidden="true"></div>
        <button class="warframe-detail-back" type="button" aria-label="Back to ${escapeHtml(item.name)} overview"><span aria-hidden="true">←</span></button>
        <div class="warframe-detail-content warframe-ability-content">
          <button class="warframe-detail-toggle" type="button" aria-label="Toggle ${escapeHtml(ability.name)} description" aria-expanded="true">
            <div class="warframe-detail-heading">
              <h4>${escapeHtml(ability.name)}</h4>
            </div>
            <p class="warframe-detail-description">${escapeHtml(ability.description)}</p>
          </button>
          <div class="warframe-detail-actions">
            <div class="warframe-ability-controls">
              ${swapButton}
              <div class="warframe-ability-strip" aria-label="${escapeHtml(item.name)} abilities">
                ${abilityButtons}
              </div>
            </div>
            ${item.url ? `<a class="warframe-detail-link" href="${escapeHtml(item.url)}" target="_blank" rel="noreferrer">Official ability page <span aria-hidden="true">↗</span></a>` : ""}
          </div>
        </div>
      </div>`;
  }

  function mediaMarkup(project, autoplayPreview = false) {
    const title = escapeHtml(project.title);
    if (project.ownershipGrid) {
      return warframeOwnershipMarkup();
    }
    if (project.video) {
      const attributes = autoplayPreview
        ? 'muted loop playsinline preload="metadata"'
        : 'controls playsinline preload="metadata"';
      return `<video ${attributes} ${project.poster ? `poster="${escapeHtml(project.poster)}"` : ""} aria-label="${title} demo video"><source src="${escapeHtml(project.video)}" type="video/mp4">Your browser does not support HTML video.</video>`;
    }
    if (project.embed) {
      const youtubeId = youtubeIdFromEmbed(project.embed);
      if (youtubeId) {
        return youtubeLiteMarkup(youtubeId, `${project.title} demo video`, project.poster, youtubeStartFromEmbed(project.embed));
      }
      return `<iframe src="${escapeHtml(project.embed)}" title="${title} demo video" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>`;
    }
    if (project.poster) {
      return `<img src="${escapeHtml(project.poster)}" alt="Poster image for ${title}">`;
    }
    return `<div class="media-placeholder"><div class="placeholder-content"><span class="play-icon">▶</span><span>Media coming soon</span></div></div>`;
  }

  function professionalMarkup(project) {
    const [accent, accentSoft] = accentMap[project.accent] || accentMap.cyan;
    const featuredClass = project.featured ? " featured" : "";
    const ownershipClass = project.ownershipGrid ? " ownership-card" : "";
    const metaItems = [project.role, project.year].filter(Boolean);
    const meta = metaItems.length
      ? `<div class="project-meta">${metaItems.map(item => `<span>${escapeHtml(item)}</span>`).join("")}</div>`
      : "";
    const checklist = (project.details || []).length
      ? `<ul class="project-checklist">${project.details.map(detail => `<li>${escapeHtml(detail)}</li>`).join("")}</ul>`
      : "";
    if (project.ownershipGrid) {
      return `
        <article class="project-card reveal${featuredClass}${ownershipClass}" style="--project-accent:${accent};--project-accent-soft:${accentSoft}">
          <div class="project-body ownership-intro">
            <h3>${escapeHtml(project.title)}</h3>
            <p>${escapeHtml(project.summary)}</p>
          </div>
          <div class="project-media ownership-media">${mediaMarkup(project, false)}</div>
          <div class="project-body ownership-details">
            ${meta}
            ${checklist}
          </div>
        </article>`;
    }
    return `
      <article class="project-card reveal${featuredClass}${ownershipClass}" style="--project-accent:${accent};--project-accent-soft:${accentSoft}">
        <div class="project-media">${mediaMarkup(project, false)}</div>
        <div class="project-body">
          ${meta}
          <h3>${escapeHtml(project.title)}</h3>
          <p>${escapeHtml(project.summary)}</p>
          ${checklist}
        </div>
      </article>`;
  }

  function professionalGroupMarkup(group, index) {
    const firstProject = group.projects[0] || {};
    const link = firstProject.groupUrl
      ? `<a class="official-link" href="${escapeHtml(firstProject.groupUrl)}" target="_blank" rel="noreferrer">${escapeHtml(firstProject.groupUrlLabel || "Official website")} <span aria-hidden="true">↗</span></a>`
      : "";
    return `
      <section class="professional-game-group reveal" aria-labelledby="professional-group-${index}">
        <div class="professional-game-heading">
          <div>
            <h2 id="professional-group-${index}">${escapeHtml(group.name)}</h2>
            ${firstProject.studio ? `<p class="section-subtitle">${escapeHtml(firstProject.studio)}</p>` : ""}
          </div>
          ${link}
        </div>
        <div class="project-grid professional-project-grid">
          ${group.projects.map(professionalMarkup).join("")}
        </div>
      </section>`;
  }

  function personalProjectMarkup(project, index) {
    const [accent, accentSoft] = accentMap[project.accent] || accentMap.cyan;
    const tags = (project.tags || []).length
      ? `<div class="project-tags">${project.tags.map(tag => `<span>${escapeHtml(tag)}</span>`).join("")}</div>`
      : "";
    const details = (project.details || []).map(detail => `<li>${escapeHtml(detail)}</li>`).join("");
    return `
      <article class="personal-project-case reveal" style="--project-accent:${accent};--project-accent-soft:${accentSoft};transition-delay:${Math.min(index * 45, 180)}ms">
        <div class="personal-project-copy">
          <h3>${escapeHtml(project.title)}</h3>
          <p class="personal-project-summary">${escapeHtml(project.summary)}</p>
          <ul class="personal-project-details">${details}</ul>
          ${tags}
        </div>
        <div class="personal-project-media">${mediaMarkup(project, false)}</div>
      </article>`;
  }

  function renderProjects() {
    const professionalProjects = projects.filter(project => project.category === "professional");
    const professionalGroups = [];
    const professionalGroupMap = new Map();
    professionalProjects.forEach(project => {
      const groupName = project.professionalGroup || project.title;
      if (!professionalGroupMap.has(groupName)) {
        const group = { name: groupName, projects: [] };
        professionalGroupMap.set(groupName, group);
        professionalGroups.push(group);
      }
      professionalGroupMap.get(groupName).projects.push(project);
    });
    const personalProjects = projects
      .filter(project => project.category !== "professional")
      .sort((a, b) => (a.order ?? 999) - (b.order ?? 999));

    if (professionalGrid) {
      professionalGrid.innerHTML = professionalGroups.map(professionalGroupMarkup).join("");
      const warframeImpact = document.getElementById("warframe-impact");
      const warframeGroup = professionalGrid.querySelector(".professional-game-group");
      if (warframeImpact && warframeGroup) {
        warframeGroup.append(warframeImpact);
      }
    }

    if (personalProjectList) {
      personalProjectList.innerHTML = personalProjects.map(personalProjectMarkup).join("");
    }

    observeReveals();
  }

  const header = document.querySelector(".site-header");
  const hero = document.querySelector(".hero");
  const homeLink = document.querySelector(".brand");
  const navToggle = document.querySelector(".nav-toggle");
  const nav = document.querySelector(".site-nav");

  function syncHeaderState() {
    if (!header) return;
    header.classList.toggle("scrolled", window.scrollY > 20);
    const heroBottom = hero?.getBoundingClientRect().bottom ?? 0;
    const revealPoint = header.offsetHeight + 18;
    header.classList.toggle("identity-visible", heroBottom <= revealPoint);
  }

  syncHeaderState();
  window.addEventListener("scroll", syncHeaderState, { passive: true });
  window.addEventListener("resize", syncHeaderState);
  homeLink?.addEventListener("click", event => {
    event.preventDefault();
    window.scrollTo({
      top: 0,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"
    });
    history.replaceState(null, "", window.location.pathname + window.location.search);
    syncHeaderState();
  });
  function closeNav() {
    nav?.classList.remove("open");
    navToggle?.setAttribute("aria-expanded", "false");
  }

  navToggle?.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    navToggle.setAttribute("aria-expanded", String(open));
  });
  nav?.querySelectorAll("a").forEach(link => link.addEventListener("click", closeNav));
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && nav?.classList.contains("open")) {
      closeNav();
      navToggle?.focus();
    }
  });
  document.addEventListener("click", event => {
    if (!nav?.classList.contains("open")) return;
    if (header?.contains(event.target)) return;
    closeNav();
  });

  function observeReveals() {
    const elements = document.querySelectorAll(".reveal:not(.visible)");
    if (!("IntersectionObserver" in window)) {
      elements.forEach(element => element.classList.add("visible"));
      return;
    }
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    elements.forEach(element => observer.observe(element));
  }

  function initYouTubeLiteEmbeds() {
    document.querySelectorAll(".hero-trailer-lite, .youtube-lite").forEach(trailer => {
      const button = trailer.querySelector(".hero-trailer-play, .youtube-lite-play");
      const videoId = trailer.dataset.youtubeId;
      const start = trailer.dataset.youtubeStart;
      const title = trailer.dataset.youtubeTitle || "Warframe cinematic trailer";

      function loadEmbed() {
        if (trailer.dataset.loaded === "true") return;
        if (!videoId) return;

        const params = new URLSearchParams({
          autoplay: "1",
          rel: "0",
          modestbranding: "1"
        });
        if (start) params.set("start", start);
        if (/^https?:$/.test(window.location.protocol)) {
          params.set("origin", window.location.origin);
        }

        const iframe = document.createElement("iframe");
        iframe.src = `https://www.youtube.com/embed/${encodeURIComponent(videoId)}?${params.toString()}`;
        iframe.title = title;
        iframe.loading = "lazy";
        iframe.referrerPolicy = "strict-origin-when-cross-origin";
        iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
        iframe.allowFullscreen = true;
        trailer.dataset.loaded = "true";
        trailer.replaceChildren(iframe);
      }

      trailer.addEventListener("click", loadEmbed);
      button?.addEventListener("keydown", event => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          loadEmbed();
        }
      });
    });
  }

  function initYouTubeThumbnailFallbacks() {
    document.querySelectorAll(".youtube-lite img[data-fallback-src]").forEach(image => {
      const useFallback = () => {
        const fallbackSrc = image.dataset.fallbackSrc;
        const finalFallbackSrc = image.dataset.finalFallbackSrc;
        if (!fallbackSrc || image.src === fallbackSrc) {
          if (finalFallbackSrc && image.src !== finalFallbackSrc) image.src = finalFallbackSrc;
          return;
        }
        image.src = fallbackSrc;
        image.dataset.fallbackSrc = finalFallbackSrc || "";
      };

      image.addEventListener("error", useFallback);
      if (image.complete && image.naturalWidth <= 120) {
        useFallback();
      } else {
        image.addEventListener("load", () => {
          if (image.naturalWidth <= 120) useFallback();
        }, { once: true });
      }
    });
  }

  function initWarframeOwnership() {
    document.querySelectorAll(".warframe-ownership").forEach(explorer => {
      const detail = explorer.querySelector(".warframe-detail");
      const tiles = [...explorer.querySelectorAll(".warframe-tile")];

      function updateDetail(markup) {
        if (!detail) return;
        detail.innerHTML = markup;
        detail.classList.remove("warframe-detail-updated");
        void detail.offsetWidth;
        detail.classList.add("warframe-detail-updated");
      }

      explorer.addEventListener("error", event => {
        const image = event.target;
        if (!(image instanceof HTMLImageElement)) return;
        if (image.closest(".warframe-tile-icon")) {
          const tile = image.closest(".warframe-tile");
          const name = tile?.querySelector("strong")?.textContent || "?";
          const fallback = document.createElement("span");
          fallback.className = "warframe-tile-fallback";
          fallback.setAttribute("aria-hidden", "true");
          fallback.textContent = name.slice(0, 2).toUpperCase();
          image.replaceWith(fallback);
          return;
        }
        if (image.closest(".warframe-ability-button")) {
          const button = image.closest(".warframe-ability-button");
          const label = button?.getAttribute("aria-label") || "?";
          const fallback = document.createElement("span");
          fallback.className = "warframe-ability-fallback";
          fallback.setAttribute("aria-hidden", "true");
          fallback.textContent = label.replace(/^Show\s+/i, "").slice(0, 2).toUpperCase();
          image.replaceWith(fallback);
        }
      }, true);

      detail?.addEventListener("click", event => {
        const current = detail.querySelector(".warframe-detail-inner");
        const itemIndex = Number(current?.dataset.warframeIndex ?? tiles.find(tile => tile.classList.contains("active"))?.dataset.warframeIndex);
        const item = warframeOwnership[itemIndex];
        if (!item) return;

        const openButton = event.target.closest(".warframe-abilities-open");
        if (openButton) {
          updateDetail(warframeAbilityDetailMarkup(item, itemIndex, 0));
          return;
        }

        const backButton = event.target.closest(".warframe-detail-back");
        if (backButton) {
          updateDetail(warframeOwnershipDetailMarkup(item, itemIndex));
          return;
        }

        const toggleButton = event.target.closest(".warframe-detail-toggle");
        if (toggleButton) {
          const detailInner = toggleButton.closest(".warframe-detail-inner");
          const collapsed = !detailInner?.classList.contains("description-collapsed");
          detailInner?.classList.toggle("description-collapsed", collapsed);
          toggleButton.setAttribute("aria-expanded", String(!collapsed));
          return;
        }

        const abilityButton = event.target.closest(".warframe-ability-button, .warframe-ability-swap");
        if (abilityButton) {
          const abilityIndex = Number(abilityButton.dataset.abilityIndex);
          updateDetail(warframeAbilityDetailMarkup(item, itemIndex, abilityIndex));
        }
      });

      tiles.forEach(tile => {
        tile.addEventListener("click", () => {
          const index = Number(tile.dataset.warframeIndex);
          const item = warframeOwnership[index];
          if (!item || !detail) return;

          tiles.forEach(otherTile => {
            const active = otherTile === tile;
            otherTile.classList.toggle("active", active);
            otherTile.setAttribute("aria-pressed", String(active));
          });
          updateDetail(warframeOwnershipDetailMarkup(item, index));
        });
      });
    });
  }

  renderProjects();
  observeReveals();
  initYouTubeThumbnailFallbacks();
  initYouTubeLiteEmbeds();
  initWarframeOwnership();
})();
