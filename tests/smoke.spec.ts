import { expect, test } from "@playwright/test"

test("homepage renders the SHAZZ storefront", async ({ page }) => {
  await page.goto("/")

  await expect(page.getByRole("heading", { name: "Explore categories" })).toBeVisible()
  await expect(page.getByRole("img", { name: "SHAZZ" }).first()).toBeVisible()
  await expect(page.getByText("All types of clothing · Wholesale & Retail")).toBeVisible()

  for (const width of [1440, 1920, 1366, 768, 390, 360]) {
    await page.setViewportSize({ width, height: 900 })
    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    )
    expect(hasHorizontalOverflow, `horizontal overflow at ${width}px`).toBe(false)
  }

  await page.setViewportSize({ width: 1366, height: 900 })
  const search = page.getByRole("searchbox", { name: "Search categories" })
  await search.fill("women")
  await page
    .locator("header")
    .getByText("Matching categories")
    .locator("..")
    .getByRole("button", { name: "Women's Fashion", exact: true })
    .click()
  await expect(page.getByRole("heading", { name: "Women's Fashion" })).toBeVisible()

  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole("button", { name: "Open menu" }).click()
  await expect(
    page.locator("header").getByRole("button", { name: "New Arrivals", exact: true })
  ).toBeVisible()
})
