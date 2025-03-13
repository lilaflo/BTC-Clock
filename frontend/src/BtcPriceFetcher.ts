/**
 * Response from https://btc-clock.fly.dev/?symbol=EUR
 * [{"id":68,"price":82913.65,"symbol":"EUR","timestamp":"2025-03-07T13:46:34.927Z"}]
 */
import type { CurrencyData } from "../types/CurrencyData";

type BtcReturn = [Date, number];

export async function get_current_btc_price(
  currencyCode: string
): Promise<BtcReturn[]> {
  const response = await fetch(
    `https://btc-clock.fly.dev/?symbol=${currencyCode}`
  );
  const data = (await response.json()) as CurrencyData[];
  return data
    .reverse()
    .map((item: CurrencyData) => [new Date(item.timestamp), item.price]);
}

