import { Alert } from "@ckpro/ui/components/alert";
import { Badge } from "@ckpro/ui/components/badge";
import { Button } from "@ckpro/ui/components/button";
import { ConfirmDialog } from "@ckpro/ui/components/confirm-dialog";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@ckpro/ui/components/dropdown-menu";
import { IconButton } from "@ckpro/ui/components/icon-button";
import { Progress } from "@ckpro/ui/components/progress";
import { Tooltip, TooltipContent, TooltipTrigger } from "@ckpro/ui/components/tooltip";
import { cn } from "@ckpro/ui/lib/utils";
import { Ellipsis, MemoryStick, Play, RotateCcw } from "lucide-react";
import { type ReactNode, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Retry } from "@/components/study/data";
import { useLastTries, useReadiness } from "@/components/study/hooks";
import { useExam, useExamBusy, usePaused } from "@/stores/exam";
import { useSidebarLayout } from "@/stores/settings";
import { useStudy } from "@/stores/study";
import type { ExamQuestion, ExamSummary } from "@/tauri/api";
import { shortTitle } from "@/titles";
import { memory, pausedTime, plural } from "@/words";
import { memoryFit, useDeleteExam } from "./exams";
import {
	type ExamRecord,
	examRecords,
	questionStanding,
	type Standing,
	standings,
} from "./figures";
import { Filters } from "./filters";
import { toggled } from "./layout";
import { QuestionList } from "./question-list";

const FILTERS: { value: Standing | "all"; label: string }[] = [
	{ value: "all", label: "All" },
	{ value: "passed", label: "Passed" },
	{ value: "below", label: "Failed" },
	{ value: "new", label: "Not tried" },
];

/**
 * One exam, as a GitHub milestone is laid out: what it is and the ways to
 * take it whole on top, how far the candidate has come in a bar under it,
 * then its questions by domain, filtered (each filter saying how many it
 * keeps) and searched, picked to practise some of them together. One column
 * at any width; only the questions scroll. `dockerMb`: Docker's memory when
 * it is up
 */
export function ExamPage({ exam, dockerMb }: { exam: ExamSummary; dockerMb: number | null }) {
	const readiness = useReadiness(exam.certification);
	const tries = useLastTries();
	const questions = exam.question_list;
	const [query, setQuery] = useState("");
	const [filter, setFilter] = useState<Standing | "all">("all");
	const standing = (q: ExamQuestion) => questionStanding(tries.get(q.id));
	const counts = standings(questions.map(standing));
	const q = query.trim().toLowerCase();

	return (
		<div className="flex min-h-0 flex-1 flex-col gap-4">
			<ExamHeader exam={exam} dockerMb={dockerMb} questions={questions} tries={tries} />
			<Filters
				search="Search questions"
				query={query}
				onQuery={setQuery}
				options={FILTERS.map(f => ({
					...f,
					count: f.value === "all" ? counts.of : counts[f.value],
				}))}
				value={filter}
				onChange={setFilter}
			/>
			<QuestionList
				key={exam.id}
				questions={questions}
				shown={x =>
					(!q || x.title.toLowerCase().includes(q)) && (filter === "all" || standing(x) === filter)
				}
				examId={exam.id}
				weights={readiness?.domains ?? []}
				tries={tries}
				footer={
					exam.drawn > 0 && (
						<p className="px-3 text-caption text-muted-foreground">
							And {plural(exam.drawn, "question")} drawn from the bank as it starts
						</p>
					)
				}
			/>
		</div>
	);
}

/**
 * What the exam is (its certification, size, title, description) and the
 * ways to take it whole, or to resume it; a ⋯ to pin or delete it; then
 * how far the candidate has come with its questions and how it fits
 * Docker's memory
 */
function ExamHeader({
	exam,
	dockerMb,
	questions,
	tries,
}: {
	exam: ExamSummary;
	dockerMb: number | null;
	questions: ExamQuestion[];
	tries: Map<string, Retry>;
}) {
	const start = useExam(s => s.start);
	const startSet = useExam(s => s.startSet);
	const resume = useExam(s => s.resume);
	const busy = useExamBusy();
	const history = useStudy(s => s.history);
	const record = useMemo(() => examRecords(history ?? []).get(exam.id), [history, exam.id]);
	const [layout, setLayout] = useSidebarLayout();
	const isPinned = layout.pinned.includes(exam.id);
	const [deleting, setDeleting] = useState(false);
	const remove = useDeleteExam();
	const fit = memoryFit(exam, dockerMb);
	const paused = usePaused();
	// One attempt at a time: none starts while one is paused. This exam's
	// own resumes in its mode's place
	const ready = (fit === "fits" || fit === "slower") && !paused;
	const held = paused?.attempt.exam_id === exam.id ? paused : null;
	const failed = questions.filter(q => questionStanding(tries.get(q.id)) === "below");
	const way = (mode: "exam" | "practice", label: string, variant: "pushDefault" | "push") =>
		held?.attempt.mode === mode ? (
			<Button size="push" variant="warning" disabled={busy} onClick={resume}>
				<Play /> Resume
			</Button>
		) : (
			<Button
				size="push"
				variant={variant}
				disabled={!ready || busy}
				onClick={() => start(exam.id, mode)}
			>
				{label}
			</Button>
		);

	return (
		<header className="flex shrink-0 flex-col gap-4">
			<div className="flex flex-wrap items-start gap-x-6 gap-y-3">
				<div className="flex min-w-60 flex-1 flex-col gap-1">
					<p className="flex items-center gap-2 text-caption text-muted-foreground tabular-nums">
						<Badge>{exam.certification.toUpperCase()}</Badge>
						{plural(exam.questions, "question")} · {exam.duration_minutes} min · pass{" "}
						{exam.pass_score}%
					</p>
					<h2 className="font-bold text-title leading-tight">{shortTitle(exam.title)}</h2>
					<Description text={exam.description} />
				</div>
				<div className="flex flex-wrap items-center gap-2">
					{failed.length > 0 && (
						<Button
							size="push"
							variant="push"
							disabled={!ready || busy}
							onClick={() =>
								startSet(
									exam.id,
									failed.map(q => q.id)
								)
							}
						>
							<RotateCcw /> Retry the {failed.length === 1 ? "one" : failed.length} failed
						</Button>
					)}
					{way("exam", "Start exam", "pushDefault")}
					{way("practice", "Practice", "push")}
					<DropdownMenu>
						<DropdownMenuTrigger asChild>
							<IconButton variant="toolbar" size="sm" aria-label="More for this exam">
								<Ellipsis />
							</IconButton>
						</DropdownMenuTrigger>
						<DropdownMenuContent align="end">
							<DropdownMenuItem
								onSelect={() => setLayout({ pinned: toggled(layout.pinned, exam.id, !isPinned) })}
							>
								{isPinned ? "Unpin from the sidebar" : "Pin to the sidebar"}
							</DropdownMenuItem>
							{exam.custom && (
								<>
									<DropdownMenuSeparator />
									<DropdownMenuItem className="text-destructive" onSelect={() => setDeleting(true)}>
										Delete exam…
									</DropdownMenuItem>
								</>
							)}
						</DropdownMenuContent>
					</DropdownMenu>
				</div>
			</div>

			{paused && !held && <PausedNote />}
			{held && (
				<p className="text-caption text-warning tabular-nums">
					{held.attempt.mode === "exam" ? "Exam" : "Practice"} paused, {pausedTime(held)}: one
					attempt at a time
				</p>
			)}

			<Standings questions={questions} tries={tries} record={record}>
				<MemoryFit exam={exam} dockerMb={dockerMb} fit={fit} />
			</Standings>

			<ConfirmDialog
				open={deleting}
				onOpenChange={setDeleting}
				title={`Delete ${exam.title}?`}
				description="Its questions are deleted with it, from this computer. Past attempts stay in History."
				action="Delete"
				onConfirm={() => remove(exam)}
			/>
		</header>
	);
}

/** How far the candidate has come with the exam's questions (GitHub's
 * milestone "% complete"): passed, failed and not tried in one bar, in
 * figures under it with the exam's best and tries; `children` ends the line */
function Standings({
	questions,
	tries,
	record,
	children,
}: {
	questions: ExamQuestion[];
	tries: Map<string, Retry>;
	record?: ExamRecord;
	children: ReactNode;
}) {
	const all = standings(questions.map(q => questionStanding(tries.get(q.id))));
	const share = (n: number) => (all.of ? (n * 100) / all.of : 0);
	return (
		<section aria-label="Progress" className="flex flex-col gap-1.5">
			<Progress
				value={share(all.passed + all.below)}
				label={`${all.passed} of ${all.of} questions passed, ${all.below} failed`}
				segments={[
					{ value: share(all.passed), tone: "success" },
					{ value: share(all.below), tone: "warning" },
				]}
			/>
			<p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-caption text-muted-foreground tabular-nums">
				<span>
					<b className="font-semibold text-foreground">{Math.round(share(all.passed))}%</b> passed
				</span>
				<span>
					<b className="font-semibold text-foreground">{all.passed}</b> passed ·{" "}
					<b className="font-semibold text-foreground">{all.below}</b> failed ·{" "}
					<b className="font-semibold text-foreground">{all.new}</b> not tried
				</span>
				<span>
					{record ? (
						<>
							best <b className="font-semibold text-foreground">{record.best ?? 0}%</b> ·{" "}
							{plural(record.tries, "try", "tries")}
						</>
					) : (
						"Not tried yet"
					)}
				</span>
				<span className="ml-auto">{children}</span>
			</p>
		</section>
	);
}

/** How the exam fits Docker's memory, as a small badge (warning tinted when
 * it runs slower or cannot run); its words in full on hover */
function MemoryFit({
	exam,
	dockerMb,
	fit,
}: {
	exam: ExamSummary;
	dockerMb: number | null;
	fit: ReturnType<typeof memoryFit>;
}) {
	const words =
		fit === "unknown"
			? `Needs ~${memory(exam.memory_mb)}`
			: fit === "too-small"
				? `Docker has ${memory(dockerMb ?? 0)}, at least ${memory(exam.minimum_mb)} needed: raise its memory limit`
				: fit === "slower"
					? `Needs ~${memory(exam.memory_mb)}; Docker has ${memory(dockerMb ?? 0)}: it runs, slower`
					: `Needs ~${memory(exam.memory_mb)} of Docker's ${memory(dockerMb ?? 0)}`;
	const tight = fit === "slower" || fit === "too-small";
	return (
		<Tooltip>
			<TooltipTrigger asChild>
				<Badge variant={tight ? "warning" : "subtle"} className="gap-1 tabular-nums" tabIndex={0}>
					<MemoryStick aria-hidden className="size-3" />
					{dockerMb === null
						? `~${memory(exam.memory_mb)}`
						: `${memory(exam.memory_mb)} of ${memory(dockerMb)}`}
					<span className="sr-only">: {words}</span>
				</Badge>
			</TooltipTrigger>
			<TooltipContent>{words}</TooltipContent>
		</Tooltip>
	);
}

/**
 * Over the ways to start, while another exam's attempt is paused: a note
 * of it, and why none starts (the sidebar's card resumes or closes it)
 */
function PausedNote() {
	const paused = usePaused();
	if (!paused) return null;
	const what = paused.attempt.mode === "exam" ? "exam" : "practice";
	return (
		<Alert variant="warning" size="sm">
			<p className="min-w-0">
				<strong className="font-medium">{paused.attempt.title}</strong> {what} is paused,{" "}
				{pausedTime(paused)}: one attempt at a time.
			</p>
		</Alert>
	);
}

/**
 * The exam's description in one line, its "Show more" at the end of it;
 * pressed, it lays the description out whole, moving what follows down
 */
function Description({ text }: { text: string }): ReactNode {
	const ref = useRef<HTMLParagraphElement>(null);
	const [open, setOpen] = useState(false);
	const [long, setLong] = useState(false);
	// biome-ignore lint/correctness/useExhaustiveDependencies: measured again for a new text
	useLayoutEffect(() => {
		const p = ref.current;
		if (p && !open) setLong(p.scrollHeight > p.clientHeight + 1);
	}, [text, open]);
	if (!text) return null;
	return (
		// Folded, one line with its Show more at the end: the list keeps the room
		<div className={cn("flex min-w-0 gap-2", open ? "flex-col items-start" : "items-baseline")}>
			<p
				ref={ref}
				className={cn(
					"min-w-0 select-text text-callout text-muted-foreground",
					!open && "line-clamp-1 flex-1"
				)}
			>
				{text}
			</p>
			{(long || open) && (
				<Button
					variant="quiet"
					size="inline"
					className="shrink-0 font-medium text-caption text-highlight hover:text-highlight/80"
					aria-expanded={open}
					onClick={() => setOpen(o => !o)}
				>
					{open ? "Show less" : "Show more"}
				</Button>
			)}
		</div>
	);
}
