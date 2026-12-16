/**
 * Mobile formation switcher for the work stage.
 * Keeps the compact non-sticky stage synced with visible project formations
 * without modifying the main stage controller.
 */
export function initMobileStageSwitcher(root: ParentNode = document): void {
  const stageEl = root.querySelector<HTMLElement>("[data-stage]");
  const switcher = stageEl?.querySelector<HTMLElement>("[data-stage-switcher]");
  if (!stageEl || !switcher) return;

  const prevBtn = switcher.querySelector<HTMLButtonElement>("[data-stage-prev]");
  const nextBtn = switcher.querySelector<HTMLButtonElement>("[data-stage-next]");
  const nameEl = switcher.querySelector<HTMLElement>("[data-stage-name]");
  const countEl = switcher.querySelector<HTMLElement>("[data-stage-count]");
  const allProjects = Array.from(root.querySelectorAll<HTMLElement>("article.project[data-formation]"));
  if (!prevBtn || !nextBtn || allProjects.length === 0) return;

  const getVisibleProjects = (): HTMLElement[] => {
    const visible = allProjects.filter((card) => !card.hidden);
    return visible.length > 0 ? visible : allProjects;
  };

  const syncDisplay = (): void => {
    const projects = getVisibleProjects();
    const activeId = stageEl.dataset.active ?? "";
    const matchIndex = projects.findIndex((card) => card.dataset.formation === activeId);
    const index = matchIndex >= 0 ? matchIndex : 0;
    const current = projects[index];
    const title = current?.querySelector(".project__title, h3, h4")?.textContent?.trim() ?? activeId;

    if (nameEl) nameEl.textContent = title;
    if (countEl) countEl.textContent = `${index + 1} / ${projects.length}`;
    const single = projects.length <= 1;
    prevBtn.disabled = single;
    nextBtn.disabled = single;
  };

  const stepFormation = (delta: -1 | 1): void => {
    const projects = getVisibleProjects();
    if (projects.length === 0) return;
    const activeId = stageEl.dataset.active ?? "";
    const currentIndex = Math.max(0, projects.findIndex((card) => card.dataset.formation === activeId));
    const nextIndex = (currentIndex + delta + projects.length) % projects.length;
    projects[nextIndex]?.dispatchEvent(new PointerEvent("pointerenter", { bubbles: false }));
    syncDisplay();
  };

  prevBtn.addEventListener("click", () => stepFormation(-1));
  nextBtn.addEventListener("click", () => stepFormation(1));

  const stageObserver = new MutationObserver(syncDisplay);
  stageObserver.observe(stageEl, { attributes: true, attributeFilter: ["data-active"] });

  const filterObserver = new MutationObserver(syncDisplay);
  allProjects.forEach((card) => filterObserver.observe(card, { attributes: true, attributeFilter: ["hidden"] }));

  syncDisplay();
}
