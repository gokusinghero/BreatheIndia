import React, { useEffect, useRef } from "react";
import { createPortal } from "react-dom";

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Accessible modal dialog with Escape handling, backdrop click dismissal,
 * keyboard focus trapping, and focus restoration on close.
 */
export default function Modal({
  isOpen,
  onClose,
  titleId,
  initialFocusRef,
  maxWidthClass = "max-w-md",
  children
}) {
  const dialogRef = useRef(null);
  const previousFocusRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return;
    previousFocusRef.current = document.activeElement;

    const rootEl = document.getElementById("root");
    const mainEl = document.getElementById("main-content");
    const bgTarget =
      rootEl && dialogRef.current && !rootEl.contains(dialogRef.current)
        ? rootEl
        : mainEl && dialogRef.current && !mainEl.contains(dialogRef.current)
        ? mainEl
        : null;

    let prevInert = false;
    let prevAriaHidden = null;
    if (bgTarget) {
      prevInert = bgTarget.inert;
      prevAriaHidden = bgTarget.getAttribute("aria-hidden");
      bgTarget.inert = true;
      bgTarget.setAttribute("aria-hidden", "true");
    }

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        onCloseRef.current?.();
        return;
      }
      if (e.key === "Tab" && dialogRef.current) {
        const focusables = Array.from(dialogRef.current.querySelectorAll(FOCUSABLE_SELECTOR));
        if (focusables.length === 0) {
          e.preventDefault();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    const focusTimer = setTimeout(() => {
      if (initialFocusRef?.current) {
        initialFocusRef.current.focus();
      } else {
        dialogRef.current?.querySelector(FOCUSABLE_SELECTOR)?.focus();
      }
    }, 20);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      clearTimeout(focusTimer);
      if (bgTarget) {
        bgTarget.inert = prevInert;
        if (prevAriaHidden === null) bgTarget.removeAttribute("aria-hidden");
        else bgTarget.setAttribute("aria-hidden", prevAriaHidden);
      }
      if (previousFocusRef.current && typeof previousFocusRef.current.focus === "function") {
        previousFocusRef.current.focus();
      }
    };
  }, [isOpen, initialFocusRef]);

  if (!isOpen) return null;

  const modalNode = (
    <div
      className="fixed inset-0 z-50 bg-[#0E1110]/80 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCloseRef.current?.();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`w-full ${maxWidthClass} bg-[#161B19] rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 shadow-[0_20px_50px_rgba(0,0,0,0.8)] border border-zinc-800 max-h-[85vh] flex flex-col`}
      >
        {children}
      </div>
    </div>
  );

  return typeof document !== "undefined" ? createPortal(modalNode, document.body) : modalNode;
}
