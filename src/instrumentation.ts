export async function register() {
  // Demo agents keep "reporting" while demo data is loaded (Demo data page).
  // DEMO_LIVE=off stops it without removing the data.
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.DEMO_LIVE !== "off") {
    const { startDemoLoop } = await import("./lib/demo");
    startDemoLoop();
  }
}
