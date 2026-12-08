const API_KEY = import.meta.env.VITE_FINNHUB_API_KEY;
const stocksData = [
  { symbol: "AAPL", name: "Apple Inc." },
  { symbol: "MSFT", name: "Microsoft Corporation" },
  { symbol: "GOOGL", name: "Alphabet Inc." },
  { symbol: "AMZN", name: "Amazon.com, Inc." },
  { symbol: "NVDA", name: "NVIDIA Corporation" },
  { symbol: "META", name: "Meta Platforms, Inc." },
  { symbol: "TSLA", name: "Tesla, Inc." },
  { symbol: "NFLX", name: "Netflix, Inc." },
  { symbol: "AMD", name: "Advanced Micro Devices, Inc." },
  { symbol: "INTC", name: "Intel Corporation" },
  { symbol: "JPM", name: "JPMorgan Chase & Co." },
  { symbol: "V", name: "Visa Inc." },
  { symbol: "MA", name: "Mastercard Incorporated" },
  { symbol: "WMT", name: "Walmart Inc." },
  { symbol: "DIS", name: "The Walt Disney Company" },
  { symbol: "KO", name: "The Coca-Cola Company" },
  { symbol: "PEP", name: "PepsiCo, Inc." },
  { symbol: "NKE", name: "NIKE, Inc." },
  { symbol: "ORCL", name: "Oracle Corporation" },
  { symbol: "ADBE", name: "Adobe Inc." }
];

const sectors = {
  AAPL: "IT", MSFT: "IT", GOOGL: "IT", AMZN: "IT", NVDA: "IT",
  META: "IT", NFLX: "IT", AMD: "IT", INTC: "IT", ORCL: "IT", ADBE: "IT",
  JPM: "Banking", V: "Banking", MA: "Banking",
  TSLA: "Auto",
  WMT: "Retail", DIS: "Entertainment", KO: "Food", PEP: "Food", NKE: "Retail"
};

const CACHE_KEY = "stocksUS";
const CACHE_TTL_MS = 60 * 1000; 

let stocksPromise = null;
let forceFailNext = false; // demo-only flag, hidden shortcut se toggle hota hai

export function simulateFetchFailure() {
  forceFailNext = true;
  stocksPromise = null;
}

function readCache() {
  const raw = sessionStorage.getItem(CACHE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function writeCache(stocks) {
  const fetchedAt = Date.now();
  sessionStorage.setItem(CACHE_KEY, JSON.stringify({ stocks, fetchedAt }));
  return fetchedAt;
}

async function fetchLiveStocks() {
  const stocks = [];

  for (const stockData of stocksData) {
    const response = await fetch(
      `https://finnhub.io/api/v1/quote?symbol=${stockData.symbol}&token=${API_KEY}`
    );

    if (!response.ok) {
      console.log("Failed:", stockData.symbol, response.status);
      continue;
    }

    const data = await response.json();

    stocks.push({
      symbol: stockData.symbol,
      name: stockData.name,
      sector: sectors[stockData.symbol],
      price: data.c,
      change: data.dp,
      highprice: data.h,
      lowprice: data.l,
      openprice: data.o,
      previousclose: data.pc
    });
  }
       // Kuch stocks fail hon (rate limit) to bhi jo mile wo dikhao.
  // Bilkul kuch na mile tabhi error do.
  if (stocks.length === 0) {
    throw new Error("No stock data received (check API key / rate limit)");
  }
  return stocks;
  
   
}

export async function getStocks() {
  if (!forceFailNext) {
    
    const cached = readCache();
    const isFresh =
      cached &&
      cached.stocks?.length > 0 &&
      Date.now() - cached.fetchedAt < CACHE_TTL_MS;
    if (isFresh) {
      return {
        stocks: cached.stocks,
        isStale: false,
        fetchedAt: cached.fetchedAt,
        noData: false
      };
    }

    if (stocksPromise) {
      console.log("Using existing stock request");
      return stocksPromise;
    }
  }

  stocksPromise = (async () => {
    try {
      if (forceFailNext) {
        forceFailNext = false;
        throw new Error("Simulated API failure");
      }

      const stocks = await fetchLiveStocks();
      const fetchedAt = writeCache(stocks);
      return { stocks, isStale: false, fetchedAt, noData: false };
    } catch (error) {
      console.error("STOCK FETCH FAILED:", error.message);

      const cached = readCache();
      if (cached && cached.stocks?.length > 0) {
        console.log("Falling back to last known prices");
        return {
          stocks: cached.stocks,
          isStale: true,
          fetchedAt: cached.fetchedAt,
          noData: false
        };
      }

      return { stocks: [], isStale: false, fetchedAt: null, noData: true };
    } finally {
      stocksPromise = null;
    }
  })();

  return stocksPromise;
}

// Cache bypass karke fresh data (polling ke liye).
// Fail ho to null deta hai, taaki purana chart/data na toote.
export async function refreshStocks() {
  try {
    const stocks = await fetchLiveStocks();
    const fetchedAt = writeCache(stocks);
    return { stocks, isStale: false, fetchedAt, noData: false };
  } catch (error) {
    console.warn("Live refresh failed, keeping old data:", error.message);
    return null;
  }
}