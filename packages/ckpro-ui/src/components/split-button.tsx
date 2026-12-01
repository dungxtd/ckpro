import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuTrigger,
} from "@ckpro/ui/components/dropdown-menu";
import { cn } from "@ckpro/ui/lib/utils";
import { ChevronDown } from "lucide-react";
import type * as React from "react";
import { createContext, useContext } from "react";

/** The whole button's surface, as the push-sized button of that tone */
const surfaces = {
	accent: "bg-highlight text-highlight-foreground shadow-(--shadow-control)",
	destructive: "border border-destructive/60 text-destructive",
};

/** A half: its own hover and press over the one surface, a ring inside it */
const halves = {
	accent: "hover:bg-white/10 active:bg-black/10",
	destructive: "hover:bg-destructive/10 active:bg-destructive/15",
};

const half =
	"inline-flex items-center gap-1.5 text-callout outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0";

type Tone = keyof typeof surfaces;

/** The tone its action takes from it */
const ToneContext = createContext<Tone>("accent");

/**
 * An action and, at its end, a ▾ with the actions that go with it (Finish,
 * then Pause and Quit under it): one push-sized button, a hairline between
 * its halves. `children` is the action, a `SplitButtonAction` (a dialog's
 * trigger may wrap it); `menu` the ▾'s items (`DropdownMenuItem`s)
 */
function SplitButton({
	tone = "accent",
	menu,
	menuLabel,
	className,
	children,
}: {
	tone?: Tone;
	menu: React.ReactNode;
	/** The ▾'s accessible name */
	menuLabel: string;
	className?: string;
	children: React.ReactNode;
}) {
	return (
		<div
			className={cn(
				"inline-flex h-7 items-stretch overflow-hidden rounded-lg",
				surfaces[tone],
				className
			)}
		>
			<ToneContext value={tone}>{children}</ToneContext>
			<span aria-hidden className="my-1.5 w-px bg-current opacity-30" />
			<DropdownMenu>
				<DropdownMenuTrigger asChild>
					<button type="button" aria-label={menuLabel} className={cn(half, halves[tone], "px-1.5")}>
						<ChevronDown />
					</button>
				</DropdownMenuTrigger>
				<DropdownMenuContent align="end">{menu}</DropdownMenuContent>
			</DropdownMenu>
		</div>
	);
}

/** The split button's action: its icon and words */
function SplitButtonAction({ className, ...props }: React.ComponentProps<"button">) {
	const tone = useContext(ToneContext);
	return <button type="button" className={cn(half, halves[tone], "px-3", className)} {...props} />;
}

export { SplitButton, SplitButtonAction };
