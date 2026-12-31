import { useState } from "react";
import { Button, Flex, Input } from "antd";
import {
  buildXPostIntentUrl,
  DEFAULT_X_POST_TEMPLATE,
  getXPostLength,
  renderXPostTemplate,
  X_POST_CHARACTER_LIMIT,
} from "../xPost.helpers.js";

export function XPostForm({ team1Name, team2Name }) {
  const [template, setTemplate] = useState(DEFAULT_X_POST_TEMPLATE);
  const renderedPost = renderXPostTemplate(template, team1Name, team2Name);
  const postLength = getXPostLength(renderedPost);
  const isOverLimit = postLength > X_POST_CHARACTER_LIMIT;
  const canOpen = renderedPost.trim().length > 0 && !isOverLimit;
  const intentUrl = buildXPostIntentUrl(renderedPost);

  return (
    <Flex vertical gap="small">
      <Flex gap="small" align="stretch">
        <Flex
          vertical
          gap={4}
          style={{ flex: 1, minWidth: 0 }}
          data-testid="x-post-template-area"
        >
          <label htmlFor="x-post-template">X post template</label>
          <Input.TextArea
            id="x-post-template"
            size="small"
            value={template}
            onChange={(event) => setTemplate(event.target.value)}
            rows={3}
          />
        </Flex>

        <Flex
          vertical
          gap={4}
          style={{ flex: 1, minWidth: 0 }}
          data-testid="x-post-preview-area"
        >
          <div>
            Preview (
            <span
              data-testid="x-post-counter"
              aria-live="polite"
              style={{ color: isOverLimit ? "#ff4d4f" : undefined }}
            >
              {postLength}/{X_POST_CHARACTER_LIMIT}
            </span>
            )
          </div>
          <div
            data-testid="x-post-preview"
            style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}
          >
            {renderedPost}
          </div>
        </Flex>
      </Flex>

      {isOverLimit ? (
        <div role="alert" style={{ color: "#ff4d4f" }}>
          Post exceeds X&apos;s {X_POST_CHARACTER_LIMIT}-character limit.
        </div>
      ) : null}

      <Flex
        justify="space-between"
        style={{ flexDirection: "row-reverse" }}
        align="center"
        gap="small"
      >
        <Button
          type="primary"
          href={canOpen ? intentUrl : undefined}
          target={canOpen ? "_blank" : undefined}
          rel={canOpen ? "noopener noreferrer" : undefined}
          disabled={!canOpen}
        >
          Open X composer
        </Button>
      </Flex>

      <div style={{ fontSize: "xx-small" }}>
        <div>
          Placeholders: <code>{"{{team1Name}}"}</code> and{" "}
          <code>{"{{team2Name}}"}</code>
        </div>
        <div>
          Uses your existing X session. Review and confirm the post on X.
        </div>
      </div>
    </Flex>
  );
}
