import { test, expect } from "@playwright/test";
test("administrator can create, assign, comment and resolve a ticket", async ({
  page,
}) => {
  const title = "E2E network connection issue " + Date.now();
  await page.goto("/");
  await page.getByRole("button", { name: "Administrator" }).click();
  await expect(
    page.getByRole("heading", { name: /Good .*Alex/ }),
  ).toBeVisible();
  await page.getByRole("button", { name: "New ticket", exact: true }).click();
  await page.getByLabel("Subject").fill(title);
  await page.getByLabel("Category").selectOption("Network");
  await page
    .getByRole("form", { name: "New ticket" })
    .getByLabel("Priority")
    .selectOption("Urgent");
  await page
    .getByLabel("Description")
    .fill("Automated test: network connection drops after login.");
  await page
    .getByRole("button", { name: "Create ticket", exact: true })
    .click();
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  await page
    .getByRole("complementary", { name: "Ticket details" })
    .getByLabel("Status")
    .selectOption("Resolved");
  await page.getByLabel("Assigned to").selectOption({ label: "Jamie Reed" });
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(
    page.getByText("Status: Open → Resolved", { exact: false }),
  ).toBeVisible();
  await page
    .getByLabel("Add a comment")
    .fill("Confirmed: the connection is stable.");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(
    page.getByText("Confirmed: the connection is stable.", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Close details" }).click();
  await page.getByRole("button", { name: "All tickets" }).first().click();
  await page.getByRole("textbox", { name: "Search tickets" }).fill(title);
  await expect(page.getByRole("row").filter({ hasText: title })).toHaveCount(1);
});
test("requester sees their own tickets and cannot manage access", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Requester", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: /Good .*Sofia/ }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Team & access" })).toHaveCount(
    0,
  );
  await expect(
    page.getByText("Access request for shared drive", { exact: true }),
  ).toHaveCount(0);
  await page
    .getByText("Laptop cannot connect to office Wi-Fi", { exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Manage ticket" }),
  ).toHaveCount(0);
});
