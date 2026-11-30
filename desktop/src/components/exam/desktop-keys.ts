/** Which modifier state of an event says whether each modifier key is down */
const MODIFIERS: Record<string, "metaKey" | "altKey" | "ctrlKey" | "shiftKey"> = {
	MetaLeft: "metaKey",
	MetaRight: "metaKey",
	AltLeft: "altKey",
	AltRight: "altKey",
	ControlLeft: "ctrlKey",
	ControlRight: "ctrlKey",
	ShiftLeft: "shiftKey",
	ShiftRight: "shiftKey",
};

/**
 * The modifier keys the desktop was told are down (by their `code`) that the
 * event says are up: their release never reached the desktop's keyboard
 * (macOS's ⌘, sent as Alt, released after the focus left the desktop, or
 * eaten by a system shortcut), so they would stay held there, every key
 * pressed after turning into a shortcut
 */
export const stuckModifiers = (
	down: Iterable<string>,
	event: Pick<KeyboardEvent, "metaKey" | "altKey" | "ctrlKey" | "shiftKey">
) =>
	[...down].filter(code => {
		const state = MODIFIERS[code];
		return state !== undefined && !event[state];
	});
