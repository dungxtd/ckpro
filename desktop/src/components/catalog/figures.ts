import type { Retry } from "@/components/study/data";
import { worked } from "@/components/study/data";
import type { ExamQuestion, ExamSummary, HistoryEntry } from "@/tauri/api";

/** Where the candidate stands with an exam or a question: passed (the best
 * score at the pass line, the latest try's checks all passed), below it, or
 * never tried */
export type Standing = "passed" | "below" | "new";

/** An exam's attempts that were worked on: the best score, how many, when
 * the latest started (Unix ms) */
export interface ExamRecord {
	best: number | null;
	tries: number;
	last: number;
}

/** Each exam's worked attempts, in figures */
export function examRecords(history: HistoryEntry[]): Map<string, ExamRecord> {
	const records = new Map<string, ExamRecord>();
	for (const h of history.filter(worked)) {
		const r = records.get(h.exam_id) ?? { best: null, tries: 0, last: 0 };
		const score = h.result.score;
		records.set(h.exam_id, {
			best: score === null ? r.best : Math.max(r.best ?? 0, score),
			tries: r.tries + 1,
			last: Math.max(r.last, h.result.started_at ?? 0),
		});
	}
	return records;
}

export const examStanding = (exam: ExamSummary, record?: ExamRecord): Standing =>
	!record ? "new" : (record.best ?? 0) >= exam.pass_score ? "passed" : "below";

export const questionStanding = (latest?: Retry): Standing =>
	!latest ? "new" : latest.failed > 0 ? "below" : "passed";

/** How many of `items` stand passed, below, and not tried */
export function standings(items: Standing[]) {
	return {
		passed: items.filter(s => s === "passed").length,
		below: items.filter(s => s === "below").length,
		new: items.filter(s => s === "new").length,
		of: items.length,
	};
}

/** Questions under their curriculum domains, the heaviest first as the
 * certification weighs them (`weights`); a domain it does not weigh comes
 * last, by name */
export function byDomain<Q extends { domain: string }>(
	questions: Q[],
	weights: { domain: string; weight: number }[]
) {
	const weight = new Map(weights.map(w => [w.domain, w.weight]));
	const domains = [...new Set(questions.map(q => q.domain))].sort(
		(a, b) => (weight.get(b) ?? -1) - (weight.get(a) ?? -1) || a.localeCompare(b)
	);
	return domains.map(domain => ({
		domain,
		weight: weight.get(domain) ?? null,
		questions: questions.filter(q => q.domain === domain),
	}));
}

/** The library's filters: every exam, those passed, below the pass line,
 * never tried, the candidate's own */
export type ExamFilter = "all" | Standing | "mine";
/** The library's orders */
export type LibrarySort = "last" | "best" | "title";

/** A certification's exams as the library lists them: those the filter and
 * the search (`query`, in the title) keep, in the order picked (never-tried
 * ones last when ordered by attempt or score) */
export function shownExams(
	exams: ExamSummary[],
	records: Map<string, ExamRecord>,
	filter: ExamFilter,
	query: string,
	sort: LibrarySort
): ExamSummary[] {
	const q = query.trim().toLowerCase();
	const kept = exams.filter(e => {
		const standing = examStanding(e, records.get(e.id));
		return (
			(!q || e.title.toLowerCase().includes(q)) &&
			(filter === "all" || (filter === "mine" ? e.custom : standing === filter))
		);
	});
	const by = {
		title: (a: ExamSummary, b: ExamSummary) => a.title.localeCompare(b.title),
		last: (a: ExamSummary, b: ExamSummary) =>
			(records.get(b.id)?.last ?? -1) - (records.get(a.id)?.last ?? -1),
		best: (a: ExamSummary, b: ExamSummary) =>
			(records.get(b.id)?.best ?? -1) - (records.get(a.id)?.best ?? -1),
	}[sort];
	return [...kept].sort((a, b) => by(a, b) || a.title.localeCompare(b.title));
}

/** How many of a certification's exams each library filter keeps */
export function examCounts(exams: ExamSummary[], records: Map<string, ExamRecord>) {
	const of = standings(exams.map(e => examStanding(e, records.get(e.id))));
	return {
		all: of.of,
		passed: of.passed,
		below: of.below,
		new: of.new,
		mine: exams.filter(e => e.custom).length,
	} satisfies Record<ExamFilter, number>;
}

/** The certifications that have exams, CKA, CKAD and CKS first */
export function certifications(catalog: ExamSummary[]): string[] {
	const order = ["cka", "ckad", "cks"];
	const rank = (c: string) => (order.includes(c) ? order.indexOf(c) : order.length);
	return [...new Set(catalog.map(e => e.certification))].sort(
		(a, b) => rank(a) - rank(b) || a.localeCompare(b)
	);
}

/** A set's questions in figures: how many, of how many domains, their time
 * (minutes) and the clusters they need */
export function setFigures(questions: ExamQuestion[]) {
	return {
		count: questions.length,
		domains: new Set(questions.map(q => q.domain)).size,
		minutes: questions.reduce((n, q) => n + q.minutes, 0),
		clusters: new Set(questions.map(q => q.cluster)).size,
	};
}
