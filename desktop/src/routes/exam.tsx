import { Button } from "@ckpro/ui/components/button";
import { Card } from "@ckpro/ui/components/card";
import { Loading } from "@ckpro/ui/components/loading";
import { useEffect, useState } from "react";
import { Navigate } from "react-router";
import { useShallow } from "zustand/react/shallow";
import { ActivityPage } from "@/components/activity/activity-progress";
import { FirstPass } from "@/components/exam/first-pass";
import { Grading } from "@/components/exam/grading";
import { Results } from "@/components/exam/results";
import { RunningExam } from "@/components/exam/running-exam";
import { WindowFrame } from "@/components/shell/window";
import { useExam } from "@/stores/exam";
import { useSettings } from "@/stores/settings";
import { useStudy } from "@/stores/study";
import type { Attempt, ExamResult } from "@/tauri/api";

const modeLabel = (mode: string) => (mode === "exam" ? "Exam mode" : "Practice mode");

/** The current attempt, whatever phase it is in. The desk has its own top
 * bar beside the window's buttons; the other phases sit under a bar that
 * moves the window */
export function ExamRoute() {
	const running = useExam(s => s.state?.phase === "running");
	return running ? (
		<ExamPhase />
	) : (
		<WindowFrame>
			<ExamPhase />
		</WindowFrame>
	);
}

function ExamPhase() {
	const {
		state,
		end,
		start,
		retry: tryAgain,
		pending,
	} = useExam(
		useShallow(s => ({
			state: s.state,
			end: s.end,
			start: s.start,
			retry: s.retry,
			pending: s.pending,
		}))
	);
	if (!state) return <Loading fill label="Loading the exam…" />;

	switch (state.phase) {
		// Paused: the app is free meanwhile; the sidebar and Home resume it
		case "idle":
		case "paused":
			return <Navigate to="/" replace />;
		case "preparing":
			return (
				<ActivityPage id={state.activity} subtitle={modeLabel(state.attempt.mode)}>
					<Button size="push" variant="push" disabled={pending !== null} onClick={end}>
						{pending === "ending" ? "Cancelling…" : "Cancel"}
					</Button>
				</ActivityPage>
			);
		case "resuming":
			return (
				<ActivityPage
					id={state.activity}
					subtitle={state.attempt.title}
					note={
						state.from_pause
							? "Its clusters and desktop are starting again; its time goes on where it stopped."
							: "CKPro was closed during this exam. Its clusters and desktop are starting again; the exam timer kept running."
					}
				/>
			);
		case "running":
			return (
				<RunningExam
					attempt={state.attempt}
					startedAt={state.started_at}
					endsAt={state.ends_at ?? null}
				/>
			);
		case "grading":
			return (
				<Grading
					attempt={state.attempt}
					activity={state.activity}
					scores={state.scores}
					note={state.note ?? null}
				/>
			);
		case "ending":
			return <ActivityPage id={state.activity} subtitle={state.attempt.title} />;
		case "finished":
			return <Finished attempt={state.attempt} result={state.result} />;
		case "failed": {
			const attempt = state.attempt;
			// Kept (its resume or grading failed): the same attempt, the work on it
			// intact. Else a new attempt of the exam
			const retry = state.resumable
				? tryAgain
				: attempt
					? async () => {
							if (await end()) await start(attempt.exam_id, attempt.mode, true);
						}
					: undefined;
			const actions = (
				<>
					<Button size="push" variant="push" disabled={pending !== null} onClick={end}>
						{pending === "ending" ? "Cleaning up…" : "Close and clean up"}
					</Button>
					{retry && (
						<Button size="push" variant="pushDefault" disabled={pending !== null} onClick={retry}>
							{pending === "retrying"
								? "Trying again…"
								: state.resumable
									? "Try again"
									: "Start over"}
						</Button>
					)}
				</>
			);
			return state.activity != null ? (
				<ActivityPage id={state.activity} subtitle={attempt?.title}>
					{actions}
				</ActivityPage>
			) : (
				<div className="flex h-full items-center justify-center">
					<Card padding="lg" className="w-[480px] border-destructive/50">
						<div className="font-semibold">The exam could not run</div>
						<div className="mt-2 text-sm">{state.message}</div>
						<div className="mt-4 flex justify-end gap-2">{actions}</div>
					</Card>
				</div>
			);
		}
	}
}

/**
 * A finished attempt's Results; the first exam-mode attempt of a
 * certification that passes shows its certificate first (once: Settings'
 * `certified` keeps it, and an earlier passed exam of it counts too)
 */
function Finished({ attempt, result }: { attempt: Attempt; result: ExamResult }) {
	const certified = useSettings(s => s.settings.certified);
	const update = useSettings(s => s.update);
	const history = useStudy(s => s.history);
	const cert = attempt.certification;
	// Decided once, as the result opens: marking it seen does not take it away
	const [celebrate, setCelebrate] = useState(
		() =>
			attempt.mode === "exam" &&
			result.passed &&
			!certified.includes(cert) &&
			!(history ?? []).some(
				h =>
					h.attempt_id !== attempt.id &&
					h.mode === "exam" &&
					h.result.passed &&
					h.certification === cert
			)
	);
	// Seen as soon as it is shown: leaving and coming back goes to Results
	// biome-ignore lint/correctness/useExhaustiveDependencies: once, as it opens
	useEffect(() => {
		const seen = useSettings.getState().settings.certified;
		if (celebrate && !seen.includes(cert)) update({ certified: [...seen, cert] });
	}, []);
	if (celebrate)
		return <FirstPass attempt={attempt} result={result} onDone={() => setCelebrate(false)} />;
	return (
		<div className="h-full overflow-auto">
			<Results attempt={attempt} result={result} />
		</div>
	);
}
