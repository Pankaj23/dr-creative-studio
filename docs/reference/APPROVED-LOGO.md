# Dr Creative Studio approved logo

Approved by the business owner in this conversation on 17 October 2026.

## Master asset

The approved design is `dr-creative-studio-logo.png`, the original 1536 by 1024 transparent raster image. It has not been redrawn, regenerated, cropped, or overwritten. The white-background concept and numbered alternative concepts are not approved master assets.

## Website theme behavior

Use the original image in both themes. On a light surface, display it unchanged. On a dark surface, apply `filter: brightness(0) invert(1)` to the logo image only. This renders the logo white while preserving its alpha transparency and exact geometry. Do not apply this filter to artwork photographs or an entire page.

Use `brand-logo.css` with an image bearing the class `brand-logo`. Set `data-theme="light"` or `data-theme="dark"` on the page root to follow the user's saved theme. If no explicit theme is set, the stylesheet follows the system preference. For a logo placed on a contrasting card or header, use `on-light` or `on-dark` to match that actual surface. Print styling returns to black on a light surface.

Example markup:

```html
<html lang="en" data-theme="dark">
  <!-- Include brand-logo.css in the page head. -->
  <a href="/" aria-label="Dr Creative Studio home">
    <img class="brand-logo" src="/branding/dr-creative-studio-logo.png"
         width="1536" height="1024" alt="Dr Creative Studio">
  </a>
</html>
```

The paths above are an integration example; the website itself has not yet been implemented. `logo-theme-preview.html` demonstrates both treatments side by side using the actual original file.

## Product packaging

Use the approved black logo on white or light-colored tags, stickers, cards, and packaging. For dark packaging, specify a white-ink rendition of the same design to the printer; CSS inversion is a website display treatment, not a separate white-ink print file. Do not substitute the generated white-background concept.

Preserve proportions, retain clear space, and do not stretch, add shadows, or modify the lettering. Test the smallest intended physical size because fine details may fill in or disappear. This is a PNG raster master, not a vector file; large-format production and specialist print processes may need a faithfully traced and approved vector master. No vector or white-ink separation is claimed to have been produced.

## Status of earlier notes

This approval record supersedes the earlier concept-selection and unverified-transparency notes. Theme variants are rendered from the original file with CSS; no new image generation was used to finalize them.

File inspection confirmed transparency and image dimensions. The local HTML preview could not be opened for browser visual verification because the browser security policy blocks local file URLs. Visual verification at the final website's supported screen sizes remains part of integration acceptance.
