import { createContext, useContext, useState, useEffect } from 'react';

const CurrencyContext = createContext();

// Approximate exchange rates relative to 1 KES (Base)
const RATES = {
  KES: 1,
  USD: 0.0077,  // 1 USD ≈ 130 KES
  EUR: 0.0071,  // 1 EUR ≈ 140 KES
  BTC: 0.00000012, // 1 BTC ≈ 8,300,000 KES
};

const SYMBOLS = {
  KES: 'KES ',
  USD: '$',
  EUR: '€',
  BTC: '₿',
};

const DEFAULT_CURRENCY = 'KES';
export const CURRENCY_CODES = Object.keys(RATES);
const isSupportedCurrency = (value) => Object.hasOwn(RATES, value);

function getStoredCurrency() {
  const savedCurrency = localStorage.getItem('preferred_currency');
  return isSupportedCurrency(savedCurrency) ? savedCurrency : DEFAULT_CURRENCY;
}

export function CurrencyProvider({ children }) {
  const [currency, setCurrencyState] = useState(getStoredCurrency);

  useEffect(() => {
    localStorage.setItem('preferred_currency', currency);
  }, [currency]);

  useEffect(() => {
    const syncCurrency = (event) => {
      if (event.key !== 'preferred_currency') return;
      setCurrencyState(isSupportedCurrency(event.newValue) ? event.newValue : DEFAULT_CURRENCY);
    };

    window.addEventListener('storage', syncCurrency);
    return () => window.removeEventListener('storage', syncCurrency);
  }, []);

  const setCurrency = (nextCurrency) => {
    if (!isSupportedCurrency(nextCurrency)) {
      throw new Error(`Unsupported currency: ${nextCurrency}`);
    }
    setCurrencyState(nextCurrency);
  };

  const convert = (amountInKES) => amountInKES * RATES[currency];

  const format = (amountInKES) => {
    const converted = convert(amountInKES);
    const symbol = SYMBOLS[currency];
    
    if (currency === 'BTC') {
      return `${symbol}${converted.toFixed(8)}`;
    }
    return `${symbol}${converted.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
  };

  return (
    <CurrencyContext.Provider value={{ currency, setCurrency, convert, format }}>
      {children}
    </CurrencyContext.Provider>
  );
}

export const useCurrency = () => {
  const context = useContext(CurrencyContext);
  if (!context) throw new Error('useCurrency must be used within CurrencyProvider');
  return context;
};