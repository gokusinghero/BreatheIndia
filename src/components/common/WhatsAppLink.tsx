import React from "react";
import { buildSafeUrl } from "../../utils/http";

/** Props accepted by `WhatsAppLink`. */
export interface WhatsAppLinkProps {
  /** Circular text payload encoded into the `wa.me` query parameter. */
  readonly message: string;
  /** Anchor link label content. */
  readonly children?: React.ReactNode;
  /** Optional explicit accessible label distinguishing multiple share links. */
  readonly ariaLabel?: string;
  /** Optional Tailwind utility classes. */
  readonly className?: string;
}

/**
 * Safe external WhatsApp share anchor using encoded URL query params and `noopener noreferrer`.
 *
 * @param props - Share message text, optional accessible label, and anchor styling.
 * @returns External WhatsApp share anchor element.
 */
export const WhatsAppLink = React.memo(function WhatsAppLink({
  message,
  children = "Send via WhatsApp",
  ariaLabel,
  className = ""
}: WhatsAppLinkProps): React.ReactElement {
  const href = buildSafeUrl("https://wa.me/", { text: message });
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={ariaLabel}
      className={className}
    >
      {children}
    </a>
  );
});
