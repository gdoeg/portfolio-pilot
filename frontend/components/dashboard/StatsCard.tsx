"use client";

import type { ReactNode } from "react";

import Badge from "@/components/ui/Badge";
import { Card, CardContent } from "@/components/ui/Card";
import { motion } from "framer-motion";

interface StatsCardProps {
  title: string;
  value: string;
  change?: number; // percentage, e.g. 2.4 means +2.4%
  icon?: ReactNode;
  // TODO: Add sparkline data prop for mini chart
}

export default function StatsCard({ title, value, change, icon }: StatsCardProps) {
  const isPositive = change !== undefined && change > 0;
  const isNegative = change !== undefined && change < 0;
  const isNeutral = change !== undefined && change === 0;

  return (
    <Card interactive glow className="h-full w-full">
      <CardContent className="flex h-full flex-col justify-between p-3.5 md:p-5 2xl:p-6">
        <div className="mb-3 flex items-start justify-between gap-3 md:mb-4 2xl:mb-5">
          <div>
            <p className="text-sm text-slate-400 md:text-sm 2xl:text-base">{title}</p>
            <p className="mt-1.5 text-2xl font-semibold tracking-tight text-white md:text-2xl 2xl:text-3xl">{value}</p>
          </div>
          {icon && (
            <motion.div
              whileHover={{ rotate: 6, scale: 1.06 }}
              className="flex size-9 items-center justify-center rounded-2xl border border-white/10 bg-[linear-gradient(135deg,rgba(124,58,237,0.16),rgba(56,189,248,0.14))] text-sky-100 md:size-10 2xl:size-12"
            >
              {icon}
            </motion.div>
          )}
        </div>
        {change !== undefined && (
          <div className="flex items-center gap-2">
            <Badge variant={isPositive ? "success" : isNegative ? "danger" : "default"}>
              {isPositive && "▲ "}
              {isNegative && "▼ "}
              {isNeutral && "— "}
              {Math.abs(change).toFixed(2)}%
            </Badge>
            <span className="text-xs uppercase tracking-[0.18em] text-slate-500 md:text-sm">vs last month</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
