// The design system, live: every kit component and the app's own patterns,
// in both themes. Development only (`pnpm vite` → /kit.html); the app build
// does not include it. When a component or variant is added, add it here.
import { Alert } from "@ckpro/ui/components/alert";
import { AppMark } from "@ckpro/ui/components/app-mark";
import { Badge } from "@ckpro/ui/components/badge";
import { Button } from "@ckpro/ui/components/button";
import { Capsule, CapsuleItem } from "@ckpro/ui/components/capsule";
import { Card, CardDescription, CardHeader, CardTitle } from "@ckpro/ui/components/card";
import { CheckNote } from "@ckpro/ui/components/check-note";
import { Checkbox } from "@ckpro/ui/components/checkbox";
import { Chip } from "@ckpro/ui/components/chip";
import { CodeBlock } from "@ckpro/ui/components/code-block";
import { ConfirmDialog } from "@ckpro/ui/components/confirm-dialog";
import { DateField } from "@ckpro/ui/components/date-field";
import { dayMarkerVariants } from "@ckpro/ui/components/day-marker";
import { Disclosure, DisclosureButton } from "@ckpro/ui/components/disclosure";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuRadioGroup,
	DropdownMenuRadioItem,
	DropdownMenuSeparator,
	DropdownMenuSub,
	DropdownMenuSubContent,
	DropdownMenuSubTrigger,
	DropdownMenuTrigger,
} from "@ckpro/ui/components/dropdown-menu";
import { FadeScroll } from "@ckpro/ui/components/fade-scroll";
import { IconButton } from "@ckpro/ui/components/icon-button";
import { InlineCode } from "@ckpro/ui/components/inline-code";
import { Input } from "@ckpro/ui/components/input";
import { Loading } from "@ckpro/ui/components/loading";
import { MenuItem, menu } from "@ckpro/ui/components/menu";
import { Placeholder, SampleRows } from "@ckpro/ui/components/placeholder";
import { Popover, PopoverContent, PopoverTrigger } from "@ckpro/ui/components/popover";
import { Progress, ProgressRing } from "@ckpro/ui/components/progress";
import { ResizeHandle } from "@ckpro/ui/components/resize-handle";
import { RowCover } from "@ckpro/ui/components/row-cover";
import { SectionTitle } from "@ckpro/ui/components/section-title";
import { SegmentedControl } from "@ckpro/ui/components/segmented-control";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@ckpro/ui/components/select";
import { SelectionBar } from "@ckpro/ui/components/selection-bar";
import { Separator } from "@ckpro/ui/components/separator";
import {
	Sheet,
	SheetClose,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
	SheetTrigger,
} from "@ckpro/ui/components/sheet";
import {
	Sidebar,
	SidebarEye,
	SidebarGrip,
	SidebarItem,
	SidebarLabel,
	SidebarRemove,
} from "@ckpro/ui/components/sidebar";
import { Toaster } from "@ckpro/ui/components/sonner";
import { Spinner } from "@ckpro/ui/components/spinner";
import { SplitButton, SplitButtonAction } from "@ckpro/ui/components/split-button";
import { Splitter, usePanelSize } from "@ckpro/ui/components/splitter";
import { Stat, StatGroup } from "@ckpro/ui/components/stat";
import { StatusChip } from "@ckpro/ui/components/status-chip";
import { StatusDot } from "@ckpro/ui/components/status-dot";
import { Stepper } from "@ckpro/ui/components/stepper";
import { Swatch } from "@ckpro/ui/components/swatch";
import { Switch } from "@ckpro/ui/components/switch";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@ckpro/ui/components/table";
import { Terminal } from "@ckpro/ui/components/terminal";
import { Textarea } from "@ckpro/ui/components/textarea";
import { Tooltip, TooltipContent, TooltipTrigger } from "@ckpro/ui/components/tooltip";
import { Truncated } from "@ckpro/ui/components/truncated";
import { UsageBar, UsageMarkKey } from "@ckpro/ui/components/usage-bar";
import { useCountUp } from "@ckpro/ui/hooks/use-count-up";
import {
	Check,
	ChevronDown,
	CircleAlert,
	CircleArrowUp,
	Copy,
	Flag,
	History,
	Info,
	LayoutList,
	Lightbulb,
	Monitor,
	PanelLeft,
	Plus,
	Settings,
	Sparkles,
	TriangleAlert,
	X,
} from "lucide-react";
import { type ReactNode, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { toast } from "sonner";
import { ActivityStatusIcon } from "@/components/activity/activity-status-icon";
import { Answer } from "@/components/assistant/answer";
import { AssistantIcon } from "@/components/assistant/assistant-icon";
import { CheckList } from "@/components/exam/check-list";
import { Timer } from "@/components/exam/timer";
import { CopyBlock, CopyText } from "@/components/text/copy-text";
import { UpdateFlow, UpdateStates } from "./update-flow";
import "../index.css";

// The app's commands answer nothing here
(window as unknown as { __TAURI_INTERNALS__: unknown }).__TAURI_INTERNALS__ = {
	invoke: async () => null,
	transformCallback: () => 0,
};

const TOKENS = [
	"background",
	"foreground",
	"card",
	"muted",
	"muted-foreground",
	"accent",
	"border",
	"primary",
	"highlight",
	"success",
	"warning",
	"destructive",
	"exam-value",
	"exam-concept",
	"assistant",
	"domain-1",
	"domain-2",
	"domain-3",
	"domain-4",
	"domain-5",
];

const LONG_LOG = [
	"▸ Starting cluster k8s",
	"✗ Docker is not running. Start OrbStack or Docker Desktop and try again; this line is long on purpose to show how a log wraps instead of scrolling sideways.",
].join("\n");

function Gallery() {
	const [theme, setTheme] = useState<"dark" | "light">("dark");
	const [seg, setSeg] = useState("desktop");
	const [step, setStep] = useState(100);
	const [on, setOn] = useState(true);
	const [chip, setChip] = useState(true);
	const [select, setSelect] = useState("1");
	const [open, setOpen] = useState(true);
	const setThemeAttr = (t: "dark" | "light") => {
		setTheme(t);
		document.documentElement.dataset.theme = t;
	};

	return (
		// The app's stylesheet keeps the window itself from scrolling
		<div className="h-screen overflow-y-auto">
			<div className="mx-auto flex max-w-5xl flex-col gap-10 p-8">
				<header className="flex items-center gap-4">
					<div className="flex-1">
						<h1 className="font-semibold text-2xl">CKPro design system</h1>
						<p className="text-muted-foreground text-sm">
							@ckpro/ui (packages/ckpro-ui) and the app's patterns. Use these; a hand-rolled control
							is a missing component.
						</p>
					</div>
					<SegmentedControl
						label="Theme"
						value={theme}
						onChange={setThemeAttr}
						options={[
							{ value: "dark", label: "Dark" },
							{ value: "light", label: "Light" },
						]}
					/>
				</header>

				<Section
					title="Colour tokens"
					note="Theme tokens only: no hex or palette colours (red-500) in classNames. One accent (highlight); the app's colours (exam, assistant, domains) have a value per theme."
				>
					<div className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-2">
						{TOKENS.map(t => (
							<div key={t} className="flex items-center gap-2 rounded-lg border border-border p-2">
								<span
									className="size-6 shrink-0 rounded-md border border-border"
									style={{ background: `var(--${t})` }}
								/>
								<code className="truncate text-caption">{t}</code>
							</div>
						))}
						{/* Quiet fills: the foreground thinned, for any surface */}
						{(["bg-hover", "bg-fill-quiet"] as const).map(t => (
							<div key={t} className="flex items-center gap-2 rounded-lg border border-border p-2">
								<span className={`size-6 shrink-0 rounded-md border border-border ${t}`} />
								<code className="truncate text-caption">{t}</code>
							</div>
						))}
					</div>
				</Section>

				<Section
					title="Radius"
					note="One scale (globals.css): md inside things and compact controls, lg buttons and fields, xl cards and floating surfaces, full pills, sheet dialogs."
				>
					<Row>
						{(
							[
								["rounded-sm", "sm 4"],
								["rounded-md", "md 6"],
								["rounded-lg", "lg 8"],
								["rounded-xl", "xl 12"],
								["rounded-toast", "toast 16"],
								["rounded-sheet", "sheet 26"],
							] as const
						).map(([radius, name]) => (
							<span
								key={radius}
								className={`grid size-16 place-items-center border border-border bg-card text-caption text-muted-foreground ${radius}`}
							>
								{name}
							</span>
						))}
					</Row>
				</Section>

				<Section title="Type" note="Geist; tabular-nums for numbers that change.">
					<div className="flex flex-col gap-1">
						<span className="font-semibold text-display tabular-nums">72%</span>
						<span className="text-caption text-muted-foreground">
							text-display · the one big figure (a score)
						</span>
						<span className="font-bold text-title">text-title · a screen's title</span>
						<SectionTitle>SectionTitle · a section</SectionTitle>
						<SectionTitle size="lead">
							SectionTitle lead · inline beside controls (a week's name)
						</SectionTitle>
						<SectionTitle size="group">SectionTitle group · over a group of rows</SectionTitle>
						<span className="text-base">text-base · body</span>
						<span className="text-sm">text-sm · default UI text</span>
						<span className="text-callout">text-callout · controls</span>
						<span className="text-caption">
							text-caption · secondary, captions (12px, the kit's name for text-xs)
						</span>
						<span className="text-2xs text-muted-foreground">text-2xs · small print</span>
						<code className="font-mono text-sm">font-mono · kubectl get pods -A</code>
						<span className="text-sm">
							InlineCode · scale the deployment in <InlineCode>team-a</InlineCode> to{" "}
							<InlineCode className="text-exam-value">3</InlineCode> replicas
						</span>
					</div>
				</Section>

				<Section
					title="Button"
					note="Text actions: an area's main action in the accent (default, or pushDefault push-sized; one), push for the others, assistant to ask the assistant, quiet for small ones. Every button gives a little under a press. Icon-only actions use IconButton."
				>
					<Row>
						{(
							[
								"default",
								"pushDefault",
								"push",
								"warning",
								"assistant",
								"outline",
								"ghost",
								"destructive",
								"outlineDestructive",
								"quiet",
							] as const
						).map(v => (
							<Button key={v} variant={v} size={v.startsWith("push") ? "push" : "sm"}>
								{v}
							</Button>
						))}
					</Row>
					<Row>
						<Button size="push">push · 28px</Button>
						<Button size="sm">sm · 32px</Button>
						<Button>default · 36px</Button>
						<Button size="sm" disabled>
							disabled
						</Button>
						<Button size="push" variant="push">
							<Spinner size="inline" /> Working…
						</Button>
						<Button variant="quiet" size="inline">
							inline
						</Button>
						<Button variant="quiet" size="picker">
							picker <ChevronDown />
						</Button>
					</Row>
				</Section>

				<Section
					title="SplitButton"
					note="An action and a ▾ with the actions that go with it (Finish; Pause, Quit): one surface, a hairline between its halves."
				>
					<Row>
						<SplitButton
							menuLabel="More ways to stop"
							menu={<DropdownMenuItem>Pause…</DropdownMenuItem>}
						>
							<SplitButtonAction>
								<Flag /> Finish
							</SplitButtonAction>
						</SplitButton>
						<SplitButton
							tone="destructive"
							menuLabel="More ways to stop"
							menu={<DropdownMenuItem>Pause…</DropdownMenuItem>}
						>
							<SplitButtonAction>
								<X /> End exam
							</SplitButtonAction>
						</SplitButton>
					</Row>
				</Section>

				<Section
					title="CheckNote"
					note="A line saying nothing is left to do: quiet words after a check."
				>
					<CheckNote>Nothing to retry: every question passed its checks the last time</CheckNote>
				</Section>

				<Section
					title="Checkbox"
					note="A real checkbox drawn as macOS does; a label around it (a list's row) presses it. Indeterminate: some of a group are ticked."
				>
					<Row>
						<Checkbox aria-label="Off" />
						<Checkbox aria-label="On" defaultChecked />
						<Checkbox aria-label="Some" indeterminate />
						<label className="flex items-center gap-2 text-sm">
							<Checkbox /> A row pressed as a whole
						</label>
					</Row>
				</Section>

				<Section
					title="SelectionBar"
					note="What is picked in a list, floating at the bottom of its page while something is."
				>
					<div className="relative h-24">
						<SelectionBar open label="Picked" title="3 questions" facts="2 domains · ~25 min">
							<Button size="push" variant="quiet">
								Clear
							</Button>
							<Button size="push" variant="pushDefault">
								Practise these
							</Button>
						</SelectionBar>
					</div>
				</Section>

				<Section title="IconButton" note="Its label is the tooltip (no native title).">
					<Row>
						<IconButton variant="plain" size="sm" aria-label="Settings">
							<Settings />
						</IconButton>
						<IconButton variant="plain" size="bar" aria-label="New">
							<Plus />
						</IconButton>
						<IconButton variant="glass" size="md" aria-label="Close">
							<X />
						</IconButton>
						<IconButton variant="plain" size="sm" active aria-label="Active">
							<Sparkles />
						</IconButton>
						<IconButton variant="toolbar" size="xs" aria-label="Toolbar">
							<Copy />
						</IconButton>
						<IconButton variant="toolbar" size="xs" active aria-label="Toolbar, on">
							<Copy />
						</IconButton>
						<span className="flex items-center gap-0.5 rounded-full bg-sidebar-panel p-1">
							<IconButton
								variant="capsule"
								size="bar"
								aria-current="page"
								aria-label="Capsule, the screen shown"
							>
								<Plus />
							</IconButton>
							<IconButton variant="capsule" size="bar" aria-label="Capsule">
								<X />
							</IconButton>
						</span>
					</Row>
				</Section>

				<Section
					title="DropdownMenu"
					note="A menu from a button: choices with a short second line, a submenu for a setting of the choice."
				>
					<Row>
						<DropdownMenu>
							<DropdownMenuTrigger asChild>
								<Button size="push" variant="push">
									Opus 5.5 <span className="opacity-60">Medium</span>
								</Button>
							</DropdownMenuTrigger>
							<DropdownMenuContent className="w-72">
								<DropdownMenuRadioGroup value="opus">
									<DropdownMenuRadioItem value="opus" detail="For complex work and everyday tasks">
										Opus 5.5
									</DropdownMenuRadioItem>
									<DropdownMenuRadioItem value="haiku" detail="Fastest for quick answers">
										Haiku 5.5
									</DropdownMenuRadioItem>
								</DropdownMenuRadioGroup>
								<DropdownMenuSeparator />
								<DropdownMenuSub>
									<DropdownMenuSubTrigger value="Medium">Effort</DropdownMenuSubTrigger>
									<DropdownMenuSubContent>
										<DropdownMenuRadioGroup value="medium">
											<DropdownMenuRadioItem value="medium">
												Medium <Badge variant="tag">Recommended</Badge>
											</DropdownMenuRadioItem>
											<DropdownMenuRadioItem value="max">
												Max <Badge variant="warningTag">More usage</Badge>
											</DropdownMenuRadioItem>
										</DropdownMenuRadioGroup>
									</DropdownMenuSubContent>
								</DropdownMenuSub>
							</DropdownMenuContent>
						</DropdownMenu>
					</Row>
				</Section>

				<Section
					title="Truncated"
					note="One line cut short; hovering shows the whole text, or what a short label stands for."
				>
					<Row>
						<Truncated className="block w-48 text-callout">
							Allow only the frontend pods to reach the backend on port 8080
						</Truncated>
						<Truncated
							full="Default (recommended) · Opus"
							className="text-2xs text-muted-foreground"
						>
							Default (recommended)
						</Truncated>
					</Row>
				</Section>

				<Section
					title="Choosing"
					note="2–5 options: SegmentedControl. Exact values: Stepper. Longer lists: Select. On/off: Switch."
				>
					<Row>
						<SegmentedControl
							label="View"
							value={seg}
							onChange={setSeg}
							options={[
								{ value: "desktop", label: "Desktop" },
								{ value: "readme", label: "Readme" },
							]}
						/>
						<Stepper
							label="Size"
							value={`${step}%`}
							onDecrement={() => setStep(s => s - 25)}
							onIncrement={() => setStep(s => s + 25)}
							decrementDisabled={step <= 100}
						/>
						<Select value={select} onValueChange={setSelect}>
							<SelectTrigger aria-label="Question">
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								{["1", "2", "3"].map(n => (
									<SelectItem key={n} value={n}>
										Question {n} of 3
									</SelectItem>
								))}
							</SelectContent>
						</Select>
						<Switch checked={on} onCheckedChange={setOn} aria-label="Switch" />
					</Row>
					<Row>
						<Input placeholder="Input" className="max-w-64" />
						<Textarea placeholder="Textarea (grows with its text)" className="max-w-64" />
						<div className="w-64 rounded-xl border border-border p-2">
							<Textarea variant="bare" rows={2} placeholder="bare: inside a composer's frame" />
						</div>
					</Row>
				</Section>

				<Section
					title="Chip · Badge"
					note="Chip: a pill you can pick or remove. Badge: a small status label; tag and warningTag the notes beside a choice."
				>
					<Row>
						<span className="text-muted-foreground text-sm">StatusChip (point at one):</span>
						<StatusChip
							icon={<ActivityStatusIcon status="running" className="size-3.5 text-current" />}
							words="Starting cluster k8s"
						/>
						<StatusChip
							icon={<CircleArrowUp className="size-3.5" />}
							words="Restart to update to CKPro 0.4.0"
							tone="highlight"
							onClick={() => toast("Restart")}
							onDismiss={() => toast("Not now")}
							dismissLabel="Not now"
						/>
						<StatusChip
							icon={<CircleArrowUp className="size-3.5" />}
							words="CKPro 0.4.0 is required"
							tone="warning"
						/>
						<StatusChip
							icon={<CircleAlert className="size-3.5" />}
							words="Failed: Grading CKA"
							tone="destructive"
						/>
					</Row>
					<Row>
						<Chip selected={chip} onClick={() => setChip(c => !c)}>
							Selectable
						</Chip>
						<Chip count={3}>With count</Chip>
						<Chip onRemove={() => toast("Removed")}>Removable</Chip>
						<Chip>Static</Chip>
					</Row>
					<Row>
						{(
							[
								"subtle",
								"accent",
								"assistant",
								"success",
								"warning",
								"destructive",
								"tag",
								"warningTag",
							] as const
						).map(v => (
							<Badge key={v} variant={v}>
								{v}
							</Badge>
						))}
					</Row>
				</Section>

				<Section
					title="Card"
					note="Grouped surfaces. dashed: an empty slot, or something the app does not own."
				>
					<div className="grid grid-cols-3 gap-3">
						<Card padding="sm">padding sm</Card>
						<Card>padding md (default)</Card>
						<Card variant="dashed">dashed</Card>
						<Card variant="tinted" className="shell-ground">
							tinted
						</Card>
					</div>
					<Card padding="lg" className="max-w-md">
						<CardHeader>
							<CardTitle>Readiness</CardTitle>
							<CardDescription>2 of 5 domains measured</CardDescription>
						</CardHeader>
						A header: its title, and what it is about at the end of the line.
					</Card>
				</Section>

				<Section
					title="Alert"
					note="Inline messages; destructive interrupts a screen reader, the rest wait."
				>
					<div className="flex flex-col gap-2">
						<Alert>
							<Info /> info
						</Alert>
						<Alert variant="success">
							<Check /> success
						</Alert>
						<Alert variant="warning">
							<TriangleAlert /> warning
						</Alert>
						<Alert variant="destructive">
							<CircleAlert /> destructive
						</Alert>
						<Alert variant="warning" size="sm">
							size sm · in a narrow pane or under a control
						</Alert>
					</div>
				</Section>

				<Section
					title="CodeBlock"
					note="Commands and manifests keep their lines (scroll); logs wrap."
				>
					<CodeBlock>
						kubectl run data-pod -n storage-task --image=nginx --dry-run=client -o yaml &gt;
						pod.yaml && kubectl apply -f pod.yaml
					</CodeBlock>
					<CodeBlock wrap className="max-h-24">
						{LONG_LOG}
					</CodeBlock>
					<CodeBlock
						title="bash"
						actions={
							<Button size="push" variant="ghost" className="h-6 px-2 text-caption">
								Copy
							</Button>
						}
					>
						kubectl get pvc -n storage-task
					</CodeBlock>
				</Section>

				<Section
					title="RowCover"
					note="A list row pressed as a whole; its own buttons stay pressable above it."
				>
					<div className="flex max-w-md flex-col">
						{["Core Concepts", "Exam Scenario Pack"].map(title => (
							<div
								key={title}
								className="relative flex min-h-9 items-center gap-3 rounded-lg px-2 hover:bg-hover"
							>
								<RowCover aria-label={`Start practice: ${title}`} onClick={() => {}} />
								<span className="min-w-0 flex-1 truncate text-callout">{title}</span>
								<Button size="push" variant="push" className="relative">
									Plan
								</Button>
							</div>
						))}
					</div>
				</Section>

				<Section title="Table" note="Data in rows: a tinted header, hairlines between rows.">
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead>Exam</TableHead>
								<TableHead>Score</TableHead>
								<TableHead>Result</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							<TableRow>
								<TableCell>CKA Practice Exam 1</TableCell>
								<TableCell className="tabular-nums">72%</TableCell>
								<TableCell>
									<Badge variant="success">Pass</Badge>
								</TableCell>
							</TableRow>
							<TableRow>
								<TableCell>CKAD Practice Exam 1</TableCell>
								<TableCell className="tabular-nums">41%</TableCell>
								<TableCell>
									<Badge variant="destructive">Fail</Badge>
								</TableCell>
							</TableRow>
						</TableBody>
					</Table>
				</Section>

				<Section
					title="DateField"
					note="A day typed in numbers in one field, dd/mm/yyyy, the slashes put in as it is typed. No calendar to pick from."
				>
					<DateField label="Exam day" value="2026-12-15" onChange={() => {}} />
				</Section>

				<Section
					title="AppMark"
					note="The icon's mark, its heptagon and helm, for a picture that carries it (a seal, a watermark): placed by its group, coloured by class."
				>
					<svg viewBox="160 150 680 660" className="size-16" aria-hidden="true">
						<AppMark markClassName="fill-highlight" helmClassName="fill-white stroke-white" />
					</svg>
				</Section>

				<Section
					title="UsageBar"
					note="How a whole is used, as macOS Storage: a stretch per part, the room left with its size, a need hatched in it (amber when it does not fit). Hover a stretch, click to pick it."
				>
					<UsageDemo />
				</Section>

				<Section
					title="Progress · Disclosure"
					note="How far something is (a tone, or a colour of its own); a row that opens what is under it."
				>
					<div className="flex max-w-md flex-col gap-2">
						<Progress label="highlight" value={35} />
						<Progress label="success" value={80} tone="success" />
						<Progress label="warning" value={50} tone="warning" />
						<Progress
							label="segments"
							value={60}
							segments={[
								{ value: 40, tone: "success" },
								{ value: 20, tone: "warning" },
							]}
						/>
						<Progress label="destructive" value={20} tone="destructive" />
						<Progress label="with a pass line" value={58} tone="warning" marker={66} />
						<Progress label="md, where the bar is the point" value={60} size="md" />
						{/* Placed in a row: the bar takes what the row leaves */}
						<span className="flex items-center gap-2 text-caption">
							Memory
							<Progress label="in a row" value={45} className="flex-1" />
							<span className="tabular-nums">45%</span>
						</span>
					</div>
					<div className="flex gap-3">
						<ProgressRing value={50} label="1 of 2 done">
							1/2
						</ProgressRing>
						<ProgressRing value={100} label="all done">
							3/3
						</ProgressRing>
					</div>
					<Card padding="none" className="max-w-md overflow-hidden">
						<Disclosure
							open={open}
							onOpenChange={setOpen}
							summary={<span className="flex-1">Starting cluster k8s</span>}
						>
							<CodeBlock wrap>▸ Creating nodes{"\n"}▸ Waiting for the control plane</CodeBlock>
						</Disclosure>
					</Card>
					{/* A row laid out by its screen: what it is about, the chevron at the end */}
					<div className="flex max-w-md flex-col">
						<DisclosureButton
							open={open}
							onClick={() => setOpen(o => !o)}
							className="w-full py-1 text-callout"
						>
							<Check className="size-3.5 text-success" />
							<span className="min-w-0 flex-1 truncate">DisclosureButton · a step's log</span>
							<span className="text-caption text-muted-foreground tabular-nums">31 s</span>
						</DisclosureButton>
						<DisclosureButton
							open={false}
							disabled
							chevronClassName="invisible"
							className="w-full py-1 text-callout text-muted-foreground"
						>
							<span className="min-w-0 flex-1 truncate">Nothing to open</span>
						</DisclosureButton>
					</div>
				</Section>

				<Section
					title="Day marker · Swatch"
					note="dayMarkerVariants: a day's number in a week's header, the exam's day tinted, today solid. Swatch: a small square keying a colour, filled in a tone or ringed (planned); sm 8px, md 10px."
				>
					<Row>
						<span className={dayMarkerVariants({})}>3</span>
						<span className={dayMarkerVariants({ exam: true })}>4</span>
						<span className={dayMarkerVariants({ picked: true })}>5</span>
					</Row>
					<Row>
						{(["success", "warning", "destructive", "highlight", "muted"] as const).map(t => (
							<span key={t} className="flex items-center gap-1 text-caption">
								<Swatch tone={t} /> {t}
							</span>
						))}
						<span className="flex items-center gap-1 text-caption">
							<Swatch variant="ring" tone="muted" /> ring
						</span>
						<span className="flex items-center gap-1 text-caption">
							<Swatch size="sm" tone="highlight" /> sm
						</span>
					</Row>
				</Section>

				<Section
					title="Entrances"
					note="animate-enter (fade up), animate-rise (a large block up, tilted), animate-pop (a badge, overshoot), placed in time with animate-delay-<ms>; enter-stagger enters its children --stagger apart; useCountUp counts a number in. Only appear under reduced motion."
				>
					<EntranceDemo />
				</Section>
				<Section
					title="Scroll edges"
					note="FadeScroll (useScrollEdges + fade-x / fade-y, no scroll bar): a scroller fades at the edge that has more; sideways, a wheel scrolls it too."
				>
					<FadeDemo />
				</Section>
				<Section
					title="Sidebar and Capsule"
					note="The window's sidebar over its translucent material, and the floating capsule it folds into."
				>
					<Row>
						<Sidebar className="m-0 h-72">
							<div className="px-2 py-2">
								<SidebarItem icon={<LayoutList />} label="Exams" current />
								<SidebarItem icon={<History />} label="History" />
								<SidebarLabel>CKA</SidebarLabel>
								<SidebarItem label="Core Concepts" detail="10 questions, 60 min" current />
								<SidebarItem
									label="Advanced Administration"
									detail="20 questions, 120 min, runs slower"
									warning
								/>
							</div>
						</Sidebar>
						{/* The same, while it is edited */}
						<Sidebar className="m-0 h-72">
							<div className="px-2 py-2">
								<SidebarItem icon={<LayoutList />} label="Exams" trailing={<SidebarGrip />} />
								<SidebarItem
									icon={<History />}
									label="History"
									className="opacity-40"
									trailing={
										<>
											<SidebarEye hidden name="History" onToggle={() => {}} />
											<SidebarGrip />
										</>
									}
								/>
								<SidebarItem
									label="My questions"
									detail="3 questions, 120 min"
									leading={<SidebarRemove name="My questions" onRemove={() => {}} />}
									trailing={<SidebarGrip />}
								/>
							</div>
						</Sidebar>
						<Capsule aria-label="Screens">
							<IconButton
								variant="plain"
								size="bar"
								className="rounded-full"
								aria-label="Show sidebar"
							>
								<PanelLeft />
							</IconButton>
							<CapsuleItem current>
								Exams
								<ChevronDown />
							</CapsuleItem>
							<CapsuleItem>History</CapsuleItem>
							<CapsuleItem>Settings</CapsuleItem>
						</Capsule>
					</Row>
				</Section>

				<Section
					title="ResizeHandle"
					note="A panel's top edge that sets its height: drag it, double-click or Enter to fold and open, arrows to move it."
				>
					<HandleSample />
				</Section>

				<Section
					title="Splitter"
					note="The border between two columns: drag it, or arrows once focused. usePanelSize keeps the width and saves it when let go."
				>
					<SplitterSample />
				</Section>

				<Section
					title="Placeholder"
					note="What a surface will show, faded, while it has nothing yet: a line and an action over it."
				>
					<Card padding="lg">
						<Placeholder
							sample={
								<StatGroup>
									<Stat value={12} label="days studied" />
									<Stat value="78%" label="best" />
								</StatGroup>
							}
							title="Your study days show here"
							description="Each day tinted by its best score"
							action={
								<Button size="push" variant="push">
									Plan the week
								</Button>
							}
						/>
					</Card>
					<Placeholder
						sample={<SampleRows rows={3} />}
						title="No attempts yet"
						description="SampleRows: the sample for a list or a table"
					/>
				</Section>

				<Section
					title="Stat"
					note="Figures side by side on one card, an icon above each when it helps; inline, smaller ones in a row beside a heading (a week's figures), valueClassName tinting one."
				>
					<StatGroup>
						<Stat icon={<Monitor />} value={10} label="questions" />
						<Stat icon={<Info />} value="60 min" label="time" />
						<Stat value="66%" label="to pass" />
					</StatGroup>
					<Row>
						<Stat size="inline" value="3" label="days practised" />
						<Stat size="inline" value="72%" valueClassName="text-success" label="average score" />
						<Stat size="inline" value="–" valueClassName="text-muted-foreground" label="planned" />
					</Row>
				</Section>

				<Section
					title="Terminal"
					note="Text as a terminal shows it, in the theme, tones for its parts; sm for a log under a row."
				>
					<Terminal>
						<Terminal.Command>kubectl get exam cka</Terminal.Command>
						{"\nNAME   DATE        PREDICTED  STATUS\ncka    2026-12-15  "}
						<Terminal.Ok>71%</Terminal.Ok>
						{"        "}
						<Terminal.Ok>OnTrack</Terminal.Ok>
						{"\n"}
						<Terminal.Warn>Warning</Terminal.Warn>
						{"  BelowPass  storage 58%"}
					</Terminal>
					<Terminal size="sm">
						{"Creating cluster k8s-v7f3a\nWaiting for the nodes… ready in 31 s"}
					</Terminal>
					<PromptSample />
				</Section>

				<Section
					title="Feedback"
					note="Spinner, Loading (a line, or fill for a page or panel), toasts, Separator."
				>
					<Row>
						<Spinner size="inline" />
						<Spinner size="sm" />
						<Spinner size="md" />
						<Spinner size="lg" />
						<Button
							size="push"
							variant="push"
							onClick={() =>
								toast.success("Exam saved", { action: { label: "Open", onClick: () => {} } })
							}
						>
							Success toast
						</Button>
						<Button
							size="push"
							variant="push"
							onClick={() =>
								toast.success(
									"Deleted CKA Mock – Weak Domains (Troubleshooting, Networking and Storage)",
									{
										description: "and 2 exams using its questions",
									}
								)
							}
						>
							Long toast
						</Button>
						<Button
							size="push"
							variant="push"
							onClick={() =>
								toast.error("Docker is not running", {
									action: { label: "Retry", onClick: () => {} },
								})
							}
						>
							Error toast
						</Button>
						<Button
							size="push"
							variant="push"
							onClick={() => toast("Proof stopped: its cluster is removed")}
						>
							Toast
						</Button>
					</Row>
					<Row>
						<Loading label="Loading exams…" />
						<div className="h-32 w-64 rounded-lg border border-border">
							<Loading fill label="Opening CKPro…" />
						</div>
					</Row>
					<Separator />
				</Section>

				<Section
					title="Overlays"
					note="Tooltip, Popover + menu rows, AlertDialog to confirm, Sheet for side panels."
				>
					<Row>
						<Tooltip>
							<TooltipTrigger asChild>
								<Button size="push" variant="push">
									Tooltip
								</Button>
							</TooltipTrigger>
							<TooltipContent>The kit's tooltip</TooltipContent>
						</Tooltip>
						<Popover>
							<PopoverTrigger asChild>
								<Button size="push" variant="push">
									Menu
								</Button>
							</PopoverTrigger>
							<PopoverContent variant="menu" className="w-56">
								<div className={menu.header}>Section</div>
								<MenuItem checked>Checked row</MenuItem>
								<MenuItem pressed hint="exam" hintClassName="text-highlight opacity-100">
									Pressed toggle
								</MenuItem>
								<MenuItem pressed={false} hint="60 min">
									Toggle, off
								</MenuItem>
								<MenuItem hint="⌘K">Row with a hint</MenuItem>
								<MenuItem icon={<Copy />}>Row with an icon</MenuItem>
								<MenuItem detail="Its description">Two-line row</MenuItem>
								<div className={menu.separator} />
								<MenuItem disabled>Disabled</MenuItem>
							</PopoverContent>
						</Popover>
						<ConfirmDialog
							title="End the exam?"
							description="Your work is graded now."
							action="End Exam"
							onConfirm={() => {}}
						>
							<Button size="push" variant="outlineDestructive">
								Confirm
							</Button>
						</ConfirmDialog>
						{/* Not destructive, only a while to set up: its button is not red */}
						<ConfirmDialog
							tone="default"
							title="Start practice: Core Concepts?"
							description="With hints, checks and the assistant, at your own pace."
							action="Start"
							onConfirm={() => {}}
						>
							<Button size="push" variant="push">
								Confirm, default
							</Button>
						</ConfirmDialog>
						<Sheet>
							<SheetTrigger asChild>
								<Button size="push" variant="push">
									Sheet
								</Button>
							</SheetTrigger>
							<SheetContent>
								<SheetHeader>
									<SheetTitle>A side panel</SheetTitle>
									<SheetDescription>For review panes and details.</SheetDescription>
								</SheetHeader>
							</SheetContent>
						</Sheet>
						{/* What it shows closes itself (the assistant pane): no second Close */}
						<Sheet>
							<SheetTrigger asChild>
								<Button size="push" variant="push">
									Sheet, its own Close
								</Button>
							</SheetTrigger>
							<SheetContent closeButton={false}>
								<SheetHeader>
									<SheetTitle>A pane with a Close of its own</SheetTitle>
									<SheetDescription>closeButton=false leaves it the only one.</SheetDescription>
								</SheetHeader>
								<SheetClose asChild>
									<Button size="push" variant="push" className="mx-4">
										Close
									</Button>
								</SheetClose>
							</SheetContent>
						</Sheet>
					</Row>
				</Section>

				<Section title="Scrolling" note="One thin themed scrollbar everywhere (globals.css).">
					<div className="h-28 overflow-auto rounded-lg border border-border p-3 text-sm">
						{Array.from({ length: 12 }, (_, i) => (
							// biome-ignore lint/suspicious/noArrayIndexKey: static list
							<p key={i} className="whitespace-nowrap">
								Line {i + 1}: a long line that also scrolls sideways to show the horizontal
								scrollbar, as a log would without wrapping
							</p>
						))}
					</div>
				</Section>

				<div id="updates" className="flex scroll-mt-8 flex-col gap-10">
					<Section
						title="Updates"
						note="Each case step by step: what the candidate sees, and what Rust does meanwhile. Restart and Check now in the frame move to the next step."
					>
						<UpdateFlow />
					</Section>
					<Section
						title="Update states"
						note="Every state: the chip in the title bar's corner, its words out (none while there is nothing to do), and Settings' updates group."
					>
						<UpdateStates />
					</Section>
				</div>

				<Section title="App patterns" note="CKPro's own components, built on the kit.">
					<Row>
						<Timer startedAt={Date.now() - 60_000} endsAt={Date.now() + 7_200_000} />
						<Timer startedAt={Date.now() - 60_000} endsAt={Date.now() + 1_200_000} />
						<Timer startedAt={Date.now() - 60_000} endsAt={Date.now() + 240_000} />
						<span className="flex items-center gap-2 text-sm">
							<StatusDot tone="ok" /> ok <StatusDot tone="warn" /> warn <StatusDot tone="error" />{" "}
							error <StatusDot tone="idle" /> idle
						</span>
						<span className="flex items-center gap-2 text-sm">
							<ActivityStatusIcon status="running" /> <ActivityStatusIcon status="done" />{" "}
							<ActivityStatusIcon status="failed" />
						</span>
					</Row>
					<Row>
						<span className="flex items-center gap-3 text-assistant">
							<AssistantIcon className="size-3.5" />
							<AssistantIcon className="size-4" />
							<AssistantIcon className="size-6" />
							<AssistantIcon className="size-8" />
						</span>
						<span className="text-muted-foreground text-sm">
							AssistantIcon: the assistant, whichever agent answers
						</span>
					</Row>
					<Row>
						<Button variant="assistant" size="push">
							<AssistantIcon /> Review with the assistant
						</Button>
					</Row>
					<Row>
						<span className="text-sm">Click to copy:</span>
						<CopyText
							className="rounded bg-muted px-1.5 py-0.5 font-mono text-[0.9em] text-exam-value"
							text="ssh k8s"
						/>
					</Row>
					<CopyBlock
						text={"kubectl -n team-a get pods\nkubectl -n team-a describe pod web"}
						lang="shell"
					/>
					<CheckList
						checks={[
							{
								name: "PVC data-pvc is Bound",
								weight: 2,
								passed: false,
								detail: "phase is Pending",
							},
							{ name: "Namespace exists", weight: 1, passed: true, detail: "" },
						]}
						onWhy={() => toast("Why?")}
					/>
					<Card padding="sm">
						<Answer>
							{
								"**Assistant answer.** `storageClassName` can't change on a PVC:\n\n```bash\nkubectl delete pvc data-pvc -n storage-task\n```\n\nDocs: [Persistent Volumes](https://kubernetes.io/docs/concepts/storage/persistent-volumes/)"
							}
						</Answer>
					</Card>
					<Alert variant="warning">
						<Lightbulb />
						<p>
							<strong>Hint 1.</strong> A hint, as the question panel shows it.
						</p>
					</Alert>
				</Section>
				<Toaster />
			</div>
		</div>
	);
}

/** A usage bar to pick from, its parts growing on a button */
function UsageDemo() {
	const [picked, setPicked] = useState<string | null>(null);
	const [more, setMore] = useState(false);
	const gb = (mb: number) => (mb >= 1024 ? `${(mb / 1024).toFixed(1)} GB` : `${mb} MB`);
	const segments = [
		{ key: "a", label: "Exam cluster", value: more ? 9200 : 2900, className: "bg-part-exam" },
		{ key: "b", label: "Proof", value: 1400, className: "bg-part-proof" },
		{ key: "c", label: "Exam tools", value: 94, className: "bg-part-services" },
		{ key: "d", label: "Other programs", value: 627, className: "bg-part-machine" },
	];
	// The need fits the room left, or not (amber)
	const tight = 3700 > 13_700 - segments.reduce((n, s) => n + s.value, 0);
	return (
		<div className="flex max-w-xl flex-col gap-2">
			<UsageBar
				label="Memory in use"
				total={13_700}
				segments={segments}
				format={gb}
				selected={picked}
				onSelect={k => setPicked(p => (p === k ? null : k))}
				mark={{ value: 3700, tight }}
			/>
			<span className="flex items-center gap-1.5 text-caption text-muted-foreground">
				<UsageMarkKey tight={tight} />A CKA exam, about 3.7 GB
				<Button size="push" variant="push" className="ml-auto" onClick={() => setMore(m => !m)}>
					{more ? "Shrink" : "Grow the cluster"}
				</Button>
			</span>
		</div>
	);
}

function Section({ title, note, children }: { title: string; note: string; children: ReactNode }) {
	return (
		<section className="flex flex-col gap-3">
			<div>
				<h2 className="font-semibold text-lg">{title}</h2>
				<p className="text-muted-foreground text-sm">{note}</p>
			</div>
			{children}
		</section>
	);
}

const Row = ({ children }: { children: ReactNode }) => (
	<div className="flex flex-wrap items-center gap-3">{children}</div>
);

createRoot(document.getElementById("root") as HTMLElement).render(<Gallery />);

/** A prompt with a command typed already and its suggestion */
function PromptSample() {
	const [line, setLine] = useState("kubectl set exam ");
	const [ran, setRan] = useState("");
	return (
		<Terminal className="flex flex-col">
			{ran && (
				<>
					<Terminal.Command>{ran}</Terminal.Command>
					{"\n"}
				</>
			)}
			<Terminal.Prompt
				label="Command"
				value={line}
				onChange={setLine}
				onSubmit={value => {
					setRan(value);
					setLine("kubectl set exam ");
				}}
				initial="kubectl set exam "
				suggestion="kubectl set exam cka --date 2026-12-15"
				comment="Tab fills it in, Enter sets it"
			/>
		</Terminal>
	);
}

function HandleSample() {
	const [height, setHeight] = useState(120);
	return (
		<div className="flex h-64 flex-col justify-end rounded-xl border border-border bg-muted/40">
			<div
				style={{ height }}
				className="relative overflow-hidden rounded-b-xl border-border border-t bg-card px-4 pt-4"
			>
				<ResizeHandle
					label="Resize the panel"
					value={height}
					min={48}
					max={240}
					onChange={setHeight}
					className="absolute inset-x-0 top-0"
				/>
				<span className="text-caption text-muted-foreground">{height}px</span>
			</div>
		</div>
	);
}

function SplitterSample() {
	const area = useRef<HTMLDivElement>(null);
	const [saved, setSaved] = useState(40);
	const column = usePanelSize({
		area,
		saved,
		save: setSaved,
		min: 20,
		max: 80,
		step: 2,
		fromPointer: (x, box) => ((x - box.left) / box.width) * 100,
	});
	return (
		<div ref={area} className="flex h-32 overflow-hidden rounded-xl border border-border">
			<div
				className="bg-card p-3 text-caption text-muted-foreground"
				style={{ width: `${column.size}%` }}
			>
				{Math.round(column.size)}%
			</div>
			<Splitter label="Resize the column" {...column.handle} />
			<div className="flex-1 bg-muted/40" />
		</div>
	);
}

function EntranceDemo() {
	const [run, setRun] = useState(0);
	const score = useCountUp(run ? 82 : 0);
	return (
		<div className="flex flex-col gap-3">
			<Button size="push" variant="push" className="self-start" onClick={() => setRun(n => n + 1)}>
				Play
			</Button>
			<div key={run} className="enter-stagger flex flex-col gap-2">
				<Card padding="md" className="flex items-center gap-3">
					<span className="font-semibold text-display tabular-nums text-success">{score}%</span>
					<Badge variant="success" className="animate-pop animate-delay-750">
						Passed
					</Badge>
				</Card>
				<Card padding="md">enter-stagger: second</Card>
				<Card padding="md">enter-stagger: third</Card>
			</div>
			<div key={`r${run}`} className="flex gap-2">
				<span className="animate-enter rounded-lg bg-fill-quiet px-3 py-2">enter</span>
				<span className="animate-rise animate-delay-200 rounded-lg bg-fill-quiet px-3 py-2">
					rise
				</span>
				<span className="animate-pop animate-delay-400 rounded-lg bg-fill-quiet px-3 py-2">
					pop
				</span>
			</div>
		</div>
	);
}

function FadeDemo() {
	return (
		<div className="grid max-w-xl gap-3">
			<FadeScroll axis="x" className="flex gap-2">
				{Array.from({ length: 14 }, (_, i) => (
					// biome-ignore lint/suspicious/noArrayIndexKey: a fixed sample
					<Card key={i} padding="sm" className="w-32 shrink-0">
						Item {i + 1}
					</Card>
				))}
			</FadeScroll>
			<FadeScroll axis="y" className="h-32 rounded-xl border border-border">
				{Array.from({ length: 12 }, (_, i) => (
					// biome-ignore lint/suspicious/noArrayIndexKey: a fixed sample
					<div key={i} className="border-border border-b px-3 py-1.5 text-sm">
						Row {i + 1}
					</div>
				))}
			</FadeScroll>
		</div>
	);
}
