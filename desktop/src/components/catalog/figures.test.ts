import { describe, expect, it } from "vitest";
import type { ExamQuestion, ExamSummary, HistoryEntry } from "@/tauri/api";
import {
	byDomain,
	certifications,
	examCounts,
	examRecords,
	examStanding,
	questionStanding,
	setFigures,
	shownExams,
	standings,
} from "./figures";

const exam = (id: string, certification = "cka", custom = false): ExamSummary => ({
	id,
	title: id,
	description: "",
	certification,
	questions: 10,
	duration_minutes: 60,
	pass_score: 66,
	memory_mb: 4096,
	minimum_mb: 3072,
	nodes: 2,
	clusters: ["k8s"],
	custom,
	question_list: [],
	drawn: 0,
});
const tried = (exam: string, score: number | null, at: number) =>
	({
		attempt_id: `${exam}${at}`,
		exam_id: exam,
		title: exam,
		certification: "cka",
		mode: "practice",
		pass_score: 66,
		result: {
			score,
			passed: (score ?? 0) >= 66,
			started_at: at,
			finished_at: at + 1,
			questions: [],
			outside: [],
			assisted: [],
		},
	}) as unknown as HistoryEntry;
const question = (id: string, domain: string, minutes = 5, cluster = "k8s"): ExamQuestion => ({
	id,
	title: id,
	domain,
	domain_title: domain,
	minutes,
	cluster,
});

describe("the exams library", () => {
	const history = [tried("a", 40, 1), tried("a", 80, 3), tried("b", 50, 2), tried("c", 0, 4)];
	const records = examRecords(history);

	it("keeps each exam's best worked score, its tries and its latest", () => {
		expect(records.get("a")).toEqual({ best: 80, tries: 2, last: 3 });
		// An attempt not worked on does not count
		expect(records.has("c")).toBe(false);
	});

	it("says where the candidate stands with an exam", () => {
		expect(examStanding(exam("a"), records.get("a"))).toBe("passed");
		expect(examStanding(exam("b"), records.get("b"))).toBe("below");
		expect(examStanding(exam("d"))).toBe("new");
		expect(standings(["passed", "below", "new", "new"])).toEqual({
			passed: 1,
			below: 1,
			new: 2,
			of: 4,
		});
	});

	it("filters, searches and orders a certification's exams", () => {
		const exams = [exam("a"), exam("b"), exam("d", "cka", true)];
		const ids = (list: ExamSummary[]) => list.map(e => e.id);
		expect(ids(shownExams(exams, records, "all", "", "last"))).toEqual(["a", "b", "d"]);
		expect(ids(shownExams(exams, records, "all", "", "best"))).toEqual(["a", "b", "d"]);
		expect(ids(shownExams(exams, records, "new", "", "title"))).toEqual(["d"]);
		expect(ids(shownExams(exams, records, "below", "", "title"))).toEqual(["b"]);
		expect(ids(shownExams(exams, records, "mine", "", "title"))).toEqual(["d"]);
		expect(ids(shownExams(exams, records, "all", "B", "title"))).toEqual(["b"]);
	});

	it("lists the certifications CKA, CKAD and CKS first", () => {
		expect(certifications([exam("x", "kcna"), exam("y", "cks"), exam("z", "cka")])).toEqual([
			"cka",
			"cks",
			"kcna",
		]);
	});
});

describe("questions by domain", () => {
	it("groups them under their domains, the heaviest first, unweighed ones last", () => {
		const groups = byDomain(
			[
				question("1", "storage"),
				question("2", "troubleshooting"),
				question("3", "helm"),
				question("4", "storage"),
			],
			[
				{ domain: "storage", weight: 10 },
				{ domain: "troubleshooting", weight: 30 },
			]
		);
		expect(groups.map(g => [g.domain, g.weight, g.questions.map(q => q.id)])).toEqual([
			["troubleshooting", 30, ["2"]],
			["storage", 10, ["1", "4"]],
			["helm", null, ["3"]],
		]);
	});

	it("says where a question stands from its latest try", () => {
		const latest = { id: "q", title: "q", certification: "cka", examId: "a", checks: 3, at: 1 };
		expect(questionStanding()).toBe("new");
		expect(questionStanding({ ...latest, failed: 1 })).toBe("below");
		expect(questionStanding({ ...latest, failed: 0 })).toBe("passed");
	});

	it("sums up a set: its domains, its time and its clusters", () => {
		expect(
			setFigures([question("1", "a", 5), question("2", "b", 8, "k8s-2"), question("3", "a", 6)])
		).toEqual({ count: 3, domains: 2, minutes: 19, clusters: 2 });
	});
});

describe("the library's filter counts", () => {
	it("count each filter's exams: passed, below, not tried, the candidate's own", () => {
		const exams = [exam("a"), exam("b"), exam("c", "cka", true)];
		const records = examRecords([tried("a", 80, 1), tried("b", 40, 2)]);
		expect(examCounts(exams, records)).toEqual({ all: 3, passed: 1, below: 1, new: 1, mine: 1 });
	});
});
