import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex min-h-14 items-center justify-center gap-2 rounded-xl border-2 border-black px-5 text-xl font-semibold text-black transition-colors focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-black disabled:opacity-50",
  {
    variants: {
      variant: {
        default: "bg-primary hover:brightness-95",
        outline: "bg-white hover:bg-neutral-100",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

type ButtonProps = React.ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean };

export function Button({ className, variant, asChild = false, ...props }: ButtonProps) {
  const Comp = asChild ? Slot : "button";
  return <Comp className={cn(buttonVariants({ variant }), className)} {...props} />;
}
