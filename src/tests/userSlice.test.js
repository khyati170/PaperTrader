import { describe, it, expect } from "vitest";
import reducer, {
    applyBuy,
    applySell,
    toggleWatchlist,
    logout,
} from "../store/userSlice";

// A fresh logged-in user with $50,000 and nothing else
const baseState = () => ({
    user: { name: "Test User", email: "test@example.com", isDemo: false },
    balance: 50000,
    holdings: {},
    transactions: [],
    watchlist: [],
    status: "ready",
});

describe("userSlice: initial state", () => {
    it("starts logged out with an empty portfolio", () => {
        const state = reducer(undefined, { type: "unknown" });

        expect(state.user).toBeNull();
        expect(state.balance).toBe(0);
        expect(state.holdings).toEqual({});
        expect(state.transactions).toEqual([]);
        expect(state.watchlist).toEqual([]);
        expect(state.status).toBe("idle");
    });
});

describe("userSlice: applyBuy", () => {
    it("deducts the cost and creates a new holding", () => {
        const state = reducer(baseState(), applyBuy("AAPL", 100, 10));

        expect(state.balance).toBe(49000);
        expect(state.holdings.AAPL.quantity).toBe(10);
        expect(state.holdings.AAPL.avgBuyPrice).toBe(100);
        expect(state.holdings.AAPL.buyDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    });

    it("records a BUY transaction", () => {
        const state = reducer(baseState(), applyBuy("AAPL", 100, 10));

        expect(state.transactions).toHaveLength(1);
        expect(state.transactions[0]).toMatchObject({
            type: "BUY",
            symbol: "AAPL",
            quantity: 10,
            price: 100,
            total: 1000,
        });
        expect(state.transactions[0].id).toBeTruthy();
    });

    it("calculates the weighted average price on a second buy", () => {
        let state = reducer(baseState(), applyBuy("AAPL", 100, 10));
        state = reducer(state, applyBuy("AAPL", 200, 10));

        // (100 * 10 + 200 * 10) / 20 = 150
        expect(state.holdings.AAPL.quantity).toBe(20);
        expect(state.holdings.AAPL.avgBuyPrice).toBeCloseTo(150);
        expect(state.balance).toBe(47000);
    });

    it("puts the newest transaction first", () => {
        let state = reducer(baseState(), applyBuy("AAPL", 100, 1));
        state = reducer(state, applyBuy("MSFT", 300, 1));

        expect(state.transactions[0].symbol).toBe("MSFT");
        expect(state.transactions[1].symbol).toBe("AAPL");
    });
});

describe("userSlice: applySell", () => {
    const afterBuying = () => reducer(baseState(), applyBuy("AAPL", 100, 10));

    it("adds the proceeds and reduces the quantity", () => {
        const state = reducer(afterBuying(), applySell("AAPL", 150, 4));

        // 50000 - 1000 + 4 * 150 = 49600
        expect(state.balance).toBe(49600);
        expect(state.holdings.AAPL.quantity).toBe(6);
    });

    it("keeps the average buy price unchanged after a sell", () => {
        const state = reducer(afterBuying(), applySell("AAPL", 150, 4));

        expect(state.holdings.AAPL.avgBuyPrice).toBe(100);
    });

    it("records a SELL transaction", () => {
        const state = reducer(afterBuying(), applySell("AAPL", 150, 4));

        expect(state.transactions[0]).toMatchObject({
            type: "SELL",
            symbol: "AAPL",
            quantity: 4,
            price: 150,
            total: 600,
        });
    });

    it("removes the holding when all shares are sold", () => {
        const state = reducer(afterBuying(), applySell("AAPL", 120, 10));

        expect(state.holdings.AAPL).toBeUndefined();
        expect(state.balance).toBe(50000 - 1000 + 1200);
    });

    it("does nothing when the user does not own the stock", () => {
        const before = baseState();
        const state = reducer(before, applySell("TSLA", 200, 1));

        expect(state.balance).toBe(50000);
        expect(state.transactions).toHaveLength(0);
    });
});

describe("userSlice: toggleWatchlist", () => {
    it("adds a symbol, then removes it on the second toggle", () => {
        let state = reducer(baseState(), toggleWatchlist("AAPL"));
        expect(state.watchlist).toEqual(["AAPL"]);

        state = reducer(state, toggleWatchlist("AAPL"));
        expect(state.watchlist).toEqual([]);
    });

    it("keeps several symbols independent", () => {
        let state = reducer(baseState(), toggleWatchlist("AAPL"));
        state = reducer(state, toggleWatchlist("MSFT"));
        state = reducer(state, toggleWatchlist("AAPL"));

        expect(state.watchlist).toEqual(["MSFT"]);
    });
});

describe("userSlice: logout", () => {
    it("resets the state and clears the saved session", () => {
        localStorage.setItem("paperTrader:session", JSON.stringify({ email: "a@b.com" }));
        localStorage.setItem("accountType", "normal");

        const loggedIn = reducer(baseState(), applyBuy("AAPL", 100, 10));
        const state = reducer(loggedIn, logout());

        expect(state.user).toBeNull();
        expect(state.status).toBe("idle");
        expect(state.balance).toBe(0);
        expect(state.holdings).toEqual({});
        expect(state.transactions).toEqual([]);
        expect(localStorage.getItem("paperTrader:session")).toBeNull();
        expect(localStorage.getItem("accountType")).toBeNull();
    });
});