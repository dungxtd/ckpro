/** One of Settings' parts, at /settings/<part>: a short list, read as
 * words alone */
interface Part {
	part: string;
	label: string;
}

/** Settings' parts with a page of their own (the rest is on Settings'
 * page itself) */
export const SETTINGS_GROUPS = [
	[{ part: "assistant", label: "Assistant" }],
] as const satisfies readonly (readonly Part[])[];

/** Every part, in the list's order */
export const SETTINGS_PARTS = SETTINGS_GROUPS.flat();

export type SettingsPart = (typeof SETTINGS_PARTS)[number]["part"];
