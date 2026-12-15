import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi } from "vitest";
import TradeModal from "../components/TradeModal";

const baseProps = {
    isOpen: true,
    mode: "buy",
    stock: { symbol: "AAPL", price: 100 },
    ownedShares: 0,
    avgBuyPrice: 0,
    balance: 1000, // can afford at most 10 shares at $100
};

const setup = (props = {}) => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();

    render(
        <TradeModal {...baseProps} onConfirm={onConfirm} onCancel={onCancel} {...props} />
    );

    return { onConfirm, onCancel, user: userEvent.setup() };
};

describe("TradeModal: buy mode", () => {
    it("shows the stock symbol and price", () => {
        setup();

        expect(screen.getByText("Buy AAPL")).toBeInTheDocument();
        expect(screen.getByText("$100.00 / share")).toBeInTheDocument();
    });

    it("renders nothing when closed", () => {
        setup({ isOpen: false });

        expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    });

    it("updates the total and the balance after typing a quantity", async () => {
        const { user } = setup();

        await user.type(screen.getByRole("textbox"), "3");

        expect(screen.getByText("$300.00")).toBeInTheDocument(); // total
        expect(screen.getByText("$700.00")).toBeInTheDocument(); // balance after
    });

    it("accepts digits only", async () => {
        const { user } = setup();

        await user.type(screen.getByRole("textbox"), "a1b2");

        expect(screen.getByRole("textbox")).toHaveValue("12");
    });

    it("the + and - buttons change the quantity", async () => {
        const { user } = setup();
        const input = screen.getByRole("textbox");

        await user.click(screen.getByRole("button", { name: "Increase quantity" }));
        await user.click(screen.getByRole("button", { name: "Increase quantity" }));
        expect(input).toHaveValue("2");

        await user.click(screen.getByRole("button", { name: "Decrease quantity" }));
        expect(input).toHaveValue("1");
    });

    it("the quantity never goes below zero", async () => {
        const { user } = setup();

        await user.click(screen.getByRole("button", { name: "Decrease quantity" }));

        expect(screen.getByRole("textbox")).toHaveValue("");
    });

    it("the Max chip fills in the most the user can afford", async () => {
        const { user } = setup();

        await user.click(screen.getByRole("button", { name: "Max" }));

        expect(screen.getByRole("textbox")).toHaveValue("10");
    });

    it("asks for a quantity when the field is empty", async () => {
        const { user, onConfirm } = setup();

        await user.click(screen.getByRole("button", { name: "Confirm Buy" }));

        expect(screen.getByText("Enter a quantity")).toBeInTheDocument();
        expect(onConfirm).not.toHaveBeenCalled();
    });

    it("rejects a quantity of 0", async () => {
        const { user, onConfirm } = setup();

        await user.type(screen.getByRole("textbox"), "0");
        await user.click(screen.getByRole("button", { name: "Confirm Buy" }));

        expect(screen.getByText("Quantity must be greater than 0")).toBeInTheDocument();
        expect(onConfirm).not.toHaveBeenCalled();
    });

    it("rejects a quantity the balance cannot pay for", async () => {
        const { user, onConfirm } = setup();

        await user.type(screen.getByRole("textbox"), "11");
        await user.click(screen.getByRole("button", { name: "Confirm Buy" }));

        expect(
            screen.getByText("Not enough balance. You can afford at most 10 share(s)")
        ).toBeInTheDocument();
        expect(onConfirm).not.toHaveBeenCalled();
    });

    it("calls onConfirm with the quantity when everything is valid", async () => {
        const { user, onConfirm } = setup();

        await user.type(screen.getByRole("textbox"), "3");
        await user.click(screen.getByRole("button", { name: "Confirm Buy" }));

        expect(onConfirm).toHaveBeenCalledTimes(1);
        expect(onConfirm).toHaveBeenCalledWith(3);
    });

    it("calls onCancel when Cancel is clicked", async () => {
        const { user, onCancel } = setup();

        await user.click(screen.getByRole("button", { name: "Cancel" }));

        expect(onCancel).toHaveBeenCalledTimes(1);
    });

    it("calls onCancel when Escape is pressed", async () => {
        const { user, onCancel } = setup();

        await user.keyboard("{Escape}");

        expect(onCancel).toHaveBeenCalledTimes(1);
    });
});

describe("TradeModal: sell mode", () => {
    const sellProps = { mode: "sell", ownedShares: 5, avgBuyPrice: 80 };

    it("shows the sell summary with profit and shares owned", async () => {
        const { user } = setup(sellProps);

        expect(screen.getByText("Sell AAPL")).toBeInTheDocument();
        expect(screen.getByText("5 shares")).toBeInTheDocument();

        await user.type(screen.getByRole("textbox"), "2");

        expect(screen.getByText("$200.00")).toBeInTheDocument(); // you will receive
        expect(screen.getByText("+$40.00")).toBeInTheDocument(); // (100 - 80) * 2
    });

    it("shows a negative profit when selling below the buy price", async () => {
        const { user } = setup({ ...sellProps, avgBuyPrice: 120 });

        await user.type(screen.getByRole("textbox"), "2");

        expect(screen.getByText("-$40.00")).toBeInTheDocument(); // (100 - 120) * 2
    });

    it("the All and Half chips use the shares owned", async () => {
        const { user } = setup(sellProps);
        const input = screen.getByRole("textbox");

        await user.click(screen.getByRole("button", { name: "All" }));
        expect(input).toHaveValue("5");

        await user.click(screen.getByRole("button", { name: "Half" }));
        expect(input).toHaveValue("2");
    });

    it("rejects selling more shares than owned", async () => {
        const { user, onConfirm } = setup(sellProps);

        await user.type(screen.getByRole("textbox"), "6");
        await user.click(screen.getByRole("button", { name: "Confirm Sell" }));

        expect(screen.getByText("You own only 5 share(s)")).toBeInTheDocument();
        expect(onConfirm).not.toHaveBeenCalled();
    });

    it("rejects selling a stock the user does not own", async () => {
        const { user, onConfirm } = setup({ ...sellProps, ownedShares: 0 });

        await user.type(screen.getByRole("textbox"), "1");
        await user.click(screen.getByRole("button", { name: "Confirm Sell" }));

        expect(screen.getByText("You don't own any shares of AAPL")).toBeInTheDocument();
        expect(onConfirm).not.toHaveBeenCalled();
    });

    it("calls onConfirm with the quantity when everything is valid", async () => {
        const { user, onConfirm } = setup(sellProps);

        await user.type(screen.getByRole("textbox"), "2");
        await user.click(screen.getByRole("button", { name: "Confirm Sell" }));

        expect(onConfirm).toHaveBeenCalledWith(2);
    });
});