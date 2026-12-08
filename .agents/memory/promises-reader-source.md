---
name: Promises reader source and scope
description: The prepared Promises corpus is distinct from the existing article collection.
---

Use the supplied prepared Promises dataset as the editorial source of truth, not regenerated Word/PDF extraction or substituted Bible text. The topical reader is separate from the existing eight-article Equip Promises collection; keep that collection intact.

**Why:** The supplied archive explicitly distinguishes the two resources. The user requires exact quotations, printed translation labels, original topic order, and a local-only reader. The prepared dataset also documents a source-reference discrepancy that raw document extraction misses.

**How to apply:** Preserve printed references and explanatory notes even when an explicit resolved reference is used for a local Bible link. Keep original-title provenance while displaying “God’s Promises for Hope.” Do not introduce Follow-domain dependencies or navigation.

## BSB additions and ordering (Dec 2026)
The user supplied six "Additional Bible Promises" BSB docx files and asked that every topic's passages be in Bible (canonical book) order. Original topic order within groups is kept; only passages inside a topic are sorted, and a test enforces it.
**Why:** explicit user request; supersedes "original passage order" for topics.
**How to apply:** new passages get translation "BSB" and the text form `“…”\n—Ref, BSB`; skip a supplied verse when the same reference is already in that topic (64 were skipped as exact duplicates in other translations). The topic test pins the book.json hash, so update it after any edit.
