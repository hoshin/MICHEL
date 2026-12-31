import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { notification } from "antd";
import { copyText } from "./clipboard.helpers.js";

const copyOptions = {
  successDescription: "The text was copied.",
  errorDescription: (error) => `Could not copy text: ${error.message}`,
};

beforeEach(() => {
  vi.spyOn(notification, "open").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("copyText", () => {
  it("should copy text and show the success notification", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText } });

    await copyText("00:00\n01:01", copyOptions);

    expect(writeText).toHaveBeenCalledWith("00:00\n01:01");
    expect(notification.open).toHaveBeenCalledWith({
      message: "Copied to clipboard",
      description: "The text was copied.",
    });
  });

  it("should show the provided error description when copying fails", async () => {
    vi.stubGlobal("navigator", {
      clipboard: {
        writeText: vi.fn().mockRejectedValue(new Error("permission denied")),
      },
    });

    await copyText("00:00", copyOptions);

    expect(notification.open).toHaveBeenCalledWith({
      message: "Could not copy to clipboard",
      description: "Could not copy text: permission denied",
    });
  });

  it("should notify when clipboard writing is unsupported", () => {
    vi.stubGlobal("navigator", {});

    copyText("00:00", copyOptions);

    expect(notification.open).toHaveBeenCalledWith({
      message: "Clipboard not supported",
      description: "Your browser does not support copying to the clipboard.",
    });
  });
});
