import { Button, Collapse, Flex } from "antd";
import { copyText } from "../clipboard.helpers.js";
import {
  formatTimecode,
  formatTimecodeList,
  isValidTimecodeOffset,
} from "../timecode.helpers.js";

export function TimecodeCollector({
  collecting = false,
  offsetsMs = [],
  status = "open",
  onStart,
  onPin,
  onWipe,
}) {
  const connected = status === "open";
  const validOffsets = Array.isArray(offsetsMs)
    ? offsetsMs.filter(isValidTimecodeOffset)
    : [];
  const hasEntries = validOffsets.length > 0;

  const copyTimecodes = () =>
    copyText(formatTimecodeList(validOffsets), {
      successDescription:
        "The timecodes were copied to your clipboard. You can now paste them into your YouTube description.",
      errorDescription: (error) =>
        `Could not copy the timecodes to the clipboard (${error.message}).`,
    });

  return (
    <Collapse
      size="small"
      defaultActiveKey={[]}
      items={[
        {
          key: "timecodes",
          label: "Timecodes",
          children: (
            <Flex vertical gap="small">
              <Flex gap="small" wrap="wrap">
                <Button
                  type="primary"
                  onClick={onStart}
                  disabled={!connected || collecting}
                >
                  Start collecting timecodes
                </Button>
                <Button onClick={onPin} disabled={!connected || !collecting}>
                  Pin timecode
                </Button>
                <Button
                  onClick={onWipe}
                  disabled={!connected || (!collecting && !hasEntries)}
                >
                  Wipe timecodes
                </Button>
                <Button onClick={copyTimecodes} disabled={!hasEntries}>
                  Copy timecodes
                </Button>
              </Flex>

              {hasEntries ? (
                <div role="list" aria-label="Collected timecodes">
                  {validOffsets.map((offsetMs, index) => (
                    <div role="listitem" key={`${offsetMs}-${index}`}>
                      {formatTimecode(offsetMs)}
                    </div>
                  ))}
                </div>
              ) : (
                <div>No timecodes collected.</div>
              )}
            </Flex>
          ),
        },
      ]}
    />
  );
}
