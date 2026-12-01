import { CheckNote } from "@ckpro/ui/components/check-note";
import { cn } from "@ckpro/ui/lib/utils";
import { ChevronRight } from "lucide-react";
import { ModuleCard } from "@/components/home/modules/module-card";
import { useExam, useExamBusy, usePaused } from "@/stores/exam";
import { shortTitle } from "@/titles";
import { pausedTime } from "@/words";

/** An exam tried and not passed yet: its title, best score and pass line */
export type Unpassed = { examId: string; title: string; best: number; pass: number };

/** The exams tried and not passed yet, the latest on top of a small fan;
 * Continue practises it again. An attempt paused comes first: Resume */
export function InProgress({ exams }: { exams: Unpassed[] }) {
	const askStart = useExam(s => s.askStart);
	const resume = useExam(s => s.resume);
	const busy = useExamBusy();
	const paused = usePaused();
	const top = exams[0];
	const fan = paused
		? [
				{ examId: paused.attempt.exam_id, title: paused.attempt.title },
				...exams.filter(e => e.examId !== paused.attempt.exam_id),
			]
		: exams;
	const action = paused
		? { label: "Resume", run: resume }
		: top
			? { label: "Continue", run: () => askStart(top.examId, "practice", top.title) }
			: null;
	// Solid cards: the one on top hides those under it, their names too
	const tints = ["bg-highlight", "bg-assistant", "bg-warning"];
	return (
		<ModuleCard className="relative" title={paused ? undefined : "Exams to retake"}>
			{paused ? (
				<>
					<span className="font-semibold text-title leading-none">Paused</span>
					<span className="text-caption text-muted-foreground tabular-nums">
						{pausedTime(paused)}
					</span>
				</>
			) : exams.length ? (
				<span className="font-semibold text-title leading-none">{exams.length}</span>
			) : (
				<CheckNote>None: every exam you tried is passed</CheckNote>
			)}
			{action && (
				<button
					type="button"
					disabled={busy}
					onClick={action.run}
					className="absolute top-3.5 right-4 z-10 flex items-center text-caption text-highlight hover:underline disabled:opacity-50"
				>
					{action.label}
					<ChevronRight className="size-3.5" />
				</button>
			)}
			<div aria-hidden className="absolute right-3 -bottom-5 h-20 w-28">
				{fan.slice(0, 3).map((e, i) => (
					<span
						key={e.examId}
						className={cn(
							"absolute bottom-0 h-[70px] w-14 break-words overflow-hidden rounded-md p-1.5 font-semibold text-[9px] text-highlight-foreground leading-tight shadow-(--shadow-control)",
							tints[i],
							i === 0
								? "left-6 z-[2] rotate-2"
								: i === 1
									? "left-0 -rotate-6"
									: "left-12 rotate-[10deg]"
						)}
					>
						{shortTitle(e.title)}
					</span>
				))}
			</div>
		</ModuleCard>
	);
}
