---
name: Growth docx series import
description: How ministry-supplied Word series (Heart After God, Prayer, Adventure, Faith) are imported and verified
---
Ministry Word series are imported by a config-driven importer (series list + per-image alt text / transcribed tables live in one config file); re-run it whenever the ministry sends a newer docx set, then rebuild that series' PDFs.

**Why:** the user asked (Dec 2026) that the site always hold the most up-to-date ministry versions; zip folder names carry the version date (e.g. v100126).

**How to apply:**
- Verify word-for-word: docx `w:t` text (treat `<w:br/>` as a space, skip underscore answer lines) vs. block text with `<br>` → space. Mismatches usually come from that join, not real loss.
- Prayer's small tables are embedded as pictures; they are transcribed to header-less HTML tables so they read on phones. New pictures need alt text or a table transcription, or the importer fails.
- Prayer keeps its old app links (app posts are older versions); new Heart/Adventure items get no app links.
- Retired Adventure lesson URLs 301 to the nearest new lesson in the Worker MOVED map; old categorySeo.json entries are a frozen workbook snapshot and stay.
