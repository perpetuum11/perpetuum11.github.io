# Povilas — portfolio

A hand-built static site: plain HTML and CSS, no build step. It runs on GitHub Pages for free.

## Pages

- `index.html` — intro, case study list, about
- `case-studies/workflow-settings.html` — Omnisend workflow channel settings
- `case-studies/day-one-offers.html` — Surfshark day-one offers
- `case-studies/store-connection.html` — Omnisend store connection flow

## Adding images

Every figure already points at a file name. Drop an image with that exact name into the folder and it appears; until then the page shows a marked placeholder with the expected path.

Use PNG for screens. For flows that move, use MP4 video (H.264): screen recordings exported as MOV can be converted with
`ffmpeg -i in.mov -an -vf "fps=30,format=yuv420p" -c:v libx264 -crf 26 -movflags +faststart out.mp4`.
Videos play muted on a loop, and pause with controls for visitors who prefer reduced motion. About 1600 px wide works well.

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
- 02-checklist-desktop-mobile.png
- 03-checklist-results.png
- 04-before-after.png
- 05-stakeholder-map.png
- 06-workshop-board.png
- 07-final-screen-annotated.png
- 08-copy-versions.png

**images/store-connection/**
- 01-registration-data.png
- 02-flow-comparison.png
- 03-shopify-entry-point.png
- 04-control-flow.gif
- 05-experiment-flow.gif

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

Schibsted Grotesk and Newsreader, self-hosted from Fontsource under the SIL Open Font License.
