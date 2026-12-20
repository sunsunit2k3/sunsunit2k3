import { mkdir, readFile, writeFile, rename } from "node:fs/promises";
const token = process.env.GITHUB_TOKEN;
if (!token) {
  console.log(
    "No GITHUB_TOKEN. Keeping existing data or using labeled samples.",
  );
  process.exit(0);
}
const { username } = JSON.parse(
  await readFile(new URL("config.json", import.meta.url)),
);
async function graphql(query, variables) {
  const response = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query, variables }),
    signal: AbortSignal.timeout(45000),
  });
  if (!response.ok) throw Error("GitHub HTTP " + response.status);
  const { data, errors } = await response.json();
  if (errors?.length) throw Error(errors.map((e) => e.message).join("\n"));
  return data;
}
const now = new Date(),
  from = new Date(now);
from.setUTCDate(from.getUTCDate() - 364);
from.setUTCHours(0, 0, 0, 0);
const { user } = await graphql(
  `
    query ($username: String!, $from: DateTime!, $to: DateTime!) {
      user(login: $username) {
        followers {
          totalCount
        }
        contributionsCollection(from: $from, to: $to) {
          totalCommitContributions
          totalPullRequestContributions
          totalIssueContributions
          contributionCalendar {
            totalContributions
            weeks {
              contributionDays {
                date
                contributionCount
                contributionLevel
              }
            }
          }
        }
      }
    }
  `,
  { username, from, to: now },
);
const c = user.contributionsCollection;
const result = {
  username,
  followers: user.followers.totalCount,
  commits: c.totalCommitContributions,
  prs: c.totalPullRequestContributions,
  issues: c.totalIssueContributions,
  stars: 0,
  repos: 0,
  languages: {},
  total: c.contributionCalendar.totalContributions,
  days: c.contributionCalendar.weeks.flatMap((w) =>
    w.contributionDays.map((d) => ({
      date: d.date,
      count: d.contributionCount,
      level: [
        "NONE",
        "FIRST_QUARTILE",
        "SECOND_QUARTILE",
        "THIRD_QUARTILE",
        "FOURTH_QUARTILE",
      ].indexOf(d.contributionLevel),
    })),
  ),
};
function addLanguages(list) {
  for (const { size, node } of list.edges)
    result.languages[node.name] = (result.languages[node.name] ?? 0) + size;
}
let after = null;
do {
  const {
    user: { repositories },
  } = await graphql(
    `
      query ($username: String!, $after: String) {
        user(login: $username) {
          repositories(
            first: 40
            after: $after
            privacy: PUBLIC
            ownerAffiliations: [OWNER]
          ) {
            pageInfo {
              endCursor
              hasNextPage
            }
            nodes {
              id
              stargazerCount
              languages(first: 50) {
                edges {
                  size
                  node {
                    name
                  }
                }
                pageInfo {
                  endCursor
                  hasNextPage
                }
              }
            }
          }
        }
      }
    `,
    { username, after },
  );
  for (const repo of repositories.nodes) {
    result.repos++;
    result.stars += repo.stargazerCount;
    let list = repo.languages;
    addLanguages(list);
    while (list.pageInfo.hasNextPage) {
      const { node } = await graphql(
        `
          query ($id: ID!, $after: String!) {
            node(id: $id) {
              ... on Repository {
                languages(first: 50, after: $after) {
                  edges {
                    size
                    node {
                      name
                    }
                  }
                  pageInfo {
                    endCursor
                    hasNextPage
                  }
                }
              }
            }
          }
        `,
        { id: repo.id, after: list.pageInfo.endCursor },
      );
      list = node.languages;
      addLanguages(list);
    }
  }
  after = repositories.pageInfo.hasNextPage
    ? repositories.pageInfo.endCursor
    : null;
} while (after);
const dir = new URL("data/", import.meta.url);
await mkdir(dir, { recursive: true });
await writeFile(new URL("github.tmp", dir), JSON.stringify(result, null, 2));
await rename(new URL("github.tmp", dir), new URL("github.json", dir));
