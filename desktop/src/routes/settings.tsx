import type { ReactNode } from "react";
import { Navigate, useNavigate, useParams } from "react-router";
import { AboutSettings } from "@/components/settings/about-settings";
import { AiSettings } from "@/components/settings/ai-settings";
import { AppearanceSettings } from "@/components/settings/appearance-settings";
import { DeskSettings } from "@/components/settings/desk-settings";
import { Group, Row } from "@/components/settings/layout";
import { SETTINGS_GROUPS, SETTINGS_PARTS, type SettingsPart } from "@/components/settings/parts";
import { UpdateSettings } from "@/components/settings/update-group";
import { Screen } from "@/components/shell/screen";
import { useSettings } from "@/stores/settings";

/** Each part's page */
const PAGES: Record<SettingsPart, () => ReactNode> = {
	assistant: () => <AiSettings />,
};

/**
 * The app's settings as macOS apps lay them out: one page of rows, each
 * part with where it stands, that open the part's own page
 * (/settings/<part>), its chevron back to the list. What is short is on
 * the page itself: the theme, the exam desk, updates, the app
 */
export function SettingsRoute() {
	const { part } = useParams();
	const navigate = useNavigate();
	if (!part)
		return (
			<Screen title="Settings" className="gap-8">
				<AppearanceSettings />
				<DeskSettings />
				<PartList />
				<UpdateSettings />
				<AboutSettings />
			</Screen>
		);
	const shown = SETTINGS_PARTS.find(p => p.part === part);
	if (!shown) return <Navigate to="/settings" replace />;
	return (
		<Screen title={shown.label} onBack={() => navigate("/settings")} className="gap-8">
			{PAGES[shown.part]()}
		</Screen>
	);
}

/** The parts, grouped, each row saying where it stands */
function PartList() {
	const navigate = useNavigate();
	const assistant = useSettings(s => s.settings.assistant_enabled);
	const value: Partial<Record<SettingsPart, string>> = {
		assistant: assistant ? "On" : "Off",
	};
	return SETTINGS_GROUPS.map(group => (
		<Group key={group[0].part}>
			{group.map(p => (
				<Row
					key={p.part}
					label={p.label}
					value={value[p.part]}
					onClick={() => navigate(`/settings/${p.part}`)}
				/>
			))}
		</Group>
	));
}
