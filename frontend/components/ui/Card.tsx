import { HTMLAttributes } from "react";

// TODO: Extend with shadcn/ui Card variants when library is added
interface CardProps extends HTMLAttributes<HTMLDivElement> {
  padding?: "sm" | "md" | "lg";
}

const paddingMap = {
  sm: "p-4",
  md: "p-5",
  lg: "p-6",
};

export default function Card({
  children,
  padding = "md",
  className = "",
  ...props
}: CardProps) {
  return (
    <div
      className={`rounded-xl border border-[#1e2d45] bg-[#0f1829] ${paddingMap[padding]} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
