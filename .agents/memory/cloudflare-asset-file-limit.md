---
name: Cloudflare asset file limit
description: Workers static-asset file-count cap that silently broke deploys after builds passed.
---
Cloudflare Workers Free caps a version at 20,000 static asset files; Workers Paid raises it to 100,000. The JO EQUIP build passes all checks and then fails only at `wrangler versions upload` (code 10304) when dist exceeds the cap.

**Why:** In Dec 2026 the Bible tools (dictionary/map pages, per-chapter commentary and Strong's JSON, pagefind fragments) pushed dist to ~22,700 files and every deploy failed for ~12 days. The user chose to upgrade to Workers Paid rather than bundle data files.

**How to apply:** When a CF build fails late, grep the log for the deploy step first. Before adding features that emit thousands of files, check `find dist -type f | wc -l` against the plan's cap.
