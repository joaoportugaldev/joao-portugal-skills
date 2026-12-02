---
name: to-adr
description: Create or update an Architecture Decision Record (ADR) as a durable Markdown file for a confirmed architectural decision. Use when the user asks to record, revise, or supersede an ADR; not for product requirements or implementation plans.
---

# Create or update an ADR

Record one architectural decision, its scope, and the reason that determined it. Write for an engineer new to the module.

## Workflow

1. Identify the decision, owning context, requested destination, and evidence that it is confirmed. Read repository instructions and directly related architecture, domain, PRD, ADR, and implementation sources. Distinguish established decisions from proposals and current implementation from intended architecture.
2. Find the applicable `AGENTS.md` files and documentation index before choosing a path. Search existing ADRs and follow the repository's placement, filename, identifier, and language conventions. By default, use `docs/adrs/<modulo>/adr-<modulo>-<assunto>.md` or `docs/adrs/shared/adr-shared-<assunto>.md`. The filename without `.md` is the stable ID; keep it when only the title changes. When the repository documents a different convention, follow it.
3. Read [assets/registro-de-decisao-arquitetural.md](assets/registro-de-decisao-arquitetural.md) and adapt it to the repository and user instructions. State the architectural choice and its decisive trade-off in plain language. Set `Data` on a new ADR to the day the decision is first recorded, as `AAAA-MM-DD`. Keep `Estado`, `Decisão`, and `Motivo`; add other sections only when needed. Explain a necessary domain term once. If the decision paragraph needs multiple unrelated reasons or governs separate lifecycles, split it into focused ADRs with clear links.
4. For an existing ADR, preserve its ID, its `Data`, and historical decision; rewording or archiving never changes the date, and a successor ADR gets its own. Clarify wording in place when meaning stays the same. When the architectural decision changes, create a new ADR and link both decisions. An ADR is active or fully superseded. If only part of an older ADR changes, create or update one or more successor ADRs covering every still-valid decision before archiving the older ADR. Link all successors to the archived ADR and list it in `archived/README.md`. Never use a partially superseded state. Use `Aceita` only for a confirmed decision. Use `Rascunho` only when the user explicitly requests a draft, and state what blocks acceptance.
5. State the decision's application boundary and decisive rationale without implementation tasks, speculative recommendations, or unrelated product rules. Use established domain terms. Check for conflicts with other ADRs or architecture rules and make the relationship explicit instead of silently reconciling it.
6. Update the owning directory's `README.md` summary and directly affected links. When an ADR in `shared/` involves only some modules, list it under "Entre módulos específicos" in `docs/adrs/shared/README.md` and under "ADRs compartilhados" in each of those modules' `README.md`. Check that active summaries contain only active ADRs and that archived links resolve. Read each active ADR alone: a junior engineer should understand what was chosen and why without reconstructing other documents. Remove repeated context, product rules, implementation chronology, and details that belong in code or a PRD. Review title, ID, state, decision, reason, references, and replacement relationship for consistency. Report the saved path and any material unresolved issue.

A request to write an ADR does not authorize implementing it or changing an external issue tracker.
