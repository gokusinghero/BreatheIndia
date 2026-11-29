/**
 * Accessible modal focus-trap hook managing `#root` inertness, initial focus,
 * Tab/Shift+Tab wrapping, Escape closing, and focus restoration.
 */

import type React from "react";
import { useEffect, useRef } from "react";

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Configuration options for `useFocusTrap`. */
export interface UseFocusTrapOptions {
  /** Whether the modal dialog is currently open. */
  readonly isOpen: boolean;
  /** Ref pointing to the modal dialog container element. */
  readonly containerRef: React.RefObject<HTMLDivElement | null>;
  /** Callback invoked when the user presses Escape to close the dialog. */
  readonly onClose: () => void;
  /** Optional element ref receiving initial focus when the modal opens. */
  readonly initialFocusRef?: React.RefObject<HTMLElement | null>;
}

function handleTabTrap(e: KeyboardEvent, container: HTMLDivElement): void {
  const focusables = Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
  if (focusables.length === 0) {
    e.preventDefault();
    container.focus();
    return;
  }
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  if (!first || !last) return;

  const activeEl = document.activeElement;
  const isInside = activeEl instanceof Node && container.contains(activeEl);
  if (!isInside) {
    e.preventDefault();
    (e.shiftKey ? last : first).focus();
    return;
  }
  if (e.shiftKey && activeEl === first) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && activeEl === last) {
    e.preventDefault();
    first.focus();
  }
}

/**
 * Trap keyboard focus inside an open modal dialog, make `#root` inert for screen readers,
 * close on Escape, and restore focus to the triggering element on close.
 *
 * @param options - Open state, dialog container ref, and close callback.
 * @returns Nothing.
 */
export function useFocusTrap({
  isOpen,
  containerRef,
  onClose,
  initialFocusRef
}: UseFocusTrapOptions): void {
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return undefined;

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const appRoot = document.getElementById("root");
    const prevAriaHidden = appRoot?.getAttribute("aria-hidden") ?? null;
    const prevInert = appRoot?.hasAttribute("inert") ?? false;

    if (appRoot) {
      appRoot.setAttribute("aria-hidden", "true");
      appRoot.setAttribute("inert", "");
    }

    const focusTimer = setTimeout(() => {
      const preferred = initialFocusRef?.current;
      if (preferred && preferred.isConnected) {
        preferred.focus();
        return;
      }
      const firstFocusable = containerRef.current?.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
      if (firstFocusable) firstFocusable.focus();
      else containerRef.current?.focus();
    }, 0);

    const handleKeyDown = (e: KeyboardEvent): void => {
      if (e.key === "Escape") {
        e.preventDefault();
        onCloseRef.current();
        return;
      }
      if (e.key === "Tab" && containerRef.current) {
        handleTabTrap(e, containerRef.current);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      clearTimeout(focusTimer);
      window.removeEventListener("keydown", handleKeyDown);
      if (appRoot) {
        if (prevAriaHidden === null) appRoot.removeAttribute("aria-hidden");
        else appRoot.setAttribute("aria-hidden", prevAriaHidden);
        if (!prevInert) appRoot.removeAttribute("inert");
      }
      if (
        previousFocusRef.current?.isConnected &&
        typeof previousFocusRef.current.focus === "function"
      ) {
        previousFocusRef.current.focus();
      }
    };
  }, [isOpen, containerRef, initialFocusRef]);
}
