import twitterText from "twitter-text";

export const X_POST_CHARACTER_LIMIT = 280;
export const DEFAULT_X_POST_TEMPLATE = "{{team1Name}} vs {{team2Name}}";

export function renderXPostTemplate(template, team1Name, team2Name) {
  return template
    .replaceAll("{{team1Name}}", () => team1Name ?? "")
    .replaceAll("{{team2Name}}", () => team2Name ?? "");
}

export function getXPostLength(text) {
  return twitterText.parseTweet(text).weightedLength;
}

export function buildXPostIntentUrl(text) {
  const intentUrl = new URL("https://x.com/intent/tweet");
  intentUrl.searchParams.set("text", text);
  return intentUrl.href;
}
