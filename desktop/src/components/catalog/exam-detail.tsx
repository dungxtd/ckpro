import { Alert } from "@ckpro/ui/components/alert";
import { Badge } from "@ckpro/ui/components/badge";
import { Button } from "@ckpro/ui/components/button";
import { Card } from "@ckpro/ui/components/card";
import { Progress } from "@ckpro/ui/components/progress";
import { SectionTitle } from "@ckpro/ui/components/section-title";
import { Stat, StatGroup } from "@ckpro/ui/components/stat";
import { cn } from "@ckpro/ui/lib/utils";
import { BookOpenCheck, ListChecks, Play, Server, Target, Timer } from "lucide-react";
import { type ReactNode, useLayoutEffect, useRef, useState } from "react";
import { ScreenTitle } from "@/components/shell/screen";
import { useExam, useExamBusy, usePaused } from "@/stores/exam";
import { useAssistantEnabled } from "@/stores/settings";
import type { ExamSummary } from "@/tauri/api";
import { certName, memory, noun, pausedTime } from "@/words";
import { memoryFit } from "./exams";

/**
 * One exam, as the Exams screen shows it: what it is, what it asks of the
 * machine, and the two ways to take it. `dockerMb`: Docker's memory when it
 * is up
 */
export function ExamDetail({ exam, dockerMb }: { exam: ExamSummary; dockerMb: number | null }) {
	const start = useExam(s => s.start);
	const busy = useExamBusy();
	const assistant = useAssistantEnabled();
	const f = memoryFit(exam, dockerMb);
	const paused = usePaused();
	const resume = useExam(s => s.resume);
	// One attempt at a time: none starts while one is paused. This exam's
	// own resumes in its mode's place
	const ready = (f === "fits" || f === "slower") && !paused;
	const held = paused?.attempt.exam_id === exam.id ? paused : null;
	const resumeHere = held && (
		<span className="flex items-center gap-3">
			<Button variant="warning" disabled={busy} onClick={resume}>
				<Play /> Resume
			</Button>
			<span className="text-caption text-warning tabular-nums">Paused, {pausedTime(held)}</span>
		</span>
	);

	return (
		<div className="flex flex-col gap-7">
			<header className="flex flex-col gap-2">
				<Badge className="self-start">{certName(exam.certification)}</Badge>
				<ScreenTitle className="min-w-0 break-words">{exam.title}</ScreenTitle>
				<Description text={exam.description} />
			</header>

			<StatGroup>
				<Stat
					icon={<ListChecks />}
					value={exam.questions}
					label={noun(exam.questions, "question")}
				/>
				<Stat icon={<Timer />} value={`${exam.duration_minutes} min`} label="time" />
				<Stat icon={<Target />} value={`${exam.pass_score}%`} label="to pass" />
				<Stat icon={<Server />} value={exam.nodes} label="nodes" />
			</StatGroup>

			<div className="flex items-center gap-3 text-caption">
				<span>Memory</span>
				{dockerMb !== null && (
					<Progress
						value={Math.min(100, (exam.memory_mb * 100) / dockerMb)}
						tone={f === "too-small" ? "destructive" : f === "slower" ? "warning" : "success"}
						label="Memory the exam needs, of Docker's"
						className="flex-1"
					/>
				)}
				<span
					className={cn(
						"tabular-nums",
						f === "slower" || f === "too-small" ? "text-warning" : "text-muted-foreground"
					)}
				>
					{f === "unknown"
						? `Needs ~${memory(exam.memory_mb)}`
						: f === "too-small"
							? `Docker has ${memory(dockerMb ?? 0)}, at least ${memory(exam.minimum_mb)} needed: raise its memory limit`
							: f === "slower"
								? `Needs ~${memory(exam.memory_mb)}; Docker has ${memory(dockerMb ?? 0)}: it runs, slower`
								: `Needs ~${memory(exam.memory_mb)} of Docker's ${memory(dockerMb ?? 0)}`}
				</span>
			</div>

			<section>
				<SectionTitle className="mb-3">Start</SectionTitle>
				{paused && !held && <PausedNote />}
				<div className="grid grid-cols-2 gap-3">
					<Mode
						icon={<Timer />}
						title="Exam"
						text="Timed and graded when you submit, as on the day. No hints, solutions or assistant."
						paused={held?.attempt.mode === "exam"}
					>
						{held?.attempt.mode === "exam" ? (
							resumeHere
						) : (
							<Held held={!!held}>
								<Button
									variant="pushDefault"
									disabled={!ready || busy}
									onClick={() => start(exam.id, "exam")}
								>
									Start exam
								</Button>
							</Held>
						)}
					</Mode>
					<Mode
						icon={<BookOpenCheck />}
						title="Practice"
						text={`Check each answer as you go, read hints and solutions,${assistant ? " ask the assistant," : ""} and leave without grading.`}
						paused={held?.attempt.mode === "practice"}
					>
						{held?.attempt.mode === "practice" ? (
							resumeHere
						) : (
							<Held held={!!held}>
								<Button
									variant="outline"
									disabled={!ready || busy}
									onClick={() => start(exam.id, "practice")}
								>
									Start practice
								</Button>
							</Held>
						)}
					</Mode>
				</div>
			</section>
		</div>
	);
}

/** A way to start, while this exam's other mode is paused: why it is off */
function Held({ held, children }: { held: boolean; children: ReactNode }) {
	if (!held) return children;
	return (
		<span className="flex items-center gap-3">
			{children}
			<span className="text-caption text-muted-foreground">One attempt at a time</span>
		</span>
	);
}

/**
 * Above the ways to start, while another exam's attempt is paused: a note
 * of it, and why none starts (the sidebar's card resumes or closes it)
 */
function PausedNote() {
	const paused = usePaused();
	if (!paused) return null;
	const what = paused.attempt.mode === "exam" ? "exam" : "practice";
	return (
		<Alert variant="warning" size="sm" className="mb-3">
			<p className="min-w-0 truncate">
				<strong className="font-medium">{paused.attempt.title}</strong> {what} is paused,{" "}
				{pausedTime(paused)}: one attempt at a time.
			</p>
		</Alert>
	);
}

/**
 * The exam's description in two lines, the same height for every exam;
 * "Show more" lays it out whole, moving what follows down
 */
function Description({ text }: { text: string }) {
	const ref = useRef<HTMLParagraphElement>(null);
	const [open, setOpen] = useState(false);
	const [long, setLong] = useState(false);
	// biome-ignore lint/correctness/useExhaustiveDependencies: measured again for a new text
	useLayoutEffect(() => {
		const p = ref.current;
		if (p && !open) setLong(p.scrollHeight > p.clientHeight + 1);
	}, [text, open]);
	return (
		<div className="flex min-h-11 max-w-[62ch] flex-col items-start">
			<p
				ref={ref}
				className={cn("select-text text-muted-foreground text-sm/[22px]", !open && "line-clamp-2")}
			>
				{text}
			</p>
			{(long || open) && (
				<Button
					variant="quiet"
					size="inline"
					className="mt-1 font-medium text-callout text-highlight hover:text-highlight/80"
					aria-expanded={open}
					onClick={() => setOpen(o => !o)}
				>
					{open ? "Show less" : "Show more"}
				</Button>
			)}
		</div>
	);
}

function Mode({
	icon,
	title,
	text,
	paused = false,
	children,
}: {
	icon: ReactNode;
	title: string;
	text: string;
	/** Its attempt of this exam is paused: edged in the warning's tint */
	paused?: boolean;
	children: ReactNode;
}) {
	return (
		<Card
			padding="lg"
			className={cn(
				"flex flex-col gap-2 [&>svg]:size-5 [&>svg]:text-muted-foreground",
				paused && "border-warning/55"
			)}
		>
			{icon}
			<h3 className="font-semibold text-lead">{title}</h3>
			<p className="flex-1 text-callout text-muted-foreground">{text}</p>
			<div className="pt-2">{children}</div>
		</Card>
	);
}
