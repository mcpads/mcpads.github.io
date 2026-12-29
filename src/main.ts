import "./glossary";
import {
  findCurrentNavigationSection,
  type NavigationSectionPosition,
} from "./navigation";

type PageLanguage = "ko" | "en";

const languageButtons = Array.from(
  document.querySelectorAll<HTMLButtonElement>("[data-language]"),
);
const translatedElements = Array.from(
  document.querySelectorAll<HTMLElement>("[data-copy]"),
);
const translatedLabels = Array.from(
  document.querySelectorAll<HTMLElement>("[data-aria-label-ko][data-aria-label-en]"),
);
const menuToggle = document.querySelector<HTMLButtonElement>(".menu-toggle");
const siteNavigation = document.querySelector<HTMLElement>(".site-navigation");
const siteHeader = document.querySelector<HTMLElement>(".site-header");
const navigationLinks = Array.from(
  document.querySelectorAll<HTMLAnchorElement>("[data-section-link]"),
);
const navigationSections = Array.from(
  document.querySelectorAll<HTMLElement>("[data-navigation-section]"),
);
let currentPageLanguage: PageLanguage = "ko";
let navigationUpdateFrame: number | undefined;

function isPageLanguage(value: string | null): value is PageLanguage {
  return value === "ko" || value === "en";
}

function readSavedLanguage(): PageLanguage {
  try {
    const savedLanguage = window.localStorage.getItem("page-language");
    if (isPageLanguage(savedLanguage)) return savedLanguage;
  } catch {
    // Storage can be disabled by browser preferences.
  }
  return "ko";
}

function setPageLanguage(language: PageLanguage): void {
  currentPageLanguage = language;
  document.documentElement.lang = language;

  translatedElements.forEach((element) => {
    element.hidden = element.dataset.copy !== language;
  });

  translatedLabels.forEach((element) => {
    const label = language === "ko"
      ? element.dataset.ariaLabelKo
      : element.dataset.ariaLabelEn;
    if (label) element.setAttribute("aria-label", label);
  });

  languageButtons.forEach((button) => {
    const isActive = button.dataset.language === language;
    button.setAttribute("aria-pressed", String(isActive));
  });

  updateMenuToggleLabel(menuToggle?.getAttribute("aria-expanded") === "true");
  scheduleNavigationUpdate();
}

function updateMenuToggleLabel(isOpen: boolean): void {
  const label = menuToggle?.querySelector<HTMLElement>(".sr-only");
  if (!label) return;

  const menuLabels = {
    ko: isOpen ? "메뉴 닫기" : "메뉴 열기",
    en: isOpen ? "Close menu" : "Open menu",
  };
  label.textContent = menuLabels[currentPageLanguage];
}

function setMobileNavigation(isOpen: boolean): void {
  if (!menuToggle || !siteNavigation) return;

  menuToggle.setAttribute("aria-expanded", String(isOpen));
  siteNavigation.dataset.open = String(isOpen);
  updateMenuToggleLabel(isOpen);
}

function dismissOutsideMenu(event: Event): void {
  if (siteNavigation?.dataset.open !== "true" || !(event.target instanceof Node)) return;
  if (!menuToggle?.contains(event.target) && !siteNavigation.contains(event.target)) {
    setMobileNavigation(false);
  }
}

function updateCurrentSection(sectionId: string | null): void {
  navigationLinks.forEach((link) => {
    const isCurrent = link.dataset.sectionLink === sectionId;
    if (isCurrent) {
      link.setAttribute("aria-current", "location");
    } else {
      link.removeAttribute("aria-current");
    }
  });
}

function readNavigationSectionPositions(): NavigationSectionPosition[] {
  return navigationSections.flatMap((section) => {
    const navigationId = section.dataset.navigationSection;
    return navigationId ? [{ navigationId, top: section.offsetTop }] : [];
  });
}

function atPageEnd(): boolean {
  const maxScrollY = document.documentElement.scrollHeight - window.innerHeight;
  return maxScrollY > 0 && window.scrollY >= maxScrollY - 1;
}

function updateCurrentNavigationSection(): void {
  if (!navigationSections.length) return;
  const headerHeight = siteHeader?.offsetHeight ?? 0;
  const visibleTop = window.scrollY + headerHeight;
  const markerY = visibleTop + Math.min(window.innerHeight * 0.25, 180);
  const pageEnd = atPageEnd() ? {
    visibleTop,
    target: document.querySelector(":target")
      ?.closest<HTMLElement>("[data-navigation-section]")?.dataset.navigationSection,
  } : undefined;
  const currentSection = findCurrentNavigationSection(
    markerY,
    readNavigationSectionPositions(),
    pageEnd,
  );
  updateCurrentSection(currentSection);
}

function scheduleNavigationUpdate(): void {
  if (navigationUpdateFrame !== undefined) return;

  navigationUpdateFrame = window.requestAnimationFrame(() => {
    navigationUpdateFrame = undefined;
    updateCurrentNavigationSection();
  });
}

languageButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const language = button.dataset.language ?? null;
    if (!isPageLanguage(language) || language === currentPageLanguage) return;

    // Translations wrap differently. Keep the page end in view across the switch.
    const keepEnd = atPageEnd();
    setPageLanguage(language);
    if (keepEnd) {
      window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" });
    }
    try {
      window.localStorage.setItem("page-language", language);
    } catch {
      // The current page still switches when this preference cannot be saved.
    }
  });
});

menuToggle?.addEventListener("click", () => {
  setMobileNavigation(menuToggle.getAttribute("aria-expanded") !== "true");
});
siteNavigation?.addEventListener("click", (event) => {
  if (event.target instanceof Element && event.target.closest("a")) setMobileNavigation(false);
});
document.addEventListener("pointerdown", dismissOutsideMenu);
document.addEventListener("focusin", dismissOutsideMenu);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && siteNavigation?.dataset.open === "true") {
    setMobileNavigation(false);
    menuToggle?.focus();
  }
});
window.matchMedia("(max-width: 820px)").addEventListener("change", () => setMobileNavigation(false));
document.documentElement.classList.add("interactive");

window.addEventListener("scroll", scheduleNavigationUpdate, { passive: true });
window.addEventListener("resize", scheduleNavigationUpdate);
window.addEventListener("hashchange", scheduleNavigationUpdate);
new ResizeObserver(scheduleNavigationUpdate).observe(document.body);

document.querySelectorAll<HTMLElement>("[data-current-year]").forEach((element) => {
  element.textContent = String(new Date().getFullYear());
});

setPageLanguage(readSavedLanguage());
updateCurrentNavigationSection();
