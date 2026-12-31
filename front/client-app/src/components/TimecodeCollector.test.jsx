import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { notification } from "antd";
import { TimecodeCollector } from "./TimecodeCollector.jsx";

function renderCollector(overrides = {}) {
  const props = {
    collecting: false,
    offsetsMs: [],
    status: "open",
    onStart: vi.fn(),
    onPin: vi.fn(),
    onWipe: vi.fn(),
    ...overrides,
  };
  const view = render(<TimecodeCollector {...props} />);
  return { ...view, props };
}

beforeEach(() => {
  vi.spyOn(notification, "open").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("TimecodeCollector", () => {
  it("should be collapsed by default", () => {
    renderCollector();

    expect(screen.getByText("Timecodes")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Start collecting timecodes" }),
    ).not.toBeInTheDocument();
  });

  it("should expand and collapse from its header", async () => {
    const user = userEvent.setup();
    renderCollector();
    const header = screen.getByText("Timecodes");

    await user.click(header);
    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Start collecting timecodes" }),
      ).toBeVisible();
    });

    await user.click(header);
    await waitFor(() => {
      expect(
        screen.queryByRole("button", { name: "Start collecting timecodes" }),
      ).not.toBeVisible();
    });
  });

  it("should render and update formatted backend offsets", async () => {
    const user = userEvent.setup();
    const { props, rerender } = renderCollector({ offsetsMs: [0, 61_000] });
    await user.click(screen.getByText("Timecodes"));

    expect(
      screen.getAllByRole("listitem").map((item) => item.textContent),
    ).toEqual(["00:00", "01:01"]);

    rerender(
      <TimecodeCollector {...props} offsetsMs={[0, 61_000, 3_600_000]} />,
    );

    expect(
      screen.getAllByRole("listitem").map((item) => item.textContent),
    ).toEqual(["00:00", "01:01", "01:00:00"]);
  });

  it("should call the command callbacks", async () => {
    const user = userEvent.setup();
    const onStart = vi.fn();
    const onPin = vi.fn();
    const onWipe = vi.fn();
    const { props, rerender } = renderCollector({ onStart, onPin, onWipe });
    await user.click(screen.getByText("Timecodes"));

    await user.click(
      screen.getByRole("button", { name: "Start collecting timecodes" }),
    );
    expect(onStart).toHaveBeenCalledTimes(1);

    rerender(
      <TimecodeCollector {...props} collecting={true} offsetsMs={[1000]} />,
    );
    await user.click(screen.getByRole("button", { name: "Pin timecode" }));
    await user.click(screen.getByRole("button", { name: "Wipe timecodes" }));

    expect(onPin).toHaveBeenCalledTimes(1);
    expect(onWipe).toHaveBeenCalledTimes(1);
  });

  it("should disable commands while disconnected but allow offline copy", async () => {
    const user = userEvent.setup();
    renderCollector({
      collecting: true,
      offsetsMs: [1000],
      status: "closed",
    });
    await user.click(screen.getByText("Timecodes"));

    expect(
      screen.getByRole("button", { name: "Start collecting timecodes" }),
    ).toBeDisabled();
    expect(screen.getByRole("button", { name: "Pin timecode" })).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Wipe timecodes" }),
    ).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Copy timecodes" }),
    ).toBeEnabled();
  });

  it("should disable unavailable actions for an idle empty collector", async () => {
    const user = userEvent.setup();
    renderCollector();
    await user.click(screen.getByText("Timecodes"));

    expect(screen.getByText("No timecodes collected.")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Start collecting timecodes" }),
    ).toBeEnabled();
    expect(screen.getByRole("button", { name: "Pin timecode" })).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Wipe timecodes" }),
    ).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Copy timecodes" }),
    ).toBeDisabled();
  });

  it("should keep Wipe available while collecting without pins", async () => {
    const user = userEvent.setup();
    renderCollector({ collecting: true });
    await user.click(screen.getByText("Timecodes"));

    expect(
      screen.getByRole("button", { name: "Start collecting timecodes" }),
    ).toBeDisabled();
    expect(screen.getByRole("button", { name: "Pin timecode" })).toBeEnabled();
    expect(
      screen.getByRole("button", { name: "Wipe timecodes" }),
    ).toBeEnabled();
    expect(
      screen.getByRole("button", { name: "Copy timecodes" }),
    ).toBeDisabled();
  });

  it("should show the timecode-specific notification when copying fails", async () => {
    vi.stubGlobal("navigator", {
      clipboard: {
        writeText: vi.fn().mockRejectedValue(new Error("permission denied")),
      },
    });
    renderCollector({ offsetsMs: [1000] });

    fireEvent.click(screen.getByText("Timecodes"));
    fireEvent.click(screen.getByRole("button", { name: "Copy timecodes" }));

    await waitFor(() => {
      expect(notification.open).toHaveBeenCalledWith({
        message: "Could not copy to clipboard",
        description:
          "Could not copy the timecodes to the clipboard (permission denied).",
      });
    });
  });

  it("should show a notification when clipboard writing is unsupported", () => {
    vi.stubGlobal("navigator", {});
    renderCollector({ offsetsMs: [1000] });

    fireEvent.click(screen.getByText("Timecodes"));
    fireEvent.click(screen.getByRole("button", { name: "Copy timecodes" }));

    expect(notification.open).toHaveBeenCalledWith({
      message: "Clipboard not supported",
      description: "Your browser does not support copying to the clipboard.",
    });
  });

  it("should copy formatted timecodes and show a success notification", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    const { props } = renderCollector({
      offsetsMs: [0, 61_000, 3_600_000],
      status: "closed",
    });

    fireEvent.click(screen.getByText("Timecodes"));
    fireEvent.click(screen.getByRole("button", { name: "Copy timecodes" }));

    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith("00:00\n01:01\n01:00:00");
    });
    expect(notification.open).toHaveBeenCalledWith(
      expect.objectContaining({
        message: "Copied to clipboard",
        description: expect.stringContaining("YouTube description"),
      }),
    );
    expect(props.onStart).not.toHaveBeenCalled();
    expect(props.onPin).not.toHaveBeenCalled();
    expect(props.onWipe).not.toHaveBeenCalled();
  });
});
