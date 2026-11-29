import type React from "react";
import { useRef } from "react";
import { createPortal } from "react-dom";
import { useFocusTrap } from "../../hooks/useFocusTrap";

/** Props accepted by `Modal`. */
export interface ModalProps {
  /** Whether the modal dialog is currently visible. */
  readonly isOpen: boolean;
  /** Callback invoked when the modal requests dismissal via Escape or backdrop click. */
  readonly onClose: () => void;
  /** Element `id` of the dialog title linked via `aria-labelledby`. */
  readonly titleId: string;
  /** Dialog body content. */
  readonly children: React.ReactNode;
  /** Optional Tailwind max-width utility class constraining the dialog container. */
  readonly maxWidthClass?: string;
  /** Optional element ref receiving initial focus when the dialog opens. */
  readonly initialFocusRef?: React.RefObject<HTMLElement | null>;
}

/**
 * Accessible dialog modal rendered into `document.body` via portal with focus
 * trapping, background `#root` inertness, Escape handling, and focus restoration.
 *
 * @param props - Modal visibility, close handler, ARIA title id, and optional initial focus ref.
 * @returns Portaled modal dialog element or `null` when closed.
 */
export function Modal({
  isOpen,
  onClose,
  titleId,
  children,
  maxWidthClass = "max-w-lg",
  initialFocusRef
}: ModalProps): React.ReactElement | null {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useFocusTrap({
    isOpen,
    containerRef,
    onClose,
    initialFocusRef
  });

  if (!isOpen) return null;

  const dialogTree = (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        tabIndex={-1}
        aria-label="Close modal overlay"
        onClick={onClose}
        className="fixed inset-0 bg-[#050807]/85 backdrop-blur-sm cursor-default"
      />
      <div
        ref={containerRef}
        role="dialog"
        tabIndex={-1}
        aria-modal="true"
        aria-labelledby={titleId}
        className={`relative z-10 w-full ${maxWidthClass} bg-surface border border-zinc-700 rounded-3xl shadow-2xl overflow-hidden outline-none`}
      >
        {children}
      </div>
    </div>
  );

  return createPortal(dialogTree, document.body);
}
