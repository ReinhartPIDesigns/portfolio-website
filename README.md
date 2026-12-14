# Portfolio Website

This is the portfolio website of [Reinhart Iskandar](https://github.com/ReinhartPIDesigns), built with the assistance of Abdullah Ariyanto ([A-Ariyanto](https://github.com/A-Ariyanto)).

## Run locally

The site is plain HTML, CSS and JavaScript with no build step. The works load from `data/works.json`, so open it through a local web server (for example, the VS Code Live Server extension), not by double-clicking `index.html`.

## Add a piece of work

1. Put the image in `assets/img/works/` (WebP, about 1400px wide).
2. Add one object to `works` in `data/works.json`. Copy an existing one and change the values.

Optional fields: `image.position` sets which part of the image the grid crop keeps (for example `"70% 50%"`), and `video` takes a link. YouTube and Vimeo links play on the page; any other link, such as an Instagram reel, shows as "Watch the reel with sound".

## Update the CV, banner and logo

- **CV updates:** the "Download CV" button serves `assets/cv/Reinhart-Putra-Iskandar-CV.pdf`. To update it, replace that file and keep the name.
- **Mobile banner (optional):** save it as `assets/img/hero-banner-mobile.webp`, then uncomment the `<source>` line in `index.html`.
- **SVG logo:** put it in `assets/img/` and update the two `class="logo"` images and the icon link in `index.html`.
