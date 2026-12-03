const base = process.argv[2] || process.env.SMOKE_URL || "http://localhost:3001";

const checks = [
  { path: "/", expect: 200, csp: true },
  { path: "/productos", expect: 200, csp: true },
  { path: "/admin/login", expect: 200, csp: true, robots: "noindex" },
  { path: "/robots.txt", expect: 200 },
  { path: "/api/v1/health", expect: 200 },
];

let failed = false;

for (const check of checks) {
  const response = await fetch(`${base}${check.path}`, { redirect: "manual" });
  const contentType = response.headers.get("content-type") || "";
  const csp = response.headers.get("content-security-policy");
  const robots = response.headers.get("x-robots-tag");

  if (response.status !== check.expect) {
    console.error(`FAIL ${check.path}: status ${response.status}, want ${check.expect}`);
    failed = true;
  }
  if (check.csp && !csp) {
    console.error(`FAIL ${check.path}: missing Content-Security-Policy`);
    failed = true;
  }
  if (check.robots && !robots?.includes(check.robots)) {
    console.error(`FAIL ${check.path}: missing X-Robots-Tag ${check.robots}`);
    failed = true;
  }
  if (!contentType) {
    console.error(`FAIL ${check.path}: missing Content-Type`);
    failed = true;
  }
}

if (failed) process.exit(1);
console.log(`smoke ok: ${base}`);
