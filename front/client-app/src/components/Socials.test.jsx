import { describe, expect, it } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Socials } from "./Socials.jsx";

function renderSocials() {
  return render(<Socials team1Name="Team Liquid" team2Name="Fnatic" />);
}

describe("Socials", () => {
  it("should be collapsed by default", () => {
    renderSocials();

    expect(screen.getByText("Socials")).toBeInTheDocument();
    expect(screen.queryByLabelText("X post template")).not.toBeInTheDocument();
    expect(screen.queryByTestId("x-post-preview")).not.toBeInTheDocument();
  });

  it("should expand when its header is clicked", async () => {
    const user = userEvent.setup();
    renderSocials();

    await user.click(screen.getByText("Socials"));

    expect(await screen.findByLabelText("X post template")).toBeInTheDocument();
    expect(screen.getByTestId("x-post-preview")).toHaveTextContent(
      "Team Liquid vs Fnatic",
    );
  });

  it("should collapse again when its header is clicked", async () => {
    const user = userEvent.setup();
    renderSocials();
    const header = screen.getByText("Socials");
    await user.click(header);
    await screen.findByLabelText("X post template");

    await user.click(header);

    await waitFor(() => {
      expect(screen.queryByLabelText("X post template")).not.toBeVisible();
    });
  });
});
