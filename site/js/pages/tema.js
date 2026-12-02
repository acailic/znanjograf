// site/js/pages/tema.js - a generated topic page: the shared chrome and the script switch, the
// maths that the build left as $...$ in the text, and the copyable share line.

import { announce, initCommon, t } from "../common.js";
import { renderMath } from "../ui/question.js";

const context = initCommon();
if (context) {
  for (const node of document.querySelectorAll("[data-zg-math]")) {
    node.innerHTML = renderMath(node.textContent);
  }
  wireShare();
}

function wireShare() {
  const section = document.querySelector("[data-zg-share-topic]");
  if (!section) return;
  const pitch = section.querySelector("[data-zg-share-text]");
  const link = section.querySelector("[data-zg-share-link]");
  const button = section.querySelector("[data-zg-share-copy]");
  if (!pitch || !link || !button) return;
  button.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(`${pitch.textContent.trim()} ${link.getAttribute("href")}`);
      button.textContent = t("topic.share.copied");
      announce(t("topic.share.copied"));
    } catch {
      announce(t("result.share.manual"));
    }
  });
}