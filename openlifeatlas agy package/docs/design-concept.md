# **OpenLifeAtlas Federated Genome Portals — Design Concept & Approach**

**Date:** December 25, 2026  
**Core Thesis:** Everything in biology starts with genomes. Rather than building a single monolithic database that collapses under its own weight, **OpenLifeAtlas** operates as a thin, federated gateway connecting taxon-level genome portals (**OpenPlants**, **OpenFungi**, **OpenOomycetes**, **OpenAnimals**) down into specialized living-evidence domain portals (such as **OpenPlantNLR**).

# **1\. The Three-Tier Hub-and-Spoke Architecture**

The platform architecture resolves the tension between scale and domain expertise by separating concerns across three functional tiers.

| Tier | Scope | Examples | Core Function |
| :---- | :---- | :---- | :---- |
| **Tier 0: Root Gateway** | All Life (Eukarya first, expandable) | **OpenLifeAtlas** | Phylogenetic navigation tree, unified global search, cross-kingdom status dashboards, and routing to Tier 1 portals. |
| **Tier 1: Taxonomic Genome Portals** | Broad clades / supergroups | **OpenPlants**, **OpenFungi**, **OpenOomycetes**, **OpenAnimals** | Species-level genome assemblies, annotation completeness, pangenome/reference selection, phylogeny, and outgoing bridges to Tier 2 specialty portals. |
| **Tier 2: Specialized Domain Portals** | Specific gene families, traits, or biological systems | **OpenPlantNLR**, *OpenEffectors*, *OpenMetabolites*, *OpenAnimalImmunity* | Deep living-evidence curation: preprints, claim replication tracking, validated reference sequences, 3D structures, and functional/interaction data. |

# **2\. The Three-Pillar Living-Evidence Model**

**OpenPlantNLR** establishes the reusable blueprint that both Tier 1 and Tier 2 portals adopt to synthesize raw genomic data with fast-moving community literature:

* **Preprint Radar** (e.g., *PlantNLRpreprints*, *OomyceteGenomePreprints*): Automated capture of active bioRxiv and research preprints, paired with AI-assisted claim extraction and early editorial triage to surface discoveries months before formal peer review.  
* **Living Literature Index** (e.g., *PlantNLRpedia*, *OomyceteGenomeIndex*): Systematically indexed peer-reviewed claims, gene functions, and genome assemblies tracked continuously for independent replication, functional updates, and published errata.  
* **Validated Reference Core** (e.g., *RefPlantNLR*, *RefOomyceteGenomes*): Curated, benchmarked gold-standard sequences and representative assemblies featuring standardized domain schematics, predicted 3D structures (AlphaFold/ESMFold), and resolved phylogenetic distributions.

# **3\. Taxonomic Scope & Mapping to Eukaryotic Supergroups**

To ensure long-term evolutionary coherence, Tier 1 portals map onto monophyletic clades structured under modern eukaryotic supergroups rather than obsolete five-kingdom taxonomies. The **display topology** is explicitly decoupled from NCBI Taxonomy via a lightweight, versioned `tree.json` backbone reflecting current phylogenomics consensus (maintained and updated via pull request, aligned with Wikipedia and Wikidata—including supergroups like **TSAR**, **CRuMs**, **Disparia**, **Amorphea**, **Archaeplastida**, **Discoba**, **Metamonada**, **Haptista**, and **Cryptista**):

* **Archaeplastida:** Anchored by **OpenPlants** (land plants / Embryophyta). Planned future sibling clade: *OpenAlgae* (green algae, red algae, and glaucophytes).  
* **Amorphea:** Divided between **OpenFungi** (true fungi across Dikarya and early-diverging flagellated lineages) and **OpenAnimals** (Metazoa). As assembly volume scales, Metazoa will branch into Tier 1.5 portals such as *OpenVertebrates* and *OpenArthropods*.  
* **TSAR:** Anchored by **OpenOomycetes** (Stramenopiles: *Phytophthora*, downy mildews, *Pythium*, *Albugo*, *Aphanomyces*, *Saprolegnia*). Modular expansion slots include *OpenAlveolates*, *OpenRhizaria*, and *OpenDiatoms*.  
* **Future Supergroup Slots:** *OpenDiscoba*, *OpenMetamonada*, *OpenHaptista*, and *OpenCryptista* are integrated into OpenLifeAtlas’s root phylogenetic topology from inception as reserve nodes awaiting community custodians.

# **4\. The Shared Intelligence & Curation Spine**

## **Shared Identifiers (The Join Keys)**

* **Taxonomy:** Display topology uses **Wikipedia / Wikidata** consensus (`wikidata_qid`, e.g., `Q...`) and a curated `tree.json` backbone rather than relying on conservative NCBI Taxonomy trees. `ncbi_taxid` is kept strictly as an **optional cross-reference join key** for pulling or linking raw GenBank/ENA/DDBJ genome assemblies (`GCA_`/`GCF_`).  
* **Genomes:** Universal INSDC/GenBank/ENA/DDBJ accession tracking (`GCA_` and `GCF_` prefixes) coupled with persistent Zenodo DOIs for immutable, versioned release snapshots.  
* **Proteins and Genes:** Deterministic MD5 and SHA-256 sequence checksums supplemented by UniProt/RefSeq accessions. An effector gene identified in **OpenOomycetes** instantly cross-links to target receptors in **OpenPlantNLR** via sequence identity hashes, bypassing ambiguous nomenclature.

## **Decoupled Static-First Hosting**

* **Repository Architecture:** Every portal functions independently inside its own GitHub repository. Data artifacts are produced as versioned flat files (`JSON`, `Parquet`, `TSV`, and `FASTA`), mirrored to Zenodo under **CC-BY-4.0** (data) and **MIT** (code).  
* **Zero-Database Gateway:** **OpenLifeAtlas** hosts no raw sequence databases. It polls each portal's public `manifest.json` nightly via scheduled GitHub Actions to recompile its global phylogenetic index, summary statistics, and search routing table.

## **Standardized Curation Pipeline**

Automated ingestion monitors new preprints and INSDC accessions, passing raw entries to an AI extraction layer that standardizes structured biological claims. All AI-derived extractions are explicitly tagged with algorithmic confidence indicators before passing to domain experts for verification and inclusion in the next immutable Zenodo release.

# **5\. Federated `manifest.json` Contract**

Every portal publishes a self-describing contract at `https://<portal-domain>/manifest.json` (or `/.well-known/openlifeatlas-manifest.json`).

## **Specification Fields**

* `schema_version`: String (`"1.0.0"`)  
* `id` and `name`: Canonical portal identifiers (e.g., `"open-oomycetes"`, `"OpenOomycetes"`)  
* `tier`: Integer (`1` or `2`)  
* `status`: Lifecycle phase (`"live"`, `"beta"`, `"alpha"`, `"planned"`)  
* `description`: Concise summary of portal scope and biological remit  
* `parent_portals` / `child_portals`: Arrays of portal identifiers establishing the hierarchical drill-down graph  
* `urls`: Mapping containing `home`, `repo`, `api`, and `search_template` (supporting `{query}`, `{taxid}`, and `{checksum}` interpolation variables)  
* `taxonomy`: Structured metadata containing `supergroup`, `clade_name`, optional `wikidata_qid`, optional `ncbi_taxid`, and optional `lineage_path` (`supergroup` and `clade_name` drive placement in the OpenLifeAtlas tree; `ncbi_taxid` is optional for INSDC genome linking)  
* `pillars`: Objects for `preprint_radar`, `literature_index`, and `reference_core` (each specifying `enabled`, `name`, `count`, and `url`)  
* `metrics`: Dynamic counts covering `species_count`, `genome_assemblies`, `reference_entries`, `active_preprints`, and `structures_available`  
* `curation`: Governance metadata specifying `model`, `ai_disclosure`, and `maintainers`  
* `identifiers_supported`: Array of supported join keys (`wikidata_qid`, `ncbi_taxid`, `insdc_accession`, `sha256_protein`, `uniprot`, `doi`, `pdb`)  
* `release`: Snapshot record containing `version`, `updated_at`, `zenodo_doi`, `license_data`, and `license_code`  
* `datasets`: Array of downloadable flat files with `name`, `format`, `url`, and cryptographic `sha256` verification hashes

## **Gateway Integration Engine**

* **Zero-Config Discovery:** The root gateway requires only a flat `registry.txt` list of registered manifest URLs.  
* **Automatic Graph Assembly:** OpenLifeAtlas dynamically constructs the full phylogenetic and dependency network by parsing `taxonomy.supergroup`, `parent_portals`, and `child_portals` across all ingested manifests.  
* **Federated Search Routing:** Global queries match against taxonomy trees and sequence hash patterns, transparently dispatching the user to relevant portals via their pre-configured `search_template` URLs.

# **6\. Phased Rollout Approach**

* **Phase 1 — Define the Portal Schema & Template:** Extract the verified design architecture, UI components, and three-pillar data schema from **OpenPlantNLR** into a turnkey template repository (`openlifeatlas-portal-template`). Standardize GitHub Actions for automated manifest generation, static site builds, and Zenodo release pipelines.  
* **Phase 2 — Launch the Core Host–Pathogen Triangle:** Commission **OpenOomycetes** and **OpenFungi** directly alongside **OpenPlants**, with **OpenPlantNLR** wired in as the flagship Tier 2 specialized portal. This setup immediately showcases cross-kingdom biological connectivity by directly linking pathogen virulence mechanisms with plant immune receptor loci.  
* **Phase 3 — Expand into Animals & Launch OpenLifeAtlas:** Deploy **OpenAnimals** using an initial high-priority target clade (e.g., comparative innate immunity or model arthropods/vertebrates). Concurrently launch the **OpenLifeAtlas** root gateway, providing the global research community with a unified, lightweight phylogenetic map powered by the decentralized manifest ecosystem.

