import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));

function resolveRepoRoot() {
  const candidates = [
    process.cwd(),
    path.resolve(process.cwd(), ".."),
    path.resolve(SCRIPT_DIR, "..")
  ];

  for (const candidate of candidates) {
    const configPath = path.join(candidate, "config", "applications.json");
    if (fs.existsSync(configPath)) {
      return candidate;
    }
  }

  return process.cwd();
}

const ROOT = resolveRepoRoot();
const CONFIG_PATH = path.join(ROOT, "config", "applications.json");
const OUTPUT_PATH = path.join(ROOT, "APP_VERSIONS.md");

const token = process.env.DASHBOARD_GH_TOKEN || "";

function readConfig() {
  if (!fs.existsSync(CONFIG_PATH)) {
    throw new Error(`Missing config file at ${CONFIG_PATH}`);
  }

  const raw = fs.readFileSync(CONFIG_PATH, "utf8");
  const parsed = JSON.parse(raw);
  parsed.targetVersion = process.env.TARGET_VIS_CORE_VERSION || parsed.targetVersion || "0.0.0";
  parsed.packageName = parsed.packageName || "@transport-for-the-north/vis-core";
  parsed.applications = Array.isArray(parsed.applications) ? parsed.applications : [];
  return parsed;
}

function normalizeVersion(input) {
  if (!input || typeof input !== "string") {
    return "";
  }

  const match = input.match(/\d+\.\d+\.\d+/);
  return match ? match[0] : "";
}

function compareVersions(a, b) {
  const av = normalizeVersion(a).split(".").map(Number);
  const bv = normalizeVersion(b).split(".").map(Number);
  if (av.length !== 3 || bv.length !== 3 || av.some(Number.isNaN) || bv.some(Number.isNaN)) {
    return null;
  }

  for (let i = 0; i < 3; i += 1) {
    if (av[i] > bv[i]) {
      return 1;
    }
    if (av[i] < bv[i]) {
      return -1;
    }
  }

  return 0;
}

function determineStatus(version, targetVersion) {
  const cleanVersion = normalizeVersion(version);
  const cleanTarget = normalizeVersion(targetVersion);

  if (!cleanVersion || !cleanTarget) {
    return "Unknown";
  }

  const diff = compareVersions(cleanVersion, cleanTarget);
  if (diff === null) {
    return "Unknown";
  }
  if (diff === 0) {
    return "Compliant";
  }
  if (diff > 0) {
    return "Ahead";
  }
  return "Pending";
}

async function fetchFileFromRepo(repository, filePath, branch) {
  const url = `https://api.github.com/repos/${repository}/contents/${filePath}?ref=${encodeURIComponent(branch)}`;

  const headers = {
    Accept: "application/vnd.github+json",
    "User-Agent": "vis-core-version-dashboard"
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(url, { headers });
  if (!response.ok) {
    return null;
  }

  const data = await response.json();
  if (!data.content || !data.encoding) {
    return null;
  }

  try {
    const decoded = Buffer.from(data.content, data.encoding).toString("utf8");
    return JSON.parse(decoded);
  } catch {
    return null;
  }
}

function findVersionInLockfile(lock, packageName) {
  if (!lock || typeof lock !== "object") {
    return "";
  }

  const packageKey = `node_modules/${packageName}`;
  if (lock.packages && lock.packages[packageKey] && lock.packages[packageKey].version) {
    return lock.packages[packageKey].version;
  }

  if (lock.dependencies && lock.dependencies[packageName] && lock.dependencies[packageName].version) {
    return lock.dependencies[packageName].version;
  }

  return "";
}

function findVersionInPackageJson(packageJson, packageName) {
  if (!packageJson || typeof packageJson !== "object") {
    return "";
  }

  const fromDeps = packageJson.dependencies && packageJson.dependencies[packageName];
  const fromDevDeps = packageJson.devDependencies && packageJson.devDependencies[packageName];
  const fromPeerDeps = packageJson.peerDependencies && packageJson.peerDependencies[packageName];

  return fromDeps || fromDevDeps || fromPeerDeps || "";
}

async function resolveVersion(repository, branch, packagePath, packageName) {
  const cleanedPath = packagePath ? packagePath.replace(/^\/+|\/+$/g, "") : "";
  const lockPath = cleanedPath ? `${cleanedPath}/package-lock.json` : "package-lock.json";
  const pkgPath = cleanedPath ? `${cleanedPath}/package.json` : "package.json";

  const lockFile = await fetchFileFromRepo(repository, lockPath, branch);
  const lockVersion = findVersionInLockfile(lockFile, packageName);
  if (lockVersion) {
    return normalizeVersion(lockVersion);
  }

  const packageJson = await fetchFileFromRepo(repository, pkgPath, branch);
  const packageVersion = findVersionInPackageJson(packageJson, packageName);
  if (packageVersion) {
    return normalizeVersion(packageVersion);
  }

  return "";
}

function buildDashboardMarkdown({ packageName, targetVersion, branches, rows }) {
  const now = new Date().toISOString().replace("T", " ").replace(".000Z", " UTC");

  const compliantCount = rows.filter((r) => r.status === "Compliant").length;
  const pendingCount = rows.filter((r) => r.status === "Pending").length;
  const aheadCount = rows.filter((r) => r.status === "Ahead").length;
  const unknownCount = rows.filter((r) => r.status === "Unknown").length;

  const branchHeaders = branches.map((b) => b.toUpperCase());
  const header = ["Application", ...branchHeaders, "Target", "Status"];
  const divider = header.map(() => "---");

  const lines = [];
  lines.push("# Application Dependency Dashboard");
  lines.push("");
  lines.push(`Tracking dependency: ${packageName}`);
  lines.push("");
  lines.push(`Target version: ${targetVersion}`);
  lines.push("");
  lines.push(`Applications: ${rows.length}`);
  lines.push(`Compliant: ${compliantCount}`);
  lines.push(`Pending: ${pendingCount}`);
  lines.push(`Ahead: ${aheadCount}`);
  lines.push(`Unknown: ${unknownCount}`);
  lines.push("");
  lines.push(`| ${header.join(" | ")} |`);
  lines.push(`| ${divider.join(" | ")} |`);

  rows.forEach((row) => {
    const branchValues = branches.map((branch) => row.versions[branch] || "Unknown");
    const appLink = `[${row.name}](https://github.com/${row.repository})`;
    const values = [appLink, ...branchValues, row.targetVersion, row.status];
    lines.push(`| ${values.join(" | ")} |`);
  });

  lines.push("");
  lines.push(`Last refreshed: ${now}`);
  lines.push("Generated by GitHub Actions workflow app-version-dashboard.yml.");
  lines.push("");

  return `${lines.join("\n")}\n`;
}

async function main() {
  const config = readConfig();
  const packageName = config.packageName;
  const targetVersion = normalizeVersion(config.targetVersion) || config.targetVersion;
  const applications = config.applications;

  const branchOrder = ["dev", "main"];
  const branchSet = new Set();
  applications.forEach((app) => {
    (app.branches || []).forEach((branch) => branchSet.add(branch));
  });

  const dynamicBranches = [...branchSet].filter((b) => !branchOrder.includes(b)).sort();
  const branches = [...branchOrder.filter((b) => branchSet.has(b)), ...dynamicBranches];

  const rows = [];
  for (const app of applications) {
    const versions = {};
    const appBranches = Array.isArray(app.branches) && app.branches.length > 0 ? app.branches : ["main"];
    for (const branch of appBranches) {
      const version = await resolveVersion(app.repository, branch, app.packagePath || "", packageName);
      versions[branch] = version || "Unknown";
    }

    const mainVersion = versions.main || versions.dev || Object.values(versions)[0] || "Unknown";
    const status = determineStatus(mainVersion, targetVersion);

    rows.push({
      name: app.name,
      repository: app.repository,
      versions,
      targetVersion,
      status
    });
  }

  rows.sort((a, b) => a.name.localeCompare(b.name));

  const markdown = buildDashboardMarkdown({
    packageName,
    targetVersion,
    branches,
    rows
  });

  fs.writeFileSync(OUTPUT_PATH, markdown, "utf8");
  console.log(`Dashboard written to ${OUTPUT_PATH}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});