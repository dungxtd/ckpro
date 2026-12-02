import type { ExamSummary, SidebarLayout } from "@/tauri/api";

/** The pinned exams, in the order pinned or dragged (gone ones left out) */
export const pinned = (catalog: ExamSummary[], layout: SidebarLayout) =>
	layout.pinned.flatMap(id => catalog.find(e => e.id === id) ?? []);

/** `list` with `item` moved to just before or after `target` */
export function moved(list: string[], item: string, target: string, after: boolean): string[] {
	if (item === target) return list;
	const rest = list.filter(x => x !== item);
	const at = rest.indexOf(target);
	if (at < 0) return list;
	rest.splice(after ? at + 1 : at, 0, item);
	return rest;
}

/** `list` with `item` one place earlier (-1) or later (1) */
export function stepped(list: string[], item: string, by: -1 | 1): string[] {
	const i = list.indexOf(item);
	const j = i + by;
	if (i < 0 || j < 0 || j >= list.length) return list;
	const next = [...list];
	[next[i], next[j]] = [next[j], next[i]];
	return next;
}

/** `list` with `item` in it, or out of it */
export const toggled = (list: string[], item: string, on: boolean) =>
	on ? [...new Set([...list, item])] : list.filter(x => x !== item);
