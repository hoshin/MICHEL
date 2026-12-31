import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { XPostForm } from "./XPostForm.jsx";

function renderXPostForm(overrides = {}) {
  return render(<XPostForm team1Name="" team2Name="" {...overrides} />);
}

describe("XPostForm", () => {
  it("should render both team names and link to a prefilled X composer", () => {
    renderXPostForm({ team1Name: "Team Liquid", team2Name: "Fnatic" });

    expect(screen.getByTestId("x-post-preview")).toHaveTextContent(
      "Team Liquid vs Fnatic",
    );
    const link = screen.getByRole("link", { name: "Open X composer" });
    const intentUrl = new URL(link.href);
    expect(intentUrl.origin + intentUrl.pathname).toBe(
      "https://x.com/intent/tweet",
    );
    expect(intentUrl.searchParams.get("text")).toBe("Team Liquid vs Fnatic");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("should place the textarea and preview in equal-width columns", () => {
    renderXPostForm();

    const templateArea = screen.getByTestId("x-post-template-area");
    const previewArea = screen.getByTestId("x-post-preview-area");
    expect(templateArea.parentElement).toBe(previewArea.parentElement);
    expect(templateArea.parentElement).not.toHaveClass("ant-flex-vertical");
    expect(templateArea.style.flex).toBe("1 1 0%");
    expect(previewArea.style.flex).toBe("1 1 0%");
  });

  it("should update the preview when team names arrive later", () => {
    const { rerender } = renderXPostForm();

    rerender(<XPostForm team1Name="Team Liquid" team2Name="Fnatic" />);

    expect(screen.getByTestId("x-post-preview")).toHaveTextContent(
      "Team Liquid vs Fnatic",
    );
  });

  it("should render edits to the template", () => {
    renderXPostForm({ team1Name: "Team Liquid", team2Name: "Fnatic" });

    fireEvent.change(screen.getByLabelText("X post template"), {
      target: { value: "{{team2Name}} vs {{team1Name}}" },
    });

    expect(screen.getByTestId("x-post-preview")).toHaveTextContent(
      "Fnatic vs Team Liquid",
    );
  });

  it("should disable the action for an empty post", () => {
    renderXPostForm({ team1Name: "Team Liquid", team2Name: "Fnatic" });

    fireEvent.change(screen.getByLabelText("X post template"), {
      target: { value: "   " },
    });

    expect(
      screen.getByRole("button", { name: "Open X composer" }),
    ).toBeDisabled();
    expect(
      screen.queryByRole("link", { name: "Open X composer" }),
    ).not.toBeInTheDocument();
  });

  it("should allow a post at exactly 280 weighted characters", () => {
    renderXPostForm();

    fireEvent.change(screen.getByLabelText("X post template"), {
      target: { value: "a".repeat(280) },
    });

    expect(
      screen.getByRole("link", { name: "Open X composer" }),
    ).toBeInTheDocument();
    expect(screen.getByTestId("x-post-counter")).toHaveTextContent("280/280");
  });

  it("should warn and disable the action above 280 weighted characters", () => {
    renderXPostForm();

    fireEvent.change(screen.getByLabelText("X post template"), {
      target: { value: "a".repeat(281) },
    });

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Post exceeds X's 280-character limit.",
    );
    expect(screen.getByTestId("x-post-counter")).toHaveTextContent("281/280");
    expect(
      screen.getByRole("button", { name: "Open X composer" }),
    ).toBeDisabled();
    expect(
      screen.queryByRole("link", { name: "Open X composer" }),
    ).not.toBeInTheDocument();
  });
});
