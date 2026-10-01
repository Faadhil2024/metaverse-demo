export async function initializeMindARBackend() {
  const runtime = await import("@/vendor/mindar/controller-mGt1s8dJ.js");
  runtime.as().set("SOFTWARE_WEBGL_ENABLED", true);
  if (!await runtime.iI("webgl")) throw new Error("AR needs WebGL. Enable hardware acceleration or try a current Safari or Chrome browser.");
  await runtime.iB();
}
