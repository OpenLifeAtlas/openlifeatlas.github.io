(function () {
  "use strict";

  const TIER_INFO = {
    "0": {
      kicker: "Tier 0",
      title: "Root gateway",
      summary:
        "A thin, zero-database front door spanning all life — eukaryotes, bacteria, archaea, and viruses — with cross-kingdom counts and search routing.",
      scope: "All life: Eukaryota (9 supergroups mapped), Bacteria, Archaea, and Viruses",
      hosting: "Single static site polling public manifest.json URLs",
      curation: "Curated tree.json backbone updated by pull request (expanding beyond Eukaryota)",
      chips: [{ label: "OpenLifeAtlas", href: "#top", open: false }],
    },
    "1": {
      kicker: "Tier 1",
      title: "Taxonomic genome portals",
      summary:
        "Broad clade portals tracking species-level assemblies, annotation completeness, reference selection, and outgoing links into specialized domain portals.",
      scope: "Founding clades; expandable via registry.json",
      hosting: "Separate GitHub repos or independent institutional domains",
      curation: "RefSeq/INSDC reconciliation plus living genome indexes",
      chips: [], // populated dynamically from loaded Tier 1 portals
    },
    "2": {
      kicker: "Tier 2",
      title: "Specialized domain portals",
      summary:
        "Deep living-evidence hubs focused on gene families, traits, or biological systems, linking preprints, literature, gold-standard references (Ref), and comprehensive predicted catalogs (All).",
      scope: "Cross-cutting molecular systems (effectors, immunity, metabolites)",
      hosting: "Built by specialist labs anywhere on the web",
      curation: "Four-pillar model (preprints, literature, Ref, All) exemplified by OpenT3effectors",
      chips: [], // populated dynamically from loaded Tier 2 + planned modules
    },
  };

  const JOIN_KEY_INFO = {
    sha256_protein: {
      title: "Exact protein identity without fragile names",
      desc: "Every portal computes the lowercase SHA-256 hex digest of uppercase amino acid sequences (whitespace and trailing stop asterisk removed). Two independent labs studying a pathogen effector and its plant receptor automatically join on the same checksum.",
      code:
        'sha256(seq.upper().replace("*", "").strip())\n' +
        "OpenOomycetes  -> effector_annotated_proteins: 2,074\n" +
        "OpenPlants     -> refseq_nlr_candidate_proteins: 152,876\n" +
        "OpenPlantNLR   -> search?checksum={sha256_hex}",
      edges: { oomPlants: 0.35, plantsNlr: 1, oomNlr: 1 },
      nodes: ["oomycetes", "plants", "nlr"],
    },
    wikidata_qid: {
      title: "Consensus taxonomy decoupled from legacy trees",
      desc: "Atlas placement relies on curated supergroup and clade_name paired with Wikidata QIDs aligned to current phylogenomics. NCBI TaxIDs remain optional cross-reference keys strictly for pulling INSDC genome records.",
      code:
        "Oomycota     -> wikidata: Q223597   (TSAR / Stramenopiles)\n" +
        "Embryophyta  -> wikidata: Q192154   (Archaeplastida)\n" +
        "Fungi        -> wikidata: Q764      (Amorphea)\n" +
        "Mammalia     -> wikidata: Q7377     (Amorphea)",
      edges: { oomPlants: 1, plantsNlr: 1, oomNlr: 0.35 },
      nodes: ["oomycetes", "plants", "nlr"],
    },
    insdc_accession: {
      title: "Immutable assembly records and versioned snapshots",
      desc: "Portals never mirror terabytes of FASTA files inside the gateway. Instead they track universal GenBank/ENA/DDBJ accessions (GCA_/GCF_) alongside persistent Zenodo DOIs for reproducible flat-file releases.",
      code:
        "INSDC assembly -> GCF_... / GCA_...  (linked, not duplicated)\n" +
        "Release bundle -> CC-BY-4.0 JSON / Parquet / TSV snapshots\n" +
        "Optional join  -> ncbi_taxid strictly for INSDC API lookups",
      edges: { oomPlants: 1, plantsNlr: 0.45, oomNlr: 0.45 },
      nodes: ["oomycetes", "plants"],
    },
  };

  const state = {
    registry: null,
    tree: null,
    manifests: {},
    feedStatus: {},
    customPortals: [],
    activeTier: "0",
    activeSupergroup: "Archaeplastida",
    activeContractTab: "registry",
  };

  function getFallback() {
    return window.OPENLIFEATLAS_FALLBACK || { registry: null, tree: null, manifests: {} };
  }

  function getByPath(obj, path) {
    if (!obj || !path) return undefined;
    return path.split(".").reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), obj);
  }

  function formatInt(val) {
    if (typeof val !== "number" || !Number.isFinite(val)) return "—";
    return val.toLocaleString("en-US");
  }

  function formatCompact(val) {
    if (typeof val !== "number" || !Number.isFinite(val)) return "—";
    if (val >= 1e6) return (val / 1e6).toFixed(1) + "M";
    if (val >= 1e3) return (val / 1e3).toFixed(1) + "k";
    return val.toLocaleString("en-US");
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function safeUrl(url) {
    if (!url) return "#";
    try {
      const parsed = new URL(url, window.location.href);
      if (parsed.protocol === "https:" || parsed.protocol === "http:") return parsed.href;
    } catch (_) {
      return "#";
    }
    return "#";
  }

  function allPortals() {
    const base = state.registry && Array.isArray(state.registry.portals) ? state.registry.portals : [];
    return base.concat(state.customPortals);
  }

  function linkedTier2Portals() {
    const explicit =
      state.registry && Array.isArray(state.registry.tier2_portals) ? state.registry.tier2_portals : [];
    const legacy =
      state.registry && Array.isArray(state.registry.planned_modules)
        ? state.registry.planned_modules.filter((m) => Number(m.tier) === 2)
        : [];
    return explicit.concat(legacy);
  }

  function showToast(msg) {
    const el = document.getElementById("share-toast");
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    window.clearTimeout(showToast._timer);
    showToast._timer = window.setTimeout(() => {
      el.hidden = true;
    }, 2600);
  }

  async function fetchJsonWithTimeout(url, timeoutMs) {
    const ctrl = new AbortController();
    const timer = window.setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(url, { signal: ctrl.signal, headers: { Accept: "application/json" } });
      if (!res.ok) throw new Error("HTTP " + res.status);
      return await res.json();
    } finally {
      window.clearTimeout(timer);
    }
  }

  function isValidManifest(doc) {
    if (!doc || typeof doc !== "object") return false;
    const tax = doc.taxonomy;
    return Boolean(
      doc.schema_version &&
        (doc.atlas_id || doc.id) &&
        (doc.title || doc.name) &&
        tax &&
        (typeof tax.supergroup === "string" || typeof tax.domain === "string") &&
        typeof tax.clade_name === "string"
    );
  }

  async function loadData() {
    const fb = getFallback();
    state.registry = JSON.parse(JSON.stringify(fb.registry));
    state.tree = JSON.parse(JSON.stringify(fb.tree));
    state.manifests = JSON.parse(JSON.stringify(fb.manifests || {}));

    const isHttp = window.location.protocol === "http:" || window.location.protocol === "https:";
    if (isHttp) {
      try {
        const reg = await fetchJsonWithTimeout("registry.json", 3000);
        if (reg && Array.isArray(reg.portals)) state.registry = reg;
      } catch (_) {}

      try {
        const tree = await fetchJsonWithTimeout(state.registry.tree_url || "data/tree.json", 3000);
        if (tree && tree.root) state.tree = tree;
      } catch (_) {}
    }

    // Load local snapshots first so UI stays instant, then upgrade with remote CORS manifests
    const portals = allPortals();
    for (const p of portals) {
      if (state.manifests[p.id]) {
        state.feedStatus[p.id] = {
          mode: "snapshot",
          label: "Snapshot " + (state.manifests[p.id].updated_at || "2026-12-27"),
          url: p.manifest_url,
        };
      } else {
        state.feedStatus[p.id] = { mode: "pending", label: "Checking feed", url: p.manifest_url };
      }
    }

    renderAll();

    if (isHttp) {
      await Promise.all(
        portals.map(async (p) => {
          if (p.snapshot_path && !state.manifests[p.id]) {
            try {
              const snap = await fetchJsonWithTimeout(p.snapshot_path, 2500);
              if (isValidManifest(snap)) {
                state.manifests[p.id] = snap;
                state.feedStatus[p.id] = {
                  mode: "snapshot",
                  label: "Snapshot " + (snap.updated_at || "2026-12-27"),
                  url: p.manifest_url,
                };
              }
            } catch (_) {}
          }
          if (p.manifest_url && /^https?:\/\//.test(p.manifest_url)) {
            try {
              const live = await fetchJsonWithTimeout(p.manifest_url, 3200);
              if (isValidManifest(live)) {
                state.manifests[p.id] = live;
                state.feedStatus[p.id] = {
                  mode: "live",
                  label: "Live feed (" + (live.updated_at || "synced") + ")",
                  url: p.manifest_url,
                };
              }
            } catch (_) {
              if (!state.feedStatus[p.id] || state.feedStatus[p.id].mode === "pending") {
                state.feedStatus[p.id] = {
                  mode: "snapshot",
                  label: "Snapshot fallback (CORS/offline)",
                  url: p.manifest_url,
                };
              }
            }
          }
        })
      );
      renderAll();
    }
  }

  function renderTierInspector(tierKey) {
    state.activeTier = String(tierKey);

    document.querySelectorAll("[data-tier-tab]").forEach((btn) => {
      const active = btn.dataset.tierTab === state.activeTier;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", active ? "true" : "false");
    });

    document.querySelectorAll(".tier-plate__band").forEach((band) => {
      const active = band.dataset.tier === state.activeTier;
      band.classList.toggle("is-active", active);
      band.classList.toggle("is-dimmed", !active);
    });

    const base = TIER_INFO[state.activeTier];
    const container = document.getElementById("tier-detail");
    if (!base || !container) return;

    let chips = base.chips;
    if (state.activeTier === "1") {
      chips = allPortals()
        .filter((p) => Number(p.tier) < 2)
        .map((p) => ({ label: p.name, href: "#portal-" + p.id, open: false, external: false }));
    } else if (state.activeTier === "2") {
      chips = linkedTier2Portals()
        .filter((m) => m.featured)
        .map((m) => ({
          label: m.name,
          href: m.external_url || null,
          open: false,
          external: Boolean(m.external_url),
        }))
        .concat(
          allPortals()
            .filter((p) => Number(p.tier) >= 2)
            .map((p) => ({ label: p.name, href: "#portal-" + p.id, open: false, external: false }))
        )
        .concat(
          linkedTier2Portals()
            .filter((m) => !m.featured)
            .map((m) => ({
              label: m.name,
              href: m.external_url || null,
              open: false,
              external: Boolean(m.external_url),
            }))
        );
    }

    const chipHtml = chips
      .map((c) => {
        const cls = "tier-chip" + (c.open ? " tier-chip--open" : "");
        if (!c.href) {
          return '<span class="' + cls + '">' + escapeHtml(c.label) + "</span>";
        }
        const attrs = c.external ? ' target="_blank" rel="noopener noreferrer"' : "";
        return (
          '<a class="' +
          cls +
          '" href="' +
          escapeHtml(c.external ? safeUrl(c.href) : c.href) +
          '"' +
          attrs +
          ">" +
          escapeHtml(c.label) +
          "</a>"
        );
      })
      .join("");

    container.innerHTML =
      '<span class="tier-detail__kicker">' +
      escapeHtml(base.kicker) +
      "</span>" +
      "<h3>" +
      escapeHtml(base.title) +
      "</h3>" +
      "<p>" +
      escapeHtml(base.summary) +
      "</p>" +
      '<dl class="tier-detail__list">' +
      '<div class="tier-detail__row"><dt>Scope</dt><dd>' +
      escapeHtml(base.scope) +
      "</dd></div>" +
      '<div class="tier-detail__row"><dt>Hosting</dt><dd>' +
      escapeHtml(base.hosting) +
      "</dd></div>" +
      '<div class="tier-detail__row"><dt>Curation</dt><dd>' +
      escapeHtml(base.curation) +
      "</dd></div>" +
      '<div class="tier-detail__row"><dt>Portals</dt><dd><div class="tier-chips">' +
      chipHtml +
      "</div></dd></div>" +
      "</dl>";
  }

  function renderCountsStrip() {
    const portals = allPortals();
    const extraTier2 = linkedTier2Portals();
    const tier1 = portals.filter((p) => Number(p.tier) < 2);
    const tier2Count = portals.filter((p) => Number(p.tier) >= 2).length + extraTier2.length;

    let totalAssemblies = 0;
    let totalSpecies = 0;
    let totalProteins = 0;

    tier1.forEach((p) => {
      const m = state.manifests[p.id];
      if (!m || !m.counts) return;
      totalAssemblies += Number(
        m.counts.ncbi_canonical_assemblies ||
          m.counts.ncbi_assemblies ||
          m.counts.all_bacteria_assemblies ||
          m.counts.assemblies ||
          0
      );
      totalSpecies += Number(
        m.counts.total_distinct_species ||
          m.counts.ncbi_distinct_species ||
          m.counts.all_bacteria_species ||
          m.counts.species ||
          0
      );
      totalProteins += Number(
        (m.refseq && (m.refseq.proteins_total || m.refseq.proteins)) ||
          m.counts.refseq_proteins_total ||
          m.counts.refseq_proteins ||
          m.counts.ref_bacteria_extracted_proteins ||
          0
      );
    });

    const setMetric = (key, text) => {
      const el = document.querySelector('[data-metric="' + key + '"]');
      if (el) el.textContent = text;
    };

    setMetric("assemblies", formatInt(totalAssemblies));
    setMetric("species", formatInt(totalSpecies));
    setMetric("proteins", formatCompact(totalProteins));
    setMetric("portals", String(portals.length + extraTier2.length));

    const portalNote = document.querySelector('[data-metric-note="portals"]');
    if (portalNote) {
      portalNote.textContent = tier1.length + " Tier 1 and " + tier2Count + " Tier 2";
    }
  }

  function renderTier2Grid() {
    const grid = document.getElementById("tier2-grid");
    if (!grid) return;

    // Companion Tier 2 portals beneath the featured spotlight (OpenT3effectors):
    // manifest-backed Tier 2 portals (e.g. OpenPlantNLR) + non-featured tier2_portals
    const manifestTier2 = allPortals()
      .filter((p) => Number(p.tier) >= 2 && !p.isPreview)
      .map((p) => {
        const m = state.manifests[p.id] || {};
        const pillars = m.pillars
          ? Object.values(m.pillars)
              .map((pl) => pl && pl.name)
              .filter(Boolean)
          : [];
        return {
          id: p.id,
          name: p.name,
          supergroup: p.supergroup,
          clade_name: p.clade_name,
          accent_key: p.accent_key || "nlr",
          description: p.summary || m.description || "",
          pillars,
          external_url: p.external_url || (m.urls && m.urls.home) || m.homepage,
          repo_url: (m.urls && m.urls.repo) || m.repository || "",
          hasManifest: Boolean(state.manifests[p.id]),
        };
      });

    const companionLinked = linkedTier2Portals().filter((m) => !m.featured);
    const items = manifestTier2.concat(companionLinked);

    if (!items.length) {
      grid.hidden = true;
      return;
    }
    grid.hidden = false;
    grid.innerHTML = items
      .map((m) => {
        const taxonText = m.supergroup ? m.supergroup + " / " + m.clade_name : m.clade_name || "Specialized domain";
        const pillarsText = Array.isArray(m.pillars) ? m.pillars.join(", ") : "";
        return (
          '<article class="tier2-item" id="portal-' +
          escapeHtml(m.id) +
          '" data-accent="' +
          escapeHtml(m.accent_key || "nlr") +
          '">' +
          '<div class="tier2-item__head">' +
          "<h4>" +
          escapeHtml(m.name) +
          "</h4>" +
          '<span class="tier2-item__taxon">' +
          escapeHtml(taxonText) +
          "</span>" +
          "</div>" +
          "<div>" +
          '<p class="tier2-item__desc">' +
          escapeHtml(m.description || "") +
          "</p>" +
          (pillarsText ? '<p class="tier2-item__pillars">' + escapeHtml(pillarsText) + "</p>" : "") +
          "</div>" +
          '<div class="tier2-item__foot">' +
          (m.external_url
            ? '<a class="btn btn--sm" href="' +
              escapeHtml(safeUrl(m.external_url)) +
              '" target="_blank" rel="noopener noreferrer">Open portal</a>'
            : "") +
          (m.repo_url
            ? '<a class="btn btn--sm btn--ghost" href="' +
              escapeHtml(safeUrl(m.repo_url)) +
              '" target="_blank" rel="noopener noreferrer">Source</a>'
            : "") +
          (m.doi_url
            ? '<a class="btn btn--sm btn--ghost" href="' +
              escapeHtml(safeUrl(m.doi_url)) +
              '" target="_blank" rel="noopener noreferrer">Zenodo DOI</a>'
            : "") +
          (m.hasManifest
            ? '<button class="btn btn--sm btn--ghost" type="button" data-open-manifest="' +
              escapeHtml(m.id) +
              '">Manifest</button>'
            : "") +
          "</div>" +
          "</article>"
        );
      })
      .join("");
  }

  function renderPortalGrid() {
    const grid = document.getElementById("portal-grid");
    if (!grid) return;

    const cards = allPortals().filter((p) => Number(p.tier) < 2 || p.isPreview);

    grid.innerHTML = cards
      .map((p) => {
        const m = state.manifests[p.id] || {};
        const tax = m.taxonomy || {};
        const qid = tax.wikidata_qid || "";
        const taxid = tax.ncbi_taxid;
        const repoUrl = (m.urls && m.urls.repo) || m.repository || "";
        const homeUrl = p.external_url || (m.urls && m.urls.home) || m.homepage || "#";
        const feed = state.feedStatus[p.id];
        const statusText = p.isPreview
          ? "Local browser preview"
          : feed && feed.mode === "live"
            ? "Live manifest"
            : "Alpha snapshot";

        const statsRows = (p.stats_display || [])
          .map((s) => {
            const raw = getByPath(m, s.path);
            return (
              '<div class="portal-stat">' +
              '<span class="portal-stat__val">' +
              escapeHtml(typeof raw === "number" ? formatInt(raw) : "—") +
              "</span>" +
              '<span class="portal-stat__lbl">' +
              escapeHtml(s.label) +
              "</span>" +
              "</div>"
            );
          })
          .join("");

        const iconSrc = p.icon || "assets/hero-phylogenetic-tree.png";
        const idsHtml = [
          qid ? '<span class="mono">' + escapeHtml(qid) + "</span>" : "",
          taxid ? '<span class="mono">taxid:' + escapeHtml(taxid) + "</span>" : "",
          p.host_kind === "external-domain" ? "<span>External host</span>" : "",
        ]
          .filter(Boolean)
          .join("");

        const hasStats = statsRows.length > 0;

        const taxonLine = p.supergroup
          ? p.supergroup + " / " + p.clade_name
          : p.domain
            ? "Domain " + p.domain
            : p.clade_name;
        return (
          '<article class="portal-plate" id="portal-' +
          escapeHtml(p.id) +
          '" data-accent="' +
          escapeHtml(p.accent_key || "external") +
          '">' +
          '<div class="portal-plate__head">' +
          '<div class="portal-plate__thumb">' +
          '<img class="plate-art" src="' +
          escapeHtml(iconSrc) +
          '" width="1024" height="1024" alt="" loading="lazy">' +
          "</div>" +
          '<div class="portal-plate__title">' +
          "<h3>" +
          escapeHtml(p.name) +
          "</h3>" +
          '<span class="portal-plate__taxon">' +
          escapeHtml(taxonLine) +
          "</span>" +
          '<div class="portal-plate__ids">' +
          idsHtml +
          "</div>" +
          "</div>" +
          "</div>" +
          "<div>" +
          '<p class="portal-plate__summary">' +
          escapeHtml(p.summary || m.description || "") +
          "</p>" +
          (hasStats ? '<div class="portal-plate__stats" style="margin-top: var(--space-md);">' + statsRows + "</div>" : "") +
          "</div>" +
          '<div class="portal-plate__foot">' +
          '<div class="portal-plate__links">' +
          '<a class="btn btn--sm" href="' +
          escapeHtml(safeUrl(homeUrl)) +
          '" target="_blank" rel="noopener noreferrer">Open portal</a>' +
          (repoUrl
            ? '<a class="btn btn--sm btn--ghost" href="' +
              escapeHtml(safeUrl(repoUrl)) +
              '" target="_blank" rel="noopener noreferrer">Source</a>'
            : "") +
          '<button class="btn btn--sm btn--ghost" type="button" data-open-manifest="' +
          escapeHtml(p.id) +
          '">Manifest</button>' +
          "</div>" +
          '<span class="' +
          (p.isPreview ? "preview-tag" : "source-tag") +
          '">' +
          escapeHtml(statusText) +
          "</span>" +
          "</div>" +
          "</article>"
        );
      })
      .join("");
  }

  function renderPillarsCounts() {
    const litEl = document.getElementById("pillar-lit-counts");
    const refEl = document.getElementById("pillar-ref-counts");
    const allEl = document.getElementById("pillar-all-counts");
    const portals = allPortals().filter((p) => Number(p.tier) < 2 && state.manifests[p.id]);

    if (litEl) {
      const litRows = portals
        .map((p) => {
          const lit = getByPath(state.manifests[p.id], "pillars.literature_index");
          if (!lit || typeof lit.count !== "number") return null;
          return { name: lit.id || p.name, count: lit.count, suffix: "" };
        })
        .filter(Boolean);
      litRows.push({ name: "T3Epedia", count: 98, suffix: " VoRs" });
      litRows.sort((a, b) => b.count - a.count);
      if (litRows.length) {
        litEl.innerHTML = litRows
          .map(
            (r) =>
              "<div><span>" +
              escapeHtml(r.name) +
              '</span><strong class="num">' +
              formatInt(r.count) +
              escapeHtml(r.suffix) +
              "</strong></div>"
          )
          .join("");
      }
    }

    if (refEl) {
      const refRows = portals
        .map((p) => {
          const ref = getByPath(state.manifests[p.id], "pillars.reference_core");
          if (!ref || typeof ref.count !== "number") return null;
          return { name: ref.id || p.name, count: ref.count };
        })
        .filter(Boolean);
      refRows.push({ name: "RefT3Effectors", count: 370 });
      refRows.sort((a, b) => b.count - a.count);
      if (refRows.length) {
        refEl.innerHTML = refRows
          .map((r) => "<div><span>" + escapeHtml(r.name) + '</span><strong class="num">' + formatInt(r.count) + "</strong></div>")
          .join("");
      }
    }

    if (allEl) {
      const allRows = portals
        .map((p) => {
          const ac = getByPath(state.manifests[p.id], "pillars.all_catalog");
          if (!ac || typeof ac.count !== "number") return null;
          return { name: ac.id || p.name, count: ac.count };
        })
        .filter(Boolean);
      allRows.push({ name: "AllT3Effectors", count: 55435 });
      allRows.sort((a, b) => b.count - a.count);
      allEl.innerHTML = allRows
        .map((r) => "<div><span>" + escapeHtml(r.name) + '</span><strong class="num">' + formatInt(r.count) + "</strong></div>")
        .join("");
    }
  }

  function renderBridge(key) {
    const info = JOIN_KEY_INFO[key];
    if (!info) return;

    document.querySelectorAll("[data-join-key]").forEach((btn) => {
      btn.setAttribute("aria-pressed", btn.dataset.joinKey === key ? "true" : "false");
    });

    const t = document.getElementById("bridge-title");
    const d = document.getElementById("bridge-desc");
    const c = document.getElementById("bridge-code");
    if (t) t.textContent = info.title;
    if (d) d.textContent = info.desc;
    if (c) c.textContent = info.code;

    const e1 = document.getElementById("edge-oom-plants");
    const e2 = document.getElementById("edge-plants-nlr");
    const e3 = document.getElementById("edge-oom-nlr");
    if (e1) e1.style.opacity = info.edges.oomPlants;
    if (e2) e2.style.opacity = info.edges.plantsNlr;
    if (e3) e3.style.opacity = info.edges.oomNlr;

    document.querySelectorAll(".triangle-node").forEach((node) => {
      node.classList.toggle("is-lit", info.nodes.includes(node.dataset.node));
    });
  }

  function renderRouterResults(rawQuery) {
    const out = document.getElementById("router-results");
    if (!out) return;
    const q = (rawQuery || "").trim();
    if (!q) {
      out.innerHTML = "";
      return;
    }

    const isQid = /^Q\d+$/i.test(q);
    const isTaxid = /^\d+$/.test(q);
    const isHash = /^[a-f0-9]{8,}$/i.test(q);

    const enc = encodeURIComponent(q);
    const links = allPortals().map((p) => {
      const m = state.manifests[p.id] || {};
      const tpl = (m.urls && m.urls.search_template) || (p.external_url || "").replace(/\/?$/, "/") + "?q={query}";
      const substituted = tpl
        .replace(/\{query\}/g, isHash || isTaxid ? "" : enc)
        .replace(/\{taxid\}/g, isTaxid ? enc : "")
        .replace(/\{checksum\}/g, isHash ? enc : "");
      let url = substituted;
      try {
        const parsed = new URL(substituted);
        for (const [k, v] of Array.from(parsed.searchParams.entries())) {
          if (!v) parsed.searchParams.delete(k);
        }
        url = parsed.toString();
      } catch (_) {}

      const mode = isHash ? "checksum lookup" : isTaxid ? "taxid lookup" : isQid ? "wikidata query" : "text search";
      return (
        '<a class="router-link" href="' +
        escapeHtml(safeUrl(url)) +
        '" target="_blank" rel="noopener noreferrer">' +
        "<strong>" +
        escapeHtml(p.name) +
        "</strong>" +
        "<span>" +
        escapeHtml(mode + ": " + url.replace(/^https?:\/\//, "")) +
        "</span>" +
        "</a>"
      );
    });
    out.innerHTML = links.join("");
  }

  function findSupergroupsByBackbone(tree) {
    const groups = { Opimoda: [], Diphoda: [] };
    if (!tree || !tree.root || !Array.isArray(tree.root.children)) return groups;

    function collect(node, bucket) {
      if (node.is_supergroup) {
        bucket.push(node);
        return;
      }
      if (Array.isArray(node.children)) {
        node.children.forEach((ch) => collect(ch, bucket));
      }
    }

    tree.root.children.forEach((top) => {
      if (top.clade_name === "Opimoda") collect(top, groups.Opimoda);
      else if (top.clade_name === "Diphoda") collect(top, groups.Diphoda);
      else collect(top, groups.Diphoda);
    });

    return groups;
  }

  const OTHER_LIFE_DOMAINS = [
    {
      clade_name: "Bacteria",
      rank: "domain",
      wikidata_qid: "Q10876",
      ncbi_taxid: 2,
      color: "#1E5F54",
      support_status: "consensus",
      note:
        "Domain Bacteria — global bacterial diversity across 68 phyla from NCBI RefSeq (22,953 reference genomes and 560,824 total assemblies). Active Tier 1 portal: OpenBacteria.",
      children: [],
    },
    {
      clade_name: "Archaea",
      rank: "domain",
      wikidata_qid: "Q10872",
      ncbi_taxid: 2157,
      color: "#B86E2E",
      support_status: "open custodian slot",
      note:
        "Domain Archaea — extremophiles, marine and soil lineages, Asgard archaea, and foundational evolutionary genomics. Open custodian slot ready for the first Tier 1 OpenArchaea portal.",
      children: [],
    },
    {
      clade_name: "Viruses",
      rank: "acellular_realm",
      wikidata_qid: "Q808",
      ncbi_taxid: 10239,
      color: "#B04664",
      support_status: "open custodian slot",
      note:
        "Viruses & bacteriophages — DNA and RNA viral lineages across ICTV taxonomy and Baltimore classes infecting plants, fungi, animals, bacteria, and archaea. Open custodian slot ready for OpenViruses or specialized phage/virome portals.",
      children: [],
    },
  ];

  function findSupergroupNode(tree, name) {
    const ext = OTHER_LIFE_DOMAINS.find((d) => d.clade_name === name);
    if (ext) return ext;
    let found = null;
    function walk(node) {
      if (!node || found) return;
      if (node.is_supergroup && node.clade_name === name) {
        found = node;
        return;
      }
      (node.children || []).forEach(walk);
    }
    if (tree && tree.root) walk(tree.root);
    return found;
  }

  function flattenLineage(node, depth, acc) {
    acc.push({
      name: node.clade_name,
      rank: node.rank,
      qid: node.wikidata_qid || "",
      taxid: node.ncbi_taxid || null,
      common: node.common_name || "",
      depth,
    });
    (node.children || []).forEach((ch) => {
      if (acc.length < 18) flattenLineage(ch, depth + 1, acc);
    });
    return acc;
  }

  function renderSupergroupMap() {
    const mapEl = document.getElementById("supergroup-map");
    const selectEl = document.getElementById("portal-sg");
    if (!mapEl || !state.tree) return;

    const groups = findSupergroupsByBackbone(state.tree);
    const portals = allPortals();

    if (selectEl && !selectEl.options.length) {
      const names = state.tree.supergroups || [];
      selectEl.innerHTML =
        '<optgroup label="Eukaryota (9 supergroups in tree.json v1.0)">' +
        names.map((n) => '<option value="' + escapeHtml(n) + '">' + escapeHtml(n) + "</option>").join("") +
        "</optgroup>" +
        '<optgroup label="Additional domains of life &amp; viruses">' +
        OTHER_LIFE_DOMAINS.map((d) => '<option value="' + escapeHtml(d.clade_name) + '">' + escapeHtml(d.clade_name) + "</option>").join("") +
        "</optgroup>";
      selectEl.value = "TSAR";
    }

    const renderGroup = (title, nodes) => {
      const btns = nodes
        .map((n) => {
          const matching = portals.filter((p) => p.supergroup === n.clade_name);
          const isOpen = matching.length === 0;
          const isActive = state.activeSupergroup === n.clade_name;
          const label = matching.length
            ? matching.map((p) => p.name).join(", ")
            : "Open custodian slot";
          return (
            '<button class="sg-btn' +
            (isOpen ? " sg-btn--open" : "") +
            (isActive ? " is-active" : "") +
            '" type="button" data-sg="' +
            escapeHtml(n.clade_name) +
            '">' +
            '<span class="sg-btn__name">' +
            escapeHtml(n.clade_name) +
            "</span>" +
            '<span class="sg-btn__meta">' +
            escapeHtml(n.wikidata_qid || "Consensus node") +
            "</span>" +
            '<span class="sg-btn__portals">' +
            escapeHtml(label) +
            "</span>" +
            "</button>"
          );
        })
        .join("");

      return (
        '<div class="backbone-group">' +
        '<div class="backbone-group__title">' +
        escapeHtml(title) +
        "</div>" +
        '<div class="sg-grid">' +
        btns +
        "</div>" +
        "</div>"
      );
    };

    const domainBtns = OTHER_LIFE_DOMAINS.map((d) => {
      const matching = portals.filter((p) => p.supergroup === d.clade_name || p.domain === d.clade_name);
      const isActive = state.activeSupergroup === d.clade_name;
      const label = matching.length ? matching.map((p) => p.name).join(", ") : "Open custodian slot";
      return (
        '<button class="sg-btn sg-btn--domain' +
        (isActive ? " is-active" : "") +
        '" type="button" data-sg="' +
        escapeHtml(d.clade_name) +
        '">' +
        '<span class="sg-btn__name"><span class="domain-dot" style="background:' +
        escapeHtml(d.color) +
        ';"></span>' +
        escapeHtml(d.clade_name) +
        "</span>" +
        '<span class="sg-btn__meta">' +
        escapeHtml(d.wikidata_qid + " · ncbi:" + d.ncbi_taxid) +
        "</span>" +
        '<span class="sg-btn__portals">' +
        escapeHtml(label) +
        "</span>" +
        "</button>"
      );
    }).join("");

    mapEl.innerHTML =
      renderGroup("Eukaryota — Opimoda branch (3 supergroups)", groups.Opimoda) +
      renderGroup("Eukaryota — Diphoda branch (6 supergroups)", groups.Diphoda) +
      '<div class="backbone-group">' +
      '<div class="backbone-group__title">Bacteria, Archaea &amp; Viruses (all-life expansion slots)</div>' +
      '<div class="sg-grid">' +
      domainBtns +
      "</div>" +
      "</div>";

    renderSupergroupDetail(state.activeSupergroup);
  }

  function renderSupergroupDetail(name) {
    const panel = document.getElementById("supergroup-detail");
    if (!panel || !state.tree) return;
    const node = findSupergroupNode(state.tree, name);
    if (!node) return;

    state.activeSupergroup = name;
    document.querySelectorAll("[data-sg]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.sg === name);
    });

    const portals = allPortals().filter((p) => p.supergroup === name || p.domain === name);
    const extraT2 = linkedTier2Portals().filter((m) => m.supergroup === name || m.domain === name);
    const planned = extraT2.concat(
      state.registry && state.registry.planned_modules
        ? state.registry.planned_modules.filter((m) => Number(m.tier) !== 2 && m.supergroup === name)
        : []
    );

    const items = flattenLineage(node, 0, []);
    const lineageHtml = items
      .map(
        (it) =>
          '<li style="--depth:' +
          it.depth +
          ';">' +
          '<span class="lineage-list__name">' +
          escapeHtml(it.name) +
          "</span>" +
          '<span class="lineage-list__rank">' +
          escapeHtml(it.rank.replace(/_/g, " ")) +
          "</span>" +
          (it.qid ? '<span class="lineage-list__qid">' + escapeHtml(it.qid) + "</span>" : "") +
          (it.taxid ? '<span class="lineage-list__qid">ncbi:' + escapeHtml(it.taxid) + "</span>" : "") +
          "</li>"
      )
      .join("");

    const portalChips = portals
      .map((p) => '<a class="tier-chip" href="#portal-' + escapeHtml(p.id) + '">' + escapeHtml(p.name) + "</a>")
      .concat(
        planned.map((m) => {
          const isTier2 = Number(m.tier) === 2;
          if (isTier2 && m.external_url) {
            return (
              '<a class="tier-chip" href="' +
              escapeHtml(safeUrl(m.external_url)) +
              '" target="_blank" rel="noopener noreferrer">' +
              escapeHtml(m.name) +
              "</a>"
            );
          }
          if (isTier2) {
            return '<span class="tier-chip">' + escapeHtml(m.name) + "</span>";
          }
          return '<span class="tier-chip tier-chip--open">' + escapeHtml(m.name) + " (planned)</span>";
        })
      )
      .join("");

    panel.innerHTML =
      '<div class="sg-panel__head">' +
      "<h3>" +
      escapeHtml(node.clade_name) +
      "</h3>" +
      '<span class="mono" style="font-size:0.78rem;color:var(--color-muted);">' +
      escapeHtml(node.wikidata_qid || "") +
      "</span>" +
      "</div>" +
      "<p>" +
      escapeHtml(
        node.note ||
          (portals.length
            ? "Active clade anchored in the current OpenLifeAtlas release. Status: " + (node.support_status || "consensus") + "."
            : "Reserved clade awaiting community custodians. Any lab can claim a portal here by publishing a static manifest.json.")
      ) +
      "</p>" +
      '<div class="tier-chips">' +
      (portalChips || '<span class="tier-chip tier-chip--open">Open for first Tier 1 or Tier 2 portal</span>') +
      "</div>" +
      '<ul class="lineage-list">' +
      lineageHtml +
      "</ul>" +
      '<div><button class="btn btn--sm" type="button" data-prefill-sg="' +
      escapeHtml(name) +
      '">Propose a portal in ' +
      escapeHtml(name) +
      "</button></div>";
  }

  function buildRegistrySnippet() {
    const urls = allPortals().map((p) => p.manifest_url || p.external_url);
    return (
      "# OpenLifeAtlas registry.txt\n" +
      "# One public manifest.json URL per line. Any HTTPS host works.\n\n" +
      urls.join("\n")
    );
  }

  function buildSampleManifestSnippet() {
    const nameInput = document.getElementById("portal-name");
    const sgInput = document.getElementById("portal-sg");
    const cladeInput = document.getElementById("portal-clade");
    const tierInput = document.getElementById("portal-tier");
    const urlInput = document.getElementById("portal-url");
    const descInput = document.getElementById("portal-desc");

    const title = (nameInput && nameInput.value.trim()) || "OpenDiatoms";
    const id = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "open-diatoms";
    const homepage = (urlInput && urlInput.value.trim()) || "https://example.org/opendiatoms/";
    const selectedGroup = (sgInput && sgInput.value) || "TSAR";
    const isNonEukDomain = ["Bacteria", "Archaea", "Viruses"].includes(selectedGroup);
    const taxonomy = isNonEukDomain
      ? {
          domain: selectedGroup,
          clade_name: (cladeInput && cladeInput.value.trim()) || selectedGroup,
        }
      : {
          supergroup: selectedGroup,
          clade_name: (cladeInput && cladeInput.value.trim()) || "Bacillariophyta",
        };
    const obj = {
      schema_version: "1.0.0",
      atlas_id: id,
      title,
      tier: Number((tierInput && tierInput.value) || 1),
      status: "alpha",
      description:
        (descInput && descInput.value.trim()) ||
        "Independent community genome portal federated into OpenLifeAtlas via manifest.json.",
      homepage,
      urls: {
        home: homepage,
        search_template: homepage.replace(/\/?$/, "/") + "?q={query}&taxid={taxid}&checksum={checksum}",
      },
      taxonomy,
      identifiers_supported: ["wikidata_qid", "insdc_accession", "sha256_protein", "doi"],
      release: {
        version: "0.1.0",
        license_data: "CC-BY-4.0",
        license_code: "MIT",
      },
    };
    return JSON.stringify(obj, null, 2);
  }

  function renderContractPanel(tab) {
    state.activeContractTab = tab || state.activeContractTab;

    document.querySelectorAll("[data-contract-tab]").forEach((btn) => {
      const active = btn.dataset.contractTab === state.activeContractTab;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", active ? "true" : "false");
    });

    const codeWrap = document.getElementById("contract-code-wrap");
    const codeEl = document.getElementById("contract-code");
    const statusEl = document.getElementById("contract-status");
    if (!codeWrap || !codeEl || !statusEl) return;

    if (state.activeContractTab === "status") {
      codeWrap.hidden = true;
      statusEl.hidden = false;
      statusEl.innerHTML = allPortals()
        .map((p) => {
          const st = state.feedStatus[p.id] || { mode: "snapshot", label: "Snapshot" };
          return (
            '<div class="status-row">' +
            '<span class="status-row__name">' +
            escapeHtml(p.name) +
            "</span>" +
            '<span class="status-row__state' +
            (st.mode === "live" ? " is-live" : "") +
            '">' +
            escapeHtml(st.label) +
            "</span>" +
            "</div>"
          );
        })
        .join("");
    } else {
      codeWrap.hidden = false;
      statusEl.hidden = true;
      codeEl.textContent =
        state.activeContractTab === "manifest" ? buildSampleManifestSnippet() : buildRegistrySnippet();
    }
  }

  function openManifestModal(portalId) {
    const modal = document.getElementById("manifest-modal");
    const title = document.getElementById("modal-title");
    const sub = document.getElementById("modal-subtitle");
    const pre = document.getElementById("modal-json");
    const live = document.getElementById("modal-live-link");
    const portal = allPortals().find((p) => p.id === portalId);
    const doc = state.manifests[portalId];
    if (!modal || !portal || !doc) return;

    title.textContent = portal.name + " manifest.json";
    sub.textContent =
      (state.feedStatus[portalId] ? state.feedStatus[portalId].label : "Snapshot") +
      " — schema v" +
      (doc.schema_version || "1.0.0");
    pre.textContent = JSON.stringify(doc, null, 2);
    live.href = safeUrl(portal.manifest_url || portal.external_url);
    modal.hidden = false;
    document.getElementById("modal-close").focus();
  }

  function closeManifestModal() {
    const modal = document.getElementById("manifest-modal");
    if (modal) modal.hidden = true;
  }

  function renderAll() {
    renderTierInspector(state.activeTier);
    renderCountsStrip();
    renderPortalGrid();
    renderTier2Grid();
    renderPillarsCounts();
    renderSupergroupMap();
    renderRouterResults((document.getElementById("router-query") || {}).value || "Phytophthora");
    renderContractPanel(state.activeContractTab);
  }

  function bindEvents() {
    // Mobile nav toggle
    const navToggle = document.getElementById("nav-toggle");
    const navDrawer = document.getElementById("nav-drawer");
    if (navToggle && navDrawer) {
      navToggle.addEventListener("click", () => {
        const open = navDrawer.classList.toggle("is-open");
        navToggle.setAttribute("aria-expanded", open ? "true" : "false");
      });
      navDrawer.querySelectorAll("a").forEach((a) => {
        a.addEventListener("click", () => {
          navDrawer.classList.remove("is-open");
          navToggle.setAttribute("aria-expanded", "false");
        });
      });
    }

    // Hero quadrant focus hover
    const stage = document.getElementById("hero-tree-stage");
    document.querySelectorAll("#hero-pins [data-focus]").forEach((pin) => {
      const cls = "is-focus-" + pin.dataset.focus;
      pin.addEventListener("mouseenter", () => stage && stage.classList.add(cls));
      pin.addEventListener("mouseleave", () => stage && stage.classList.remove(cls));
      pin.addEventListener("focus", () => stage && stage.classList.add(cls));
      pin.addEventListener("blur", () => stage && stage.classList.remove(cls));
    });

    // Tier tabs & plate hit-areas
    document.querySelectorAll("[data-tier-tab], .tier-plate__band").forEach((el) => {
      el.addEventListener("click", () => {
        const key = el.dataset.tierTab !== undefined ? el.dataset.tierTab : el.dataset.tier;
        renderTierInspector(key);
      });
    });

    // Join key switcher
    document.querySelectorAll("[data-join-key]").forEach((btn) => {
      btn.addEventListener("click", () => renderBridge(btn.dataset.joinKey));
    });

    // Search router
    const routerForm = document.getElementById("router-form");
    const routerInput = document.getElementById("router-query");
    if (routerForm && routerInput) {
      routerForm.addEventListener("submit", (e) => {
        e.preventDefault();
        renderRouterResults(routerInput.value);
      });
      routerInput.addEventListener("input", () => renderRouterResults(routerInput.value));
    }
    document.querySelectorAll("[data-sample-query]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (routerInput) routerInput.value = btn.dataset.sampleQuery;
        renderRouterResults(btn.dataset.sampleQuery);
      });
    });

    // Contract tabs
    document.querySelectorAll("[data-contract-tab]").forEach((btn) => {
      btn.addEventListener("click", () => renderContractPanel(btn.dataset.contractTab));
    });

    // Live snippet update on form edits
    ["portal-name", "portal-tier", "portal-sg", "portal-clade", "portal-url", "portal-desc"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener("input", () => {
          if (state.activeContractTab === "manifest") renderContractPanel("manifest");
        });
      }
    });

    // Delegated clicks (supergroup buttons, prefill, manifest modal)
    document.addEventListener("click", (e) => {
      const sgBtn = e.target.closest("[data-sg]");
      if (sgBtn) {
        renderSupergroupDetail(sgBtn.dataset.sg);
        return;
      }

      const prefill = e.target.closest("[data-prefill-sg]");
      if (prefill) {
        const sel = document.getElementById("portal-sg");
        if (sel) sel.value = prefill.dataset.prefillSg;
        document.getElementById("join").scrollIntoView({ behavior: "smooth" });
        const nameInput = document.getElementById("portal-name");
        if (nameInput) window.setTimeout(() => nameInput.focus(), 400);
        return;
      }

      const manBtn = e.target.closest("[data-open-manifest]");
      if (manBtn) {
        openManifestModal(manBtn.dataset.openManifest);
      }
    });

    // Sandbox form submission (local preview only)
    const joinForm = document.getElementById("join-form");
    const joinErr = document.getElementById("join-error");
    const joinStatus = document.getElementById("join-status");
    if (joinForm) {
      joinForm.addEventListener("submit", (e) => {
        e.preventDefault();
        joinErr.textContent = "";
        joinStatus.textContent = "";

        const name = document.getElementById("portal-name").value.trim();
        const tier = Number(document.getElementById("portal-tier").value);
        const supergroup = document.getElementById("portal-sg").value;
        const clade = document.getElementById("portal-clade").value.trim();
        const homepage = document.getElementById("portal-url").value.trim();
        const manifestUrl =
          document.getElementById("portal-manifest").value.trim() ||
          homepage.replace(/\/?$/, "/") + "manifest.json";
        const description = document.getElementById("portal-desc").value.trim();

        if (!name || !clade || !homepage) {
          joinErr.textContent = "Enter a portal name, clade name, and homepage URL to preview.";
          return;
        }
        try {
          const parsed = new URL(homepage);
          if (parsed.protocol !== "https:" && parsed.protocol !== "http:") throw new Error("bad proto");
        } catch (_) {
          joinErr.textContent = "Homepage URL must start with https:// or http://.";
          return;
        }

        const id = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
        const uniqueId = allPortals().some((p) => p.id === id) ? id + "-" + Date.now().toString().slice(-3) : id;

        state.customPortals.push({
          id: uniqueId,
          name,
          tier,
          role: "preview",
          clade_label: clade,
          supergroup,
          clade_name: clade,
          accent_key: "external",
          icon: "assets/hero-phylogenetic-tree.png",
          host_kind: "external-domain",
          manifest_url: manifestUrl,
          external_url: homepage,
          summary: description || "Local preview of an independently hosted portal module.",
          stats_display: [],
          isPreview: true,
        });

        state.manifests[uniqueId] = {
          schema_version: "1.0.0",
          atlas_id: uniqueId,
          title: name,
          tier,
          status: "preview",
          description: description || "Local preview portal.",
          homepage,
          urls: {
            home: homepage,
            search_template: homepage.replace(/\/?$/, "/") + "?q={query}&taxid={taxid}&checksum={checksum}",
          },
          taxonomy: { supergroup, clade_name: clade },
          identifiers_supported: ["wikidata_qid", "insdc_accession", "sha256_protein", "doi"],
        };
        state.feedStatus[uniqueId] = { mode: "preview", label: "Local preview (not yet committed)", url: manifestUrl };

        renderAll();
        renderContractPanel("manifest");
        joinStatus.textContent =
          name + " added locally above and highlighted under " + supergroup + ". Copy the registry line or manifest to publish it.";
        showToast("Preview added: " + name);
      });
    }

    const resetBtn = document.getElementById("reset-previews");
    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        state.customPortals.forEach((p) => {
          delete state.manifests[p.id];
          delete state.feedStatus[p.id];
        });
        state.customPortals = [];
        if (joinStatus) joinStatus.textContent = "Local previews cleared. Showing the registered portals.";
        if (joinErr) joinErr.textContent = "";
        renderAll();
      });
    }

    // Copy buttons
    const copyContract = document.getElementById("copy-contract");
    if (copyContract) {
      copyContract.addEventListener("click", async () => {
        const text = document.getElementById("contract-code").textContent;
        try {
          await navigator.clipboard.writeText(text);
          showToast("Copied " + state.activeContractTab + " snippet");
        } catch (_) {
          showToast("Select and copy the snippet manually");
        }
      });
    }

    const copyShare = document.getElementById("copy-share");
    if (copyShare) {
      copyShare.addEventListener("click", async () => {
        const text =
          "OpenLifeAtlas — Every biology project starts with a genome. From genome portals to curated biology " +
          "across eukaryotes, bacteria, archaea, and viruses. An open-science initiative of GetGenome " +
          "(getgenome.net). No paywall. CC-BY-4.0 data / MIT code.";
        try {
          await navigator.clipboard.writeText(text);
          showToast("Share post copied");
        } catch (_) {
          showToast("Social preview ready at assets/ola/open-graph.png");
        }
      });
    }

    // Modal close & copy
    const modal = document.getElementById("manifest-modal");
    const closeBtn = document.getElementById("modal-close");
    if (closeBtn) closeBtn.addEventListener("click", closeManifestModal);
    if (modal) {
      modal.addEventListener("click", (e) => {
        if (e.target === modal) closeManifestModal();
      });
    }
    const modalCopy = document.getElementById("modal-copy");
    if (modalCopy) {
      modalCopy.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(document.getElementById("modal-json").textContent);
          showToast("Manifest JSON copied");
        } catch (_) {
          showToast("Select and copy JSON manually");
        }
      });
    }
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && modal && !modal.hidden) closeManifestModal();
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    bindEvents();
    renderBridge("sha256_protein");
    loadData();
  });
})();
