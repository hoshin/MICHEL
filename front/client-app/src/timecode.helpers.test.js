import { describe, expect, it } from "vitest";
import {
  formatTimecode,
  formatTimecodeList,
  isValidTimecodeOffset,
} from "./timecode.helpers.js";

describe("formatTimecode", () => {
  it("should format zero and floor sub-second offsets", () => {
    expect(formatTimecode(0)).toBe("00:00");
    expect(formatTimecode(999)).toBe("00:00");
    expect(formatTimecode(1000)).toBe("00:01");
  });

  it("should pad minutes and seconds to two digits", () => {
    expect(formatTimecode(61_234)).toBe("01:01");
    expect(formatTimecode(3_599_999)).toBe("59:59");
  });

  it("should include hours only when needed and pad them to two digits", () => {
    expect(formatTimecode(3_600_000)).toBe("01:00:00");
    expect(formatTimecode(3_661_007)).toBe("01:01:01");
  });

  it.each([-1, NaN, Infinity, null, undefined, "1000"])(
    "should reject invalid offset %s",
    (offset) => {
      expect(isValidTimecodeOffset(offset)).toBe(false);
      expect(formatTimecode(offset)).toBe("—");
    },
  );
});

describe("formatTimecodeList", () => {
  it("should join valid timestamps in collection order", () => {
    expect(formatTimecodeList([0, 61_000, 3_600_000])).toBe(
      "00:00\n01:01\n01:00:00",
    );
  });

  it("should omit invalid offsets and handle missing lists", () => {
    expect(formatTimecodeList([0, -1, NaN, 1000])).toBe("00:00\n00:01");
    expect(formatTimecodeList(undefined)).toBe("");
    expect(formatTimecodeList([])).toBe("");
  });
});
