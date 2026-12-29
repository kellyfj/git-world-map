const DEFAULT_REPOS = ["cloudflare/workers-sdk"];
const MAX_REPOS = 5;
const FALLBACK_COLORS = ["#38bdf8", "#fb923c", "#a78bfa", "#34d399", "#f472b6"];

const state = {
  repos: [...DEFAULT_REPOS],
  days: 7,
  activeTab: "contributors",
  demoMode: false,
  data: null,
  markers: [],
  markerByKey: new Map(),
};

// DOM references
const el = {
  repoForm: document.getElementById("repo-form"),
  repoInput: document.getElementById("repo-input"),
  activeRepos: document.getElementById("active-repos"),
  refreshBtn: document.getElementById("refresh-btn"),
  demoBtn: document.getElementById("demo-btn"),
  banner: document.getElementById("banner"),
  bannerText: document.getElementById("banner-text"),
  bannerDemoBtn: document.getElementById("banner-demo-btn"),
  bannerCloseBtn: document.getElementById("banner-close-btn"),
  sidebar: document.getElementById("sidebar"),
  sidebarToggle: document.getElementById("sidebar-toggle"),
  sidebarReopen: document.getElementById("sidebar-reopen"),
  statusPill: document.getElementById("status-pill"),
  statCommits: document.getElementById("stat-commits"),
  statCommitsLabel: document.getElementById("stat-commits-label"),
  statContributors: document.getElementById("stat-contributors"),
  statLocations: document.getElementById("stat-locations"),
  statUnlocated: document.getElementById("stat-unlocated"),
  unlocatedBtn: document.getElementById("unlocated-btn"),
  repoLegend: document.getElementById("repo-legend"),
  pendingBar: document.getElementById("pending-bar"),
  pendingText: document.getElementById("pending-text"),
  loadMoreBtn: document.getElementById("load-more-btn"),
  tabContent: document.getElementById("tab-content"),
  metaLine: document.getElementById("meta-line"),
  drawer: document.getElementById("drawer"),
  drawerTitle: document.getElementById("drawer-title"),
  drawerSubtitle: document.getElementById("drawer-subtitle"),
  drawerBody: document.getElementById("drawer-body"),
  drawerClose: document.getElementById("drawer-close"),
  loadingBadge: document.getElementById("loading-badge"),
};

// Initialize Leaflet map
let map = null;
if (window.L) {
  map = window.L.map("map", {
    center: [24, 12],
    zoom: 2.3,
    minZoom: 2,
    maxZoom: 12,
    worldCopyJump: true,
    zoomControl: false,
  });

  window.L.control.zoom({ position: "bottomright" }).addTo(map);
  window.L.tileLayer(
    "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}",
    {
      maxZoom: 16,
      attribution:
        'Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ',
    }
  ).addTo(map);
  window.L.tileLayer(
    "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}",
    {
      maxZoom: 16,
      opacity: 0.9,
    }
  ).addTo(map);
}

function safeUrl(raw) {
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed.toString() : null;
  } catch {
    return null;
  }
}

function initials(name) {
  const parts = String(name || "?")
    .trim()
    .split(/\s+/)
    .slice(0, 2);
  return parts.map((p) => p[0]?.toUpperCase() || "").join("") || "?";
}

function relativeTime(iso) {
  const diffSec = Math.max(0, Math.floor((Date.now() - Date.parse(iso)) / 1000));
  if (diffSec < 60) return "just now";
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

function isRecent24h(iso) {
  return Date.now() - Date.parse(iso) < 24 * 60 * 60 * 1000;
}

function repoColor(repoName) {
  const found = state.data?.repos?.find((r) => r.name.toLowerCase() === repoName?.toLowerCase());
  if (found) return found.color;
  const idx = state.repos.findIndex((r) => r.toLowerCase() === repoName?.toLowerCase());
  return FALLBACK_COLORS[(idx >= 0 ? idx : 0) % FALLBACK_COLORS.length];
}

function makeAvatar(avatarUrl, name) {
  const safe = safeUrl(avatarUrl);
  if (safe) {
    const img = document.createElement("img");
    img.className = "avatar";
    img.src = safe;
    img.alt = name || "Contributor";
    img.loading = "lazy";
    img.referrerPolicy = "no-referrer";
    return img;
  }
  const span = document.createElement("span");
  span.className = "avatar";
  span.textContent = initials(name);
  return span;
}

function showBanner(message, offerDemo = false) {
  el.bannerText.textContent = message;
  el.bannerDemoBtn.classList.toggle("hidden", !offerDemo);
  el.banner.classList.remove("hidden");
}

function hideBanner() {
  el.banner.classList.add("hidden");
}

function setLoading(isLoading) {
  el.loadingBadge.classList.toggle("hidden", !isLoading);
}

function renderRepoChips() {
  el.activeRepos.textContent = "";
  const list = state.demoMode
    ? (state.data?.repos || []).map((r) => r.name)
    : state.repos;

  list.forEach((repo, i) => {
    const chip = document.createElement("span");
    chip.className = "repo-chip";

    const dot = document.createElement("span");
    dot.className = "repo-dot";
    dot.style.background = repoColor(repo) || FALLBACK_COLORS[i % FALLBACK_COLORS.length];
    chip.appendChild(dot);

    const name = document.createElement("span");
    name.textContent = repo;
    chip.appendChild(name);

    if (!state.demoMode && state.repos.length > 1) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "chip-remove";
      btn.title = `Remove ${repo}`;
      btn.setAttribute("aria-label", `Remove ${repo}`);
      btn.textContent = "×";
      btn.addEventListener("click", () => {
        state.repos = state.repos.filter((r) => r !== repo);
        renderRepoChips();
        loadData(false);
      });
      chip.appendChild(btn);
    }

    el.activeRepos.appendChild(chip);
  });
}

function clearMarkers() {
  if (!map) return;
  for (const m of state.markers) {
    map.removeLayer(m);
  }
  state.markers = [];
  state.markerByKey.clear();
}

function renderMarkers(locations) {
  if (!map) return;
  clearMarkers();

  const bounds = [];
  for (const loc of locations) {
    const color = repoColor(loc.primaryRepo);
    const size = Math.round(Math.min(48, Math.max(22, 18 + Math.sqrt(loc.commitCount) * 6)));
    const pulse = isRecent24h(loc.latestCommitAt);

    const node = document.createElement("div");
    node.className = pulse ? "hub-marker pulse" : "hub-marker";
    node.style.width = `${size}px`;
    node.style.height = `${size}px`;
    node.style.background = color;
    node.style.setProperty("--marker-color", color);
    node.style.boxShadow = `0 0 18px ${color}99`;
    node.textContent = String(loc.commitCount);

    const icon = window.L.divIcon({
      className: "hub-marker-wrap",
      html: node,
      iconSize: [size, size],
      iconAnchor: [size / 2, size / 2],
    });

    const marker = window.L.marker([loc.lat, loc.lon], { icon }).addTo(map);

    const tip = document.createElement("div");
    const strong = document.createElement("strong");
    strong.textContent = loc.label;
    tip.appendChild(strong);
    const detail = document.createElement("div");
    detail.textContent = `${loc.commitCount} commit${loc.commitCount === 1 ? "" : "s"} · ${loc.contributorCount} contributor${loc.contributorCount === 1 ? "" : "s"}`;
    tip.appendChild(detail);

    marker.bindTooltip(tip, {
      direction: "top",
      offset: [0, -size / 2],
      className: "hub-tooltip",
    });

    marker.on("click", () => openLocationDrawer(loc));
    state.markers.push(marker);
    state.markerByKey.set(loc.key, marker);
    bounds.push([loc.lat, loc.lon]);
  }

  if (bounds.length > 0) {
    const isMobile = window.innerWidth <= 820;
    map.fitBounds(bounds, {
      paddingTopLeft: isMobile ? [30, 140] : [350, 130],
      paddingBottomRight: isMobile ? [30, Math.round(window.innerHeight * 0.42)] : [50, 40],
      maxZoom: 5,
      animate: true,
    });
  }
}

function buildContributorCard(c) {
  const card = document.createElement("div");
  card.className = "contributor-card";

  const head = document.createElement("div");
  head.className = "card-head";
  head.appendChild(makeAvatar(c.avatarUrl, c.name));

  const info = document.createElement("div");
  info.style.minWidth = "0";
  info.style.flex = "1";

  const profileHref = safeUrl(c.profileUrl);
  if (profileHref) {
    const link = document.createElement("a");
    link.href = profileHref;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = c.login ? `${c.name} (@${c.login})` : c.name;
    info.appendChild(link);
  } else {
    const span = document.createElement("span");
    span.style.fontWeight = "650";
    span.style.fontSize = "13px";
    span.textContent = c.name;
    info.appendChild(span);
  }

  const meta = document.createElement("div");
  meta.className = "card-meta";
  const locPart = c.locationRaw || "No profile location";
  meta.textContent = `${c.commitCount} commit${c.commitCount === 1 ? "" : "s"} · ${locPart}`;
  info.appendChild(meta);

  head.appendChild(info);
  card.appendChild(head);

  if (c.latestCommits && c.latestCommits.length > 0) {
    const ul = document.createElement("ul");
    ul.className = "commit-list";

    for (const commit of c.latestCommits.slice(0, 4)) {
      const li = document.createElement("li");
      li.className = "commit-row";

      const commitHref = safeUrl(commit.url);
      if (commitHref) {
        const a = document.createElement("a");
        a.href = commitHref;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.textContent = commit.message;
        li.appendChild(a);
      } else {
        const span = document.createElement("span");
        span.textContent = commit.message;
        li.appendChild(span);
      }

      const cMeta = document.createElement("div");
      cMeta.className = "commit-meta";
      const dot = document.createElement("span");
      dot.className = "repo-dot";
      dot.style.background = repoColor(commit.repo);
      cMeta.appendChild(dot);
      const txt = document.createElement("span");
      txt.textContent = `${commit.repo} · ${commit.sha} · ${relativeTime(commit.date)}`;
      cMeta.appendChild(txt);
      li.appendChild(cMeta);

      ul.appendChild(li);
    }

    card.appendChild(ul);
  }

  return card;
}

function openLocationDrawer(loc) {
  el.drawerTitle.textContent = loc.label;
  el.drawerSubtitle.textContent = `${loc.commitCount} commit${loc.commitCount === 1 ? "" : "s"} by ${loc.contributorCount} contributor${loc.contributorCount === 1 ? "" : "s"}`;
  el.drawerBody.textContent = "";

  for (const c of loc.contributors) {
    el.drawerBody.appendChild(buildContributorCard(c));
  }

  el.drawer.classList.remove("hidden");
}

function openUnlocatedDrawer() {
  if (!state.data) return;
  const unlocated = state.data.contributors.filter((c) => c.lat === null);
  el.drawerTitle.textContent = "Unlocated Contributors";
  el.drawerSubtitle.textContent = `${unlocated.length} contributor${unlocated.length === 1 ? "" : "s"} without a mappable GitHub location`;
  el.drawerBody.textContent = "";

  if (unlocated.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = "Every contributor in this window is mapped!";
    el.drawerBody.appendChild(empty);
  } else {
    for (const c of unlocated) {
      el.drawerBody.appendChild(buildContributorCard(c));
    }
  }

  el.drawer.classList.remove("hidden");
}

function closeDrawer() {
  el.drawer.classList.add("hidden");
}

function flyToCoords(lat, lon) {
  if (!map || lat === null || lon === null) return;
  const key = `${lat.toFixed(2)},${lon.toFixed(2)}`;
  const targetLoc = state.data?.locations?.find((l) => l.key === key);
  map.flyTo([lat, lon], Math.max(map.getZoom(), 4), { duration: 0.7 });
  if (targetLoc) {
    openLocationDrawer(targetLoc);
  }
}

function renderSidebarList() {
  el.tabContent.textContent = "";
  if (!state.data) return;

  if (state.activeTab === "contributors") {
    const list = state.data.contributors;
    if (list.length === 0) {
      const empty = document.createElement("div");
      empty.className = "empty-state";
      empty.textContent = `No commits found in the last ${state.days} day${state.days === 1 ? "" : "s"}.`;
      el.tabContent.appendChild(empty);
      return;
    }

    for (const c of list) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = c.lat !== null ? "list-item" : "list-item unlocated";
      btn.appendChild(makeAvatar(c.avatarUrl, c.name));

      const body = document.createElement("div");
      body.className = "item-body";

      const title = document.createElement("div");
      title.className = "item-title";
      title.textContent = c.login ? `${c.name}` : c.name;
      body.appendChild(title);

      const sub = document.createElement("div");
      sub.className = "item-sub";
      sub.textContent = c.locationLabel || c.locationRaw || "Location not set";
      body.appendChild(sub);

      btn.appendChild(body);

      const badge = document.createElement("span");
      badge.className = "item-badge";
      badge.textContent = String(c.commitCount);
      btn.appendChild(badge);

      btn.addEventListener("click", () => {
        if (c.lat !== null && c.lon !== null) {
          flyToCoords(c.lat, c.lon);
        } else {
          openUnlocatedDrawer();
        }
      });

      el.tabContent.appendChild(btn);
    }
  } else {
    const commits = state.data.recentCommits;
    if (commits.length === 0) {
      const empty = document.createElement("div");
      empty.className = "empty-state";
      empty.textContent = "No recent commits to display.";
      el.tabContent.appendChild(empty);
      return;
    }

    for (const item of commits) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = item.lat !== null ? "list-item" : "list-item unlocated";

      const dot = document.createElement("span");
      dot.className = "repo-dot";
      dot.style.background = repoColor(item.repo);
      dot.style.marginTop = "4px";
      btn.appendChild(dot);

      const body = document.createElement("div");
      body.className = "item-body";

      const msg = document.createElement("div");
      msg.className = "item-msg";
      msg.textContent = item.message;
      body.appendChild(msg);

      const sub = document.createElement("div");
      sub.className = "item-sub";
      const where = item.locationLabel ? ` · ${item.locationLabel}` : "";
      sub.textContent = `${item.authorName} · ${relativeTime(item.date)}${where}`;
      body.appendChild(sub);

      btn.appendChild(body);

      btn.addEventListener("click", () => {
        if (item.lat !== null && item.lon !== null) {
          flyToCoords(item.lat, item.lon);
        } else {
          const href = safeUrl(item.url);
          if (href) window.open(href, "_blank", "noopener,noreferrer");
        }
      });

      el.tabContent.appendChild(btn);
    }
  }
}

function renderData(data) {
  state.data = data;

  el.statCommits.textContent = String(data.stats.totalCommits);
  const mappedCommits =
    typeof data.stats.mappedCommits === "number"
      ? data.stats.mappedCommits
      : data.locations.reduce((sum, l) => sum + l.commitCount, 0);
  el.statCommitsLabel.textContent = `Commits (${mappedCommits} mapped)`;
  el.statContributors.textContent = String(data.stats.totalContributors);
  el.statLocations.textContent = String(data.stats.locationCount);
  el.statUnlocated.textContent = String(data.stats.unlocatedContributors);

  // Status pill
  el.statusPill.className = "status-pill";
  if (data.demo) {
    el.statusPill.classList.add("demo");
    el.statusPill.textContent = "Demo Data";
  } else if (data.cached) {
    el.statusPill.classList.add("cached");
    el.statusPill.textContent = `Cached · ${relativeTime(data.generatedAt)}`;
  } else {
    el.statusPill.classList.add("live");
    el.statusPill.textContent = "Live GitHub";
  }

  // Repo legend
  el.repoLegend.textContent = "";
  const legendNote = document.createElement("div");
  legendNote.className = "legend-note";
  legendNote.textContent = data.demo
    ? `Sample commits · last ${data.days}d`
    : `Default branch commits · last ${data.days}d`;
  el.repoLegend.appendChild(legendNote);

  for (const r of data.repos) {
    const row = document.createElement("div");
    row.className = "legend-item";

    const left = document.createElement("div");
    left.className = "legend-left";
    const dot = document.createElement("span");
    dot.className = "repo-dot";
    dot.style.background = r.color;
    left.appendChild(dot);

    const name = document.createElement("span");
    name.className = "legend-name";
    name.textContent = r.name;
    left.appendChild(name);
    row.appendChild(left);

    const right = document.createElement("span");
    if (r.error) {
      right.className = "legend-err";
      right.textContent = "error";
      right.title = r.error;
    } else {
      right.className = "legend-count";
      right.textContent = `${r.commitCount}${r.truncated ? "+" : ""}`;
    }
    row.appendChild(right);

    el.repoLegend.appendChild(row);
  }

  // Pending enrichment bar (Worker Free tier subrequest-budget aware)
  const pendingTotal = (data.stats.pendingProfiles || 0) + (data.stats.pendingGeocodes || 0);
  if (pendingTotal > 0 && !data.demo) {
    el.pendingText.textContent = `${pendingTotal} more profile/location lookup${pendingTotal === 1 ? "" : "s"} queued`;
    el.pendingBar.classList.remove("hidden");
  } else {
    el.pendingBar.classList.add("hidden");
  }

  // Footer meta line
  if (data.demo) {
    el.metaLine.textContent = "Sample data · Click any repo preset for live GitHub";
  } else if (data.rateLimit && data.rateLimit.remaining !== null) {
    const tokenNote = data.rateLimit.hasToken ? "token" : "no token";
    el.metaLine.textContent = `GitHub quota: ${data.rateLimit.remaining}/${data.rateLimit.limit} (${tokenNote})`;
  } else {
    el.metaLine.textContent = "Press / to add a repo · Esc to close drawer";
  }

  renderRepoChips();
  renderMarkers(data.locations);
  renderSidebarList();
}

async function loadData(refresh = false) {
  hideBanner();
  closeDrawer();
  setLoading(true);
  el.statusPill.className = "status-pill";
  el.statusPill.textContent = state.demoMode ? "Loading demo…" : "Fetching…";

  try {
    const endpoint = state.demoMode
      ? `/api/demo?days=${state.days}`
      : `/api/contributions?repos=${encodeURIComponent(state.repos.join(","))}&days=${state.days}${refresh ? "&refresh=1" : ""}`;

    const res = await fetch(endpoint);
    const payload = await res.json();

    if (!res.ok) {
      throw new Error(payload.error || `Request failed (HTTP ${res.status})`);
    }

    renderData(payload);

    // Show non-fatal notice if one of multiple repos failed
    const failed = (payload.repos || []).filter((r) => r.error);
    if (failed.length > 0) {
      showBanner(failed.map((r) => `${r.name}: ${r.error}`).join(" · "), false);
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load contributions.";
    el.statusPill.className = "status-pill";
    el.statusPill.textContent = "Error";
    showBanner(message, true);
  } finally {
    setLoading(false);
  }
}

function normalizeRepoInput(raw) {
  return raw
    .trim()
    .replace(/^https?:\/\/github\.com\//i, "")
    .replace(/\.git$/i, "")
    .replace(/\/+$/, "");
}

function addRepo(raw) {
  const cleaned = normalizeRepoInput(raw);
  if (!cleaned || !cleaned.includes("/")) {
    showBanner('Enter a repository as "owner/repo" (for example, apache/pulsar).');
    return;
  }
  if (state.demoMode) {
    state.demoMode = false;
    state.repos = [cleaned];
  } else {
    const exists = state.repos.some((r) => r.toLowerCase() === cleaned.toLowerCase());
    if (!exists) {
      if (state.repos.length >= MAX_REPOS) {
        showBanner(`You can plot up to ${MAX_REPOS} repositories at once.`);
        return;
      }
      state.repos.push(cleaned);
    }
  }
  el.repoInput.value = "";
  renderRepoChips();
  loadData(false);
}

// Event listeners
el.repoForm.addEventListener("submit", (e) => {
  e.preventDefault();
  addRepo(el.repoInput.value);
});

el.refreshBtn.addEventListener("click", () => loadData(true));
el.loadMoreBtn.addEventListener("click", () => loadData(true));
el.unlocatedBtn.addEventListener("click", openUnlocatedDrawer);
el.drawerClose.addEventListener("click", closeDrawer);
el.bannerCloseBtn.addEventListener("click", hideBanner);

el.demoBtn.addEventListener("click", () => {
  state.demoMode = true;
  loadData(false);
});

el.bannerDemoBtn.addEventListener("click", () => {
  state.demoMode = true;
  loadData(false);
});

document.querySelectorAll(".preset-btn[data-preset]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const repo = btn.getAttribute("data-preset");
    if (!repo) return;
    if (state.demoMode) {
      state.demoMode = false;
      state.repos = [repo];
      renderRepoChips();
      loadData(false);
    } else {
      addRepo(repo);
    }
  });
});

document.querySelectorAll(".seg-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const days = Number.parseInt(btn.getAttribute("data-days") || "7", 10);
    state.days = days;
    document.querySelectorAll(".seg-btn").forEach((b) => b.classList.toggle("active", b === btn));
    loadData(false);
  });
});

document.querySelectorAll(".tab").forEach((btn) => {
  btn.addEventListener("click", () => {
    state.activeTab = btn.getAttribute("data-tab") || "contributors";
    document.querySelectorAll(".tab").forEach((b) => {
      const active = b === btn;
      b.classList.toggle("active", active);
      b.setAttribute("aria-selected", String(active));
    });
    renderSidebarList();
  });
});

el.sidebarToggle.addEventListener("click", () => {
  el.sidebar.classList.add("hidden");
  el.sidebarReopen.classList.remove("hidden");
});

el.sidebarReopen.addEventListener("click", () => {
  el.sidebar.classList.remove("hidden");
  el.sidebarReopen.classList.add("hidden");
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeDrawer();
    hideBanner();
  } else if (e.key === "/" && document.activeElement !== el.repoInput) {
    e.preventDefault();
    el.repoInput.focus();
  }
});

// Initial load
renderRepoChips();
loadData(false);
