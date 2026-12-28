# Personal Landing Page

A single-page static site for a defensive-security (blue team) job search: hero, interactive investigations, background, skills, projects, and contact sections.

Live at [pfdemai.github.io](https://pfdemai.github.io), served via GitHub Pages directly from this repo's `main` branch.

## About this repo

The code, copy, and translations in this repository were built with [Claude](https://claude.com/claude-code) (Anthropic) as an AI pair-programmer, working from the author's direction and content. Design decisions, content, and final review are the author's.

## Structure

- `index.html` — page markup and structure (French by default)
- `translations.js` — the `TRANSLATIONS` object that holds all English/French copy (each key exists in `fr` and `en`)
- `styles.css` — all styling and transitions
- `perimeter.js` — the animated dot-field perimeter in the hero (canvas, no dependency)
- `script.js` — page behavior: language, menu, investigations, contact
- `assets/` — portrait, favicon, share image, and the self-hosted Archivo font (SIL Open Font License, see `archivo-LICENSE.txt`)
- `photo_cv.png` — original portrait, source of `assets/portrait.webp`; not loaded by the page
- `docs/` — supporting documentation

Tool/technology names (Splunk, Python, MITRE ATT&CK, etc.) are intentionally left untranslated.

The page loads nothing from third parties, which its Content-Security-Policy enforces, and respects `prefers-reduced-motion`.

## Deployment

This repo is named `pfdemai.github.io` — GitHub's special naming convention for a user site. With GitHub Pages enabled (Settings → Pages, source: `main` branch, root directory), it serves directly at `https://pfdemai.github.io`, no custom domain required. Pushes to `main` deploy automatically within a few minutes.
