import { createContext, useContext, useState, type ReactNode } from 'react';
import { getStoredCurrency, setStoredCurrency } from '../lib/api';

interface CurrencyContextValue {
  currency: string;
  setCurrency: (code: string) => void;
  currencies: Array<{ code: string; label: string; symbol: string }>;
}

const CURRENCIES = [
  { code: 'USD', label: 'USD — US Dollar', symbol: '$' },
  { code: 'EUR', label: 'EUR — Euro', symbol: '€' },
  { code: 'GBP', label: 'GBP — British Pound', symbol: '£' },
  { code: 'AED', label: 'AED — UAE Dirham', symbol: 'AED' },
  { code: 'SGD', label: 'SGD — Singapore Dollar', symbol: 'S$' },
  { code: 'JPY', label: 'JPY — Japanese Yen', symbol: '¥' },
];

const CurrencyContext = createContext<CurrencyContextValue>({
  currency: 'USD',
  setCurrency: () => {},
  currencies: CURRENCIES,
});

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [currency, setCurrState] = useState<string>(getStoredCurrency());

  const setCurrency = (code: string) => {
    const upper = code.toUpperCase();
    setStoredCurrency(upper);
    setCurrState(upper);
  };

  return (
    <CurrencyContext.Provider value={{ currency, setCurrency, currencies: CURRENCIES }}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  return useContext(CurrencyContext);
}
