import { notification } from "antd";

export function copyText(text, { successDescription, errorDescription }) {
  const clipboard = globalThis.navigator?.clipboard;

  if (typeof clipboard?.writeText !== "function") {
    notification.open({
      message: "Clipboard not supported",
      description: "Your browser does not support copying to the clipboard.",
    });
    return;
  }

  return clipboard.writeText(text).then(
    () => {
      notification.open({
        message: "Copied to clipboard",
        description: successDescription,
      });
    },
    (error) => {
      notification.open({
        message: "Could not copy to clipboard",
        description: errorDescription(error),
      });
    },
  );
}
