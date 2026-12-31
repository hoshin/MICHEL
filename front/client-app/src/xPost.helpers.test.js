import { describe, expect, it } from "vitest";
import {
  buildXPostIntentUrl,
  getXPostLength,
  renderXPostTemplate,
} from "./xPost.helpers.js";

describe("renderXPostTemplate", () => {
  it("should replace every team placeholder with literal team names", () => {
    const template = "{{team1Name}} vs {{team2Name}} / {{team1Name}}";

    const result = renderXPostTemplate(template, "$&", "Fnatic");

    expect(result).toBe("$& vs Fnatic / $&");
  });

  it("should use empty names when team names are unavailable", () => {
    const result = renderXPostTemplate(
      "{{team1Name}} vs {{team2Name}}",
      undefined,
      undefined,
    );

    expect(result).toBe(" vs ");
  });
});

describe("getXPostLength", () => {
  it("should count Latin characters as one", () => {
    expect(getXPostLength("a".repeat(280))).toBe(280);
  });

  it("should count emojis and CJK characters as two", () => {
    expect(getXPostLength("👾")).toBe(2);
    expect(getXPostLength("界")).toBe(2);
  });

  it("should count URLs as 23 characters", () => {
    expect(getXPostLength("https://example.com/very/long/path")).toBe(23);
  });

  it("should normalize Unicode before counting", () => {
    expect(getXPostLength("cafe\u0301")).toBe(4);
  });
});

describe("buildXPostIntentUrl", () => {
  it("should preserve the complete post text in the X intent", () => {
    const text = 'Team "A" & Team B\nhttps://example.com?a=1&b=2';

    const result = new URL(buildXPostIntentUrl(text));

    expect(result.origin + result.pathname).toBe("https://x.com/intent/tweet");
    expect(result.searchParams.get("text")).toBe(text);
    expect([...result.searchParams.keys()]).toEqual(["text"]);
  });
});
