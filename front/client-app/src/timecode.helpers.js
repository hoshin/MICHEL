export function isValidTimecodeOffset(offsetMs) {
  return (
    typeof offsetMs === "number" && Number.isFinite(offsetMs) && offsetMs >= 0
  );
}

export function formatTimecode(offsetMs) {
  if (!isValidTimecodeOffset(offsetMs)) return "—";

  const totalSeconds = Math.floor(offsetMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = String(totalSeconds % 60).padStart(2, "0");

  if (hours === 0) return `${String(minutes).padStart(2, "0")}:${seconds}`;

  const remainingMinutes = String(minutes % 60).padStart(2, "0");
  return `${String(hours).padStart(2, "0")}:${remainingMinutes}:${seconds}`;
}

export function formatTimecodeList(offsetsMs) {
  if (!Array.isArray(offsetsMs)) return "";

  return offsetsMs.filter(isValidTimecodeOffset).map(formatTimecode).join("\n");
}
