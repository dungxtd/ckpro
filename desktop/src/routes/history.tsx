import { Badge } from "@ckpro/ui/components/badge";
import { ConfirmDialog } from "@ckpro/ui/components/confirm-dialog";
import { IconButton } from "@ckpro/ui/components/icon-button";
import { Loading } from "@ckpro/ui/components/loading";
import { Placeholder, SampleRows } from "@ckpro/ui/components/placeholder";
import { SectionTitle } from "@ckpro/ui/components/section-title";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@ckpro/ui/components/table";
import { History, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AttemptChats } from "@/components/history/attempt-chats";
import { DomainScores } from "@/components/history/domain-scores";
import { Screen } from "@/components/shell/screen";
import { useStudy } from "@/stores/study";
import { coachApi, errorText, examApi, type HistoryEntry } from "@/tauri/api";
import { dateTime, NONE } from "@/words";

/** Past attempts, newest first; each can be deleted, with its assistant
 * conversations (the figures go on without it) */
export function HistoryRoute() {
	const history = useStudy(s => s.history);
	// Attempts with assistant conversations, and the one being read back
	const [chatted, setChatted] = useState<Set<string>>(new Set());
	const [reading, setReading] = useState<HistoryEntry | null>(null);
	const [deleting, setDeleting] = useState<HistoryEntry | null>(null);
	const remove = (h: HistoryEntry) =>
		examApi
			.deleteAttempt(h.attempt_id)
			.catch(e => toast.error(`Could not delete the attempt: ${errorText(e)}`));
	useEffect(() => {
		coachApi.coachedAttempts().then(
			ids => setChatted(new Set(ids)),
			() => {}
		);
	}, []);

	if (history === null) return <Loading fill label="Loading your attempts…" />;
	if (history.length === 0)
		return (
			<Screen title="History" width="wide">
				<Placeholder
					sample={<SampleRows rows={6} />}
					title="No attempts yet"
					description="Your exams and practice show here, with what to work on."
				/>
			</Screen>
		);
	return (
		<Screen title="History" width="wide">
			<DomainScores />
			<SectionTitle className="-mb-3">Attempts</SectionTitle>
			<Table>
				<TableHeader>
					<TableRow>
						<TableHead>Date</TableHead>
						<TableHead>Exam</TableHead>
						<TableHead>Mode</TableHead>
						<TableHead className="text-right">Score</TableHead>
						<TableHead>Result</TableHead>
						<TableHead>
							<span className="sr-only">Actions</span>
						</TableHead>
					</TableRow>
				</TableHeader>
				<TableBody>
					{history.map(h => (
						<TableRow key={h.attempt_id}>
							<TableCell className="whitespace-nowrap tabular-nums">
								{dateTime(h.result.started_at)}
							</TableCell>
							{/* Takes the room left, a long title cut short */}
							<TableCell className="w-full max-w-0 truncate">{h.title}</TableCell>
							<TableCell className="capitalize">{h.mode}</TableCell>
							<TableCell className="text-right tabular-nums">
								{h.result.score === null ? NONE : `${h.result.score}%`}
							</TableCell>
							<TableCell>
								<Badge variant={h.result.passed ? "success" : "destructive"}>
									{h.result.passed ? "Passed" : "Failed"}
								</Badge>
							</TableCell>
							<TableCell className="whitespace-nowrap text-right">
								<IconButton
									variant="toolbar"
									size="xs"
									aria-label={
										chatted.has(h.attempt_id)
											? "Assistant conversations"
											: "No assistant conversations"
									}
									disabled={!chatted.has(h.attempt_id)}
									onClick={() => setReading(h)}
								>
									<History />
								</IconButton>
								<IconButton
									variant="toolbar"
									size="xs"
									aria-label={`Delete the attempt of ${dateTime(h.result.started_at)}`}
									onClick={() => setDeleting(h)}
								>
									<Trash2 />
								</IconButton>
							</TableCell>
						</TableRow>
					))}
				</TableBody>
			</Table>
			<AttemptChats entry={reading} onOpenChange={open => !open && setReading(null)} />
			<ConfirmDialog
				open={deleting !== null}
				onOpenChange={open => !open && setDeleting(null)}
				title="Delete this attempt?"
				description={`${deleting?.title ?? ""}, ${deleting ? dateTime(deleting.result.started_at) : ""}: its result and assistant conversations are deleted, and your scores and readiness are counted without it. This cannot be undone.`}
				action="Delete"
				onConfirm={() => deleting && remove(deleting)}
			/>
		</Screen>
	);
}
