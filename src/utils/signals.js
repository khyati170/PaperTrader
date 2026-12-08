// Rule-based buy/sell signals for the Portfolio page.
// These are simple, explainable rules, not predictions or financial advice.
// Change the numbers below to make the signals more or less sensitive.
export const SIGNAL_RULES = {
  takeProfitPercent: 25,  // up this much since you bought  -> consider selling
  reviewLossPercent: -15, // down this much since you bought -> review the position
  nearLowPercent: 25,     // in the bottom 25% of its 52-week range -> good entry
};

// Where the price sits inside its 52-week range: 0 = at the low, 100 = at the high.
// Returns null when the range data is missing or invalid.
export function getRangePosition(price, low52, high52) {
  if (![price, low52, high52].every(Number.isFinite) || high52 <= low52) return null;
  const position = ((price - low52) / (high52 - low52)) * 100;
  return Math.min(100, Math.max(0, position));
}

// Returns { type, label, reason } where type is "sell", "buy", "watch" or "hold".
export function getSignal({ gainPercent, currentPrice, low52, high52 }) {
  const hasGain = Number.isFinite(gainPercent);
  const position = getRangePosition(currentPrice, low52, high52);

  // 1. Sell signal: a big gain compared with your own buy price
  if (hasGain && gainPercent >= SIGNAL_RULES.takeProfitPercent) {
    return {
      type: "sell",
      label: "Consider selling",
      reason: `Up ${gainPercent.toFixed(1)}% since you bought`,
    };
  }

  // 2. Buy signal: price is low compared with its own 52-week range
  if (position !== null && position <= SIGNAL_RULES.nearLowPercent) {
    return {
      type: "buy",
      label: "Good entry",
      reason: `Near its 52-week low (${position.toFixed(0)}% of range)`,
    };
  }

  // 3. A big loss: not a buy or sell, but worth a second look
  if (hasGain && gainPercent <= SIGNAL_RULES.reviewLossPercent) {
    return {
      type: "watch",
      label: "Review",
      reason: `Down ${Math.abs(gainPercent).toFixed(1)}% since you bought`,
    };
  }

  // 4. Nothing stands out
  return {
    type: "hold",
    label: "Hold",
    reason:
      position !== null
        ? `Mid-range (${position.toFixed(0)}% of 52-week range)`
        : "No strong signal",
  };
}