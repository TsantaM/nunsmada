import * as React from "react";
import { cn } from "@/lib/utils";

type AlertProps = React.HTMLAttributes<HTMLDivElement> & {
  variant?: "default" | "success" | "error";
};

const VARIANTS = {
  default: "border-border bg-secondary/60 text-foreground",
  success: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
  error: "border-destructive/40 bg-destructive/10 text-destructive",
};

const Alert = React.forwardRef<HTMLDivElement, AlertProps>(
  ({ className, variant = "default", ...props }, ref) => (
    <div
      ref={ref}
      role="alert"
      className={cn("rounded-md border px-4 py-3 text-sm", VARIANTS[variant], className)}
      {...props}
    />
  ),
);
Alert.displayName = "Alert";

export { Alert };
