/**
 * Fetch BTC price data from backend API
 * Response format: [{"price":82913.65,"timestamp":"2025-03-07T13:46:34.927Z"}]
 */
import type { CurrencyData } from "../types/CurrencyData";

type BtcReturn = [Date, number];

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'https://btcapi.code-nexus.co';

export async function get_current_btc_price(
  currencyCode: string
): Promise<BtcReturn[]> {
  const response = await fetch(
    `${BACKEND_URL}/?symbol=${currencyCode}`
  );
  const data = (await response.json()) as CurrencyData[];
  return data
    .reverse()
    .map((item: CurrencyData) => [new Date(item.timestamp), item.price]);
}

