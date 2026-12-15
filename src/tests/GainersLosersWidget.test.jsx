import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import GainersLosersWidget from "../components/GainersLosersWidget";

// Deliberately NOT sorted, so the test proves the widget sorts them itself
const quotes = [
    { symbol: "TSLA", change: -0.5 },
    { symbol: "AAPL", change: 5 },
    { symbol: "NFLX", change: -4 },
    { symbol: "GOOGL", change: 1 },
    { symbol: "AMZN", change: -2 },
    { symbol: "MSFT", change: 3 },
];

const textsOf = (container, selector) =>
    [...container.querySelectorAll(selector)].map((el) => el.textContent);

describe("GainersLosersWidget", () => {
    it("shows both headings", () => {
        render(<GainersLosersWidget quotes={quotes} />);

        expect(screen.getByText("Top Gainers")).toBeInTheDocument();
        expect(screen.getByText("Top Losers")).toBeInTheDocument();
    });

    it("lists the 3 biggest gainers, best first", () => {
        const { container } = render(<GainersLosersWidget quotes={quotes} />);

        expect(textsOf(container, ".positive-text")).toEqual([
            "AAPL: +5.00%",
            "MSFT: +3.00%",
            "GOOGL: +1.00%",
        ]);
    });

    it("lists the 3 biggest losers, worst first", () => {
        const { container } = render(<GainersLosersWidget quotes={quotes} />);

        expect(textsOf(container, ".negative-text")).toEqual([
            "NFLX: -4.00%",
            "AMZN: -2.00%",
            "TSLA: -0.50%",
        ]);
    });

    it("does not change the array it receives", () => {
        const original = [...quotes];
        render(<GainersLosersWidget quotes={quotes} />);

        expect(quotes).toEqual(original);
    });

    it("renders nothing when there are no quotes", () => {
        const { container } = render(<GainersLosersWidget quotes={[]} />);

        expect(container).toBeEmptyDOMElement();
    });
});