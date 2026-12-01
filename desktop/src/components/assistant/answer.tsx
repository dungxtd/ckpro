import { IconButton } from "@ckpro/ui/components/icon-button";
import { cn } from "@ckpro/ui/lib/utils";
import { ArrowUpToLine, Copy, RotateCw } from "lucide-react";
import { memo } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { toast } from "sonner";
import { DocLink } from "@/components/text/doc-link";
import { MarkdownCode, noImage, PROSE } from "@/components/text/markdown";

const COMPONENTS: Components = {
	pre: ({ node }) => <MarkdownCode node={node as never} />,
	// Documentation opens where the candidate reads it: the desktop's Firefox
	a: ({ href, children }) => <DocLink href={href}>{children}</DocLink>,
	// An answer's images could carry the task out to any server: never loaded
	img: noImage,
};

/** An assistant answer: Markdown, its code copyable to the desktop. Only
 * the answer being written renders again as it grows */
export const Answer = memo(function Answer({
	children,
	className,
}: {
	children: string;
	className?: string;
}) {
	return (
		<div
			className={cn(
				PROSE,
				"min-w-0 select-text text-callout [&_h1]:mt-3 [&_h2]:mt-3 [&_h3]:mt-2 [&_ol]:my-1.5 [&_p]:my-1.5 [&_ul]:my-1.5",
				className
			)}
		>
			<ReactMarkdown remarkPlugins={[remarkGfm]} components={COMPONENTS}>
				{children}
			</ReactMarkdown>
		</div>
	);
});

/** The candidate's own message: a bubble on the right, as wide as its text.
 * An answer's "go to the question" finds it by `data-question` */
export function UserMessage({ children, className }: { children: string; className?: string }) {
	return (
		<div
			data-question
			className={cn(
				"my-1 ml-10 w-fit max-w-full select-text self-end whitespace-pre-wrap rounded-xl rounded-br-sm bg-highlight/15 px-3 py-1.5 text-callout [overflow-wrap:anywhere]",
				className
			)}
		>
			{children}
		</div>
	);
}

/** The question an answer replies to: the last candidate message before the
 * answer's element (marked `data-answer`), in the same list */
function questionOf(from: Element): HTMLElement | null {
	let el = from.closest("[data-answer]")?.previousElementSibling ?? null;
	while (el && !(el instanceof HTMLElement && el.dataset.question !== undefined))
		el = el.previousElementSibling;
	return el as HTMLElement | null;
}

/**
 * Under an answer, always shown: ask it again (`onRegenerate`, the last
 * answer only, on `model`), go back up to the question it answers (long
 * sessions), copy it to this Mac's clipboard
 */
export function AnswerActions({
	text,
	onRegenerate,
	model,
}: {
	text: string;
	onRegenerate?: () => void;
	/** The model a regenerated answer comes from */
	model?: string;
}) {
	return (
		<div className="flex items-center gap-1 text-3xs text-muted-foreground">
			{onRegenerate && (
				<IconButton
					variant="toolbar"
					size="xs"
					aria-label={model ? `Regenerate with ${model}` : "Regenerate"}
					onClick={onRegenerate}
				>
					<RotateCw />
				</IconButton>
			)}
			<IconButton
				variant="toolbar"
				size="xs"
				aria-label="Go to the question"
				onClick={e =>
					questionOf(e.currentTarget)?.scrollIntoView({ behavior: "smooth", block: "start" })
				}
			>
				<ArrowUpToLine />
			</IconButton>
			<IconButton
				variant="toolbar"
				size="xs"
				aria-label="Copy this answer"
				onClick={() =>
					navigator.clipboard.writeText(text).then(
						() => toast.success("Answer copied", { duration: 1500 }),
						() => toast.error("Could not copy the answer")
					)
				}
			>
				<Copy />
			</IconButton>
		</div>
	);
}
