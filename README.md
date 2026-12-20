# Povilas — portfolio

A hand-built static site: plain HTML and CSS, no build step. It runs on GitHub Pages for free.

## Where the site lives

The portfolio is unlisted. The pages live in a randomly named folder at the top of this repository, so the address is https://perpetuum11.github.io/<that folder>/. The home page at the root shows only an ASCII portrait and my name, with no links into the portfolio. robots.txt asks search engines not to crawl anything, and every page has a noindex tag.

This keeps the site out of search results and away from people who only know the domain. It does not hide anything from someone browsing this public repository on GitHub.

Paths elsewhere in this README (case-studies/, images/, assets/) are inside that folder.

## Pages

- `index.html` — intro, case study list, about
- `case-studies/workflow-settings.html` — Omnisend workflow channel settings
- `case-studies/day-one-offers.html` — Surfshark day-one offers
- `case-studies/store-connection.html` — Omnisend store connection flow

## Adding images

Every figure already points at a file name. Drop an image with that exact name into the folder and it appears; until then the page shows a marked placeholder with the expected path.

Use PNG for screens. For flows that move, use MP4 video (H.264): screen recordings exported as MOV can be converted with
`ffmpeg -i in.mov -an -vf "fps=30,format=yuv420p" -c:v libx264 -crf 26 -movflags +faststart out.mp4`.
Videos never play by themselves: each has a play/pause button, and starting one pauses the others. Every image and video also has an open-larger button that shows it in a lightbox; arrow keys step through them. About 1600 px wide works well.
Write a video as `<video src="…mp4" width="…" height="…" muted playsinline preload="metadata" controls data-player poster="…-poster.jpg" aria-label="…">`, and make its still first frame with
`ffmpeg -i name.mp4 -frames:v 1 -q:v 4 name-poster.jpg`.

**images/workflow-settings/**
- 02-duplicated-workflows.png
- 03-experiment-group.png
- 04-control-group.png
- 06-iteration1-variation1.mp4
- 07-iteration1-variation2.mp4
- 08-iteration2-entry-point-1.mp4
- 08-iteration2-entry-point-2.mp4
- 09-final-design.mp4

**images/day-one/**
- 01-banners-before.png
- 02-checklist-desktop.png (Starter plan users)
- checklist-dip.png (Surfshark One users)
- 03-checklist-mobile.mp4 (mobile carousel recording)
- 04-before-after.png (the final setup step, desktop)
- setup-guide-mobile.png (the final setup step, mobile)
- 05-dip-version-1.png (first version of the setup step, for the before/after slider)
- 06-workshop-board.png

**images/store-connection/**
- 01-registration-data.png
- 02-flow-comparison.png
- 03-shopify-entry-point.png
- 04-control-flow.mp4
- 05-experiment-flow.mp4

## Term notes

Terms with a dotted magenta underline open a short note when clicked (or tapped); clicking elsewhere or pressing Escape closes it. Without JavaScript the notes show in the margin instead. To add one, put this inside a paragraph or list item, with a number that is unique on the page:

```html
<span class="term" data-n="6">BPU</span> … rest of the sentence.<span class="sidenote" role="note" data-n="6">Billing per user: …</span>
```

## Publishing on GitHub Pages

1. Push this folder to a GitHub repository.
2. In the repository, open **Settings → Pages**, choose **Deploy from a branch**, branch `main`, folder `/ (root)`, and save.
3. The site appears at `https://<username>.github.io/<repository>/`, or at `https://<username>.github.io/` if the repository is named `<username>.github.io`.

### Using your own domain

1. Add a file named `CNAME` at the root containing only your domain, for example `www.example.com`.
2. At your domain registrar, add DNS records:
   - for `www.example.com`: a `CNAME` record pointing to `<username>.github.io`
   - for the bare domain `example.com`: `A` records pointing to `185.199.108.153`, `185.199.109.153`, `185.199.110.153` and `185.199.111.153`
3. In **Settings → Pages**, enter the domain and tick **Enforce HTTPS** once it becomes available.

## Fonts

Geist and Geist Mono, self-hosted from Fontsource under the SIL Open Font License.

## Two-column case pages

On wide screens (1200 px and up), a case page with `class="case split"` lays each section on an 8-column grid: text on columns 1–3, column 4 left empty, and that section’s image, video or statement on columns 5–8. Whichever side is shorter stays in view while the other scrolls. On phones the image follows the text.

Each row is a `<section class="step">` with a `<div class="step-text">` and an optional `<div class="step-media">`. Put one `<figure class="shot">` (or `shot stack` for two images) inside `step-media`. Add `width` and `height` to every image and video so the panel sizes them before they load.

The before/after slider is `<figure class="shot compare">`; see the "Will customers freak out?" section in `case-studies/workflow-settings.html`.
