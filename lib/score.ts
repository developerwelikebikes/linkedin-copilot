/**
 * The recruiter match score is counted in code, not guessed by Claude,
 * so it is honest and repeatable: the weighted share of job-ad keywords
 * that appear in the profile text. The first 5 keywords count double.
 */
const norm = (s: string) =>
  ` ${s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9+#.]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()} `;

function found(text: string, keyword: string) {
  const k = norm(keyword).trim();
  if (!k) return false;
  const variants = new Set([k, k.replace(/(es|s)$/, ""), `${k}s`]);
  for (const v of variants) if (v.length > 1 && text.includes(` ${v} `)) return true;
  return false;
}

export function keywordScore(text: string, keywords: string[]) {
  const t = norm(text);
  let got = 0;
  let total = 0;
  const missing: string[] = [];
  keywords.forEach((kw, i) => {
    const w = i < 5 ? 2 : 1;
    total += w;
    if (found(t, kw)) got += w;
    else missing.push(kw);
  });
  return { score: total ? Math.round((100 * got) / total) : 0, missing };
}
