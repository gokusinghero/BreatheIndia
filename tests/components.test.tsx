import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CopyButton } from "../src/components/common/CopyButton";
import { ErrorBoundary } from "../src/components/common/ErrorBoundary";
import { Modal } from "../src/components/common/Modal";
import { SocietyNameInput } from "../src/components/common/SocietyNameInput";
import { WhatsAppLink } from "../src/components/common/WhatsAppLink";
import { LifestyleControls } from "../src/components/dashboard/LifestyleControls";
import { useAi, usePreferences, useTelemetry, useUi } from "../src/context/BreatheSafeContext";
import { DEFAULT_LIFESTYLE } from "../src/data/defaults";
import { getNextTabOnKey } from "../src/utils/tabNavigation";
import type { TabId } from "../src/types/telemetry";

function CrashingChild({ shouldThrow, errMsg = "Simulated render crash" }: { readonly shouldThrow: boolean; readonly errMsg?: string }) {
  if (shouldThrow) throw new Error(errMsg);
  return <div>Recovered Content</div>;
}

describe("Shared Common UI Components", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("renders CopyButton confirmation, explicit ariaLabel, and triggers click handler", () => {
    const onClick = vi.fn();
    const { rerender } = render(
      <CopyButton copied={false} label="Share Plan" ariaLabel="Copy daily schedule" onClick={onClick} />
    );
    const btn = screen.getByRole("button", { name: "Copy daily schedule" });
    fireEvent.click(btn);
    expect(onClick).toHaveBeenCalledTimes(1);

    rerender(<CopyButton copied label="Share Plan" copiedLabel="Done!" onClick={onClick} />);
    expect(screen.getByText("Done!")).toBeInTheDocument();
  });

  it("preserves spaces while typing in SocietyNameInput and trims on blur", () => {
    const handleChange = vi.fn();
    render(<SocietyNameInput id="soc-test" value="Green" onChange={handleChange} />);
    const input = screen.getByLabelText(/Society \/ Neighborhood Name/i);

    fireEvent.change(input, { target: { value: "Green View <A>" } });
    expect(handleChange).toHaveBeenCalledWith("Green View A");

    fireEvent.blur(input, { target: { value: "   " } });
    expect(handleChange).toHaveBeenCalledWith("Our Society");
  });

  it("builds safe encoded WhatsApp share links", () => {
    render(<WhatsAppLink message="Hello AQI 250" />);
    const link = screen.getByRole("link", { name: /Send via WhatsApp/i });
    expect(link).toHaveAttribute("href", "https://wa.me/?text=Hello+AQI+250");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("catches child exceptions in ErrorBoundary, logs sanitized DEV errors, and supports Try Again recovery", () => {
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const { rerender } = render(
      <ErrorBoundary>
        <CrashingChild shouldThrow errMsg="Simulated render crash ?key=secret_token_12345" />
      </ErrorBoundary>
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Something went wrong");
    expect(errSpy).toHaveBeenCalledWith("[BreatheSafe UI Error]", "Simulated render crash ?key=[REDACTED]");

    vi.stubEnv("DEV", false);
    errSpy.mockClear();
    const { unmount: unmountProd } = render(
      <ErrorBoundary>
        <CrashingChild shouldThrow errMsg="Prod crash" />
      </ErrorBoundary>
    );
    expect(errSpy).not.toHaveBeenCalledWith("[BreatheSafe UI Error]", expect.anything());
    unmountProd();

    rerender(
      <ErrorBoundary>
        <CrashingChild shouldThrow={false} />
      </ErrorBoundary>
    );
    fireEvent.click(screen.getByRole("button", { name: /Try Again/i }));
    expect(screen.getByText("Recovered Content")).toBeInTheDocument();
    errSpy.mockRestore();
  });

  it("traps focus inside Modal portal, pulls outside focus back in, handles empty modals, and restores focus on close", () => {
    const rootDiv = document.createElement("div");
    rootDiv.id = "root";
    document.body.appendChild(rootDiv);

    const outsideBtn = document.createElement("button");
    outsideBtn.textContent = "Outside Trigger";
    document.body.appendChild(outsideBtn);

    const onClose = vi.fn();
    const { rerender } = render(
      <Modal isOpen onClose={onClose} titleId="test-modal-h">
        <h2 id="test-modal-h">Modal Title</h2>
        <button type="button">First</button>
        <button type="button">Last</button>
      </Modal>
    );

    expect(rootDiv.getAttribute("aria-hidden")).toBe("true");
    const initialDialog = screen.getByRole("dialog");
    const first = within(initialDialog).getByRole("button", { name: "First" });
    const last = within(initialDialog).getByRole("button", { name: "Last" });

    // Outside focus pulled into dialog on Tab and Shift+Tab
    outsideBtn.focus();
    fireEvent.keyDown(window, { key: "Tab" });
    expect(document.activeElement).toBe(first);

    outsideBtn.focus();
    fireEvent.keyDown(window, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(last);

    last.focus();
    fireEvent.keyDown(window, { key: "Tab" });
    expect(document.activeElement).toBe(first);

    first.focus();
    fireEvent.keyDown(window, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(last);

    fireEvent.click(screen.getByRole("button", { name: /Close modal overlay/i }));
    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(2);

    // Zero-focusables fallback focuses dialog container directly
    rerender(
      <Modal isOpen onClose={onClose} titleId="empty-modal-h">
        <h2 id="empty-modal-h">Empty Dialog</h2>
      </Modal>
    );
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveAttribute("tabindex", "-1");
    fireEvent.keyDown(window, { key: "Tab" });
    expect(document.activeElement).toBe(dialog);

    // Zero-focusables timer focuses container directly; closing restores focus only if trigger is connected
    vi.useFakeTimers();
    const triggerBtn = document.createElement("button");
    triggerBtn.textContent = "Trigger";
    document.body.appendChild(triggerBtn);
    triggerBtn.focus();

    rootDiv.setAttribute("aria-hidden", "true");
    rootDiv.setAttribute("inert", "");
    const { rerender: rerenderFocus } = render(
      <Modal isOpen onClose={onClose} titleId="timer-modal-h">
        <h2 id="timer-modal-h">No Focusables</h2>
      </Modal>
    );
    act(() => {
      vi.runAllTimers();
    });
    expect(document.activeElement).toBe(screen.getAllByRole("dialog").at(-1));

    rerenderFocus(
      <Modal isOpen={false} onClose={onClose} titleId="timer-modal-h">
        <h2 id="timer-modal-h">No Focusables</h2>
      </Modal>
    );
    expect(document.activeElement).toBe(triggerBtn);
    expect(rootDiv.getAttribute("aria-hidden")).toBe("true");
    expect(rootDiv.hasAttribute("inert")).toBe(true);

    // Detached trigger is not focused on close
    triggerBtn.focus();
    rerenderFocus(
      <Modal isOpen onClose={onClose} titleId="timer-modal-h">
        <h2 id="timer-modal-h">No Focusables</h2>
      </Modal>
    );
    triggerBtn.remove();
    rerenderFocus(
      <Modal isOpen={false} onClose={onClose} titleId="timer-modal-h">
        <h2 id="timer-modal-h">No Focusables</h2>
      </Modal>
    );
    expect(document.activeElement).not.toBe(triggerBtn);

    outsideBtn.remove();
    rootDiv.remove();
  });

  it("handles valid and non-navigation keys in getNextTabOnKey", () => {
    expect(getNextTabOnKey("ArrowRight", "dashboard")).toBe("routine");
    expect(getNextTabOnKey("ArrowLeft", "dashboard")).toBe("ai");
    expect(getNextTabOnKey("Home", "ai")).toBe("dashboard");
    expect(getNextTabOnKey("End", "dashboard")).toBe("ai");
    expect(getNextTabOnKey("Enter", "dashboard")).toBeNull();
    expect(getNextTabOnKey("ArrowRight", "unknown" as TabId)).toBeNull();
  });

  it("throws contextual errors when context hooks are called outside BreatheSafeProvider", () => {
    function OutsideProbe({ hook }: { readonly hook: () => unknown }) {
      hook();
      return null;
    }
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<OutsideProbe hook={useTelemetry} />)).toThrow("useTelemetry");
    expect(() => render(<OutsideProbe hook={usePreferences} />)).toThrow("usePreferences");
    expect(() => render(<OutsideProbe hook={useAi} />)).toThrow("useAi");
    expect(() => render(<OutsideProbe hook={useUi} />)).toThrow("useUi");
    errSpy.mockRestore();
  });

  it("falls back safely in LifestyleControls when selects receive unrecognized option values", () => {
    const setLifestyle = vi.fn();
    render(
      <LifestyleControls
        lifestyle={DEFAULT_LIFESTYLE}
        setLifestyle={setLifestyle}
        commuteNote="Test note"
      />
    );
    fireEvent.change(screen.getByLabelText(/Primary Daily Commute:/i), { target: { value: "invalid_mode" } });
    fireEvent.change(screen.getByLabelText(/Home Exposure Floor \/ Sealing:/i), { target: { value: "invalid_home" } });
    fireEvent.change(screen.getByLabelText(/Kitchen Setup:/i), { target: { value: "invalid_cook" } });
    expect(setLifestyle).toHaveBeenCalledTimes(3);

    const applyUpdater = (idx: number) => {
      const fn = setLifestyle.mock.calls[idx]?.[0] as ((prev: typeof DEFAULT_LIFESTYLE) => typeof DEFAULT_LIFESTYLE) | undefined;
      if (!fn) throw new Error("Expected updater callback");
      return fn(DEFAULT_LIFESTYLE);
    };
    expect(applyUpdater(0).commuteMode).toBe("auto_bus");
    expect(applyUpdater(1).homeType).toBe("ground_roadside");
    expect(applyUpdater(2).cookingStyle).toBe("gas_tadka");
  });
});
