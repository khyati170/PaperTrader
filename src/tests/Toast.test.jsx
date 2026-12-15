import { render, screen, fireEvent, act } from "@testing-library/react";
import { describe, it, expect, vi, afterEach } from "vitest";
import { ToastProvider, useToast } from "../context/ToastContext";

// A tiny component that lets the tests trigger toasts
function Demo() {
    const { showToast } = useToast();

    return (
        <>
            <button onClick={() => showToast("Saved!", "success")}>Show success</button>
            <button onClick={() => showToast("Failed!", "error")}>Show error</button>
        </>
    );
}

const renderDemo = () =>
    render(
        <ToastProvider>
            <Demo />
        </ToastProvider>
    );

afterEach(() => {
    vi.useRealTimers();
});

describe("Toast", () => {
    it("shows a message when showToast is called", () => {
        renderDemo();

        fireEvent.click(screen.getByText("Show success"));

        expect(screen.getByText("Saved!")).toBeInTheDocument();
    });

    it("uses the right style for each type", () => {
        renderDemo();

        fireEvent.click(screen.getByText("Show success"));
        fireEvent.click(screen.getByText("Show error"));

        expect(screen.getByText("Saved!")).toHaveClass("toast", "toast-success");
        expect(screen.getByText("Failed!")).toHaveClass("toast", "toast-error");
    });

    it("can show several toasts at once", () => {
        renderDemo();

        fireEvent.click(screen.getByText("Show success"));
        fireEvent.click(screen.getByText("Show error"));

        expect(screen.getByText("Saved!")).toBeInTheDocument();
        expect(screen.getByText("Failed!")).toBeInTheDocument();
    });

    it("disappears by itself after 3 seconds", () => {
        vi.useFakeTimers();
        renderDemo();

        fireEvent.click(screen.getByText("Show success"));
        expect(screen.getByText("Saved!")).toBeInTheDocument();

        act(() => {
            vi.advanceTimersByTime(3100);
        });

        expect(screen.queryByText("Saved!")).not.toBeInTheDocument();
    });

    it("disappears when it is clicked", () => {
        renderDemo();

        fireEvent.click(screen.getByText("Show success"));
        fireEvent.click(screen.getByText("Saved!"));

        expect(screen.queryByText("Saved!")).not.toBeInTheDocument();
    });

    it("throws a clear error when used outside ToastProvider", () => {
        const spy = vi.spyOn(console, "error").mockImplementation(() => { });

        expect(() => render(<Demo />)).toThrow("useToast must be used inside ToastProvider");

        spy.mockRestore();
    });
});