/* ==========================================================
   Edubba - გაკვეთილის სურათი და რუკა (window.IMS_FIGURE)
   ----------------------------------------------------------
   build(step.image) → <figure> სურათით, წარწერითა და ავტორობით (ან null).
   იყენებს გაკვეთილი (js/lesson.js) და მასწავლებლის „გაკვეთილები“
   (js/lesson-view.js). სტილი - css/lesson.css (.lesson-figure…).
   ========================================================== */
(function () {
  "use strict";

  const { createEl } = window.IMS_UTILS;

  // მხოლოდ პროექტის assets/images/ საქაღალდიდან და მხოლოდ სურათის ფორმატები
  const IMAGE_PATH = /^assets\/images\/(?!.*\.\.)[^\s"'<>\\?#]+\.(jpe?g|png|webp|gif|svg|avif)$/i;

  /** მხოლოდ https:// ბმულები (ავტორობისა და ლიცენზიისთვის) */
  function safeUrl(url) {
    return typeof url === "string" && /^https:\/\/[^\s"'<>]+$/.test(url.trim()) ? url.trim() : "";
  }

  function externalLink(text, href) {
    const a = createEl("a", "lesson-figure__link", text);
    a.href = href;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    return a;
  }

  /** step.image: "assets/images/x.jpg" ან { src, caption, alt, credit, licenseName, licenseUrl, sourceUrl } */
  function normalizeImage(image) {
    if (!image) return null;
    const data = typeof image === "string" ? { src: image } : image;
    if (!data || typeof data.src !== "string" || !IMAGE_PATH.test(data.src.trim())) return null;
    return {
      src: data.src.trim(),
      caption: typeof data.caption === "string" ? data.caption.trim() : "",
      credit: typeof data.credit === "string" ? data.credit.trim() : "",
      licenseName: typeof data.licenseName === "string" ? data.licenseName.trim() : "",
      licenseUrl: safeUrl(data.licenseUrl),
      sourceUrl: safeUrl(data.sourceUrl),
      alt: typeof data.alt === "string" && data.alt.trim() ? data.alt.trim() : "",
    };
  }

  /** <figure> სურათითა და წარწერით; ჩატვირთვის შეცდომისას იმალება. */
  function buildFigure(image) {
    const data = normalizeImage(image);
    if (!data) return null;

    // რუკა და სქემა (assets/images/map-… / scheme-….svg) - უფრო მაღალი; შეხებით სრული ზომით იხსნება
    const isMap = /^assets\/images\/(?:map|scheme)-/.test(data.src);
    const figure = createEl("figure", isMap ? "lesson-figure lesson-figure--map" : "lesson-figure");
    const img = document.createElement("img");
    img.className = "lesson-figure__img";
    img.src = data.src;
    img.alt = data.alt || data.caption || "ილუსტრაცია";
    img.decoding = "async";
    img.addEventListener("error", () => {
      figure.hidden = true;
    });
    if (isMap) {
      const zoom = createEl("a", "lesson-figure__zoom");
      zoom.href = data.src;
      zoom.target = "_blank";
      zoom.rel = "noopener";
      zoom.setAttribute("aria-label", /\/scheme-/.test(data.src) ? "სქემის გადიდება" : "რუკის გადიდება");
      zoom.append(img);
      figure.append(zoom);
    } else {
      figure.append(img);
    }

    if (data.caption || data.credit || data.licenseName) {
      const caption = createEl("figcaption", "lesson-figure__caption");
      if (data.caption) caption.append(createEl("span", "lesson-figure__text", data.caption));

      // ავტორობა: „ფოტო: … · CC BY-SA 2.0 · წყარო“ (CC ლიცენზიების მოთხოვნა)
      if (data.credit || data.licenseName) {
        const credit = createEl("span", "lesson-figure__credit");
        if (data.credit) credit.append(document.createTextNode(data.credit));
        if (data.licenseName) {
          if (credit.childNodes.length) credit.append(document.createTextNode(" · "));
          credit.append(data.licenseUrl ? externalLink(data.licenseName, data.licenseUrl) : document.createTextNode(data.licenseName));
        }
        if (data.sourceUrl) {
          credit.append(document.createTextNode(" · "), externalLink("წყარო", data.sourceUrl));
        }
        caption.append(credit);
      }
      figure.append(caption);
    }
    return figure;
  }

  window.IMS_FIGURE = Object.freeze({ build: buildFigure, normalize: normalizeImage });
})();
