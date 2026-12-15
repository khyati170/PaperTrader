import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi } from "vitest";
import Modal from "../components/Modal";

const setup = (props = {}) => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();

    render(
        <Modal
            isOpen
            title="Log out?"
            onConfirm={onConfirm}
            onCancel={onCancel}
            {...props}
        >
            <p>Are you sure?</p>
        </Modal>
    );

    return { onConfirm, onCancel, user: userEvent.setup() };
};

describe("Modal", () => {
    it("shows the title and the content when open", () => {
        setup();

        expect(screen.getByText("Log out?")).toBeInTheDocument();
        expect(screen.getByText("Are you sure?")).toBeInTheDocument();
    });

    it("renders nothing when closed", () => {
        setup({ isOpen: false });

        expect(screen.queryByText("Log out?")).not.toBeInTheDocument();
    });

    it("uses Confirm and Cancel as the default button text", () => {
        setup();

        expect(screen.getByRole("button", { name: "Confirm" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Cancel" })).toBeInTheDocument();
    });

    it("uses custom button text when given", () => {
        setup({ confirmText: "Yes, Log Out", cancelText: "Stay Logged In" });

        expect(screen.getByRole("button", { name: "Yes, Log Out" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Stay Logged In" })).toBeInTheDocument();
    });

    it("calls onConfirm when the confirm button is clicked", async () => {
        const { user, onConfirm, onCancel } = setup();

        await user.click(screen.getByRole("button", { name: "Confirm" }));

        expect(onConfirm).toHaveBeenCalledTimes(1);
        expect(onCancel).not.toHaveBeenCalled();
    });

    it("calls onCancel when the cancel button is clicked", async () => {
        const { user, onConfirm, onCancel } = setup();

        await user.click(screen.getByRole("button", { name: "Cancel" }));

        expect(onCancel).toHaveBeenCalledTimes(1);
        expect(onConfirm).not.toHaveBeenCalled();
    });

    it("closes when the Escape key is pressed", async () => {
        const { user, onCancel } = setup();

        await user.keyboard("{Escape}");

        expect(onCancel).toHaveBeenCalledTimes(1);
    });

    it("closes when the dark background is clicked", async () => {
        const { user, onCancel } = setup();

        await user.click(document.querySelector(".modal-overlay"));

        expect(onCancel).toHaveBeenCalledTimes(1);
    });

    it("does not close when the box itself is clicked", async () => {
        const { user, onCancel } = setup();

        await user.click(screen.getByText("Are you sure?"));

        expect(onCancel).not.toHaveBeenCalled();
    });
});