import { CircleCheck, CircleDot } from "lucide-react";
import type { Standing } from "./figures";

/** Where the candidate stands, as an icon: passed (a tick), below (a dot in
 * a ring), none when never tried; its words for screen readers */
export function StandingIcon({ standing }: { standing: Standing }) {
	if (standing === "new") return <span className="sr-only">Not tried</span>;
	return standing === "passed" ? (
		<CircleCheck aria-label="Passed" className="size-4 shrink-0 text-success" />
	) : (
		<CircleDot aria-label="Below the pass line" className="size-4 shrink-0 text-warning" />
	);
}
