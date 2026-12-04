---
name: organize-docs
description: "Create or reconcile a project's documentation structure: AGENTS.md, context entry points, docs/README.md, plans, and PRD and ADR folders with their summaries. Use when a project has no docs, or has docs that do not follow the standard structure; not for writing a single ADR or PRD."
---

# Organize project documentation

Bring a project's documentation to the standard structure below without losing content. The structure is fixed; the content always comes from the repository or from the user, never from another project.

## Standard structure

```text
AGENTS.md                         operational instructions for agents; points to the sources below
CLAUDE.md                         one line: @AGENTS.md
CONTEXT.md                        pointer to CONTEXT-MAP.md (or the glossary, in a single-context project)
CONTEXT-MAP.md                    established contexts and their relationships
modules/<modulo>/CONTEXT.md       canonical vocabulary of one context
docs/README.md                    index and naming conventions
docs/adrs/<modulo>/README.md      summary of the module's active ADRs
docs/adrs/<modulo>/adr-<modulo>-<assunto>.md
docs/adrs/<modulo>/archived/      fully superseded ADRs, listed in archived/README.md
docs/adrs/shared/                 project-wide decisions; its README summarizes the architecture in reading order
docs/prds/<modulo>/ and docs/prds/shared/   same layout, files named prd-<modulo>-<assunto>.md
docs/plans/README.md              durable plans; finished ones go to docs/plans/archived/
```

PRDs and ADRs live at the root, grouped by type and then by owning module. A module does not keep its own `docs/` folder. A project without modules uses only `shared/`.

Each document answers one question, and a rule is written in full in only one of them:

| Document | Question |
| --- | --- |
| PRD | What did we decide the product must do, and for whom? |
| ADR | Which architectural decision did we make, and why? |
| `skills-standards.md` | How is the code written, including the folder tree? |
| `SKILL.md` | How do I build this kind of piece or do this task? |
| `CONTEXT.md` | What does each term mean in this context? |
| `CONTEXT-MAP.md` | Which contexts exist, and how do they relate? |

There is no `docs/architecture.md`: it would answer the same question as the ADRs and drift from them.

## Workflow

1. Read the root `AGENTS.md` if present, inspect Git state, and map what exists: documentation files wherever they are, workspaces, module boundaries, and established decisions. When `docs/README.md` already states conventions, they prevail over this skill where they differ.
2. Create what is missing. When the Poiesis Kit is available, its **Ferramentas › Docs do projeto** tool creates the skeleton and the initial ADRs deterministically; use this skill for what requires judgment. Never overwrite an existing file with a template.
3. Reconcile what exists but is out of place. For each document, decide its type (ADR, PRD, plan, runbook, or obsolete) and its owning module, then move it with `git mv` to the standard path and name. The filename without `.md` becomes the stable ID. Preserve content and history; adapt headings to the `to-adr` and `to-prd` templates only when the meaning is unchanged. A document that mixes a product decision with an architectural one is split into a PRD and an ADR. When a `docs/architecture.md` exists, turn each rule that no ADR covers into an ADR in `docs/adrs/shared/`, confirm those decisions with the user, and only then propose removing the file. Ask before deleting anything or when ownership is unclear.
4. Update every summary: `docs/README.md` (one table row per module), each `docs/{adrs,prds}/<modulo>/README.md`, and `archived/README.md` where it exists. Active summaries list only active documents. An ADR in `shared/` that involves only some modules is also listed under "ADRs compartilhados" in each of those modules' summaries.
5. Fill `CONTEXT-MAP.md` only with contexts whose vocabulary is established, each linked to its `CONTEXT.md`. Do not invent boundaries to fill the map.
6. Check that `AGENTS.md` points to the real locations and that its project structure and validation commands match the repository. Fix relative links broken by the moves and review the Git diff.
7. Report files created, files moved (from → to), unresolved gaps, and decisions left to the user.

Write only facts supported by the repository or by user decisions. Do not maintain manual inventories of APIs, entities, tables, or configuration in Markdown. Use `to-adr` and `to-prd` to write or rewrite individual documents.
