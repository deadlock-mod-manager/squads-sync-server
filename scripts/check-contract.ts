import { readFileSync } from "node:fs";

import { z } from "zod";

const manifestSchema = z.object({
  repository: z.string(),
  ref: z.string(),
  vendoredFromCommit: z.string(),
  files: z.record(z.string(), z.string()),
  excerpts: z.record(z.string(), z.string()),
});

const manifest = manifestSchema.parse(
  JSON.parse(readFileSync("src/contract/upstream.json", "utf8")),
);
const ref = process.env.CONTRACT_REF || manifest.ref;

const fetchUpstream = async (path: string): Promise<string> => {
  const url = `https://raw.githubusercontent.com/${manifest.repository}/${ref}/${path}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`GET ${url} answered ${response.status}`);
  }
  return response.text();
};

const drifted: string[] = [];

for (const [local, upstream] of Object.entries(manifest.files)) {
  if (readFileSync(local, "utf8") !== (await fetchUpstream(upstream))) {
    drifted.push(`${local} differs from ${upstream}`);
  }
}

for (const [local, upstream] of Object.entries(manifest.excerpts)) {
  const upstreamSource = await fetchUpstream(upstream);
  const exported = readFileSync(local, "utf8")
    .split("\n")
    .filter((line) => line.startsWith("export "));
  for (const line of exported) {
    if (!upstreamSource.includes(line)) {
      drifted.push(`${local}: "${line}" is not in ${upstream}`);
    }
  }
}

if (drifted.length > 0) {
  console.error(
    `The vendored contract no longer matches ${manifest.repository}@${ref}:`,
  );
  for (const entry of drifted) console.error(`- ${entry}`);
  console.error(
    "Copy the upstream files into src/contract/, update vendoredFromCommit in upstream.json, and run the tests.",
  );
  process.exit(1);
}

console.log(`Contract matches ${manifest.repository}@${ref}.`);
