import { cn, focusRing } from "@ckpro/ui/lib/utils";
import { Check, Minus } from "lucide-react";
import type * as React from "react";

/**
 * A box ticked or not, as macOS draws one: an edge when off, the accent
 * filled with a white tick when on, a dash when `indeterminate` (some of
 * what it stands for are ticked). A real checkbox (Space toggles it, a
 * `label` around it presses it), drawn over
 */
export function Checkbox({
	className,
	indeterminate = false,
	...props
}: Omit<React.ComponentProps<"input">, "type"> & { indeterminate?: boolean }) {
	return (
		<span className={cn("relative grid size-4 shrink-0 place-items-center", className)}>
			<input
				type="checkbox"
				// The mixed state is a property only, never an attribute
				ref={el => {
					if (el) el.indeterminate = indeterminate;
				}}
				className={cn(
					"peer size-4 appearance-none rounded-[5px] shadow-[inset_0_0_0_1.5px_var(--color-muted-foreground)] transition-colors duration-150 checked:bg-highlight checked:shadow-none indeterminate:bg-highlight indeterminate:shadow-none disabled:opacity-50",
					focusRing
				)}
				{...props}
			/>
			<Check
				aria-hidden
				className="pointer-events-none absolute size-3 stroke-[3] text-highlight-foreground opacity-0 peer-checked:opacity-100 peer-indeterminate:opacity-0"
			/>
			<Minus
				aria-hidden
				className="pointer-events-none absolute size-3 stroke-[3] text-highlight-foreground opacity-0 peer-indeterminate:opacity-100"
			/>
		</span>
	);
}
