import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { render } from "./render.js";

const { GITHUB_TOKEN, AURORA_USER, AURORA_OUTPUT = "aurora.svg", GITHUB_GRAPHQL_URL = "https://api.github.com/graphql" } = process.env;

async function main() {
  if (!GITHUB_TOKEN) throw new Error("a token is needed to read the contribution calendar");
  if (!AURORA_USER) throw new Error("say whose contributions to draw");
  const query = `query($login: String!) { user(login: $login) { contributionsCollection { contributionCalendar {
    totalContributions weeks { contributionDays { date contributionCount } } } } } }`;
  const response = await fetch(GITHUB_GRAPHQL_URL, {
    method: "POST",
    headers: { authorization: `bearer ${GITHUB_TOKEN}`, "content-type": "application/json", "user-agent": "contribution-aurora" },
    body: JSON.stringify({ query, variables: { login: AURORA_USER } }),
  });
  if (!response.ok) throw new Error(`GitHub answered ${response.status}`);
  const { data, errors } = await response.json();
  if (errors?.length) throw new Error(errors.map((e) => e.message).join("; "));

  const calendar = data.user.contributionsCollection.contributionCalendar;
  const days = calendar.weeks.flatMap((w) => w.contributionDays).map((d) => ({ date: d.date, count: d.contributionCount }));
  mkdirSync(dirname(AURORA_OUTPUT), { recursive: true });
  writeFileSync(AURORA_OUTPUT, render(days, { user: AURORA_USER, total: calendar.totalContributions }));
  console.log(`Drew ${calendar.totalContributions} contributions over ${days.length} days to ${AURORA_OUTPUT}`);
}

main().catch((error) => { console.error(`contribution-aurora: ${error.message}`); process.exitCode = 1; });
