import React from "react";
import { Share2 } from "lucide-react";
import { UI_ELEVATED_CARD, UI_PRIMARY_BUTTON } from "../../constants/uiClasses";
import type { WhatsAppBroadcastItem } from "../../utils/rwaMetrics";
import { CopyButton } from "../common/CopyButton";
import { SectionCard } from "../common/SectionCard";
import { WhatsAppLink } from "../common/WhatsAppLink";

/** Props accepted by `WhatsAppBroadcastGrid`. */
export interface WhatsAppBroadcastGridProps {
  /** Array of pre-formatted WhatsApp circular items for resident, school, and family groups. */
  readonly broadcasts: readonly WhatsAppBroadcastItem[];
  /** Currently copied broadcast identifier for clipboard feedback, or `null`. */
  readonly copiedId: string | null;
  /** Callback copying circular text into the browser clipboard. */
  readonly onCopy: (text: string, id: string, feedback?: string) => void;
}

/**
 * Memoized grid of ready-to-forward WhatsApp resident, school-bus, and senior-care circulars.
 *
 * @param props - Broadcast message list, copied item state, and copy callback.
 * @returns Section card displaying localized WhatsApp broadcast cards.
 */
export const WhatsAppBroadcastGrid = React.memo(function WhatsAppBroadcastGrid({
  broadcasts,
  copiedId,
  onCopy
}: WhatsAppBroadcastGridProps): React.ReactElement {
  return (
    <SectionCard ariaLabelledBy="whatsapp-circulars-heading" className="space-y-4">
      <h3 id="whatsapp-circulars-heading" className="font-display font-bold text-zinc-100 flex items-center gap-2">
        <Share2 size={16} className="text-teal-300" aria-hidden="true" />
        <span>One-Click WhatsApp Resident &amp; Parent Circulars</span>
      </h3>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {broadcasts.map((b) => (
          <div key={b.id} className={`p-4 ${UI_ELEVATED_CARD} flex flex-col justify-between gap-3`}>
            <div className="space-y-2">
              <p className="text-xs font-bold text-teal-200">{b.audience}</p>
              <p className="text-xs text-zinc-200 whitespace-pre-line leading-relaxed">{b.message}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-zinc-800">
              <CopyButton
                copied={copiedId === b.id}
                label="Copy Text"
                ariaLabel={`Copy ${b.audience} message`}
                onClick={() => onCopy(b.message, b.id, `Copied ${b.audience} message`)}
              />
              <WhatsAppLink
                message={b.message}
                ariaLabel={`Send ${b.audience} message via WhatsApp`}
                className={`px-3 py-1.5 ${UI_PRIMARY_BUTTON}`}
              />
            </div>
          </div>
        ))}
      </div>
    </SectionCard>
  );
});
