import { Badge } from "@ckpro/ui/components/badge";
import { ConfirmDialog } from "@ckpro/ui/components/confirm-dialog";
import { DropdownMenuItem } from "@ckpro/ui/components/dropdown-menu";
import { IconButton } from "@ckpro/ui/components/icon-button";
import { SegmentedControl } from "@ckpro/ui/components/segmented-control";
import { SplitButton, SplitButtonAction } from "@ckpro/ui/components/split-button";
import { mac } from "@ckpro/ui/lib/platform";
import { cn } from "@ckpro/ui/lib/utils";
import { BookOpen, Flag, Monitor, PanelRight, X } from "lucide-react";
import { useEffect, useState } from "react";
import { DesktopMenu, type DesktopMenuProps } from "@/components/exam/desktop-menu";
import { Timer } from "@/components/exam/timer";
import { WindowControls } from "@/components/shell/window-controls";
import { type Attempt, windowApi } from "@/tauri/api";

export type DeskView = "desktop" | "readme";

/**
 * The exam desk's top bar. Left: the exam and its mode. Right: the time,
 * what is shown (the desktop or its Readme), the desk's menu (full screen;
 * the desktop's size, resolution, reset), then the one button that ends the
 * attempt, what interrupts it under its ▾, and the assistant's side panel
 * button outermost. Everything but a control moves the window.
 */
export function TopBar({
	attempt,
	startedAt,
	endsAt,
	view,
	onView,
	desktop,
	assistantOpen,
	assistantAvailable,
	onAssistant,
	onFinish,
	onQuit,
	onPause,
	pausing,
}: {
	attempt: Attempt;
	startedAt: number | null;
	endsAt: number | null;
	view: DeskView;
	onView: (view: DeskView) => void;
	desktop: DesktopMenuProps;
	assistantOpen: boolean;
	/** Practice, with the assistant turned on in Settings */
	assistantAvailable: boolean;
	onAssistant: (open: boolean) => void;
	/** Grade every task (End Exam, Finish) */
	onFinish: () => void;
	/** Practice: leave without grading */
	onQuit: () => void;
	/** Put the attempt aside, to resume later */
	onPause: () => void;
	/** Pausing now: its button waits */
	pausing: boolean;
}) {
	const practice = attempt.mode === "practice";
	const fullscreen = useFullscreen();
	return (
		// Labels give way to icons as the window narrows (container queries);
		// it moves the window, and has the window's buttons: macOS's float at
		// its start, Windows' are drawn at its end
		<header
			data-tauri-drag-region="deep"
			className={cn(
				"@container flex h-12 shrink-0 items-center gap-3 border-border border-b pr-3",
				// Full screen, macOS hides its window buttons
				mac && !fullscreen ? "pl-20" : "pl-3"
			)}
		>
			<div className="flex min-w-0 flex-1 items-center gap-2">
				<strong className="min-w-0 truncate text-lead">{attempt.title}</strong>
				<Badge variant={practice ? "subtle" : "destructive"} className="shrink-0">
					{practice ? "Practice" : "Exam"}
				</Badge>
			</div>

			<div className="flex shrink-0 items-center gap-1.5">
				<Timer startedAt={startedAt} endsAt={endsAt} />
				<SegmentedControl
					label="View"
					value={view}
					onChange={onView}
					options={[
						{ value: "desktop", label: <ViewLabel icon={Monitor} text="Desktop" /> },
						{ value: "readme", label: <ViewLabel icon={BookOpen} text="Readme" /> },
					]}
				/>
				<DesktopMenu
					{...desktop}
					fullscreen={fullscreen}
					onFullscreen={on => windowApi.setFullscreen(on)}
				/>
				<EndButton
					practice={practice}
					onFinish={onFinish}
					onQuit={onQuit}
					onPause={onPause}
					pausing={pausing}
				/>
			</div>

			{assistantAvailable && (
				<>
					{/* Outermost, like a browser's side panel button: the assistant opens at this edge */}
					<IconButton
						variant="plain"
						size="bar"
						active={assistantOpen}
						aria-pressed={assistantOpen}
						aria-label={assistantOpen ? "Hide assistant" : "Show assistant"}
						onClick={() => onAssistant(!assistantOpen)}
					>
						<PanelRight />
					</IconButton>
				</>
			)}
			{!mac && <WindowControls />}
		</header>
	);
}

/**
 * What ends the session, as one button: Finish (End exam in an exam), each
 * asked first; its ▾ has what interrupts it: Pause, and in practice Quit
 * without grading
 */
function EndButton({
	practice,
	onFinish,
	onQuit,
	onPause,
	pausing,
}: {
	practice: boolean;
	onFinish: () => void;
	onQuit: () => void;
	onPause: () => void;
	pausing: boolean;
}) {
	const [asking, setAsking] = useState<"pause" | "quit" | null>(null);
	const ask = (open: boolean) => !open && setAsking(null);
	return (
		<>
			<SplitButton
				tone={practice ? "accent" : "destructive"}
				menuLabel="More ways to stop"
				menu={
					<>
						<DropdownMenuItem disabled={pausing} onSelect={() => setAsking("pause")}>
							{pausing ? "Pausing…" : "Pause…"}
						</DropdownMenuItem>
						{practice && (
							<DropdownMenuItem onSelect={() => setAsking("quit")}>
								Quit without grading…
							</DropdownMenuItem>
						)}
					</>
				}
			>
				<ConfirmDialog
					cancel="Keep working"
					title={practice ? "Finish the practice?" : "End the exam?"}
					description="Your work is graded now and you cannot change it. Its clusters stay while you review the result, until you close it."
					action={practice ? "Finish" : "End exam"}
					onConfirm={onFinish}
				>
					<SplitButtonAction>
						{practice ? <Flag /> : <X />}{" "}
						<span className="sr-only @2xl:not-sr-only">{practice ? "Finish" : "End exam"}</span>
					</SplitButtonAction>
				</ConfirmDialog>
			</SplitButton>
			<ConfirmDialog
				open={asking === "pause"}
				onOpenChange={ask}
				tone="default"
				cancel="Keep working"
				title={practice ? "Pause the practice?" : "Pause the exam?"}
				description="Its timer stops, and its clusters, task host and desktop stop until you resume it from the sidebar or Home. Your work on them is kept; windows open on the desktop close."
				action="Pause"
				onConfirm={onPause}
			/>
			<ConfirmDialog
				open={asking === "quit"}
				onOpenChange={ask}
				cancel="Keep working"
				title="Quit the practice?"
				description="Your work is not graded and its clusters are removed. You cannot come back to it."
				action="Quit"
				onConfirm={onQuit}
			/>
		</>
	);
}

/** A view's icon, with its name once the bar has room (always for screen readers) */
function ViewLabel({ icon: Icon, text }: { icon: typeof Monitor; text: string }) {
	return (
		<span className="flex items-center gap-1.5">
			<Icon className="size-3.5" />
			<span className="sr-only @4xl:not-sr-only">{text}</span>
		</span>
	);
}

/** Whether the window fills the screen: from the button, the system's own
 * (macOS' green button, its shortcut), read on every resize */
function useFullscreen() {
	const [fullscreen, setFullscreen] = useState(false);
	useEffect(() => {
		const read = () => windowApi.isFullscreen().then(setFullscreen);
		read();
		const stop = windowApi.onResized(read);
		return () => {
			stop.then(fn => fn());
		};
	}, []);
	return fullscreen;
}
