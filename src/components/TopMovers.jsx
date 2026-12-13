import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { getStocks } from "../data/stocks";
import "./TopMovers.css";

function MoverRow({ stock }) {
  const up = stock.change >= 0;
  return (
    <Link to={`/stock/${stock.symbol}`} className="mover-row">
      <span className="mover-symbol">{stock.symbol}</span>
      <span className="mover-name">{stock.name}</span>
      <span className="mover-price">${stock.price.toFixed(2)}</span>
      <span className={`mover-change ${up ? "up" : "down"}`}>
        {up ? "▲" : "▼"} {Math.abs(stock.change).toFixed(2)}%
      </span>
    </Link>
  );
}

function TopMovers() {
  const [stocks, setStocks] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // Load the stocks once when the Home page opens
  useEffect(() => {
    let cancelled = false;

    getStocks()
      .then((result) => {
        if (!cancelled) setStocks(result?.stocks || []);
      })
      .catch(() => {
        if (!cancelled) setStocks([]);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Only stocks that have a real price and change; best 3 and worst 3
  const { gainers, losers } = useMemo(() => {
    const valid = stocks.filter(
      (s) => Number.isFinite(s.price) && Number.isFinite(s.change)
    );
    const sorted = [...valid].sort((a, b) => b.change - a.change);
    return {
      gainers: sorted.slice(0, 3),
      losers: sorted.length > 3 ? sorted.slice(-3).reverse() : [],
    };
  }, [stocks]);

  // No data (API down / no key): hide the section instead of showing an empty box
  if (!isLoading && gainers.length === 0) return null;

  return (
    <section className="top-movers" data-reveal>
      <div className="top-movers-inner">
        <div className="top-movers-head">
          <div>
            <p className="top-movers-eyebrow">Market today</p>
            <h2 className="top-movers-title">Top movers</h2>
          </div>
          <Link to="/market" className="top-movers-link">
            See all stocks →
          </Link>
        </div>

        <div className="top-movers-grid">
          <div className="movers-card">
            <h3 className="movers-heading up">Top gainers</h3>
            {isLoading
              ? [0, 1, 2].map((i) => <div key={i} className="mover-skeleton" />)
              : gainers.map((s) => <MoverRow key={s.symbol} stock={s} />)}
          </div>

          <div className="movers-card">
            <h3 className="movers-heading down">Top losers</h3>
            {isLoading
              ? [0, 1, 2].map((i) => <div key={i} className="mover-skeleton" />)
              : losers.map((s) => <MoverRow key={s.symbol} stock={s} />)}
          </div>
        </div>
      </div>
    </section>
  );
}

export default TopMovers;