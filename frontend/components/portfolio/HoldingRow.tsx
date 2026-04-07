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
    <tr className="border-b border-[#1e2d45] transition hover:bg-[#1e2d45]/30">
      <td className="py-3 pl-4 pr-2">
        <div className="flex items-center gap-3">
          {/* TODO: Replace with real asset logo */}
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-700 text-xs font-bold text-white">
            {symbol.slice(0, 2)}
          </div>
          <div>
            <p className="text-sm font-medium text-white">{symbol}</p>
            <p className="text-xs text-slate-500">{name}</p>
          </div>
        </div>
      </td>
      <td className="px-2 py-3 text-right text-sm text-slate-300">{quantity}</td>
      <td className="px-2 py-3 text-right text-sm text-slate-300">{price}</td>
      <td className="px-2 py-3 text-right text-sm font-medium text-white">{value}</td>
      <td className="px-2 py-3 text-right">
        <Badge variant={change >= 0 ? "success" : "danger"}>
          {change >= 0 ? "▲" : "▼"} {Math.abs(change).toFixed(2)}%
        </Badge>
      </td>
      <td className="px-2 py-3 pr-4 text-right text-sm text-slate-400">
        {allocation.toFixed(1)}%
      </td>
    </tr>
  );
}
