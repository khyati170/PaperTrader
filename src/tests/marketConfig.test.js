import { describe, it, expect } from "vitest";
import {
    isMarketOpen,
    getMarketStatusMessage,
    ENFORCE_MARKET_HOURS,
} from "../config/marketConfig";

describe("marketConfig", () => {
    it("always returns a true/false value", () => {
        expect(typeof isMarketOpen()).toBe("boolean");
    });

    // Only runs while ENFORCE_MARKET_HOURS is false (the demo setting)
    it.skipIf(ENFORCE_MARKET_HOURS)(
        "treats the market as open when hours are not enforced",
        () => {
            expect(isMarketOpen()).toBe(true);
        }
    );

    it("explains the trading hours in the closed message", () => {
        const message = getMarketStatusMessage();

        expect(message).toMatch(/closed/i);
        expect(message).toContain("9:00 AM");
        expect(message).toContain("3:30 PM");
    });
});