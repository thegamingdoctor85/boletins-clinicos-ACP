"use strict";

function clearPrintSelection() {
  document.body.classList.remove("print-match");
  document.querySelector(".print-selected")?.classList.remove("print-selected");
}

document.querySelectorAll("[data-print-report]").forEach(button => {
  button.addEventListener("click", () => {
    clearPrintSelection();
    button.closest(".match-report").classList.add("print-selected");
    document.body.classList.add("print-match");
    window.print();
  });
});
window.addEventListener("afterprint", clearPrintSelection);

window.addEventListener("beforeprint", () => {
  if (document.body.classList.contains("print-match")) return;
  const report = document.getElementById(location.hash.slice(1));
  if (report?.classList.contains("match-report")) {
    report.classList.add("print-selected");
    document.body.classList.add("print-match");
  }
});
