// site/js/pages/tema.js - a generated topic page: the shared chrome and the script switch, then
// the maths that the build left as $...$ in the text, typeset here when the browser can.

import { initCommon } from "../common.js";
import { renderMath } from "../ui/question.js";

const context = initCommon();
if (context) {
  for (const node of document.querySelectorAll("[data-zg-math]")) {
    node.innerHTML = renderMath(node.textContent);
  }
}
