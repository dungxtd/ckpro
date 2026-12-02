import { describe, expect, it } from "vitest";
import type { ExamSummary, SidebarLayout } from "@/tauri/api";
import { moved, pinned, stepped, toggled } from "./layout";

const exam = (id: string) => ({ id }) as ExamSummary;
const none: SidebarLayout = { screens: [], hidden_screens: [], pinned: [] };

describe("sidebar layout", () => {
	it("lists the pinned exams in their order, gone ones left out", () => {
		const layout = { ...none, pinned: ["a3", "gone", "s1"] };
		expect(pinned([exam("s1"), exam("a1"), exam("a3")], layout).map(e => e.id)).toEqual([
			"a3",
			"s1",
		]);
	});

	it("moves, steps and toggles items in a list", () => {
		expect(moved(["a", "b", "c"], "c", "a", false)).toEqual(["c", "a", "b"]);
		expect(moved(["a", "b", "c"], "a", "c", true)).toEqual(["b", "c", "a"]);
		expect(moved(["a", "b"], "a", "a", true)).toEqual(["a", "b"]);
		expect(stepped(["a", "b", "c"], "b", -1)).toEqual(["b", "a", "c"]);
		expect(stepped(["a", "b"], "a", -1)).toEqual(["a", "b"]);
		expect(toggled(["a"], "b", true)).toEqual(["a", "b"]);
		expect(toggled(["a", "b"], "a", false)).toEqual(["b"]);
	});
});
