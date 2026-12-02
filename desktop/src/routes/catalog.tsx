import { Alert } from "@ckpro/ui/components/alert";
import { Button } from "@ckpro/ui/components/button";
import { Card } from "@ckpro/ui/components/card";
import { Loading } from "@ckpro/ui/components/loading";
import { Placeholder, SampleRows } from "@ckpro/ui/components/placeholder";
import { SegmentedControl } from "@ckpro/ui/components/segmented-control";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { AssistantIcon } from "@/components/assistant/assistant-icon";
import { ExamPage } from "@/components/catalog/exam-page";
import { useSelection } from "@/components/catalog/exams";
import { certifications, examRecords, examStanding, standings } from "@/components/catalog/figures";
import { Library } from "@/components/catalog/library";
import { DockerBanner } from "@/components/environment/docker-banner";
import { Screen } from "@/components/shell/screen";
import { UpdateBanner } from "@/components/shell/update";
import { useEnvironment } from "@/stores/environment";
import { useExam } from "@/stores/exam";
import { useAssistantEnabled, useTargets } from "@/stores/settings";
import { useStudy } from "@/stores/study";
import { certName } from "@/words";

/**
 * Exams: the library of a certification (a tab each), or one exam's page,
 * as the URL says (`useSelection`). The library opens on
 * the certification of the exam aimed at next
 */
export function CatalogRoute() {
	const catalog = useExam(s => s.catalog);
	const loadCatalog = useExam(s => s.loadCatalog);
	const error = useExam(s => s.error);
	const docker = useEnvironment(s => s.env?.docker);
	const assistant = useAssistantEnabled();
	const targets = useTargets();
	// The exams once read (the list is kept between visits)
	const [loaded, setLoaded] = useState(catalog.length > 0);
	const read = useCallback(() => loadCatalog().finally(() => setLoaded(true)), [loadCatalog]);
	useEffect(() => {
		read();
	}, [read]);
	const { exam, cert: picked, missing, library } = useSelection();
	const navigate = useNavigate();
	// Read, and none came: either the reading failed (say so, and offer it
	// again) or there are none (say how to make one)
	const empty = loaded && catalog.length === 0;
	const certs = certifications(catalog);
	const cert =
		(picked && certs.includes(picked) ? picked : null) ??
		targets.find(t => certs.includes(t.certification))?.certification ??
		certs[0] ??
		null;
	const history = useStudy(s => s.history);
	const records = useMemo(() => examRecords(history ?? []), [history]);
	/** A certification's exams passed, of all */
	const counts = (c: string) => {
		const exams = catalog.filter(e => e.certification === c);
		const { passed, of } = standings(exams.map(e => examStanding(e, records.get(e.id))));
		return `${passed}/${of}`;
	};
	const dockerMb = docker?.state === "up" ? docker.memory_mb : null;

	return (
		<Screen
			width="wide"
			title="Exams"
			// An exam's page keeps to the window: its questions scroll, not the page
			className={exam ? "h-full min-h-0 pb-6" : undefined}
			onBack={exam ? () => library(exam.certification) : undefined}
			accessory={
				!exam &&
				cert && (
					<SegmentedControl
						label="Certification"
						value={cert}
						onChange={library}
						options={certs.map(c => ({
							value: c,
							label: (
								<span className="flex items-baseline gap-1.5">
									{certName(c)}
									<span className="text-2xs text-muted-foreground tabular-nums">{counts(c)}</span>
								</span>
							),
						}))}
					/>
				)
			}
			actions={
				!exam &&
				cert &&
				assistant && (
					<Button size="push" variant="assistant" onClick={() => navigate("/create")}>
						<AssistantIcon /> Make one with Claude
					</Button>
				)
			}
		>
			<DockerBanner />
			<UpdateBanner />
			{error && empty ? (
				<Alert variant="destructive" className="flex-col items-start">
					<span className="font-medium">The exams could not be read.</span>
					<span className="text-caption text-muted-foreground">{error}</span>
					<Button size="push" variant="push" className="mt-1" onClick={read}>
						Try again
					</Button>
				</Alert>
			) : (
				error && <Alert variant="destructive">{error}</Alert>
			)}
			{exam ? (
				// Keyed: a new exam starts with its description folded again
				<ExamPage key={exam.id} exam={exam} dockerMb={dockerMb} />
			) : missing ? (
				<Placeholder
					className="mt-16"
					sample={<Card className="h-24 w-72" />}
					title="This exam is not here any more"
					description="It was deleted, or the questions it used were."
					action={
						<Button size="push" variant="push" onClick={() => navigate("/exams")}>
							Show the exams
						</Button>
					}
				/>
			) : cert ? (
				<Library key={cert} cert={cert} exams={catalog.filter(e => e.certification === cert)} />
			) : empty && !error ? (
				<Placeholder
					className="mt-16"
					sample={<SampleRows rows={3} />}
					title="No exams yet"
					description="Create builds one from the question bank, with the assistant."
					action={
						<Button size="push" variant="pushDefault" onClick={() => navigate("/create")}>
							Create an exam
						</Button>
					}
				/>
			) : (
				!loaded && <Loading fill label="Loading exams…" />
			)}
		</Screen>
	);
}
