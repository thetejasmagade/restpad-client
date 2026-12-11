import {
  addColumn,
  chooseType,
  column,
  generate,
  previewValues,
} from "./api-builder";
import { test, expect, signIn } from "./fixtures";

const EMAIL = "ada@example.com";
const PASSWORD = "old-password-1";

test.beforeEach(async ({ page, supabase }) => {
  await supabase.createAccount(EMAIL, PASSWORD);
  await signIn(page, EMAIL, PASSWORD);
  await page.goto("/app/api-builder");
  await expect(page.getByRole("table")).toBeVisible();
});

test.describe("the preview", () => {
  test("a column is blank until it has a datatype", async ({ page }) => {
    const blank = Array(20).fill("");
    expect(await previewValues(page, 1)).toEqual(blank);

    await chooseType(page, 1, "String");
    for (const value of await previewValues(page, 1)) {
      expect(value).not.toBe("");
    }

    // Choosing the same datatype again clears it.
    await chooseType(page, 1, "String");
    expect(await previewValues(page, 1)).toEqual(blank);
  });

  test("numbers and booleans are real values", async ({ page }) => {
    await chooseType(page, 1, "Number");
    for (const value of await previewValues(page, 1)) {
      // Text such as "12.50" would not survive the round trip.
      expect(value).toBe(String(Number(value)));
    }

    await chooseType(page, 1, "Boolean");
    for (const value of await previewValues(page, 1)) {
      expect(["true", "false"]).toContain(value);
    }
  });

  test("values change only with their own column's datatype", async ({
    page,
  }) => {
    await chooseType(page, 1, "String");
    const names = await previewValues(page, 1);

    await column(page, 1).title.fill("Full Name");
    await expect(
      page.getByRole("columnheader", { name: "FULL NAME" })
    ).toBeVisible();
    await addColumn(page);
    await chooseType(page, 2, "Number");
    expect(await previewValues(page, 1)).toEqual(names);

    const numbers = await previewValues(page, 2);
    await chooseType(page, 1, "Number");
    expect(await previewValues(page, 1)).not.toEqual(names);
    expect(await previewValues(page, 2)).toEqual(numbers);
  });
});

test.describe("datatypes", () => {
  test("presets fill the preview with matching values", async ({ page }) => {
    await chooseType(page, 1, "Email");
    for (const value of await previewValues(page, 1)) {
      expect(value).toMatch(/^[^@\s]+@[^@\s]+\.[a-z]+$/);
    }
    await expect(column(page, 1).datatype).toHaveText("Email");

    await chooseType(page, 1, "Age");
    for (const value of await previewValues(page, 1)) {
      expect(Number.isInteger(Number(value))).toBe(true);
      expect(Number(value)).toBeGreaterThanOrEqual(18);
      expect(Number(value)).toBeLessThanOrEqual(90);
    }
  });

  test("the search finds datatypes by name, group and type", async ({
    page,
  }) => {
    await column(page, 1).datatype.click();
    await page.keyboard.type("date");
    await expect(page.getByRole("option")).toHaveText([
      "Date of birth",
      "Date",
      "Date and time",
      "Future date",
      "Unix timestamp",
    ].map((name) => new RegExp(`^${name}`)));
    await page.keyboard.press("Escape");
  });
});

test.describe("column errors", () => {
  test("every column needs a datatype", async ({ page }) => {
    const { datatype } = column(page, 1);
    await expect(datatype).toHaveAccessibleDescription("");

    await generate(page);
    await expect(datatype).toHaveAccessibleDescription("Choose a datatype.");
    await expect(datatype).toBeFocused();

    await chooseType(page, 1, "String");
    await expect(datatype).toHaveAccessibleDescription("");
  });

  test("every column needs a title that makes a key", async ({ page }) => {
    const { title } = column(page, 1);
    await chooseType(page, 1, "String");

    await title.fill("   ");
    await generate(page);
    await expect(title).toHaveAccessibleDescription("Enter a title.");
    await expect(title).toBeFocused();

    await title.fill("!!!");
    await expect(title).toHaveAccessibleDescription(
      "Use at least one letter (A-Z) or digit."
    );

    await title.fill("Price (USD)");
    await expect(title).toHaveAccessibleDescription("");
  });

  test("no title can become id", async ({ page }) => {
    const { title } = column(page, 1);
    for (const name of ["id", " ID ", "#id!"]) {
      await title.fill(name);
      await generate(page);
      await expect(title).toHaveAccessibleDescription(
        'Every record already has an "id". Use another title.'
      );
    }
  });

  test("no two titles can make the same key", async ({ page }) => {
    await addColumn(page);
    await chooseType(page, 1, "String");
    await chooseType(page, 2, "Number");

    for (const [first, second, key] of [
      ["First Name", "firstName", "first_name"],
      [" Column 1 ", "column-1", "column_1"],
      ["URL", "url", "url"],
      ["Line2Text", "line2 text", "line2_text"],
    ]) {
      await column(page, 1).title.fill(first);
      await column(page, 2).title.fill(second);
      await generate(page);
      for (const position of [1, 2]) {
        await expect(column(page, position).title).toHaveAccessibleDescription(
          `Another column also becomes "${key}". Use another title.`
        );
      }
    }

    await column(page, 2).title.fill("Something else");
    for (const position of [1, 2]) {
      await expect(column(page, position).title).toHaveAccessibleDescription(
        ""
      );
    }
  });
});

test.describe("adding and removing columns", () => {
  test("removing a column leaves the others as they were", async ({ page }) => {
    await addColumn(page);
    await addColumn(page);
    await chooseType(page, 1, "String");
    await chooseType(page, 3, "Number");
    const names = await previewValues(page, 1);
    const numbers = await previewValues(page, 3);

    await column(page, 2).remove.click();
    await expect(column(page, 3).group).toBeHidden();
    await expect(column(page, 1).title).toHaveValue("Column 1");
    await expect(column(page, 2).title).toHaveValue("Column 3");
    expect(await previewValues(page, 1)).toEqual(names);
    expect(await previewValues(page, 2)).toEqual(numbers);

    // A new column's title doesn't repeat one that is still there.
    await addColumn(page);
    await expect(column(page, 3).title).toHaveValue("Column 4");

    await column(page, 3).remove.click();
    await column(page, 1).remove.click();
    await expect(column(page, 1).title).toHaveValue("Column 3");
    await expect(column(page, 1).remove).toBeDisabled();
  });

  test("there can be at most 20 columns", async ({ page }) => {
    const add = page.getByRole("button", { name: "Add New Column" });
    const message = page.getByText("You've reached the limit of 20 columns.");
    for (let count = 1; count < 20; count++) {
      await expect(message).toBeHidden();
      await add.click();
    }
    await expect(column(page, 20).group).toBeVisible();
    await expect(message).toBeVisible();
    await expect(add).toBeDisabled();

    await column(page, 20).remove.click();
    await expect(message).toBeHidden();
    await expect(add).toBeEnabled();
  });
});

test("datatypes chosen before the sample data loads fill in, and Generate waits for them", async ({
  page,
}) => {
  // Hold back the sample data library, as a slow connection would.
  let release!: () => void;
  const held = new Promise<void>((resolve) => (release = resolve));
  let requested = false;
  await page.route(/faker/, async (route) => {
    requested = true;
    await held;
    await route.continue();
  });
  await page.goto("/app/api-builder");
  await expect(page.getByRole("table")).toBeVisible();
  await expect.poll(() => requested).toBe(true);

  await column(page, 1).title.fill("Email");
  await chooseType(page, 1, "Email");
  expect(await previewValues(page, 1)).toEqual(Array(20).fill(""));

  // The popup waits for real samples instead of sending empty ones.
  await generate(page);
  await expect(page.getByRole("dialog")).toBeHidden();
  release();
  await expect(page.getByRole("dialog")).toBeVisible();
  for (const value of await previewValues(page, 1)) {
    expect(value).toMatch(/^[^@\s]+@[^@\s]+$/);
  }
});

