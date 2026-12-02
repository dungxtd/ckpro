import { Chip } from "@ckpro/ui/components/chip";
import { Input } from "@ckpro/ui/components/input";

/** A list's search field and its filters, one picked (as chips), each
 * with how many it keeps (`count`): the figures are the filters' own, as
 * GitHub's Open and Closed */
export function Filters<T extends string>({
	search,
	query,
	onQuery,
	options,
	value,
	onChange,
}: {
	/** What is searched: the field's name and hint */
	search: string;
	query: string;
	onQuery: (query: string) => void;
	options: { value: T; label: string; count?: number }[];
	value: T;
	onChange: (value: T) => void;
}) {
	return (
		<div className="flex flex-wrap items-center gap-2">
			<Input
				type="search"
				aria-label={search}
				placeholder={search}
				className="h-8 w-56"
				value={query}
				onChange={e => onQuery(e.target.value)}
			/>
			{options.map(o => (
				<Chip
					key={o.value}
					selected={value === o.value}
					aria-pressed={value === o.value}
					onClick={() => onChange(o.value)}
				>
					{o.label}
					{o.count !== undefined && (
						<span className="font-normal tabular-nums opacity-70">{o.count}</span>
					)}
				</Chip>
			))}
		</div>
	);
}
