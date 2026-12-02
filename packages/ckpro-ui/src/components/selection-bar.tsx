import { cn } from "@ckpro/ui/lib/utils";
import type * as React from "react";

/**
 * What is picked in a list, floating at the bottom of its page while
 * something is (Mail's or Photos' selection bar): `title` (how many), a line
 * of `facts` under it, then the actions (`children`). It slides up as the
 * first pick is made and away as the last is cleared; kept in the page's
 * flow, it never covers the list's end
 */
export function SelectionBar({
	open,
	title,
	facts,
	label,
	className,
	children,
}: {
	open: boolean;
	title: React.ReactNode;
	facts?: React.ReactNode;
	/** Its accessible name */
	label: string;
	className?: string;
	children: React.ReactNode;
}) {
	return (
		<section
			aria-label={label}
			aria-hidden={!open}
			inert={!open}
			className={cn(
				"pointer-events-none sticky bottom-4 z-10 flex justify-center transition-[translate,opacity] duration-300 ease-(--ease-out) motion-reduce:transition-none",
				open ? "translate-y-0 opacity-100" : "translate-y-[140%] opacity-0",
				className
			)}
		>
			<div className="pointer-events-auto flex min-w-0 items-center gap-5 whitespace-nowrap rounded-2xl bg-card py-2.5 pr-2.5 pl-4.5 shadow-(--shadow-float)">
				<div className="min-w-0">
					<div className="font-semibold text-sm tabular-nums">{title}</div>
					{facts && (
						<div className="flex flex-wrap gap-x-3 text-2xs text-muted-foreground tabular-nums [&_svg]:size-3">
							{facts}
						</div>
					)}
				</div>
				{/* The actions keep their room: the facts wrap first */}
				<div className="flex shrink-0 items-center gap-2">{children}</div>
			</div>
		</section>
	);
}
