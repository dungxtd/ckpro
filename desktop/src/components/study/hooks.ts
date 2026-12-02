import { useEffect, useMemo, useState } from "react";
import { lastTries, type Retry } from "@/components/study/data";
import { useStudy } from "@/stores/study";
import { type ExamReadiness, examApi } from "@/tauri/api";
import { domainTitle } from "@/words";

/** A certification's readiness (its domains and their weights among it),
 * read again whenever Rust says the study changed; null while read, or when
 * it could not be */
export function useReadiness(certification: string | null): ExamReadiness | null {
	const version = useStudy(s => s.version);
	const [read, setRead] = useState<{ cert: string; readiness: ExamReadiness | null } | null>(null);
	// biome-ignore lint/correctness/useExhaustiveDependencies: read again whenever the study changes
	useEffect(() => {
		if (!certification) return;
		let current = true;
		examApi.readiness(certification).then(
			readiness => current && setRead({ cert: certification, readiness }),
			() => current && setRead({ cert: certification, readiness: null })
		);
		return () => {
			current = false;
		};
	}, [certification, version]);
	return read?.cert === certification ? read.readiness : null;
}

/** Each question's latest try, by its id, from the history */
export function useLastTries(): Map<string, Retry> {
	const history = useStudy(s => s.history);
	return useMemo(() => new Map(lastTries(history ?? []).map(t => [t.id, t])), [history]);
}

/** A certification's domains by the names its pack gives them ("Services &
 * Networking"), from its readiness; its ids in words until that is read */
export function useDomainTitles(certification: string | null): (domain: string) => string {
	const readiness = useReadiness(certification);
	return useMemo(() => {
		const titles = new Map(readiness?.domains.map(d => [d.domain, d.title]) ?? []);
		return (domain: string) => domainTitle({ domain, title: titles.get(domain) });
	}, [readiness]);
}
