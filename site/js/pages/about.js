// site/js/pages/about.js - what Znanjograf is, where its content comes from, the
// licences, the known limits and the privacy promise. Every sentence is in strings.js;
// the only text written here is the names of licences and products, which must stay
// as they are in the Cyrillic mirror too.

import { esc, hrefTo, initCommon, t } from "../common.js";
import { dayKey } from "../learn.js";
import { exportData, importData, parseBackup } from "../storage.js";

const NAMES = { mit: "MIT", ccby: "CC BY 4.0", katex: "KaTeX", isc: "ISC", goatcounter: "GoatCounter" };
const LIMITS = ["about.limits.1", "about.limits.2", "about.limits.3", "about.limits.4", "about.limits.5"];

// Keys ending in Html hold simple markup from strings.js and go in unescaped.
const html = (key, params) => t(key, params);

function markup() {
  return `<div class="zg-wrap zg-narrow">
  <h1 class="zg-title" data-zg-focus>${esc(t("about.title"))}</h1>
  <p class="zg-lead">${esc(t("about.lead"))}</p>

  <section class="zg-section" aria-labelledby="zg-about-what">
    <h2 class="zg-subtitle" id="zg-about-what">${esc(t("about.what.title"))}</h2>
    <ul>
      <li>${html("about.what.graphHtml")}</li>
      <li>${html("about.what.bankHtml")}</li>
      <li>${html("about.what.diagHtml")}</li>
    </ul>
  </section>

  <section class="zg-section" aria-labelledby="zg-about-sources">
    <h2 class="zg-subtitle" id="zg-about-sources">${esc(t("about.sources.title"))}</h2>
    <p>${esc(t("about.sources.p1"))}</p>
    <p>${esc(t("about.sources.p2"))}</p>
    <p>${html("about.sources.repoHtml")}</p>
    <p class="zg-note zg-note-warn">${esc(t("about.notOfficial"))}</p>
  </section>

  <section class="zg-section" aria-labelledby="zg-about-licence">
    <h2 class="zg-subtitle" id="zg-about-licence">${esc(t("about.licence.title"))}</h2>
    <p>${html("about.licence.codeHtml", { mit: NAMES.mit })}</p>
    <p>${html("about.licence.dataHtml", { ccby: NAMES.ccby })}</p>
    <p>${html("about.licence.katexHtml", { katex: NAMES.katex, mit: NAMES.mit })}</p>
    <p>${html("about.licence.goatcounterHtml", { goatcounter: NAMES.goatcounter, isc: NAMES.isc })}</p>
  </section>

  <section class="zg-section" aria-labelledby="zg-about-limits">
    <h2 class="zg-subtitle" id="zg-about-limits">${esc(t("about.limits.title"))}</h2>
    <ol>${LIMITS.map((key) => `<li>${esc(t(key))}</li>`).join("")}</ol>
  </section>

  <section class="zg-section" aria-labelledby="zg-about-review">
    <h2 class="zg-subtitle" id="zg-about-review">${esc(t("about.review.title"))}</h2>
    <p>${esc(t("about.review.text"))}</p>
    <p><a href="${esc(hrefTo("pregled/"))}">${esc(t("about.review.link"))}</a></p>
  </section>

  <section class="zg-section" aria-labelledby="zg-about-privacy">
    <h2 class="zg-subtitle" id="zg-about-privacy">${esc(t("about.privacy.title"))}</h2>
    <p>${esc(t("about.privacy.p1"))}</p>
    <p>${esc(t("about.privacy.counter"))}</p>
    <p>${esc(t("about.privacy.p2"))}</p>
    <p>${html("about.privacy.p3Html")}</p>
    <p>${esc(t("about.privacy.p4"))}</p>
  </section>

  <section class="zg-section" aria-labelledby="zg-about-data">
    <h2 class="zg-subtitle" id="zg-about-data">${esc(t("about.data.title"))}</h2>
    <p>${esc(t("about.data.text"))}</p>
    <div class="zg-actions">
      <button type="button" class="zg-btn zg-btn-secondary" data-zg-export>${esc(t("about.data.export"))}</button>
      <button type="button" class="zg-btn zg-btn-quiet" data-zg-import>${esc(t("about.data.import"))}</button>
      <input type="file" accept=".json,application/json" data-zg-file hidden>
    </div>
    <p class="zg-hint" role="status" data-zg-data-status></p>
  </section>
</div>`;
}

/** Everything this browser holds, as one file the reader keeps. */
function exportFile() {
  const blob = new Blob([JSON.stringify(exportData(), null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `znanjograf-data-${dayKey(Date.now())}.json`;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

/** Merges a file the reader chose into what is stored; every open page hears that the data changed. */
async function importFile(file, status) {
  const data = file ? parseBackup(await file.text()) : null;
  if (!data) {
    status.textContent = t("about.data.invalid");
    status.setAttribute("role", "alert");
    return;
  }
  const summary = importData(data);
  status.setAttribute("role", "status");
  status.textContent = t("about.data.imported", summary);
  window.dispatchEvent(new StorageEvent("storage", { key: null }));
}

function main() {
  if (!initCommon()) return;
  const root = document.getElementById("zg-main") || document.body;
  root.innerHTML = markup();
  const file = root.querySelector("[data-zg-file]");
  const status = root.querySelector("[data-zg-data-status]");
  root.querySelector("[data-zg-export]").addEventListener("click", exportFile);
  root.querySelector("[data-zg-import]").addEventListener("click", () => file.click());
  file.addEventListener("change", () => {
    importFile(file.files[0], status).catch((error) => {
      console.error(error);
      status.textContent = t("about.data.invalid");
      status.setAttribute("role", "alert");
    });
    file.value = "";
  });
}

main();
