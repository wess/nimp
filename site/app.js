for (const terminal of document.querySelectorAll("[data-terminal]")) {
  const copy = terminal.querySelector("[data-copy]");
  const status = terminal.querySelector("[data-copy-status]");
  if (!navigator.clipboard?.writeText) continue;

  copy.hidden = false;
  let reset;
  copy.addEventListener("click", async () => {
    clearTimeout(reset);
    try {
      await navigator.clipboard.writeText(terminal.querySelector("code").textContent);
      copy.textContent = "Copied";
      status.textContent = "Commands copied";
    } catch {
      status.textContent = "Select the commands to copy them";
      copy.textContent = "Select text";
    }
    reset = setTimeout(() => { copy.textContent = "Copy"; }, 1800);
  });
}
