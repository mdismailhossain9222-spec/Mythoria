import { Sandbox } from "e2b";
import { execFileSync } from "node:child_process";

// Run this from the project root with E2B_API_KEY set in the *host* environment.
// The platform-managed preview sandbox cannot change its creation-time privacy
// setting. A new sandbox is required for a genuinely public E2B URL.
if (!process.env.E2B_API_KEY) {
  console.error("E2B_API_KEY is not configured; cannot create a public E2B sandbox. No public link was generated.");
  process.exit(1);
}

const PORT = 3000;
const sandbox = await Sandbox.create({
  template: process.env.E2B_PUBLIC_TEMPLATE || "base",
  timeoutMs: 30 * 60_000,
  network: {
    allowPublicTraffic: true,
    exposeLocalhostPorts: false, // Only the app on 0.0.0.0:3000 is exposed.
  },
  lifecycle: { onTimeout: "pause", autoResume: true },
});
const publicUrl = `https://${sandbox.getHost(PORT)}`;

async function run(command, timeoutMs = 180_000) {
  const result = await sandbox.commands.run(command, { timeoutMs });
  if (result.exitCode !== 0) {
    throw new Error(`Sandbox setup failed (exit ${result.exitCode}): ${(result.stderr || result.stdout).slice(-2500)}`);
  }
}

try {
  // Never copy local .env files, database credentials, generated build files,
  // or source-art originals into the public demo sandbox.
  const archive = execFileSync("tar", [
    "-czf", "-", "--exclude=./node_modules", "--exclude=./.next",
    "--exclude=./.env", "--exclude=./.env.local", "--exclude=./.git",
    "--exclude=./scripts/source-art", "--exclude=./qa-*", ".",
  ], { maxBuffer: 32 * 1024 * 1024 });
  await sandbox.files.write("/home/user/mythoria-source.tar.gz", archive);
  await run("mkdir -p /home/user/mythoria && tar -xzf /home/user/mythoria-source.tar.gz -C /home/user/mythoria");

  // The base image includes Node.js. Start an isolated, loopback-only demo
  // PostgreSQL instance; never expose the database to public sandbox traffic.
  await run("sudo apt-get update -qq && sudo DEBIAN_FRONTEND=noninteractive apt-get install -y -qq postgresql", 300_000);
  await run("sudo service postgresql start && sudo -u postgres psql -c \"ALTER USER postgres WITH PASSWORD 'postgres';\" && (sudo -u postgres psql -tAc \"SELECT 1 FROM pg_database WHERE datname='app_db'\" | grep -q 1 || sudo -u postgres createdb app_db)");

  const appDir = "/home/user/mythoria";
  await sandbox.files.write(`${appDir}/.env.local`, [
    "DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/app_db",
    "NEXT_PUBLIC_MANUAL_CHECKOUT=true",
    `NEXT_PUBLIC_SITE_URL=${publicUrl}`,
    "",
  ].join("\n"));
  await run(`cd ${appDir} && npm ci --no-audit --no-fund`, 300_000);
  await run(`cd ${appDir} && npx drizzle-kit push`, 120_000);
  await run(`cd ${appDir} && npm run build`, 300_000);

  await sandbox.commands.run(`cd ${appDir} && npm run start -- --hostname 0.0.0.0 --port ${PORT}`, {
    background: true,
    timeoutMs: 20_000,
  });

  // Reset the clock *after* installation/build: the URL stays awake for at
  // least 20 minutes from the moment it is ready, then auto-resumes on visits.
  await sandbox.setTimeout(20 * 60_000);
  let verified = false;
  for (let attempt = 0; attempt < 25; attempt++) {
    try {
      // Intentionally send no e2b-traffic-access-token header.
      const [home, health] = await Promise.all([
        fetch(publicUrl, { signal: AbortSignal.timeout(8_000) }),
        fetch(`${publicUrl}/api/health`, { signal: AbortSignal.timeout(8_000) }),
      ]);
      if (home.status === 403 || health.status === 403) throw new Error("Public access is still restricted (403).");
      if (home.ok && health.ok && (await health.json()).ok === true) {
        verified = true;
        break;
      }
    } catch (error) {
      if (error instanceof Error && error.message.includes("403")) throw error;
    }
    await new Promise((resolve) => setTimeout(resolve, 2_000));
  }
  if (!verified) throw new Error("The public page and database health endpoint did not become ready.");
  console.log(`PUBLIC_PREVIEW_URL=${publicUrl}`);
  console.log(`Verified without an access token. Sandbox ${sandbox.sandboxId} runs for at least 20 minutes and auto-resumes on request.`);
} catch (error) {
  console.error(error instanceof Error ? error.message : "Failed to create a public preview.");
  await sandbox.kill().catch(() => {});
  process.exitCode = 1;
}
