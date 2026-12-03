(() => {
  const picker = document.getElementById("training-section-picker");
  if (typeof picker?.showModal !== "function") return;

  const launch = document.querySelector(".training-mobile-actions__sections");
  const menu = picker.querySelector("nav");
  const mobile = matchMedia("(max-width: 640px), (max-width: 1024px) and (pointer: coarse)");
  const sections = Array.from(document.querySelectorAll(".seo-toc a"), (source) => {
    const link = source.cloneNode(true);
    const target = document.getElementById(link.hash.slice(1));
    link.hidden = false;
    menu.append(link);
    return { link, target };
  });

  launch.hidden = false;
  launch.addEventListener("click", () => {
    // Measure before opening the dialog, which locks scrolling on the page.
    const current = sections.findLast(({ target }) => target.getBoundingClientRect().top <= 160);
    for (const section of sections) {
      if (section === current) section.link.setAttribute("aria-current", "location");
      else section.link.removeAttribute("aria-current");
    }
    picker.showModal();
  });

  menu.addEventListener("click", (event) => {
    const section = sections.find(({ link }) => link === event.target);
    if (!section) return;

    picker.close();
    section.target.tabIndex = -1;
    section.target.focus({ preventScroll: true });
  });

  picker.addEventListener("click", (event) => {
    if (event.target === picker) picker.close();
  });

  mobile.addEventListener("change", ({ matches }) => {
    if (!matches && picker.open) picker.close();
  });
})();
