import { calls, launch } from "./backend";
import { expect, test } from "./fixture";

const exam = "/exams?exam=cka-001";

test("an exam starts in either mode", async ({ page }) => {
	await launch(page, exam, { start_exam: null });
	await expect(
		page.getByRole("heading", { name: "CKA Practice Lab - Core Concepts" })
	).toBeVisible();
	await expect(page.getByText("Needs ~4.0 GB of Docker's 5.8 GB")).toBeVisible();
	await page.getByRole("button", { name: "Start practice" }).click();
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
	await expect(page.getByRole("button", { name: "Start practice" })).toBeDisabled();
});

test("the sidebar opens each exam of the catalog", async ({ page }) => {
	await launch(page, "/exams");
	await page.getByRole("button", { name: /^Kubernetes Security Essentials/ }).click();
	await expect(
		page.getByRole("heading", { name: "CKS Practice Lab - Kubernetes Security Essentials" })
	).toBeVisible();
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
	await expect(page.getByText("Paused, 00:20:38 spent")).toBeVisible();
	await expect(page.getByRole("button", { name: "Start exam" })).toBeDisabled();
	await expect(page.getByRole("button", { name: "Start practice" })).toHaveCount(0);
	await page.getByRole("main").getByRole("button", { name: "Resume" }).click();
	expect(await calls(page, "resume_exam")).toHaveLength(1);

	// Another exam: a note, no buttons; the sidebar's card resumes or closes it
	await page.getByRole("button", { name: /^Advanced Administration/ }).click();
	await expect(
		page.getByText(/practice is paused, 00:20:38 spent: one attempt at a time/)
	).toBeVisible();
	await expect(page.getByRole("main").getByRole("button", { name: "Resume" })).toHaveCount(0);
	await expect(page.getByRole("button", { name: "Start practice" })).toBeDisabled();
	const card = page.getByRole("region", { name: "Paused practice" });
	await expect(card.getByRole("button", { name: "Resume" })).toBeVisible();
	await expect(card.getByRole("button", { name: "Close…" })).toBeVisible();
	expect(await calls(page, "start_exam")).toHaveLength(0);
});
