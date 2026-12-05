import { spawn } from "node:child_process";
import { geminiFixture } from "./gemini-fixture";

const port = Number(process.env.BIDBRIEF_TEST_PORT || 3100);
const configured = Boolean(process.env.BIDBRIEF_E2E);
const fixture = configured ? geminiFixture() : null;
const env = {
  ...process.env,
  BIDBRIEF_TEST_BUILD_DIR: ".next-test",
  NEXT_PUBLIC_APP_URL: `http://127.0.0.1:${port}`,
  NEXT_PUBLIC_SUPABASE_URL: configured ? process.env.NEXT_PUBLIC_SUPABASE_URL : "",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: configured ? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY : "",
  GEMINI_API_KEY: configured ? "fictional-test-key" : "",
  GOOGLE_GEMINI_BASE_URL: configured ? `http://127.0.0.1:${port + 1}` : "",
};
const bin = "node_modules/next/dist/bin/next";
let child = spawn(process.execPath, [bin, "build"], { stdio: "inherit", env });
const stop = () => { fixture?.close(); child.kill(); };
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
child.on("exit", code => {
  if (code !== 0) {
    fixture?.close();
    process.exitCode = code ?? 1;
    return;
  }
  const start = () => {
    child = spawn(process.execPath, [bin, "start", "--hostname", "127.0.0.1", "--port", String(port)], { stdio: "inherit", env });
    child.on("exit", status => { fixture?.close(); process.exitCode = status ?? 0; });
  };
  if (fixture) fixture.listen(port + 1, "127.0.0.1", start);
  else start();
});
