import { chromium } from "playwright";
const browser = await chromium.launch({
  channel: process.env.CHANNEL || "msedge",
});
let errors = new Set(),
  count = 0;
try {
  for (const role of ["admin", "manager", "staff"]) {
    const p = await browser.newPage({
      viewport: { width: 1440, height: 960 },
      colorScheme: "light",
    });
    p.setDefaultTimeout(15000);
    p.on("pageerror", (e) => {
      console.error(e.message);
      errors.add(e.message);
    });
    p.on("console", (m) => {
      if (["error", "warning"].includes(m.type()))
        errors.add(m.text().slice(0, 250));
    });
    const shot = async (name) => {
      await p.waitForTimeout(500);
      await p.screenshot({
        path: "../docs/screenshots/" + name + ".png",
        fullPage: true,
      });
    };
    await p.goto("http://localhost:5173/");
    await p.getByText("Welcome back").waitFor();
    for (const width of [390, 820, 1440]) {
      await p.setViewportSize({ width, height: 960 });
      for (let i = 0; i < 2; i++) {
        await p.getByLabel("Toggle theme").click();
        if (
          await p.evaluate(
            () => document.documentElement.scrollWidth > innerWidth,
          )
        )
          errors.add("Login overflow " + width);
      }
    }
    if (role === "admin") await shot("login");
    await p.getByRole("button", { name: role, exact: true }).click();
    await p.getByRole("button", { name: "Sign in", exact: true }).click();
    await p.locator(".stats").waitFor();
    const paths = await p
      .locator("aside nav a")
      .evaluateAll((els) => els.map((a) => a.getAttribute("href")));
    for (const path of paths) {
      if (path !== "/")
        await p.locator('aside nav a[href="' + path + '"]').click();
      await p.locator("main h1").waitFor();
      await p.waitForTimeout(200);
      if (path === "/stock-out") {
        await p
          .locator('#prod option[value="2"]')
          .waitFor({ state: "attached" });
        await p.locator("#prod").selectOption("2");
        await p.locator("#loc").selectOption("1");
        await p.locator("#qty").fill("70");
        await p.locator(".allocation").first().waitFor();
      }
      await p.locator(".skeleton").first().waitFor({ state: "detached" });
      for (const width of [1440, 820, 390]) {
        await p.setViewportSize({ width, height: width === 390 ? 844 : 960 });
        for (const dark of [false, true]) {
          if (dark) await p.getByLabel("Toggle theme").click();
          await p.waitForTimeout(100);
          const state = await p.evaluate(() => [
            document.documentElement.scrollWidth,
            document.documentElement.dataset.theme,
            document.querySelector("main")?.innerText.length,
            document.querySelector(".toast")?.innerText,
          ]);
          if (
            state[0] > width ||
            state[1] !== (dark ? "dark" : "light") ||
            !state[2] ||
            state[3]
          )
            errors.add(JSON.stringify({ role, path, width, state }));
          if (role === "admin" && width === 1440 && (!dark || path === "/"))
            await shot(
              path === "/"
                ? dark
                  ? "dashboard-dark"
                  : "dashboard"
                : path.slice(1),
            );
          if (role === "admin" && path === "/" && width === 390 && !dark)
            await shot("mobile");
          if (dark) await p.getByLabel("Toggle theme").click();
          count++;
        }
      }
      await p.setViewportSize({ width: 1440, height: 960 });
      console.log(role, path, count, ...errors);
    }
    await p.keyboard.press("Control+k");
    await p.locator("dialog input").waitFor();
    await p.keyboard.press("Escape");
    await p.goto("http://localhost:5173/missing");
    await p.getByText(/404/).waitFor();
    if (role !== "admin") {
      await p.goto("http://localhost:5173/administration");
      await p.getByText("Access denied").waitFor();
    }
    await p.close();
  }
} finally {
  console.log("Views", count, "Issues", Array.from(errors));
  await browser.close();
}
if (errors.size) process.exitCode = 1;
