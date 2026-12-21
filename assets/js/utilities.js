export function revealOnScroll(root = document) {
  if (!window.IntersectionObserver || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    }
  }, { rootMargin: "0px 0px 48px" });
  for (const element of root.querySelectorAll("[data-reveal], .timeline li")) {
    if (element.getBoundingClientRect().top >= innerHeight) observer.observe(element);
  }
}

// Let the initial view paint before fetching secondary content.
export function afterPaint(task) {
  requestAnimationFrame(() => requestAnimationFrame(() => {
    Promise.resolve().then(task).catch(console.warn);
  }));
}
