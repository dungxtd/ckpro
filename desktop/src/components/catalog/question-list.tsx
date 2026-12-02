import { Button } from "@ckpro/ui/components/button";
import { Checkbox } from "@ckpro/ui/components/checkbox";
import { SelectionBar } from "@ckpro/ui/components/selection-bar";
import { cn } from "@ckpro/ui/lib/utils";
import { Layers, Play, Server, Timer } from "lucide-react";
import { type ReactNode, useState } from "react";
import type { Retry } from "@/components/study/data";
import { useExam, useExamBusy } from "@/stores/exam";
import type { ExamQuestion } from "@/tauri/api";
import { domainTitle, noun, plural } from "@/words";
import { byDomain, questionStanding, setFigures } from "./figures";
import { StandingIcon } from "./standing";

/**
 * An exam's questions (`examId`) under their curriculum domains, the
 * heaviest first (`weights`), each with where the candidate stands (its
 * latest try, `tries`); `shown` keeps those a search or a filter leaves
 * (what is picked stays picked out of view). It scrolls on its own, under
 * its domains' quiet headings, room kept under the last row for the bar.
 * Rows are picked, never started alone: an exam's questions are written to
 * share its clusters, so those picked (a row, or a domain's Pick all, for
 * the rows shown) are practised together, as one attempt, from the bar
 * that follows the picks; `footer` ends the list
 */
export function QuestionList({
	questions,
	examId,
	weights,
	tries,
	shown = () => true,
	footer,
}: {
	questions: ExamQuestion[];
	shown?: (question: ExamQuestion) => boolean;
	examId: string;
	weights: { domain: string; weight: number }[];
	tries: Map<string, Retry>;
	footer?: ReactNode;
}) {
	const [picked, setPicked] = useState<string[]>([]);
	const startSet = useExam(s => s.startSet);
	const busy = useExamBusy();
	const set = questions.filter(q => picked.includes(q.id));
	const figures = setFigures(set);
	const pick = (ids: string[], on: boolean) =>
		setPicked(was => (on ? [...new Set([...was, ...ids])] : was.filter(id => !ids.includes(id))));

	return (
		<div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pr-1">
			{byDomain(questions, weights).map(({ domain, weight, questions: mine }) => {
				const those = mine.filter(shown);
				if (!those.length) return null;
				const title = domainTitle({ domain, title: mine[0]?.domain_title });
				const all = those.every(q => picked.includes(q.id));
				return (
					<section key={domain} aria-label={title} className="group/domain mb-2">
						{/* A section's heading, not a row: a small grey label, its weight
						    beside it; Pick all (or none) when pointed at or tabbed to */}
						<div className="flex items-baseline gap-2 px-3 pt-4 pb-1.5 font-semibold text-2xs text-muted-foreground">
							<h3 className="min-w-0 truncate">{title}</h3>
							{weight !== null && (
								<span className="shrink-0 font-normal tabular-nums">{weight}%</span>
							)}
							<Button
								variant="quiet"
								size="inline"
								aria-label={all ? `Pick none of ${title}` : `Pick all of ${title}`}
								className="ml-auto text-highlight opacity-0 hover:text-highlight focus-visible:opacity-100 group-hover/domain:opacity-100"
								onClick={() =>
									pick(
										those.map(q => q.id),
										!all
									)
								}
							>
								{all ? "Pick none" : "Pick all"}
							</Button>
						</div>
						{those.map(q => {
							const on = picked.includes(q.id);
							return (
								// A row is its checkbox's label: pressed anywhere, it picks
								<label
									key={q.id}
									className={cn(
										"group/row flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors duration-150 hover:bg-hover",
										on && "bg-highlight/12 hover:bg-highlight/16"
									)}
								>
									{/* Shown under the pointer, once anything is picked, or tabbed to */}
									<Checkbox
										checked={on}
										onChange={e => pick([q.id], e.target.checked)}
										className={cn(
											"transition-opacity duration-150 has-focus-visible:opacity-100 group-hover/row:opacity-100",
											picked.length === 0 && "opacity-0"
										)}
									/>
									<span className="min-w-0 truncate">{q.title}</span>
									<StandingIcon standing={questionStanding(tries.get(q.id))} />
									<span className="ml-auto shrink-0 pl-3 text-caption text-muted-foreground tabular-nums">
										{q.minutes} min
									</span>
								</label>
							);
						})}
					</section>
				);
			})}
			{footer}
			{/* Room under the last row: the bar never covers it */}
			<div aria-hidden className="h-20" />
			<SelectionBar
				open={set.length > 0}
				label="Questions picked"
				title={plural(figures.count, "question")}
				facts={
					<>
						<span className="flex items-center gap-1">
							<Layers /> {plural(figures.domains, "domain")}
						</span>
						<span className="flex items-center gap-1">
							<Timer /> ~{figures.minutes} min
						</span>
						<span className="flex items-center gap-1">
							<Server /> {figures.clusters} {noun(figures.clusters, "cluster")}
						</span>
					</>
				}
			>
				<Button size="push" variant="quiet" onClick={() => setPicked([])}>
					Clear
				</Button>
				<Button
					size="push"
					variant="pushDefault"
					disabled={busy}
					onClick={() => startSet(examId, picked)}
				>
					<Play /> Practise {set.length === 1 ? "it" : "these"}
				</Button>
			</SelectionBar>
		</div>
	);
}
