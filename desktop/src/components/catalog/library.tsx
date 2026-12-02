import { Badge } from "@ckpro/ui/components/badge";
import { Button } from "@ckpro/ui/components/button";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@ckpro/ui/components/table";
import { cn, focusRing } from "@ckpro/ui/lib/utils";
import { ArrowDown } from "lucide-react";
import { useMemo, useState } from "react";
import { examFigures } from "@/components/study/data";
import { useReadiness } from "@/components/study/hooks";
import { dayKey } from "@/days";
import { useTargets } from "@/stores/settings";
import { useStudy } from "@/stores/study";
import type { ExamSummary } from "@/tauri/api";
import { shortTitle } from "@/titles";
import { aimWord, certName, NONE, plural, shortDay } from "@/words";
import { useSelection } from "./exams";
import {
	type ExamFilter,
	examCounts,
	examRecords,
	examStanding,
	type LibrarySort,
	shownExams,
} from "./figures";
import { Filters } from "./filters";
import { StandingIcon } from "./standing";

const FILTERS: { value: ExamFilter; label: string }[] = [
	{ value: "all", label: "All" },
	{ value: "passed", label: "Passed" },
	{ value: "below", label: "Below pass" },
	{ value: "new", label: "Not tried" },
	{ value: "mine", label: "Made by you" },
];

/**
 * A certification's exams (`cert`), as a library (LeetCode's problem list):
 * each with where the candidate stands, its size, the best score, how many
 * tries and the latest; searched by title, filtered (each filter saying how
 * many it keeps), ordered by a column. Over them, the certification's day
 * and readiness in a line. An exam opens its page
 */
export function Library({ cert, exams }: { cert: string; exams: ExamSummary[] }) {
	const history = useStudy(s => s.history);
	const records = useMemo(() => examRecords(history ?? []), [history]);
	const { select } = useSelection();
	const [query, setQuery] = useState("");
	const [filter, setFilter] = useState<ExamFilter>("all");
	const [sort, setSort] = useState<LibrarySort>("last");
	const shown = shownExams(exams, records, filter, query, sort);
	const counts = examCounts(exams, records);

	/** A column heading that orders the list by it */
	const sortable = (by: LibrarySort, label: string, className?: string) => (
		<TableHead className={className} aria-sort={sort === by ? "descending" : "none"}>
			<Button
				variant="quiet"
				size="inline"
				className={cn("text-caption", sort === by && "text-foreground")}
				onClick={() => setSort(by)}
			>
				{label}
				{sort === by && <ArrowDown />}
			</Button>
		</TableHead>
	);

	return (
		<div className="flex flex-col gap-3">
			<CertLine cert={cert} />
			<Filters
				search="Search exams"
				query={query}
				onQuery={setQuery}
				options={FILTERS.filter(f => f.value !== "mine" || counts.mine > 0).map(f => ({
					...f,
					count: counts[f.value],
				}))}
				value={filter}
				onChange={setFilter}
			/>
			<Table>
				<TableHeader>
					<TableRow>
						<TableHead className="w-8">
							<span className="sr-only">Status</span>
						</TableHead>
						{sortable("title", "Exam")}
						<TableHead className="text-right">Questions</TableHead>
						<TableHead className="text-right">Time</TableHead>
						{sortable("best", "Best", "text-right")}
						<TableHead className="text-right">Tries</TableHead>
						{sortable("last", "Last tried", "text-right")}
					</TableRow>
				</TableHeader>
				<TableBody>
					{shown.map(exam => {
						const record = records.get(exam.id);
						return (
							// The row opens it on a click (WebKit lays no button over a
							// table row); its title is a button, for the keyboard, whose
							// press reaches the row
							<TableRow
								key={exam.id}
								className="cursor-pointer hover:bg-hover"
								onClick={() => select(exam.id)}
							>
								<TableCell>
									<StandingIcon standing={examStanding(exam, record)} />
								</TableCell>
								<TableCell className="w-full max-w-0">
									<span className="flex items-center gap-2 font-medium">
										<button
											type="button"
											aria-label={`Open ${exam.title}`}
											className={cn("truncate rounded-sm text-left", focusRing)}
										>
											{shortTitle(exam.title)}
										</button>
										{exam.custom && <Badge variant="assistant">Yours</Badge>}
									</span>
								</TableCell>
								<TableCell className="text-right tabular-nums">{exam.questions}</TableCell>
								<TableCell className="whitespace-nowrap text-right tabular-nums">
									{exam.duration_minutes} min
								</TableCell>
								<TableCell
									className={cn(
										"text-right font-semibold tabular-nums",
										record?.best === null || !record
											? "text-muted-foreground"
											: record.best >= exam.pass_score
												? "text-success"
												: "text-warning"
									)}
								>
									{record?.best != null ? `${record.best}%` : NONE}
								</TableCell>
								<TableCell className="text-right tabular-nums">{record?.tries ?? NONE}</TableCell>
								<TableCell className="whitespace-nowrap text-right text-muted-foreground tabular-nums">
									{record ? shortDay(new Date(record.last)) : NONE}
								</TableCell>
							</TableRow>
						);
					})}
				</TableBody>
			</Table>
			{shown.length === 0 && (
				<p className="px-1 text-caption text-muted-foreground">No exam here matches.</p>
			)}
		</div>
	);
}

/** The certification's day and readiness, one quiet line under its tabs:
 * "CKA exam in 43 days · readiness 71%, pass 66%"; nothing when neither is
 * known */
function CertLine({ cert }: { cert: string }) {
	const target = useTargets().find(t => t.certification === cert && t.date >= dayKey(new Date()));
	const readiness = useReadiness(cert);
	const predicted = readiness?.predicted;
	if (!target && predicted == null) return null;
	return (
		<p className="text-caption text-muted-foreground tabular-nums">
			{target && (
				<b className="font-semibold text-foreground">
					{certName(cert)} {aimWord(target)} in{" "}
					{plural(examFigures(target, dayKey(new Date())).left, "day")}
				</b>
			)}
			{target && predicted != null && " · "}
			{predicted != null && readiness && (
				<>
					readiness <b className="font-semibold text-foreground">{Math.round(predicted)}%</b>, pass{" "}
					{readiness.pass_score}%
				</>
			)}
		</p>
	);
}
