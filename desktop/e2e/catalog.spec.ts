import { calls, launch, sample } from "./backend";
import { expect, test } from "./fixture";

const exam = "/exams?exam=cka-001";

test("an exam starts in either mode", async ({ page }) => {
	await launch(page, exam, { start_exam: null });
	await expect(page.getByRole("heading", { name: "Core Concepts" })).toBeVisible();
	// Its memory as a badge, its words for screen readers and on hover
	await expect(page.getByText("4.0 GB of 5.8 GB")).toBeVisible();
	await expect(page.getByText("Needs ~4.0 GB of Docker's 5.8 GB")).toBeAttached();
	await page.getByRole("button", { name: "Practice", exact: true }).click();
	await page.getByRole("button", { name: "Start exam" }).click();
	expect(await calls(page, "start_exam")).toEqual([
		{ id: "cka-001", mode: "practice", replace: false },
		{ id: "cka-001", mode: "exam", replace: false },
	]);
});

test("clusters that exist already are replaced only once the candidate says so", async ({
	page,
}) => {
	await launch(page, exam, {
		start_exam: {
			$error: {
				code: "clusters_exist",
				message: "cluster k8s already exists; starting the exam replaces it",
			},
		},
	});
	await page.getByRole("button", { name: "Start exam" }).click();
	await expect(
		page.getByText("cluster k8s already exists; starting the exam replaces it")
	).toBeVisible();
	await page.getByRole("button", { name: "Cancel" }).click();
	await expect(page.getByText("cluster k8s already exists")).toHaveCount(0);

	await page.getByRole("button", { name: "Start exam" }).click();
	await page.getByRole("button", { name: "Replace and start" }).click();
	expect((await calls(page, "start_exam")).at(-1)).toEqual({
		id: "cka-001",
		mode: "exam",
		replace: true,
	});
});

test("an exam that cannot start says why", async ({ page }) => {
	await launch(page, exam, {
		start_exam: { $error: { code: "invalid", message: "Not enough memory: the exam needs 4 GB" } },
	});
	await page.getByRole("button", { name: "Start exam" }).click();
	await expect(page.getByText("Not enough memory: the exam needs 4 GB")).toBeVisible();
});

test("without Docker an exam cannot start", async ({ page }) => {
	await launch(page, exam, {
		env_state: { docker: { state: "down", reason: "no engine answers" }, clusters: [], issues: [] },
	});
	await expect(page.getByRole("button", { name: "Start exam" })).toBeDisabled();
	await expect(page.getByRole("button", { name: "Practice", exact: true })).toBeDisabled();
});

test("the library lists a certification's exams, filtered, and opens one", async ({ page }) => {
	await launch(page, "/exams");
	// Opens on the certification aimed at (CKA), a tab each
	const tabs = page.getByRole("radiogroup", { name: "Certification" });
	await expect(tabs.getByRole("radio", { name: /CKA/ }).first()).toBeChecked();
	await expect(
		page.getByRole("button", { name: "Open CKA Practice Lab - Core Concepts" })
	).toBeVisible();
	await expect(page.getByRole("button", { name: /^Open CKS/ })).toHaveCount(0);
	// The filters say how many each keeps; the certification's day in a line
	await expect(page.getByRole("button", { name: /^All \d+$/ })).toBeVisible();
	await expect(page.getByRole("button", { name: /^Not tried \d+$/ })).toBeVisible();
	await expect(page.getByText(/^CKA exam in \d+ days/)).toBeVisible();
	// Below the pass line only, then searched
	await page.getByRole("button", { name: "Below pass" }).click();
	await expect(
		page.getByRole("button", { name: "Open CKA Practice Lab - Core Concepts" })
	).toHaveCount(0);
	await page.getByRole("button", { name: /^All \d+$/ }).click();
	await page.getByRole("searchbox", { name: "Search exams" }).fill("helm");
	await expect(page.getByRole("button", { name: /^Open / })).toHaveCount(1);
	// Another certification, then an exam
	await tabs.getByRole("radio", { name: /CKS/ }).click();
	await page
		.getByRole("button", { name: "Open CKS Practice Lab - Kubernetes Security Essentials" })
		.click();
	await expect(page.getByRole("heading", { name: "Kubernetes Security Essentials" })).toBeVisible();
});

test("questions picked on an exam's page are practised together", async ({ page }) => {
	await launch(page, exam, { start_set: null });
	// Under their domains, the heaviest first
	// Named as the curriculum writes them
	await expect(page.getByRole("region", { name: "Services & Networking" })).toBeVisible();
	const storage = page.getByRole("region", { name: "Storage" });
	await expect(storage.getByText("Storage Setup")).toBeVisible();
	await expect(page.getByRole("region", { name: "Questions picked" })).toBeHidden();
	await page.getByRole("checkbox", { name: /Storage Setup/ }).check();
	await page.getByRole("checkbox", { name: /Network Policy/ }).check();
	const bar = page.getByRole("region", { name: "Questions picked" });
	await expect(bar).toContainText("2 questions");
	await bar.getByRole("button", { name: "Practise these" }).click();
	const [call] = await calls(page, "start_set");
	expect(call).toEqual({
		examId: "cka-001",
		questionIds: [expect.stringContaining("storage"), expect.stringContaining("network")],
		replace: false,
	});
});

test("a domain is picked whole and let go, and picks are cleared", async ({ page }) => {
	await launch(page, exam, { start_set: null });
	const bar = page.getByRole("region", { name: "Questions picked" });
	await page.getByRole("button", { name: "Pick all of Storage" }).click();
	await expect(bar).toContainText("question");
	await page.getByRole("button", { name: "Pick none of Storage" }).click();
	await expect(bar).toBeHidden();
	await page.getByRole("checkbox", { name: /Storage Setup/ }).check();
	await page.getByRole("button", { name: "Clear" }).click();
	await expect(page.getByRole("region", { name: "Questions picked" })).toBeHidden();
	// Nothing failed in the sample's attempts: nothing to retry
	await expect(page.getByRole("button", { name: /^Retry the/ })).toHaveCount(0);
});

test("a paused attempt resumes from its exam, and no other starts meanwhile", async ({ page }) => {
	const paused = {
		phase: "paused",
		attempt: {
			id: "a1",
			exam_id: "cka-001",
			title: "CKA Practice Lab - Core Concepts",
			certification: "cka",
			mode: "practice",
			pass_score: 66,
			clusters: ["k8s"],
			questions: [],
		},
		worked: 1_238_000,
		left: null,
	};
	await launch(page, exam, { exam_state: paused, resume_exam: null, start_exam: null });
	// Its own exam: Resume in its mode's place, the other mode held
	await expect(
		page.getByText("Practice paused, 00:20:38 spent: one attempt at a time")
	).toBeVisible();
	await expect(page.getByRole("button", { name: "Start exam" })).toBeDisabled();
	await expect(page.getByRole("button", { name: "Practice", exact: true })).toHaveCount(0);
	await page.getByRole("main").getByRole("button", { name: "Resume" }).click();
	expect(await calls(page, "resume_exam")).toHaveLength(1);

	// Another exam: a note, no buttons; the sidebar's card resumes or closes it
	await page.getByRole("button", { name: "Back" }).click();
	await page
		.getByRole("button", { name: "Open CKA Practice Lab - Advanced Administration" })
		.click();
	await expect(
		page.getByText(/practice is paused, 00:20:38 spent: one attempt at a time/)
	).toBeVisible();
	await expect(page.getByRole("main").getByRole("button", { name: "Resume" })).toHaveCount(0);
	await expect(page.getByRole("button", { name: "Practice", exact: true })).toBeDisabled();
	const card = page.getByRole("region", { name: "Paused practice" });
	await expect(card.getByRole("button", { name: "Resume" })).toBeVisible();
	await expect(card.getByRole("button", { name: "Close…" })).toBeVisible();
	expect(await calls(page, "start_exam")).toHaveLength(0);
});

test("an exam's questions failed the last time are retried in one go", async ({ page }) => {
	const failed = sample.exams[0].question_list[0];
	const attempt = {
		...sample.history[0],
		attempt_id: "f1",
		result: {
			...sample.history[0].result,
			questions: [
				{
					id: failed.id,
					title: failed.title,
					points: 0,
					max_points: 1,
					checks: [{ name: "it runs", weight: 1, passed: false, detail: "" }],
				},
			],
		},
	};
	await launch(page, `/exams?exam=${sample.exams[0].id}`, {
		exam_history: [attempt, ...sample.history],
		start_set: null,
	});
	await page.getByRole("button", { name: "Retry the one failed" }).click();
	expect(await calls(page, "start_set")).toEqual([
		{ examId: sample.exams[0].id, questionIds: [failed.id], replace: false },
	]);
});
