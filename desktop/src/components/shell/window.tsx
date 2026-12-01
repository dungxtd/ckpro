import { mac } from "@ckpro/ui/lib/platform";
import { cn } from "@ckpro/ui/lib/utils";
import type { ReactNode } from "react";
import { WindowControls } from "@/components/shell/window-controls";

/**
 * A screen of the whole window, under a bar that moves the window (the title
 * bar is hidden: on macOS its buttons sit over this one, on Windows the bar
 * draws them)
 */
export function WindowFrame({ children, className }: { children: ReactNode; className?: string }) {
	return (
		<div className={cn("flex h-full flex-col bg-background", className)}>
			<div data-tauri-drag-region="deep" className="flex h-12 shrink-0 justify-end pr-3">
				{!mac && <WindowControls />}
			</div>
			<div className="min-h-0 flex-1">{children}</div>
		</div>
	);
}
