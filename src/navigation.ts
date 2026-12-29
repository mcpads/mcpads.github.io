export interface NavigationSectionPosition {
  navigationId: string;
  top: number;
}

export function findCurrentNavigationSection(
  markerY: number,
  sections: readonly NavigationSectionPosition[],
  pageEnd?: { visibleTop: number; target: string | undefined },
): string | null {
  // Several short sections can share the same final scroll position.
  if (pageEnd) {
    const target = sections.find((section) => section.navigationId === pageEnd.target);
    if (target && target.top >= pageEnd.visibleTop - 1) return target.navigationId;
    return sections.at(-1)?.navigationId ?? null;
  }

  let currentSection: string | null = null;

  for (const section of sections) {
    if (section.top > markerY) break;
    currentSection = section.navigationId;
  }

  return currentSection;
}
