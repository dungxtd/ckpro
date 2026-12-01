import { Terminal } from "@ckpro/ui/components/terminal";
import { useSequence } from "@ckpro/ui/hooks/use-sequence";
import { reducedMotion } from "@ckpro/ui/lib/motion";
import { cn } from "@ckpro/ui/lib/utils";
import { useState } from "react";
import { examFigures } from "@/components/study/data";
import { dayKey, daysBetween } from "@/days";
import type { ExamTarget } from "@/tauri/api";
import { aimWord, certName } from "@/words";

/** How long a typed character and the pause after a command take, ms */
const KEY_MS = 34;
const ENTER_MS = 280;
/** The rollout bar's width, in characters, and how fast it fills, ms a day */
const BAR = 20;
const DAY_MS = 16;

/** Played once a run: opened again, the Calendar shows where it ended */
let playedThisRun = false;

/**
 * The days to the exams aimed at, as the candidate's own tools would say:
 * `kubectl get exams` lists each (its preparation done, its age, the days
 * left), then the nearest's rollout fills day by day; none aimed at, its
 * table is empty and a comment says where to set one. Typed in once a run,
 * at once under reduced motion; screen readers read it whole
 */
export function Countdown({ targets, className }: { targets: ExamTarget[]; className?: string }) {
	const today = dayKey(new Date());
	const ahead = targets.filter(t => t.date >= today).sort((a, b) => a.date.localeCompare(b.date));
	// Decided as it opens: the run marks itself played as it starts
	const [instant] = useState(() => playedThisRun || reducedMotion());
	// What is shown so far: the commands typed (their characters), the bar's days
	const [typed, setTyped] = useState(instant ? Number.POSITIVE_INFINITY : 0);
	const [filled, setFilled] = useState<number | null>(instant ? null : 0);
	// The first command run: its table is out
	const [listed, setListed] = useState(instant);

	const nearest = ahead[0];
	const figures = nearest && examFigures(nearest, today);
	const get = "kubectl get exams";
	const rollout = nearest ? `kubectl rollout status exam/${nearest.certification}` : "";

	useSequence(async s => {
		playedThisRun = true;
		for (let i = 1; i <= get.length; i++) {
			setTyped(i);
			await s.wait(KEY_MS);
		}
		await s.wait(ENTER_MS);
		setListed(true);
		for (let i = 1; i <= rollout.length; i++) {
			setTyped(get.length + i);
			await s.wait(KEY_MS);
		}
		await s.wait(ENTER_MS);
		for (let d = 1; d <= (figures?.done ?? 0); d++) {
			setFilled(d);
			await s.wait(DAY_MS);
		}
		setFilled(null);
	}, !instant);

	const done = filled ?? figures?.done ?? 0;
	const bar = figures ? Math.round((BAR * done) / figures.total) : 0;
	const rows = ahead.map(t => {
		const f = examFigures(t, today);
		return [
			t.certification,
			`${f.done}/${f.total}`,
			`${daysBetween(t.started, today)}d`,
			String(f.left),
			aimWord(t),
		];
	});
	const widths = [4, 5, 3, 9, 4].map((w, i) => Math.max(w, ...rows.map(r => r[i].length)));
	const line = (cells: string[]) =>
		cells
			.map((c, i) => c.padEnd(widths[i] + 3))
			.join("")
			.trimEnd();
	const summary = ahead.length
		? ahead
				.map(
					t => `${examFigures(t, today).left} days to ${certName(t.certification)} ${aimWord(t)}`
				)
				.join(", ")
		: "No exam day set yet";

	return (
		<div className={cn("min-w-0", className)}>
			<span className="sr-only">{summary}</span>
			<Terminal aria-hidden className="h-full overflow-x-hidden">
				<Terminal.Command>{get.slice(0, typed)}</Terminal.Command>
				{listed && (
					<>
						{"\n"}
						<Terminal.Muted>{line(["NAME", "READY", "AGE", "DAYS-LEFT", "KIND"])}</Terminal.Muted>
						{rows.map(r => `\n${line(r)}`).join("")}
						{!nearest ? (
							<>
								{"\n"}
								<Terminal.Muted>{line(["-", "-", "-", "-", "-"])}</Terminal.Muted>
								{"\n\n"}
								{/* Words, not a table row: they wrap rather than run off */}
								<span className="whitespace-pre-wrap">
									<Terminal.Muted>
										{targets.length
											? "# Every exam day has passed: set the next above"
											: "# No exam day yet: add one above"}
									</Terminal.Muted>
								</span>
							</>
						) : (
							<>
								{"\n\n"}
								<Terminal.Command>{rollout.slice(0, typed - get.length)}</Terminal.Command>
							</>
						)}
						{nearest && figures && typed >= get.length + rollout.length && (
							<>
								{"\n"}
								{done >= figures.total ? (
									<Terminal.Ok>exam "{nearest.certification}" successfully rolled out</Terminal.Ok>
								) : (
									<>
										Waiting: {done} of {figures.total} days ready{" "}
										<Terminal.Note>
											{"█".repeat(bar)}
											{"░".repeat(BAR - bar)}
										</Terminal.Note>
									</>
								)}
							</>
						)}
					</>
				)}
				{/* The caret, while it types */}
				{filled !== null && <span className="animate-pulse">▍</span>}
			</Terminal>
		</div>
	);
}
