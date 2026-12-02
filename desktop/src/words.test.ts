import { describe, expect, it } from "vitest";
import {
	certName,
	dateTime,
	domainTitle,
	NONE,
	pausedTime,
	shortDay,
	startLabel,
	timeSpent,
} from "@/words";

describe("words", () => {
	it("writes a certification in capitals", () => {
		expect(certName("cka")).toBe("CKA");
	});

	it("says what starts an exam in a mode", () => {
		expect(startLabel("exam")).toBe("Start exam");
		expect(startLabel("practice")).toBe("Start practice");
	});

	it("writes a day short, with its weekday and month", () => {
		const day = shortDay(new Date(2026, 10, 14));
		expect(day).toMatch(/14/);
		expect(day).not.toMatch(/2026/);
	});
});

describe("dateTime", () => {
	it("always says the day: today by name, another with its date", () => {
		const now = new Date(2026, 10, 14, 18, 0);
		expect(dateTime(new Date(2026, 10, 14, 9, 5).getTime(), now)).toMatch(/^Today, /);
		expect(dateTime(new Date(2026, 10, 12, 9, 5).getTime(), now)).toMatch(/2026/);
		expect(dateTime(null, now)).toBe(NONE);
	});

	it("words a paused attempt's time as its timer stood", () => {
		expect(pausedTime({ worked: 600_000, left: 6_600_000 })).toBe("01:50:00 left");
		expect(pausedTime({ worked: 1_513_000, left: null })).toBe("00:25:13 spent");
	});
});

describe("timeSpent", () => {
	it("says none as hours, a short time in minutes, hours with one decimal under ten", () => {
		expect(timeSpent(0)).toBe("0 h");
		expect(timeSpent(45)).toBe("45 min");
		expect(timeSpent(60)).toBe("1 h");
		expect(timeSpent(90)).toBe("1.5 h");
		expect(timeSpent(12 * 60 + 20)).toBe("12 h");
	});
});

describe("domainTitle", () => {
	it("is the pack's name, else the id in words", () => {
		expect(domainTitle({ domain: "services-networking", title: "Services & Networking" })).toBe(
			"Services & Networking"
		);
		expect(domainTitle({ domain: "services-networking" })).toBe("Services networking");
	});
});
