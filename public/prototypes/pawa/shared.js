// Scroll reveals
const io = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
}, { rootMargin: "0px 0px -10% 0px" });
document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

// Before/after sliders
document.querySelectorAll(".ba").forEach((ba) => {
  const set = (x) => {
    const r = ba.getBoundingClientRect();
    const p = Math.min(100, Math.max(0, ((x - r.left) / r.width) * 100));
    ba.style.setProperty("--pos", p + "%");
  };
  let down = false;
  ba.addEventListener("pointerdown", (e) => { down = true; ba.setPointerCapture(e.pointerId); set(e.clientX); });
  ba.addEventListener("pointermove", (e) => { if (down) set(e.clientX); });
  ba.addEventListener("pointerup", () => (down = false));
  ba.addEventListener("pointercancel", () => (down = false));
  ba.tabIndex = 0;
  ba.setAttribute("role", "slider");
  ba.setAttribute("aria-label", "Before and after comparison");
  ba.addEventListener("keydown", (e) => {
    const cur = parseFloat(getComputedStyle(ba).getPropertyValue("--pos")) || 50;
    if (e.key === "ArrowLeft") ba.style.setProperty("--pos", Math.max(0, cur - 5) + "%");
    if (e.key === "ArrowRight") ba.style.setProperty("--pos", Math.min(100, cur + 5) + "%");
  });
});
