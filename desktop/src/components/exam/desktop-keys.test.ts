import { describe, expect, it } from "vitest";
import { stuckModifiers } from "./desktop-keys";

const up = { metaKey: false, altKey: false, ctrlKey: false, shiftKey: false };

describe("stuck modifiers", () => {
	it("a modifier held on the desktop but up in the event is stuck", () => {
		expect(stuckModifiers(["MetaLeft", "KeyA"], up)).toEqual(["MetaLeft"]);
	});

	it("a modifier still held is not", () => {
		expect(stuckModifiers(["MetaLeft", "ShiftRight"], { ...up, metaKey: true })).toEqual([
			"ShiftRight",
		]);
	});

	it("other keys are left alone", () => {
		expect(stuckModifiers(["KeyA", "Space"], up)).toEqual([]);
	});
});
