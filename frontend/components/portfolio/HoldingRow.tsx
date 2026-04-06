import Badge from "@/components/ui/Badge";

interface HoldingRowProps {
  symbol: string;
  name: string;
  quantity: number;
  price: string;
  value: string;
  change: number;
  allocation: number; // percentage
}

// TODO: Add sorting, inline editing, and remove holding action
export default function HoldingRow({
  symbol,
  name,
  quantity,
  price,
  value,
  change,
  allocation,
}: HoldingRowProps) {
  return (
    <tr className="border-b border-white/8 transition hover:bg-white/4">
      <td className="py-3.5 pl-4 pr-3">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-2xl border border-white/10 bg-[linear-gradient(135deg,rgba(124,58,237,0.2),rgba(56,189,248,0.14))] text-xs font-semibold text-white">
            {symbol.slice(0, 2)}
          </div>
          <div>
            <p className="text-sm font-medium text-white">{symbol}</p>
            <p className="text-xs text-slate-500">{name}</p>
          </div>
        </div>
      </td>
      <td className="px-3 py-3.5 text-right text-sm text-slate-300">{quantity}</td>
      <td className="px-3 py-3.5 text-right text-sm text-slate-300">{price}</td>
      <td className="px-3 py-3.5 text-right text-sm font-medium text-white">{value}</td>
      <td className="px-3 py-3.5 text-right">
        <Badge variant={change >= 0 ? "success" : "danger"}>
          {change >= 0 ? "▲" : "▼"} {Math.abs(change).toFixed(2)}%
        </Badge>
      </td>
      <td className="px-3 py-3.5 pr-4 text-right text-sm text-slate-400">
        {allocation.toFixed(1)}%
      </td>
    </tr>
  );
}
