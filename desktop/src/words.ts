import { hoursClock } from "@ckpro/ui/lib/time";
import { daysUntil, parseDay } from "@/days";

/** How the app words things it counts and names, the same everywhere */

/** A curriculum domain's id as words (`services-networking` → `services networking`) */
export const domainName = (domain: string) => domain.replaceAll("-", " ");

/** A curriculum domain as the pack names it ("Services & Networking"),
 * else its id in words, capitalised */
export const domainTitle = (d: { domain: string; title?: string }) =>
	d.title || domainName(d.domain).replace(/^./, c => c.toUpperCase());

/** A count with its noun: `1 worker`, `2 workers` (`many` when it is not
 * the word and an s: `tries`) */
export const plural = (n: number, word: string, many?: string) => `${n} ${noun(n, word, many)}`;

/** The noun alone, for a count shown apart (a figure above its label) */
export const noun = (n: number, word: string, many = `${word}s`) => (n === 1 ? word : many);

/** A certification as it is written, in capitals: `cka` → `CKA` */
export const certName = (certification: string) => certification.toUpperCase();

/** The role a certification proves, as its certificate and its exam-day
 * ticket name it: `Kubernetes Administrator` */
export const certRole = (certification: string) =>
	({
		cka: "Kubernetes Administrator",
		ckad: "Kubernetes Application Developer",
		cks: "Kubernetes Security Specialist",
	})[certification] ?? certName(certification);

/** What starts an exam in a mode: `Start exam`, `Start practice` */
export const startLabel = (mode: "exam" | "practice") =>
	mode === "exam" ? "Start exam" : "Start practice";

/** A day short, with its weekday: `Sat 14 Nov` (in the candidate's locale) */
export const shortDay = (d: Date) =>
	d.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });

/** Megabytes as gigabytes, one decimal: `2.1 GB` */
export const gb = (mb: number) => `${(mb / 1024).toFixed(1)} GB`;

/** Memory a container takes: megabytes under 1 GB (`48 MB`), else `gb` */
export const memory = (mb: number) => (mb < 1024 ? `${Math.round(mb)} MB` : gb(mb));

/** What stands for a value the app does not have (a score not graded, a
 * start not recorded), the same dash everywhere */
export const NONE = "–";

const sameDay = (a: Date, b: Date) =>
	a.getFullYear() === b.getFullYear() &&
	a.getMonth() === b.getMonth() &&
	a.getDate() === b.getDate();

/**
 * A moment the app shows (an attempt's start, a step's time), in the
 * candidate's locale, always with its day: "Today, 14:32" or the date and
 * the time (a list mixes days; a time alone reads as any day); `NONE` when
 * there is none
 */
export function dateTime(ms: number | null | undefined, now = new Date()): string {
	if (ms === null || ms === undefined) return NONE;
	const d = new Date(ms);
	return sameDay(d, now)
		? `Today, ${d.toLocaleTimeString(undefined, { timeStyle: "short" })}`
		: d.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

/**
 * An exam day typed, said under its field: how to type one while it is
 * not a whole day, that it has passed, or the day and how far it is
 */
/** What an exam aimed at counts down to: its exam (booked) or its goal (the
 * day to be ready by, not booked yet), as in "CKA exam", "CKA goal" */
export const aimWord = (t: { goal?: boolean }) => (t.goal ? "goal" : "exam");

/** Before a day aimed at: a goal's is the day to be ready by */
export const readyBy = (t: { goal?: boolean }) => (t.goal ? "ready by " : "");

/** An exam aimed at, its day as the candidate reads it: a goal says so */
export const aimDayText = (t: { date: string; goal?: boolean }, now = new Date()) =>
	`${t.goal ? "Goal, ready by " : ""}${examDayText(t.date, now)}`;

export function examDayText(day: string | null, now = new Date()): string {
	if (day === null) return "Type the day: dd/mm/yyyy";
	const days = daysUntil(day, now);
	if (days < 0) return "That day has passed";
	const date = parseDay(day).toLocaleDateString(undefined, {
		weekday: "short",
		day: "numeric",
		month: "short",
		year: "numeric",
	});
	return `${date} · ${plural(days, "day")} from now`;
}

/** A paused attempt's time, as its timer stood: what was left of an exam,
 * what was spent on a practice (`01:50:00 left`, `00:25:13 spent`) */
export const pausedTime = ({ worked, left }: { worked: number | null; left?: number | null }) =>
	left != null ? `${hoursClock(left)} left` : `${hoursClock(worked ?? 0)} spent`;

/** Minutes as a short time: `0 h`, `45 min`, `1.5 h` (one decimal under
 * ten hours), `12 h` */
export function timeSpent(minutes: number) {
	if (!minutes) return "0 h";
	if (minutes < 60) return `${Math.round(minutes)} min`;
	const h = minutes / 60;
	return h < 10 ? `${Number(h.toFixed(1))} h` : `${Math.round(h)} h`;
}
