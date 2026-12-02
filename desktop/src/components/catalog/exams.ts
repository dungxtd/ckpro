import { useLocation, useNavigate, useSearchParams } from "react-router";
import { toast } from "sonner";
import { useExam } from "@/stores/exam";
import { useSettings } from "@/stores/settings";
import { type ExamSummary, errorText, examApi } from "@/tauri/api";
import { shortTitle } from "@/titles";
import { plural } from "@/words";

/**
 * How an exam fits Docker's memory (`dockerMb`, when Docker is up). Clearly
 * too small whatever runs; the exact check (running clusters counted)
 * happens on start. Between the minimum and the comfortable size it runs,
 * slower
 */
export type Fit = "unknown" | "fits" | "slower" | "too-small";
export function memoryFit(exam: ExamSummary, dockerMb: number | null): Fit {
	if (dockerMb === null) return "unknown";
	if (dockerMb < exam.minimum_mb) return "too-small";
	return dockerMb < exam.memory_mb ? "slower" : "fits";
}

/**
 * What the Exams screen shows, kept in the URL: the library of a
 * certification (`?cert=`) or one exam (`?exam=<id>`). One picked that is not there (deleted) is
 * `missing`, never another in its place
 */
export function useSelection() {
	const [params] = useSearchParams();
	const navigate = useNavigate();
	const catalog = useExam(s => s.catalog);
	const picked = params.get("exam");
	const exam = picked ? (catalog.find(e => e.id === picked) ?? null) : null;
	return {
		exam,
		cert: params.get("cert"),
		/** The exam picked is gone (the list is read, and has it not) */
		missing: !!picked && !exam && catalog.length > 0,
		select: (id: string) => navigate(`/exams?exam=${encodeURIComponent(id)}`),
		library: (cert: string) => navigate(`/exams?cert=${encodeURIComponent(cert)}`),
	};
}

/** Delete one of the candidate's own exams (and those using its
 * questions), saying what went; one shown that went leaves for the library */
export function useDeleteExam() {
	const loadCatalog = useExam(s => s.loadCatalog);
	const navigate = useNavigate();
	const here = useLocation();
	return async (exam: ExamSummary) => {
		try {
			// Rust takes them out of the sidebar's layout too: read it again
			const gone = await examApi.delete(exam.id);
			await useSettings.getState().load();
			const picked = new URLSearchParams(here.search).get("exam");
			if (here.pathname === "/exams" && picked && gone.includes(picked))
				navigate(`/exams?cert=${exam.certification}`);
			await loadCatalog();
			toast.success(`Deleted ${shortTitle(exam.title)}`, {
				description:
					gone.length > 1
						? `and ${plural(gone.length - 1, "exam")} using its questions`
						: undefined,
			});
		} catch (e) {
			toast.error(errorText(e));
		}
	};
}
