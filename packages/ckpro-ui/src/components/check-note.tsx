import { cn } from "@ckpro/ui/lib/utils";
import { CircleCheck } from "lucide-react";
import type * as React from "react";

/** A line saying nothing is left to do (nothing to retry, every exam
 * passed): quiet words after a check in the success tint */
export function CheckNote({ className, children, ...props }: React.ComponentProps<"p">) {
	return (
		<p
			className={cn("flex items-center gap-1.5 text-caption text-muted-foreground", className)}
			{...props}
		>
			<CircleCheck aria-hidden className="size-4 shrink-0 text-success" />
			{children}
		</p>
	);
}
