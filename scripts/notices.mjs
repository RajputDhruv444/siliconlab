import { readFileSync, writeFileSync } from "node:fs";
const lock = JSON.parse(readFileSync("package-lock.json", "utf8"));
let notices = "";
for (const [directory, pkg] of Object.entries(lock.packages)) {
  if (!["MIT", "ISC", "BSD-3-Clause", "Apache-2.0"].includes(pkg.license))
    throw Error("Review license: " + directory);
  if (!directory || pkg.dev) continue;
  notices +=
    directory +
    " " +
    pkg.version +
    "\n" +
    readFileSync(directory + "/LICENSE", "utf8") +
    "\n";
  if (directory.endsWith("/monaco-editor"))
    notices += readFileSync(directory + "/ThirdPartyNotices.txt", "utf8");
}
writeFileSync("dist/THIRD_PARTY.txt", notices);
