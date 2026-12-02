import { ConfirmDialog } from "@ckpro/ui/components/confirm-dialog";
import {
	ContextMenu,
	ContextMenuContent,
	ContextMenuItem,
	ContextMenuSeparator,
	ContextMenuTrigger,
} from "@ckpro/ui/components/context-menu";
import {
	SidebarGrip,
	SidebarItem,
	SidebarLabel,
	SidebarRemove,
} from "@ckpro/ui/components/sidebar";
import { useDragOrder } from "@ckpro/ui/hooks/use-drag-order";
import { cn } from "@ckpro/ui/lib/utils";
import { Pin } from "lucide-react";
import { useEffect, useState } from "react";
import { useLocation } from "react-router";
import { SHORTCUTS } from "@/shortcuts";
import { useEnvironment } from "@/stores/environment";
import { useCatalog } from "@/stores/exam";
import { useSidebarLayout } from "@/stores/settings";
import type { ExamSummary } from "@/tauri/api";
import { shortTitle } from "@/titles";
import { certName, plural } from "@/words";
import { memoryFit, useDeleteExam, useSelection } from "./exams";
import { moved, pinned, stepped, toggled } from "./layout";

/** Docker's memory when it is up */
const useDockerMb = () =>
	useEnvironment(s => (s.env?.docker.state === "up" ? s.env.docker.memory_mb : null));

/**
 * The exams in the sidebar: those pinned, in the order dragged (the Exams
 * screen lists them all). `query` lists instead every exam whose title has
 * it. An exam's right-click menu unpins it or deletes the candidate's own;
 * while `editing`, the pinned rows gain a grip to drag them into order and
 * the candidate's own a red minus. ⌥⌘↑ and ⌥⌘↓ (Ctrl+Alt+↑↓) move the exam
 * shown among the pinned
 */
export function ExamList({
	query,
	editing,
	onEdit,
}: {
	query: string;
	editing: boolean;
	onEdit: () => void;
}) {
	const catalog = useCatalog();
	const dockerMb = useDockerMb();
	const [layout, setLayout] = useSidebarLayout();
	const { exam: shown, select } = useSelection();
	const onExams = useLocation().pathname === "/exams";
	const [deleting, setDeleting] = useState<ExamSummary | null>(null);
	const remove = useDeleteExam();
	const q = query.trim().toLowerCase();
	const listed = q
		? catalog.filter(e => e.title.toLowerCase().includes(q))
		: pinned(catalog, layout);

	const drag = useDragOrder("sidebar-pinned", (id, target, after) =>
		setLayout({ pinned: moved(layout.pinned, id, target, after) })
	);

	useEffect(() => {
		const keys = (e: KeyboardEvent) => {
			if (!shown || !onExams || !layout.pinned.includes(shown.id)) return;
			const by = SHORTCUTS.moveUp.is(e) ? -1 : SHORTCUTS.moveDown.is(e) ? 1 : 0;
			if (!by) return;
			e.preventDefault();
			setLayout({ pinned: stepped(layout.pinned, shown.id, by) });
		};
		window.addEventListener("keydown", keys);
		return () => window.removeEventListener("keydown", keys);
	});

	const row = (exam: ExamSummary) => {
		const f = memoryFit(exam, dockerMb);
		const name = shortTitle(exam.title);
		const isPinned = layout.pinned.includes(exam.id);
		return (
			<ContextMenu key={exam.id}>
				<ContextMenuTrigger asChild>
					<SidebarItem
						label={name}
						detail={`${certName(exam.certification)}, ${plural(exam.questions, "question")}, ${exam.duration_minutes} min${f === "slower" ? ", runs slower" : f === "too-small" ? ", needs more memory" : ""}`}
						warning={f === "slower" || f === "too-small"}
						current={onExams && shown?.id === exam.id}
						onClick={() => select(exam.id)}
						leading={
							editing && exam.custom ? (
								<SidebarRemove name={name} onRemove={() => setDeleting(exam)} />
							) : undefined
						}
						trailing={editing && !q ? <SidebarGrip /> : undefined}
						className={cn(editing && drag.landing(exam.id))}
						{...(editing && !q ? drag.row(exam.id) : {})}
					/>
				</ContextMenuTrigger>
				<ContextMenuContent>
					<ContextMenuItem onSelect={() => select(exam.id)}>Open</ContextMenuItem>
					<ContextMenuItem
						onSelect={() => setLayout({ pinned: toggled(layout.pinned, exam.id, !isPinned) })}
					>
						{isPinned ? "Unpin" : "Pin to the sidebar"}
					</ContextMenuItem>
					{exam.custom && (
						<>
							<ContextMenuSeparator />
							<ContextMenuItem className="text-destructive" onSelect={() => setDeleting(exam)}>
								Delete exam…
							</ContextMenuItem>
						</>
					)}
					<ContextMenuSeparator />
					<ContextMenuItem onSelect={onEdit}>Edit sidebar…</ContextMenuItem>
				</ContextMenuContent>
			</ContextMenu>
		);
	};

	return (
		<>
			{listed.length > 0 && (
				<SidebarLabel className="flex items-center gap-1">
					{q ? (
						"Exams"
					) : (
						<>
							<Pin className="size-3" /> Pinned
						</>
					)}
				</SidebarLabel>
			)}
			{listed.map(row)}
			{q && listed.length === 0 && (
				<p className="px-2.5 pt-3 text-2xs text-muted-foreground">No exam has “{query.trim()}”.</p>
			)}
			<ConfirmDialog
				open={deleting !== null}
				onOpenChange={o => !o && setDeleting(null)}
				title={`Delete ${deleting?.title ?? "this exam"}?`}
				description="Its questions are deleted with it, from this computer. Past attempts stay in History."
				action="Delete"
				onConfirm={() => deleting && remove(deleting)}
			/>
		</>
	);
}
