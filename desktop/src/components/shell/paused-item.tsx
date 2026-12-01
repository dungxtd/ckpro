import { Button } from "@ckpro/ui/components/button";
import { ConfirmDialog } from "@ckpro/ui/components/confirm-dialog";
import {
	ContextMenu,
	ContextMenuContent,
	ContextMenuItem,
	ContextMenuSeparator,
	ContextMenuTrigger,
} from "@ckpro/ui/components/context-menu";
import { Truncated } from "@ckpro/ui/components/truncated";
import { useState } from "react";
import { useShallow } from "zustand/react/shallow";
import { useExam, usePaused } from "@/stores/exam";
import { pausedTime } from "@/words";

/**
 * The attempt put aside, in the sidebar above Settings: a card in the
 * warning's tint (it waits on the candidate) with Resume and Close (its
 * clusters removed, the work on them lost), on its menu too
 */
export function PausedItem() {
	const paused = usePaused();
	const { resume, pending } = useExam(useShallow(s => ({ resume: s.resume, pending: s.pending })));
	const [closing, setClosing] = useState(false);
	if (!paused) return null;
	const what = paused.attempt.mode === "exam" ? "exam" : "practice";
	return (
		<>
			<ContextMenu>
				<ContextMenuTrigger asChild>
					<section
						aria-label={`Paused ${what}`}
						className="mb-1 flex flex-col gap-0.5 rounded-lg bg-warning/15 p-2.5"
					>
						<span className="font-semibold text-2xs text-warning">Paused {what}</span>
						<Truncated className="font-medium text-callout">{paused.attempt.title}</Truncated>
						<span className="text-2xs text-muted-foreground tabular-nums">
							{pausedTime(paused)}
						</span>
						<span className="mt-1.5 flex gap-1.5">
							<Button size="push" variant="warning" disabled={pending !== null} onClick={resume}>
								{pending === "resuming" ? "Resuming…" : "Resume"}
							</Button>
							<Button
								size="push"
								variant="push"
								disabled={pending !== null}
								onClick={() => setClosing(true)}
							>
								Close…
							</Button>
						</span>
					</section>
				</ContextMenuTrigger>
				<ContextMenuContent>
					<ContextMenuItem onSelect={resume}>Resume</ContextMenuItem>
					<ContextMenuSeparator />
					<ContextMenuItem onSelect={() => setClosing(true)}>Close and clean up…</ContextMenuItem>
				</ContextMenuContent>
			</ContextMenu>
			<ClosePaused open={closing} onOpenChange={setClosing} />
		</>
	);
}

/** Asks first, then closes the paused attempt: not graded, its clusters
 * removed with the work on them */
function ClosePaused({
	open,
	onOpenChange,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const paused = usePaused();
	const end = useExam(s => s.end);
	const what = paused?.attempt.mode === "exam" ? "exam" : "practice";
	return (
		<ConfirmDialog
			open={open}
			onOpenChange={onOpenChange}
			title={`Close the paused ${what}?`}
			description="It is not graded, and its clusters are removed with your work on them. You cannot come back to it."
			action="Close"
			onConfirm={end}
		/>
	);
}
