export interface MarketDataPoint {
  date: string; // ISO date string (e.g., "YYYY-MM-DDTHH:mm:ssZ")
  price: number | null;
  yield: number | null;
}

export interface CurrentMarketData {
  price: number | null;
  yield: number | null;
  lastUpdated: string | null; // ISO date string, indicating when data was last updated
}

export type HistoricalDataRange = "1M" | "3M" | "1Y" | "3Y" | "ALL";

export class MarketDataService {
  private mockData: {
    [isin: string]: {
      current: CurrentMarketData;
      historical: MarketDataPoint[];
    };
  };

  constructor() {
    this.mockData = {
      // --- Mock data for the example bond: USA, CMB 21dec2021 4m (US912796P781) ---
      "US912796P781": {
        current: {
          price: null, // Matured, not traded
          yield: null, // Matured, not traded
          lastUpdated: "2021-12-17T00:00:00Z",
        },
        historical: this.generateZeroCouponHistoricalData(
          new Date("2020-12-17T00:00:00Z"),
          new Date("2021-12-17T00:00:00Z")
        ),
      },
      // --- Another example bond: US Treasury 10Y (US912810RT85) ---
      "US912810RT85": {
        current: {
          price: 98.45,
          yield: 4.25,
          lastUpdated: new Date().toISOString(),
        },
        historical: this.generateActiveHistoricalData(
          new Date("2022-01-01T00:00:00Z"),
          new Date()
        ),
      }
    };
  }

  private generateZeroCouponHistoricalData(startDate: Date, endDate: Date): MarketDataPoint[] {
    const points: MarketDataPoint[] = [];
    let current = new Date(startDate);
    let price = 97.5;
    let yld = 1.15;

    while (current <= endDate) {
      price += (100 - price) * 0.02;
      yld -= 0.001;
      points.push({
        date: current.toISOString(),
        price: Number(price.toFixed(2)),
        yield: Number(yld.toFixed(3)),
      });
      current.setDate(current.getDate() + 7); // weekly points
    }
    return points;
  }

  private generateActiveHistoricalData(startDate: Date, endDate: Date): MarketDataPoint[] {
    const points: MarketDataPoint[] = [];
    let current = new Date(startDate);
    let price = 95.0;
    let yld = 3.80;

    while (current <= endDate) {
      price += (Math.random() - 0.48) * 0.8;
      yld += (Math.random() - 0.48) * 0.05;
      points.push({
        date: current.toISOString(),
        price: Number(price.toFixed(2)),
        yield: Number(yld.toFixed(3)),
      });
      current.setDate(current.getDate() + 5);
    }
    return points;
  }

  public getMarketData(isin: string, range: HistoricalDataRange): { current: CurrentMarketData; historical: MarketDataPoint[] } {
    const asset = this.mockData[isin] || this.mockData["US912810RT85"];
    
    // Filter historical data based on range
    const now = new Date(asset.current.lastUpdated || Date.now());
    let cutoff = new Date(now);
    switch (range) {
      case "1M":
        cutoff.setMonth(cutoff.getMonth() - 1);
        break;
      case "3M":
        cutoff.setMonth(cutoff.getMonth() - 3);
        break;
      case "1Y":
        cutoff.setFullYear(cutoff.getFullYear() - 1);
        break;
      case "3Y":
        cutoff.setFullYear(cutoff.getFullYear() - 3);
        break;
      case "ALL":
      default:
        cutoff = new Date(0);
        break;
    }

    const filteredHistorical = asset.historical.filter(p => new Date(p.date) >= cutoff);
    return {
      current: asset.current,
      historical: filteredHistorical,
    };
  }
}

export const marketDataService = new MarketDataService();
