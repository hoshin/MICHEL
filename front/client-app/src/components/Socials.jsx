import { Collapse } from "antd";
import { XPostForm } from "./XPostForm.jsx";

export function Socials({ team1Name, team2Name }) {
  return (
    <Collapse
      size="small"
      defaultActiveKey={[]}
      items={[
        {
          key: "socials",
          label: "Socials",
          children: <XPostForm team1Name={team1Name} team2Name={team2Name} />,
        },
      ]}
    />
  );
}
