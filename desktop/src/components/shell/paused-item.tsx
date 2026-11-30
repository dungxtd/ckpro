import { ConfirmDialog } from "@ckpro/ui/components/confirm-dialog";
import {
	ContextMenu,
	ContextMenuContent,
	ContextMenuItem,
	ContextMenuSeparator,
	ContextMenuTrigger,
} from "@ckpro/ui/components/context-menu";
import { SidebarItem } from "@ckpro/ui/components/sidebar";
import { Pause } from "lucide-react";
import { useState } from "react";
import { useShallow } from "zustand/react/shallow";
import { useExam, usePaused } from "@/stores/exam";
import { pausedTime } from "@/words";

/**
 * The attempt put aside, in the sidebar above Settings: a click resumes it;
 * its menu also closes it (its clusters removed, the work on them lost)
 */
export function PausedItem() {
	const paused = usePaused();
	const { resume, end, pending } = useExam(
		useShallow(s => ({ resume: s.resume, end: s.end, pending: s.pending }))
	);
	const [closing, setClosing] = useState(false);
	if (!paused) return null;
	const what = paused.attempt.mode === "exam" ? "exam" : "practice";
	return (
		<>
			<ContextMenu>
				<ContextMenuTrigger asChild>
					<SidebarItem
						icon={<Pause />}
						label={paused.attempt.title}
						detail={pending === "resuming" ? "Resuming…" : `Paused, ${pausedTime(paused)}`}
						disabled={pending !== null}
						onClick={resume}
					/>
				</ContextMenuTrigger>
				<ContextMenuContent>
					<ContextMenuItem onSelect={resume}>Resume</ContextMenuItem>
					<ContextMenuSeparator />
					<ContextMenuItem onSelect={() => setClosing(true)}>Close and clean up…</ContextMenuItem>
				</ContextMenuContent>
			</ContextMenu>
			<ConfirmDialog
				open={closing}
				onOpenChange={setClosing}
				title={`Close the paused ${what}?`}
				description="It is not graded, and its clusters are removed with your work on them. You cannot come back to it."
				action="Close"
				onConfirm={end}
			/>
		</>
	);
}
