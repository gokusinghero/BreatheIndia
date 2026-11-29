/**
 * AI Co-Pilot message, GenUI widget identifier, and custom action plan types.
 */

/** Interactive GenUI decision widget identifiers rendered inside AI responses. */
export type WidgetType = "pediatric" | "purifier" | "diurnal" | "asthma" | "rwa";

/** Chat conversation message item with stable key identifier and optional GenUI widget. */
export interface ChatMessage {
  /** Unique deterministic React list key identifier. */
  readonly id: string;
  /** Message author role in the conversation. */
  readonly role: "user" | "assistant";
  /** Sanitized plain-text message body. */
  readonly text: string;
  /** Optional interactive GenUI widget attached to assistant replies. */
  readonly widget?: WidgetType | null;
}

/** Structured 4-pillar clean-air action plan synthesized locally or via Gemini. */
export interface CustomActionPlan {
  /** Concise headline summarizing city, AQI, and household scope. */
  readonly headline: string;
  /** Morning and solar-window routine recommendation. */
  readonly routine: string;
  /** Priority indoor filtration and sealing recommendation. */
  readonly indoorHack: string;
  /** Priority personal and community eco-swap recommendation. */
  readonly ecoSwap: string;
  /** Quantified daily/winter PM2.5 and CO2 prevention summary. */
  readonly directImpact: string;
  /** Engine attribution label (local engine or Gemini model). */
  readonly source: string;
}
