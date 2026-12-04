import { test, expect } from "@playwright/test";

test.describe("Business Public Site, Private Internship Isolation & Security", () => {
  test("homepage is 100% business-focused with no public internship or signup links", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: /Building Digital Experiences/i })
    ).toBeVisible();
    await expect(page.getByText(/Powering Digital Growth/i)).toBeVisible();
    await expect(page.getByRole("link", { name: /Explore Our Services/i }).first()).toBeVisible();
    await expect(page.getByRole("link", { name: /View Our Work/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /Get a Quote/i }).first()).toBeVisible();

    // Ensure removed items are NOT present on public navigation or hero
    await expect(page.getByRole("link", { name: /^Internships$/i })).toHaveCount(0);
    await expect(page.getByRole("link", { name: /Explore Internships/i })).toHaveCount(0);
    await expect(page.getByRole("link", { name: /^Sign In$/i })).toHaveCount(0);
    await expect(page.getByRole("link", { name: /Apply Now/i })).toHaveCount(0);

    // Ensure no horizontal overflow on desktop or mobile
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(overflow).toBe(false);
  });

  test("mobile liquid glass menu opens, shows Get a Quote, and dismisses with Escape", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "Mobile viewport check");
    await page.goto("/");
    const menuBtn = page.getByRole("button", { name: /Open navigation menu/i });
    await expect(menuBtn).toBeVisible();
    await menuBtn.click();
    const dialog = page.getByRole("dialog", { name: /Mobile Navigation Menu/i });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("link", { name: /Get a Quote/i })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  });

  test("services and dynamic service detail pages load cleanly", async ({ page }) => {
    await page.goto("/services");
    await expect(
      page.getByRole("heading", { name: /Technology, Creativity & Automation/i })
    ).toBeVisible();
    await page.getByRole("link", { name: /Explore Service/i }).first().click();
    await expect(page).toHaveURL(/\/services\/.+/);
    await expect(page.getByRole("link", { name: /Request Quotation/i })).toBeVisible();
  });

  test("redesigned public sections and routes render without horizontal overflow", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: /One Studio\. Endless Possibilities\./i }).first()).toBeVisible();
    await expect(page.getByRole("heading", { name: /From the First Idea to the Final Impact\./i })).toBeVisible();
    await expect(page.getByRole("heading", { name: /Ideas Made Real\./i })).toBeVisible();
    await expect(page.getByRole("heading", { name: /Different by Design\./i })).toBeVisible();

    // Exactly one global background1 video mounted upfront; background2 lazy-loads only when scrolled into view
    await expect(page.locator('video source[src="/videos/background1.mp4"]')).toHaveCount(1);
    await expect(page.locator('video source[src="/videos/background2.mp4"]')).toHaveCount(0);

    const orbitHeading = page.getByRole("heading", { name: /Core Technology Architecture/i });
    await orbitHeading.scrollIntoViewIfNeeded();
    await expect(page.locator('video source[src="/videos/background2.mp4"]')).toHaveCount(1);

    for (const route of ["/projects", "/about", "/contact", "/services"]) {
      await page.goto(route);
      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth
      );
      expect(hasOverflow, `Horizontal overflow on ${route}`).toBe(false);
    }
  });

  test("public internship and registration routes are removed from public website", async ({
    page,
  }) => {
    const resIntern = await page.goto("/internships");
    expect(resIntern?.status()).toBe(404);

    const resReg = await page.goto("/register");
    expect(resReg?.status()).toBe(404);
  });

  test("campaign application route blocks missing or invalid tokens", async ({ page }) => {
    await page.goto("/apply");
    await expect(
      page.getByRole("heading", { name: /Campaign Invitation Required/i })
    ).toBeVisible();

    await page.goto("/apply/invalid-token-xyz");
    await expect(
      page.getByRole("heading", { name: /Campaign Link Unavailable|Database Not Configured/i })
    ).toBeVisible();
  });

  test("private intern login has Intern ID and Password with no public signup", async ({
    page,
  }) => {
    await page.goto("/intern/login");
    await expect(page.getByRole("heading", { name: /Welcome to Intern Portal/i })).toBeVisible();
    await expect(page.getByLabel("Intern ID")).toBeVisible();
    await expect(page.getByLabel("Password")).toBeVisible();
    await expect(page.getByRole("button", { name: /Secure Sign In/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /Create Account|Register/i })).toHaveCount(0);
  });

  test("public verification page works via direct URL", async ({ page }) => {
    await page.goto("/verify");
    await page.getByLabel("Certificate Verification ID").fill("TW-INVALID-0000");
    await page.getByRole("button", { name: /Verify/i }).click();
    await expect(page).toHaveURL(/\/verify\/TW-INVALID-0000/);
    await expect(page.getByRole("heading", { name: /Credential Not Found/i })).toBeVisible();
  });

  test("unauthenticated access to intern and admin portals redirects to private login", async ({
    page,
  }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/intern\/login/);

    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin\/login/);
  });

  test("SEO endpoints disallow private routes and exclude removed internship pages", async ({
    request,
  }) => {
    const robots = await request.get("/robots.txt");
    expect(robots.status()).toBe(200);
    const robotsText = await robots.text();
    expect(robotsText).toContain("Disallow: /apply");
    expect(robotsText).toContain("Disallow: /intern");
    expect(robotsText).toContain("Disallow: /dashboard");
    expect(robotsText).toContain("Disallow: /admin");

    const sitemap = await request.get("/sitemap.xml");
    expect(sitemap.status()).toBe(200);
    const sitemapText = await sitemap.text();
    expect(sitemapText).toContain("/services/website-development");
    expect(sitemapText).not.toContain("/internships");
  });
});
