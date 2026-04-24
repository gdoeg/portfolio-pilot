import { HoldingPerformance } from "@/lib/apiClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";

function fmt(value: number | null, prefix = "$"): string {
  if (value === null) return "—";
  return `${prefix}${value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

interface PortfolioHoldingsProps {
  holdings: HoldingPerformance[];
}

export default function PortfolioHoldings({ holdings }: PortfolioHoldingsProps) {
  if (holdings.length === 0) {
    return (
      <Card glow>
        <CardContent className="flex min-h-[140px] items-center justify-center px-4 py-6 text-center md:min-h-[150px] md:px-6">
          <p className="text-sm text-slate-400">No holdings yet. Submit a trade to get started.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card glow>
      <CardHeader className="border-b border-white/10 px-4 pb-4 pt-4 md:px-6 md:pt-6 2xl:px-8 2xl:pt-6">
        <CardTitle className="text-lg md:text-xl 2xl:text-2xl">Holdings</CardTitle>
      </CardHeader>
      <CardContent className="px-0 pb-0">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px]">
            <thead>
              <tr className="text-left text-[11px] uppercase tracking-[0.18em] text-slate-500">
                <th className="py-3.5 pl-4 pr-3 font-medium">Symbol</th>
                <th className="px-3 py-3.5 text-right font-medium">Shares</th>
                <th className="px-3 py-3.5 text-right font-medium">Avg Cost</th>
                <th className="px-3 py-3.5 text-right font-medium">Invested</th>
                <th className="px-3 py-3.5 text-right font-medium">Value</th>
                <th className="px-3 py-3.5 pr-4 text-right font-medium">P&amp;L</th>
              </tr>
            </thead>
            <tbody>
              {holdings.map((h) => {
                const pnl = h.unrealized_gain_loss;
                return (
                  <tr key={h.symbol} className="border-b border-white/8 transition hover:bg-white/4">
                    <td className="py-3.5 pl-4 pr-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-2xl border border-white/10 bg-[linear-gradient(135deg,rgba(124,58,237,0.2),rgba(56,189,248,0.14))] text-xs font-semibold text-white">
                        {h.symbol.padEnd(2, h.symbol[0] ?? " ").slice(0, 2)}
                        </div>
                        <p className="text-sm font-medium text-white">{h.symbol}</p>
                      </div>
                    </td>
                    <td className="px-3 py-3.5 text-right text-sm text-slate-300">{h.shares}</td>
                    <td className="px-3 py-3.5 text-right text-sm text-slate-300">{fmt(h.avg_cost)}</td>
                    <td className="px-3 py-3.5 text-right text-sm text-slate-300">{fmt(h.total_invested)}</td>
                    <td className="px-3 py-3.5 text-right text-sm font-medium text-white">{fmt(h.current_value)}</td>
                    <td className="px-3 py-3.5 pr-4 text-right">
                      {pnl === null ? (
                        <span className="text-sm text-slate-500">—</span>
                      ) : (
                        <Badge variant={pnl >= 0 ? "success" : "danger"}>
                          {pnl >= 0 ? "▲" : "▼"} {fmt(Math.abs(pnl))}
                        </Badge>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
