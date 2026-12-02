import {
	ContextMenuContent,
	ContextMenuItem,
	ContextMenuSeparator,
} from "@ckpro/ui/components/context-menu";
import { useSidebarLayout } from "@/stores/settings";

/**
 * The sidebar's own menu, from a right-click where it has no row (as
 * macOS toolbars and sidebars have): edit it (order, hide, delete, in
 * place), or put its order back. A row's own menu is about that row
 */
export function SidebarMenu({ onEdit }: { onEdit: () => void }) {
	const [layout, setLayout] = useSidebarLayout();
	const arranged = layout.screens.length + layout.pinned.length > 0;
	return (
		<ContextMenuContent>
			<ContextMenuItem onSelect={onEdit}>Edit sidebar…</ContextMenuItem>
			<ContextMenuSeparator />
			<ContextMenuItem disabled={!arranged} onSelect={() => setLayout({ screens: [], pinned: [] })}>
				Reset Order
			</ContextMenuItem>
		</ContextMenuContent>
	);
}
