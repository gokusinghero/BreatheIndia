import type React from "react";
import { UI_SURFACE_CARD } from "../../constants/uiClasses";

/** Props accepted by `SectionCard`. */
export interface SectionCardProps {
  /** Card section inner content. */
  readonly children: React.ReactNode;
  /** Optional additional Tailwind utility classes appended to the section container. */
  readonly className?: string;
  /** Heading element `id` providing an accessible name for the `<section>` landmark. */
  readonly ariaLabelledBy?: string;
}

/**
 * Shared dark pine-slate container card ensuring uniform borders, spacing, and surface tokens.
 *
 * @param props - Section children, optional class overrides, and ARIA label heading reference.
 * @returns Styled `<section>` surface card element.
 */
export function SectionCard({
  children,
  className = "",
  ariaLabelledBy
}: SectionCardProps): React.ReactElement {
  return (
    <section
      aria-labelledby={ariaLabelledBy}
      className={`p-6 md:p-8 ${UI_SURFACE_CARD} ${className}`.trim()}
    >
      {children}
    </section>
  );
}
