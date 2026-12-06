import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex min-h-14 items-center justify-center gap-2 rounded-xl border px-5 text-xl font-semibold shadow-xs transition-colors hover:shadow-sm focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-black disabled:opacity-50",
  {
    variants: {
      variant: {
        default: "border-theme-line bg-primary text-on-primary",
        outline: "border-theme-line/50 bg-theme-soft text-on-theme-soft",
        danger: "border-red-800 bg-red-800 text-white hover:bg-red-900",
      },
      size: {
        default: "",
        compact: "min-h-12 rounded-lg border px-3 text-sm",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

type ButtonProps = React.ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean };

export function Button({ className, variant, size, asChild = false, ...props }: ButtonProps) {
  const Comp = asChild ? Slot : "button";
  return <Comp className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}
