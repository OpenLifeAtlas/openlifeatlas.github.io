# OpenLifeAtlas — Founding Tier 1 Portals: Pros & Cons Subreport

**Date:** December 27, 2026

This subreport evaluates **OpenMammals**, **OpenPlants**, **OpenFungi**, and **OpenOomycetes** as the founding Tier 1 portals under **OpenLifeAtlas**—weighing scientific value, genomic readiness, curation feasibility, and architectural fit.

---

## Side-by-Side Overview

| Portal | Supergroup | Scope | Primary Strength | Primary Risk |
| :--- | :--- | :--- | :--- | :--- |
| **OpenOomycetes** | TSAR | Oomycota (Stramenopiles) | Compact, fast proof-of-concept; high host–pathogen payoff | Narrower standalone audience than plants or mammals |
| **OpenPlants** | Archaeplastida | Embryophyta (Land plants) | Existing flagship Tier 2 bridge (**OpenPlantNLR**) | Massive genome sizes, polyploidy, and annotation complexity |
| **OpenFungi** | Amorphea | Kingdom Fungi | Huge biodiversity & cross-kingdom relevance (plant/animal disease, symbiosis) | Very high assembly volume and fragmented legacy taxonomy |
| **OpenMammals** | Amorphea | Mammalia (Class) | High-quality chromosome-level genomes; realistic v1 animal slice | Taxonomic rank asymmetry relative to the other three portals |

---

## 1. OpenOomycetes

*Supergroup: TSAR → Stramenopiles → Oomycota*

### Pros
* **Ideal v1 proof-of-concept:** A relatively compact clade with manageable species and assembly counts—small enough to curate thoroughly to gold-standard quality without sprawling infrastructure.
* **Immediate cross-kingdom synergy:** Pairs directly with **OpenPlants** and **OpenPlantNLR** to demonstrate the core host–pathogen value proposition (linking pathogen effector genomes to plant immune receptors).
* **Strong gap-filling value:** Despite huge agricultural and ecological impact (*Phytophthora*, downy mildews, *Pythium*, *Albugo*, *Saprolegnia*), oomycetes are frequently lumped in with fungi or buried inside generic portals.
* **Clean clade boundaries:** Monophyletic group with straightforward representation in `tree.json`.

### Cons
* **Smaller standalone community:** Fewer labs than plants, fungi, or mammals, which can limit external contributor bandwidth over the long term.
* **Genome/annotation quirks:** High repeat content, heterokaryosis/ploidy variation, and frequent obligate biotrophy (e.g., downy mildews) make assembly completeness and annotation benchmarking harder than for compact free-living microbes.
* **Early Tier 2 dependency:** Full value multiplies once Tier 2 portals like *OpenEffectors* are wired in alongside it.

---

## 2. OpenPlants

*Supergroup: Archaeplastida → Viridiplantae → Embryophyta*

### Pros
* **Anchor for the ecosystem:** Already has a natural flagship Tier 2 portal (**OpenPlantNLR**), immediately proving the Tier 1 → Tier 2 drill-down workflow.
* **High research & funding visibility:** Broad appeal across crop science, ecology, climate resilience, and comparative genomics.
* **Rich community standards:** Established plant genomics norms and widespread adoption of preprinting make the Three-Pillar model (*Preprint Radar*, *Living Literature Index*, *RefPlantGenomes*) highly active from day one.

### Cons
* **Heavy genomic complexity:** Giant genomes, rampant whole-genome duplication/polyploidy, and complex pangenomes complicate simple "one reference per species" metrics.
* **Crowded landscape:** Overlaps conceptually with existing plant portals (e.g., Phytozome, Ensembl Plants, PLAZA), so **OpenPlants** must differentiate sharply through **living-evidence curation and Tier 2 links** rather than raw sequence hosting.
* **Curation scale:** Rapidly growing volume of plant genome preprints and releases demands reliable AI-assisted triage to keep the index current.

---

## 3. OpenFungi

*Supergroup: Amorphea → Holomycota → Fungi*

### Pros
* **Unmatched cross-kingdom reach:** Connects naturally to both **OpenPlants** (rusts, blights, mycorrhizae) and **OpenMammals** (human/animal pathogens, commensals), making it the central hub in OpenLifeAtlas's interaction graph.
* **Compact genomes:** Generally smaller and cleaner to annotate/benchmark than land plants or mammals, making automated QA and comparative metrics easier.
* **Active open-science culture:** Strong uptake of community-driven sequencing and rapid open data sharing.

### Cons
* **Massive taxonomic & assembly volume:** Tens of thousands of species and rapid sequencing growth create a high ingestion and curation load compared to oomycetes.
* **Nomenclatural churn:** Dual/legacy naming systems (sexual vs. asexual morphs) and frequent taxonomic revisions make strict identifier hygiene (`wikidata_qid`, optional `ncbi_taxid`, SHA-256 sequence checksums) essential.
* **Established incumbents:** Must clearly position itself relative to JGI MycoCosm and FungiDB—again leaning on lightweight, federated living-evidence curation and preprint tracking.

---

## 4. OpenMammals

*Supergroup: Amorphea → Holozoa → Metazoa → Vertebrata → Mammalia*

### Pros
* **Pragmatic v1 animal scope:** Dramatically more achievable than `OpenAnimals`, avoiding the unmanageable breadth of all Metazoa (insects, mollusks, worms, fish, birds) on day one.
* **Top-tier assembly quality:** Benefiting from large-scale consortium efforts (e.g., chromosome-level telomere-to-telomere references), making `RefMammalGenomes` benchmarks crisp and impactful.
* **Broadest external audience:** Opens OpenLifeAtlas to biomedical, evolutionary, and comparative immunology communities outside plant/microbe biology.

### Cons
* **Taxonomic rank asymmetry:** Sitting at the **Class** level inside Metazoa while `OpenPlants` and `OpenFungi` sit at kingdom/major-clade level creates structural unevenness in the top navigation unless clearly explained.
* **Large genome sizes:** Multi-gigabase assemblies mean heavy reliance on external links (INSDC `GCA_`/`GCF_`) and zero raw sequence hosting inside the portal.
* **No founding Tier 2 portal yet:** Unlike **OpenPlants** (which launches with **OpenPlantNLR**), **OpenMammals** needs a dedicated Tier 2 pilot (e.g., *OpenMammalImmunity* or a specific receptor family) to showcase the full two-tier depth.

---

## Strategic Takeaway

* **Best Launch Sequence:** Start with **OpenOomycetes** as the fast, low-friction Tier 1 template builder, wire **OpenPlants** directly to **OpenPlantNLR** to prove the Tier 1 ↔ Tier 2 loop, then replicate the template to **OpenFungi** and **OpenMammals**.
* **Architectural Guardrail:** Because **OpenLifeAtlas** decouples its display topology (`tree.json`) from strict rank uniformity, **OpenMammals** fits cleanly as long as you define **Tier 1** as *"active founding genome portal"* rather than *"uniform taxonomic rank."*