import { useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider, useDispatch, useSelector } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import { describe, it, expect } from "vitest";

import TradeModal from "../components/TradeModal";
import userReducer, { applyBuy, applySell } from "../store/userSlice";

// Integration test: the real TradeModal + the real Redux store working together.
// The Harness does what StockDetail + App.jsx do: it passes the confirmed
// quantity to applyBuy / applySell.
function Harness({ mode, price = 100 }) {
    const dispatch = useDispatch();
    const { balance, holdings } = useSelector((s) => s.user);
    const [open, setOpen] = useState(true);

    const owned = Number(holdings.AAPL?.quantity) || 0;
    const avg = Number(holdings.AAPL?.avgBuyPrice) || 0;

    const handleConfirm = (quantity) => {
        dispatch(
            mode === "buy"
                ? applyBuy("AAPL", price, quantity)
                : applySell("AAPL", price, quantity)
        );
        setOpen(false);
        return true;
    };

    return (
        <>
            <p>Balance: {balance.toFixed(2)}</p>
            <p>Shares: {owned}</p>

            <TradeModal
                isOpen={open}
                mode={mode}
                stock={{ symbol: "AAPL", price }}
                ownedShares={owned}
                avgBuyPrice={avg}
                balance={balance}
                onConfirm={handleConfirm}
                onCancel={() => setOpen(false)}
            />
        </>
    );
}

const renderWithStore = (mode, userState = {}) => {
    const store = configureStore({
        reducer: { user: userReducer },
        preloadedState: {
            user: {
                user: { name: "Test User", email: "test@example.com", isDemo: false },
                balance: 1000,
                holdings: {},
                transactions: [],
                watchlist: [],
                status: "ready",
                ...userState,
            },
        },
    });

    render(
        <Provider store={store}>
            <Harness mode={mode} />
        </Provider>
    );

    return { store, user: userEvent.setup() };
};

describe("Buy flow (TradeModal + Redux)", () => {
    it("a confirmed buy lowers the balance and adds the shares", async () => {
        const { user, store } = renderWithStore("buy");

        await user.type(screen.getByRole("textbox"), "3");
        await user.click(screen.getByRole("button", { name: "Confirm Buy" }));

        expect(screen.getByText("Balance: 700.00")).toBeInTheDocument();
        expect(screen.getByText("Shares: 3")).toBeInTheDocument();
        expect(store.getState().user.holdings.AAPL.quantity).toBe(3);
        expect(store.getState().user.transactions).toHaveLength(1);
        // the modal closes after a successful trade
        expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    });

    it("a buy the user cannot afford changes nothing", async () => {
        const { user, store } = renderWithStore("buy");

        await user.type(screen.getByRole("textbox"), "11");
        await user.click(screen.getByRole("button", { name: "Confirm Buy" }));

        expect(
            screen.getByText("Not enough balance. You can afford at most 10 share(s)")
        ).toBeInTheDocument();
        expect(screen.getByText("Balance: 1000.00")).toBeInTheDocument();
        expect(store.getState().user.transactions).toHaveLength(0);
        // the modal stays open so the user can fix the quantity
        expect(screen.getByRole("textbox")).toBeInTheDocument();
    });

    it("cancelling does not trade", async () => {
        const { user, store } = renderWithStore("buy");

        await user.type(screen.getByRole("textbox"), "3");
        await user.click(screen.getByRole("button", { name: "Cancel" }));

        expect(store.getState().user.balance).toBe(1000);
        expect(store.getState().user.transactions).toHaveLength(0);
    });
});

describe("Sell flow (TradeModal + Redux)", () => {
    const holding = {
        holdings: { AAPL: { quantity: 5, avgBuyPrice: 80, buyDate: "2026-01-01" } },
    };

    it("a confirmed sell raises the balance and removes the shares", async () => {
        const { user, store } = renderWithStore("sell", holding);

        await user.type(screen.getByRole("textbox"), "2");
        await user.click(screen.getByRole("button", { name: "Confirm Sell" }));

        // 1000 + 2 * 100 = 1200
        expect(screen.getByText("Balance: 1200.00")).toBeInTheDocument();
        expect(screen.getByText("Shares: 3")).toBeInTheDocument();
        expect(store.getState().user.transactions[0].type).toBe("SELL");
    });

    it("selling every share removes the holding", async () => {
        const { user, store } = renderWithStore("sell", holding);

        await user.click(screen.getByRole("button", { name: "All" }));
        await user.click(screen.getByRole("button", { name: "Confirm Sell" }));

        expect(screen.getByText("Shares: 0")).toBeInTheDocument();
        expect(store.getState().user.holdings.AAPL).toBeUndefined();
    });

    it("overselling is blocked and nothing changes", async () => {
        const { user, store } = renderWithStore("sell", holding);

        await user.type(screen.getByRole("textbox"), "6");
        await user.click(screen.getByRole("button", { name: "Confirm Sell" }));

        expect(screen.getByText("You own only 5 share(s)")).toBeInTheDocument();
        expect(store.getState().user.balance).toBe(1000);
        expect(store.getState().user.holdings.AAPL.quantity).toBe(5);
    });
});