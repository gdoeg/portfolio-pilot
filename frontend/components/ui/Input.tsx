import { InputHTMLAttributes, forwardRef } from "react";

// TODO: Replace with shadcn/ui Input when library is added
interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, className = "", ...props }, ref) => {
    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label className="text-xs font-medium text-slate-400">{label}</label>
        )}
        <input
          ref={ref}
          className={`w-full rounded-lg border bg-[#0a1020] px-3 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition focus:ring-1 ${
            error
              ? "border-red-400 focus:border-red-400 focus:ring-red-400/30"
              : "border-[#1e2d45] focus:border-emerald-400 focus:ring-emerald-400/30"
          } ${className}`}
          {...props}
        />
        {error && <p className="text-xs text-red-400">{error}</p>}
      </div>
    );
  }
);

Input.displayName = "Input";

export default Input;
