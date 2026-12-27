# NCBI RefSeq genome counts

Snapshot of five taxonomic groups, 27 December 2026.

| Group | Genome assemblies | Species represented | NCBI source |
|---|---:|---:|---|
| Fungi | 674 | 668 | [Fungal RefSeq assembly summary](https://ftp.ncbi.nlm.nih.gov/genomes/refseq/fungi/assembly_summary.txt) |
| Oomycetes (Oomycota) | 11 | 11 | [RefSeq assemblies for Oomycota](https://api.ncbi.nlm.nih.gov/datasets/v2/genome/taxon/4762/dataset_report?filters.assembly_source=refseq&page_size=1000) |
| Land plants (Embryophyta) | 211 | 211 | [RefSeq assemblies for Embryophyta](https://api.ncbi.nlm.nih.gov/datasets/v2/genome/taxon/3193/dataset_report?filters.assembly_source=refseq&page_size=1000) |
| Mammals (Mammalia) | 279 | 272 | [RefSeq assemblies for Mammalia](https://api.ncbi.nlm.nih.gov/datasets/v2/genome/taxon/40674/dataset_report?filters.assembly_source=refseq&page_size=1000) |
| Invertebrates | 537 | 536 | [Invertebrate RefSeq assembly summary](https://ftp.ncbi.nlm.nih.gov/genomes/refseq/invertebrate/assembly_summary.txt) |
| **Total for these five groups** | **1,712** | **1,698** | |

Each RefSeq assembly accession (`GCF_`) counts once. Multiple assemblies from the same species count once in the species column. The source links update as NCBI adds or revises records.

## Invertebrates by phylum

Insects account for 342 of the 537 assemblies (63.7%). The single extra assembly relative to the species count falls within Cnidaria. The Chordata row covers invertebrate chordates.

| Phylum | Genome assemblies | Species represented |
|---|---:|---:|
| Arthropoda | 407 | 407 |
| Mollusca | 41 | 41 |
| Cnidaria | 25 | 24 |
| Chordata | 17 | 17 |
| Echinodermata | 14 | 14 |
| Nematoda | 8 | 8 |
| Porifera | 6 | 6 |
| Platyhelminthes | 4 | 4 |
| Hemichordata | 3 | 3 |
| Nemertea | 2 | 2 |
| Xenacoelomorpha | 2 | 2 |
| Annelida | 1 | 1 |
| Brachiopoda | 1 | 1 |
| Bryozoa | 1 | 1 |
| Ctenophora | 1 | 1 |
| Nematomorpha | 1 | 1 |
| Placozoa | 1 | 1 |
| Priapulida | 1 | 1 |
| Tardigrada | 1 | 1 |

### Arthropoda by class

These classes subdivide the 407 arthropod assemblies counted above.

| Class | Genome assemblies | Species represented |
|---|---:|---:|
| Insecta | 342 | 342 |
| Arachnida | 32 | 32 |
| Malacostraca | 18 | 18 |
| Branchiopoda | 6 | 6 |
| Copepoda | 4 | 4 |
| Merostomata | 2 | 2 |
| Thecostraca | 2 | 2 |
| Collembola | 1 | 1 |

#### Insecta by order

The 342 insect assemblies represent 342 species across 17 orders. Diptera and Hymenoptera together account for 214 (62.6%).

| Order | Genome assemblies | Species represented |
|---|---:|---:|
| Diptera | 108 | 108 |
| Hymenoptera | 106 | 106 |
| Lepidoptera | 50 | 50 |
| Coleoptera | 27 | 27 |
| Hemiptera | 22 | 22 |
| Orthoptera | 7 | 7 |
| Trichoptera | 6 | 6 |
| Blattodea | 3 | 3 |
| Ephemeroptera | 2 | 2 |
| Odonata | 2 | 2 |
| Thysanoptera | 2 | 2 |
| Zygentoma | 2 | 2 |
| Embioptera | 1 | 1 |
| Neuroptera | 1 | 1 |
| Phasmatodea | 1 | 1 |
| Psocodea | 1 | 1 |
| Siphonaptera | 1 | 1 |
| **Total** | **342** | **342** |

Counts use one row per accession in the [NCBI RefSeq invertebrate assembly summary](https://ftp.ncbi.nlm.nih.gov/genomes/refseq/invertebrate/assembly_summary.txt) and distinct `species_taxid` values for species. Phyla, classes and orders follow each species’ [NCBI Taxonomy lineage](https://www.ncbi.nlm.nih.gov/datasets/taxonomy/).
