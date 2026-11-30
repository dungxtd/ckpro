import { Button } from "@ckpro/ui/components/button";
import { IconButton } from "@ckpro/ui/components/icon-button";
import { SegmentedControl } from "@ckpro/ui/components/segmented-control";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@ckpro/ui/components/select";
import { Splitter, usePanelSize } from "@ckpro/ui/components/splitter";
import { cn } from "@ckpro/ui/lib/utils";
import { ChevronLeft, ChevronRight, Flag } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useShallow } from "zustand/react/shallow";
import { AssistantPane } from "@/components/assistant/assistant-pane";
import { useDesktopSettings } from "@/components/exam/desktop-menu";
import { DesktopView } from "@/components/exam/desktop-view";
import {
	type PanelView,
	PracticeActions,
	QuestionPanel,
	TextSize,
} from "@/components/exam/question-panel";
import { ReadMe } from "@/components/exam/readme";
import { type DeskView, TopBar } from "@/components/exam/top-bar";
import { useCoach } from "@/stores/coach";
import { useExam } from "@/stores/exam";
import { useSettings } from "@/stores/settings";
import type { Attempt } from "@/tauri/api";

/** Like the exam's timer bar: alerts at 30, 15 and 5 minutes left */
const ALERTS_MIN = [30, 15, 5];

function useTimeAlerts(endsAt: number | null) {
	// Alerts already past (the app reopened mid-exam) stay quiet
	const fired = useRef<Set<number> | null>(null);
	useEffect(() => {
		if (endsAt === null) return;
		const left = () => (endsAt - Date.now()) / 60_000;
		fired.current = new Set(ALERTS_MIN.filter(m => left() <= m));
		const timer = setInterval(() => {
			for (const minutes of ALERTS_MIN) {
				if (left() <= minutes && !fired.current?.has(minutes)) {
					fired.current?.add(minutes);
					toast.warning(`${minutes} minutes left`, { duration: 10_000 });
				}
			}
		}, 1000);
		return () => clearInterval(timer);
		// Each attempt has its own end
	}, [endsAt]);
}

/**
 * The exam desk: time and the exam's controls on top, the task on the left
 * (navigation, where to solve it, the text, flag and next; drag the border to
 * resize), the remote desktop (or its Readme) on the right.
 */
export function RunningExam({
	attempt,
	startedAt,
	endsAt,
}: {
	attempt: Attempt;
	startedAt: number | null;
	endsAt: number | null;
}) {
	const { current, flagged, select, toggleFlag, submit, end, pause, pausing } = useExam(
		useShallow(s => ({
			current: s.current,
			flagged: s.flagged,
			select: s.select,
			toggleFlag: s.toggleFlag,
			submit: s.submit,
			end: s.end,
			pause: s.pause,
			pausing: s.pending === "pausing",
		}))
	);
	// Practice mode: the assistant pane beside the desktop (never in exam mode)
	const setAssistantOpen = useCoach(s => s.setOpen);
	// Desktop zoom and resolution, the panels' sizes and the assistant pane
	// live in the app database: the desk reopens as it was left
	// Each field it reads: a change to another setting leaves the desk as it is
	const update = useSettings(s => s.update);
	const assistantEnabled = useSettings(s => s.settings.assistant_enabled);
	const assistantWanted = useSettings(s => s.settings.assistant_open);
	const taskWidth = useSettings(s => s.settings.task_width);
	const assistantWidth = useSettings(s => s.settings.assistant_width);
	// The assistant: practice only, and only if the app offers it
	const assistantAvailable = attempt.mode === "practice" && assistantEnabled;
	const assistantOpen = assistantWanted && assistantAvailable;
	const desktop = useDesktopSettings();
	const [tab, setTab] = useState<DeskView>("desktop");
	useTimeAlerts(endsAt);
	const desk = useRef<HTMLDivElement>(null);
	const question = attempt.questions[current];
	const count = attempt.questions.length;
	// The task or its solution (practice), kept with the question it was
	// chosen on: another question opens on its task
	const [chosen, setChosen] = useState<{ question?: string; view: PanelView }>({ view: "task" });
	const view = chosen.question === question?.id ? chosen.view : "task";
	const setView = (v: PanelView) => setChosen({ question: question?.id, view: v });

	// The task panel's right border: its share of the desk, in percent
	const task = usePanelSize({
		area: desk,
		saved: taskWidth ?? 33,
		save: task_width => update({ task_width }),
		min: 20,
		max: 70,
		step: 2,
		fromPointer: (x, area) => ((x - area.left) / area.width) * 100,
	});
	// The assistant pane's left border: its width in pixels
	const assistant = usePanelSize({
		area: desk,
		saved: assistantWidth,
		save: assistant_width => update({ assistant_width: Math.round(assistant_width) }),
		min: 300,
		max: 720,
		step: -20,
		fromPointer: (x, area) => area.right - x,
	});

	return (
		<div className="flex h-full flex-col">
			<TopBar
				attempt={attempt}
				startedAt={startedAt}
				endsAt={endsAt}
				view={tab}
				onView={setTab}
				desktop={desktop}
				assistantOpen={assistantOpen}
				assistantAvailable={assistantAvailable}
				onAssistant={setAssistantOpen}
				onFinish={submit}
				onQuit={end}
				onPause={pause}
				pausing={pausing}
			/>
			<div ref={desk} className="flex min-h-0 flex-1">
				{/* Nothing to select: the question's values copy on click, as on the exam */}
				<section
					// Narrow windows shrink the panels first: the desktop keeps a third
					className="@container flex min-w-[300px] max-w-[70%] shrink flex-col"
					style={{ width: `${task.size}%` }}
				>
					{/* Question navigation together at the start, the text size at the end:
					    nothing stretches when the panel is wide */}
					<div className="flex items-center justify-between gap-2 p-3">
						<div className="flex min-w-0 items-center gap-1">
							<IconButton
								variant="plain"
								size="bar"
								disabled={current === 0}
								onClick={() => select(current - 1)}
								aria-label="Previous question"
							>
								<ChevronLeft />
							</IconButton>
							<Select value={String(current)} onValueChange={value => select(Number(value))}>
								<SelectTrigger aria-label="Question" className="min-w-0 tabular-nums">
									{/* Short while the panel is narrow; the list keeps the full names */}
									<SelectValue>
										<span className="@sm:hidden">
											{current + 1} / {count}
										</span>
										<span className="hidden @sm:inline">
											Question {current + 1} of {count}
										</span>
									</SelectValue>
								</SelectTrigger>
								<SelectContent>
									{attempt.questions.map((q, i) => (
										<SelectItem key={q.id} value={String(i)}>
											Question {i + 1} of {count}
											{flagged.includes(q.id) && (
												<Flag className="text-warning" aria-label="flagged" />
											)}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
							<IconButton
								variant="plain"
								size="bar"
								disabled={current === count - 1}
								onClick={() => select(current + 1)}
								aria-label="Next question"
							>
								<ChevronRight />
							</IconButton>
						</div>
						<TextSize />
					</div>
					{attempt.mode === "practice" && (
						<div className="px-3 pb-2">
							<SegmentedControl
								label="Question panel"
								options={PANEL_VIEWS}
								value={view}
								onChange={setView}
								className="w-full [&>button]:flex-1"
							/>
						</div>
					)}
					<div className="min-h-0 flex-1 overflow-auto px-4 pb-4">
						{question && <QuestionPanel attempt={attempt} question={question} view={view} />}
					</div>
					{question && attempt.mode === "practice" && (
						<div className="border-border border-t px-3 pt-3">
							<PracticeActions question={question} />
						</div>
					)}
					{question && (
						<div
							className={cn(
								"flex gap-2 p-3",
								attempt.mode !== "practice" && "border-border border-t"
							)}
						>
							{/* A toggle, not a second main action: flagged, its flag fills;
							    the one accent stays on moving forward */}
							<Button
								variant="push"
								aria-pressed={flagged.includes(question.id)}
								className="flex-1"
								onClick={() => toggleFlag(question.id)}
							>
								<Flag
									className={cn(
										"size-4",
										flagged.includes(question.id) && "fill-current text-warning"
									)}
								/>
								<span className="hidden @sm:inline">
									{flagged.includes(question.id) ? "Flagged for review" : "Flag for review"}
								</span>
								<span className="@sm:hidden">
									{flagged.includes(question.id) ? "Flagged" : "Flag"}
								</span>
							</Button>
							<Button
								className="flex-1"
								disabled={current === count - 1}
								onClick={() => select(current + 1)}
							>
								<span className="hidden @sm:inline">Satisfied with answer</span>
								<span className="@sm:hidden">Next</span>
								<ChevronRight className="size-4" />
							</Button>
						</div>
					)}
				</section>
				<Splitter label="Task panel width" {...task.handle} />
				<section className="relative min-w-[30%] flex-1">
					{/* Stays connected behind the Readme; a new attempt is a new desktop */}
					<div className={cn("absolute inset-0", tab !== "desktop" && "invisible")}>
						<DesktopView key={attempt.id} zoom={desktop.zoom} resolution={desktop.resolution} />
					</div>
					{tab === "readme" && (
						<div className="absolute inset-0 bg-background">
							<ReadMe attempt={attempt} />
						</div>
					)}
				</section>
				{assistantOpen && question && <Splitter label="Assistant width" {...assistant.handle} />}
				{assistantOpen && question && (
					<div className="min-w-[260px] max-w-[40%] shrink" style={{ width: assistant.size }}>
						<AssistantPane
							question={question}
							onClose={() => setAssistantOpen(false)}
							onOpenQuestion={id => {
								const i = attempt.questions.findIndex(q => q.id === id);
								if (i >= 0) select(i);
							}}
						/>
					</div>
				)}
			</div>
		</div>
	);
}

const PANEL_VIEWS: { value: PanelView; label: string }[] = [
	{ value: "task", label: "Task" },
	{ value: "solution", label: "Solution" },
];
