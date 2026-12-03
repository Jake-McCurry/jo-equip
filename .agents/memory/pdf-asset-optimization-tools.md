---
name: PDF asset optimization tools
description: Workspace-specific constraint for inspecting and compressing PDF assets without disturbing project configuration.
---

For one-off PDF inspection, extraction, and compression, prefer the workspace's installed MuPDF and Ghostscript tools instead of installing more packages. PyMuPDF is also now importable as `pymupdf`; check availability before attempting installation. Never make normal build/deployment validation depend on those binaries: staging may not provide `mutool`.

**Why:** The legacy `.pythonlibs` directory is not a valid virtual environment, so the managed PyMuPDF installer fails and may leave unrelated scaffolding or `.replit` package changes that require cleanup. Replit staging builds can restore Node/Python dependencies without installing MuPDF, causing an otherwise valid site build to fail before Astro runs.

## Download size target

Aim for website PDF downloads of 2 MB or less where practical, without sacrificing readable text, useful image quality, or document navigation.

**Why:** The user requested minimal PDF sizes, suggesting 2 MB if possible, on 2026-10-15. This is a soft target, not permission to damage long or illustrated books.

**How to apply:** Optimize new or regenerated PDFs before delivery. Prefer structure-preserving compression; compare page geometry, extracted text, bookmarks, links, and form fields, and visually inspect representative pages. Report exceptions rather than forcing every document below the target.

**How to apply:** Keep source-backed extraction/regeneration as an explicit workspace command, and make the default build validate only committed generated outputs with portable language runtimes. Render review images with MuPDF and optimize binary PDFs with Ghostscript, then verify page geometry, resolution, visual output, MIME type, and the deployment size limit. For contact sheets, ImageMagick `montage` may fail because no default font is available; assemble unlabeled rows with `+append` and stack them with `-append`.
## Editing text in a finished InDesign PDF
For a small text change in a book PDF with no editable source, patch the page content stream with `mutool run` (JS: `page.get("Contents").readStream()/writeStream()`, then `doc.save(out, "incremental")`, which keeps every original byte and appends the change). Reuse the embedded font subset (WinAnsi plus ligature codes; check `/Widths` to confirm each glyph exists), keep the same number of lines, and set `Tw` from the width table to re-justify. Then update the web-book `sourceSha256` and edit its text by hand: re-running extract-web-books.py re-encodes unrelated images.
**Why:** used to replace a testimony in Extraordinary Evangelism without reflowing the book.
