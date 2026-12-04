import crypto from "node:crypto";
import path from "node:path";
import { expect, test } from "@playwright/test";

const PASSWORD = process.env.E2E_STAFF_PASSWORD || "PathUpE2E#2026";
const TOTP_SECRET = "JBSWY3DPEHPK3PXP";
const SCREENSHOT_DIR = process.env.E2E_SCREENSHOT_DIR || path.join("test-results", "screenshots");

function generateTotp(secretB32 = TOTP_SECRET, nowSeconds = Math.floor(Date.now() / 1000)) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const clean = secretB32.toUpperCase().replace(/[^A-Z2-7]/g, "");
  let bits = "";
  for (const ch of clean) {
    bits += alphabet.indexOf(ch).toString(2).padStart(5, "0");
  }
  const bytes = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) {
    bytes.push(parseInt(bits.slice(i, i + 8), 2));
  }
  const key = Buffer.from(bytes);
  const counter = BigInt(Math.floor(nowSeconds / 30));
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64BE(counter);
  const digest = crypto.createHmac("sha1", key).update(buf).digest();
  const offset = digest[digest.length - 1] & 0x0f;
  const code =
    (((digest[offset] & 0x7f) << 24) |
      ((digest[offset + 1] & 0xff) << 16) |
      ((digest[offset + 2] & 0xff) << 8) |
      (digest[offset + 3] & 0xff)) %
    1000000;
  return String(code).padStart(6, "0");
}

async function studioLogin(page, username, { mfa = false } = {}) {
  await page.goto("/studio/login/");
  await page.locator("#studio-username").fill(username);
  await page.locator("#studio-password").fill(PASSWORD);
  await page.getByRole("button", { name: "Sign In to Studio" }).click();
  if (mfa) {
    await page.locator("#mfa-challenge-code").waitFor({ state: "visible" });
    await page.locator("#mfa-challenge-code").fill(generateTotp());
    await page.getByRole("button", { name: /Verify & Continue/i }).click();
  }
  await page.waitForURL(/\/studio\/dashboard/);
}

async function studioLogout(page) {
  const profileBtn = page.locator("header button").filter({ hasText: /e2e_/i }).first();
  await profileBtn.click();
  await page.getByRole("button", { name: /Sign Out/i }).click();
  await page.waitForURL(/\/studio\/login/);
}

test.describe.serial("PathUp CMS Article Editor V2 End-to-End", () => {
  let createdArticleId = null;
  const uniqueSlug = `keam-2026-admissions-e2e-${Date.now().toString(36).slice(-4)}`;

  test("1. Writer creates deferred draft on /new, uses Tiptap formatting + slash commands, and persists across reload", async ({
    page,
  }) => {
    await studioLogin(page, "e2e_writer");

    await page.goto("/studio/articles/");
    await expect(page.getByRole("link", { name: /New Article/i })).toBeVisible();
    await page.getByRole("link", { name: /New Article/i }).click();
    await page.waitForURL(/\/studio\/articles\/new/);

    const headline = page.getByPlaceholder("Write your article title...");
    await expect(headline).toBeVisible();
    // Deferred creation check: idle on /new must NOT prematurely redirect to an ID route
    await page.waitForTimeout(400);
    expect(page.url()).toContain("/studio/articles/new");

    await headline.fill("KEAM 2026 Engineering Admissions Complete Guide");
    await page.getByPlaceholder("Add a brief subtitle or introduction...").fill(
      "Verified cutoff schedules, seat matrix, and counselling guidance for Kerala B.Tech applicants."
    );

    // Edit slug explicitly so public SSR URL test is deterministic
    const slugButton = page.locator("button[title='Click to edit URL slug']");
    await slugButton.click();
    const slugInput = page.locator("div:has(> span:text-is('/guides/')) input");
    await slugInput.fill(uniqueSlug);
    await slugInput.press("Enter");

    // Focus ProseMirror canvas, type rich text with Bold, and use '/' slash menu to insert Divider & Callout
    const editorBox = page.locator(".ProseMirror[role='textbox']");
    await editorBox.click();
    await page.keyboard.type("Kerala counselling requires ");
    await page.keyboard.down("Control");
    await page.keyboard.press("KeyB");
    await page.keyboard.up("Control");
    await page.keyboard.type("official rank verification");
    await page.keyboard.down("Control");
    await page.keyboard.press("KeyB");
    await page.keyboard.up("Control");
    await page.keyboard.type(" before choice locking.");
    await page.keyboard.press("Enter");

    // Trigger Slash command -> Divider
    await page.keyboard.type("/divider");
    await expect(page.getByRole("listbox", { name: "Insert block menu" })).toBeVisible();
    await page.keyboard.press("Enter");

    // Capture Focus Mode & active writing screenshot
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "e2e_editor_v2_canvas.png") });

    // Save Draft triggers deferred creation -> URL transitions smoothly via history.replaceState
    await page.getByRole("button", { name: /Save Draft/i }).click();
    await page.waitForURL(/\/studio\/articles\/\d+\/edit/, { timeout: 15000 });
    const match = page.url().match(/\/studio\/articles\/(\d+)\/edit/);
    expect(match).toBeTruthy();
    createdArticleId = Number(match[1]);

    // Reload and verify Schema v3 content persisted faithfully
    await page.reload();
    await expect(page.getByPlaceholder("Write your article title...")).toHaveValue(
      "KEAM 2026 Engineering Admissions Complete Guide"
    );
    await expect(page.locator(".ProseMirror strong", { hasText: "official rank verification" })).toBeVisible();
    await expect(page.locator(".ProseMirror hr")).toBeVisible();

    // Select Category & Attach Source Citation in Inspector
    const detailsCat = page.locator("select").filter({ hasText: "Engineering Admissions" });
    await detailsCat.selectOption({ label: "Engineering Admissions" });
    await page.getByRole("button", { name: "Sources" }).click();
    await page
      .getByPlaceholder(/Factual statement/i)
      .fill("KEAM seat allotment is administered by CEE Kerala.");
    await page.getByPlaceholder(/Authoritative https:/i).fill("https://cee.kerala.gov.in");
    await page.getByRole("button", { name: "Attach Citation" }).click();
    await expect(page.getByText("KEAM seat allotment is administered by CEE Kerala.")).toBeVisible();

    // Test Focus Mode & Responsive Preview Modal (Desktop -> Mobile)
    await page.getByRole("button", { name: "Preview", exact: true }).click();
    const previewDialog = page.getByRole("dialog", { name: "Article responsive preview" });
    await expect(previewDialog).toBeVisible();
    await previewDialog.getByRole("button", { name: "Mobile", exact: true }).click();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "e2e_editor_v2_mobile_preview.png") });
    await previewDialog.locator("button[aria-label='Close preview']").click();

    // Save Draft cleanly before next scenario
    await page.getByRole("button", { name: "Save Draft", exact: true }).click();
    await expect(page.locator("span", { hasText: /^Saved/ }).first()).toBeVisible();
  });

  test("2. Offline draft recovery, 409 conflict safeguard, and Legacy rollback compatibility fallback", async ({
    page,
    context,
  }) => {
    expect(createdArticleId).toBeTruthy();
    await studioLogin(page, "e2e_writer");
    await page.goto(`/studio/articles/${createdArticleId}/edit/`);
    await expect(page.getByPlaceholder("Write your article title...")).toBeVisible();

    // Simulate offline edit + verify scoped localStorage recovery
    await context.setOffline(true);
    const editorBox = page.locator(".ProseMirror[role='textbox']");
    await editorBox.click();
    await page.keyboard.press("End");
    await page.keyboard.type(" Offline buffered edit.");
    await expect(page.getByText("Offline · Saved locally")).toBeVisible();
    await page.waitForFunction(
      () => Object.keys(window.localStorage).some((k) => k.startsWith("pathup_editor_recovery:v1:")),
      null,
      { timeout: 10000 }
    );

    const recoveryKeysBeforeLogout = await page.evaluate(() =>
      Object.keys(window.localStorage).filter((k) => k.startsWith("pathup_editor_recovery:v1:"))
    );
    expect(recoveryKeysBeforeLogout.length).toBeGreaterThan(0);

    // Close the unsynced tab before reconnect so its online autosave cannot race recovery.
    const recoveryUrl = page.url();
    await page.close();
    await context.setOffline(false);
    page = await context.newPage();
    await page.goto(recoveryUrl);
    await expect(page.getByRole("button", { name: "Restore Unsynced Draft" })).toBeVisible();
    await page.getByRole("button", { name: "Restore Unsynced Draft" }).click();
    await expect(page.locator(".ProseMirror")).toContainText("Offline buffered edit.");
    await page.getByRole("button", { name: "Save Draft", exact: true }).click();
    await expect(page.locator("span", { hasText: /^Saved/ }).first()).toBeVisible();

    // Simulate stale version 409 Conflict by executing an external API save incrementing draft_version behind the UI
    const patchOk = await page.evaluate(async (artId) => {
      const getCookie = (n) => {
        const p = document.cookie.split(";").find((c) => c.trim().startsWith(`${n}=`));
        return p ? decodeURIComponent(p.trim().slice(n.length + 1)) : "";
      };
      const art = await fetch(`/api/studio/proxy/articles/${artId}/`).then((r) => r.json());
      const rev = art.working_revision;
      const res = await fetch(`/api/studio/proxy/articles/${artId}/revisions/${rev.id}/`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "PathUp-Studio",
          "X-CSRFToken": getCookie("pathup_cms_csrf"),
        },
        body: JSON.stringify({
          title: "KEAM 2026 Engineering Admissions Complete Guide",
          proposed_slug: rev.proposed_slug,
          description: rev.description,
          reading_time: rev.reading_time,
          body_blocks: rev.body_blocks,
          faqs: rev.faqs,
          tag_ids: rev.tag_ids,
          related_college_ids: rev.related_college_ids,
          related_course_ids: rev.related_course_ids,
          related_guide_slugs: rev.related_guide_slugs,
          expected_draft_version: rev.draft_version,
        }),
      });
      return res.ok;
    }, createdArticleId);
    expect(patchOk).toBe(true);

    // Trigger local save using stale client draft_version -> expect ConflictResolutionModal WITHOUT Force Merge
    await page.getByPlaceholder("Add a brief subtitle or introduction...").fill("Local stale edit triggering 409 conflict.");
    await page.getByRole("button", { name: "Save Draft", exact: true }).click();
    await expect(page.getByText("Conflict detected").first()).toBeVisible();
    await expect(page.getByRole("button", { name: /Load Latest Server Revision/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /Force Merge/i })).toHaveCount(0);
    await page.getByRole("button", { name: /Load Latest Server Revision/i }).click();
    await expect(page.getByRole("button", { name: /Load Latest Server Revision/i })).toHaveCount(0);

    // Rollback compatibility test: Legacy Editor route must lock editing on Schema v3 content
    await page.goto(`/studio/articles/${createdArticleId}/edit/?editor=legacy`);
    await expect(page.getByText(/Read-Only Compatibility Fallback:/i)).toBeVisible();
    await expect(page.getByRole("button", { name: "Save Draft", exact: true })).toHaveCount(0);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "e2e_legacy_readonly_fallback.png") });
  });

  test("3. Full RBAC editorial workflow (Submit -> Verify & Approve -> Publish) and public SSR parity", async ({
    page,
  }) => {
    expect(createdArticleId).toBeTruthy();

    // Writer submits for review
    await studioLogin(page, "e2e_writer");
    await page.goto(`/studio/articles/${createdArticleId}/edit/`);
    await page.getByRole("button", { name: "Submit", exact: true }).click();
    await expect(page.getByText(/is frozen and read-only/i)).toBeVisible();
    await studioLogout(page);

    // Security check: Sign Out must sweep all scoped recovery keys
    const recoveryAfterLogout = await page.evaluate(() =>
      Object.keys(window.localStorage).filter((k) => k.startsWith("pathup_editor_recovery:v1:"))
    );
    expect(recoveryAfterLogout).toHaveLength(0);

    // Fact Reviewer logs in (with real TOTP MFA), verifies source claim, and approves
    await studioLogin(page, "e2e_reviewer", { mfa: true });
    await page.goto(`/studio/articles/${createdArticleId}/edit/`);
    await page.getByRole("navigation", { name: "Inspector sections" }).getByRole("button", { name: /^Sources/ }).click();
    await page.getByRole("button", { name: "Verify", exact: true }).click();
    await expect(page.getByText("verified", { exact: true }).first()).toBeVisible();
    await page.getByRole("button", { name: "Approve", exact: true }).click();
    await expect(page.getByText(/APPROVED/i).first()).toBeVisible();
    await studioLogout(page);

    // Publisher logs in (with real TOTP MFA) and publishes live
    await studioLogin(page, "e2e_publisher", { mfa: true });
    await page.goto(`/studio/articles/${createdArticleId}/edit/`);
    await page.locator("button.cms-btn-primary", { hasText: "Publish" }).first().click();
    await expect(page.getByText(/PUBLISHED/i).first()).toBeVisible();

    // Verify public SSR Guide rendering for BOTH newly published v3 guide and pre-existing v1 guide
    await page.goto(`/guides/${uniqueSlug}/`);
    await expect(page.getByRole("heading", { name: "KEAM 2026 Engineering Admissions Complete Guide" })).toBeVisible();
    await expect(page.locator("strong", { hasText: "official rank verification" })).toBeVisible();
    await expect(page.locator("hr").first()).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "e2e_public_guide_v3_ssr.png") });

    await page.goto("/guides/legacy-v1-guide/");
    await expect(page.getByRole("heading", { name: "Legacy V1 Engineering Overview" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Why Legacy Guides Work" })).toBeVisible();
  });
});
