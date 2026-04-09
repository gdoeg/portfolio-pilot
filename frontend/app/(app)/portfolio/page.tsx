import PortfolioSummary from "@/components/dashboard/PortfolioSummary";
import PortfolioCard from "@/components/portfolio/PortfolioCard";
import { FadeIn, FadeInStagger } from "@/components/ui/motion";

const PLACEHOLDER_PORTFOLIOS = [
  {
    id: "1",
    name: "Growth Portfolio",
    totalValue: "$48,320.00",
    change: 3.2,
    assetCount: 12,
    description: "Large-cap growth and semiconductor exposure.",
  },
  {
    id: "2",
    name: "Dividend Income",
    totalValue: "$21,150.00",
    change: -0.8,
    assetCount: 8,
    description: "Cash-flow focused positions across defensive sectors.",
  },
  {
    id: "3",
    name: "Crypto Basket",
    totalValue: "$9,870.00",
    change: 6.1,
    assetCount: 5,
    description: "High-volatility digital assets with concentrated upside.",
  },
];

export default function PortfolioPage() {
  const hasPortfolios = PLACEHOLDER_PORTFOLIOS.length > 0;

  return (
    <div className="space-y-5 sm:space-y-6 2xl:space-y-8">
      <FadeIn>
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between sm:gap-3">
          <div className="max-w-3xl">
            <h1 className="text-2xl font-semibold text-white sm:text-2xl lg:text-3xl 2xl:text-4xl">Portfolio</h1>
            <p className="mt-2 text-base leading-5 text-slate-400 md:text-base 2xl:text-[15px] 2xl:leading-6">
              Review all portfolios, compare performance, and jump into each allocation in one place.
            </p>
          </div>
        </div>
      </FadeIn>

      {hasPortfolios ? (
        <>
          <FadeInStagger className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:gap-5">
            {PLACEHOLDER_PORTFOLIOS.map((portfolio) => (
              <div key={portfolio.id} className="h-full w-full">
                <PortfolioCard {...portfolio} />
              </div>
            ))}
          </FadeInStagger>

          <PortfolioSummary
            portfolios={PLACEHOLDER_PORTFOLIOS.map(({ id, name, totalValue, change, assetCount }) => ({
              id,
              name,
              value: totalValue,
              change,
              assetCount,
            }))}
          />
        </>
      ) : (
        <FadeIn>
          <div className="rounded-[28px] border border-white/10 bg-white/4 px-6 py-10 text-center backdrop-blur-xl">
            <h2 className="text-lg font-semibold text-white">No portfolios yet</h2>
            <p className="mt-2 text-sm text-slate-400">
              Create your first portfolio to start tracking holdings, performance, and allocation.
            </p>
          </div>
        </FadeIn>
      )}
    </div>
  );
}