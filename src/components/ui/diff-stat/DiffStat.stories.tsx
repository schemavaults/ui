import type { Meta, StoryObj } from "@storybook/react";
import { expect, within } from "storybook/test";
import type { ReactElement } from "react";

import { DiffStat } from "./diff-stat";
import {
  diffStatAppearanceIds,
  diffStatColorSchemeIds,
  diffStatSizeIds,
} from "./index";

const meta = {
  title: "Developer Tools/DiffStat",
  component: DiffStat,
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component:
          "A compact lines-changed summary (`+128 −42 ■■■■□`) for pull request rows, commit lists and schema version history. Pairs with the header stats of [DiffViewer](?path=/docs/developer-tools-diffviewer--docs).",
      },
    },
  },
  tags: ["autodocs"],
  argTypes: {
    size: { options: diffStatSizeIds, control: { type: "radio" } },
    appearance: { options: diffStatAppearanceIds, control: { type: "radio" } },
    colorScheme: { options: diffStatColorSchemeIds, control: { type: "radio" } },
    notation: { options: ["standard", "compact"], control: { type: "radio" } },
    blocks: { control: { type: "number", min: 0, max: 20 } },
    files: { control: { type: "number", min: 0 } },
  },
  args: {
    additions: 128,
    deletions: 42,
    blocks: 5,
    showCounts: true,
    size: "md",
    appearance: "plain",
    colorScheme: "default",
    notation: "standard",
  },
} satisfies Meta<typeof DiffStat>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const stat = canvas.getByRole("img", {
      name: "128 additions, 42 deletions",
    });
    await expect(stat).toHaveTextContent("+128");
    await expect(stat).toHaveTextContent("−42");
    const kinds = Array.from(
      stat.querySelectorAll<HTMLElement>("[data-slot='diff-stat-block']"),
    ).map((el) => el.dataset.kind);
    await expect(kinds).toEqual([
      "addition",
      "addition",
      "addition",
      "addition",
      "deletion",
    ]);
  },
};

export const WithFileCount: Story = {
  args: { files: 12, appearance: "soft" },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("img", {
        name: "12 files changed, 128 additions, 42 deletions",
      }),
    ).toBeInTheDocument();
  },
};

export const CompactNotation: Story = {
  args: { additions: 18_420, deletions: 3_105, notation: "compact", locale: "en-US" },
};

export const ColorblindScheme: Story = {
  args: { colorScheme: "colorblind", appearance: "outline" },
};

export const BlocksOnly: Story = {
  args: { showCounts: false, blocks: 10 },
};

export const CountsOnly: Story = {
  args: { blocks: 0 },
};

export const AllVariants: Story = {
  render: (args): ReactElement => (
    <div className="flex flex-col gap-4 p-4">
      {diffStatColorSchemeIds.map((colorScheme) =>
        diffStatAppearanceIds.map((appearance) => (
          <div key={`${colorScheme}-${appearance}`} className="flex items-center gap-4">
            <span className="w-36 text-xs text-muted-foreground">
              {colorScheme} / {appearance}
            </span>
            {diffStatSizeIds.map((size) => (
              <DiffStat
                key={size}
                {...args}
                size={size}
                appearance={appearance}
                colorScheme={colorScheme}
              />
            ))}
          </div>
        )),
      )}
    </div>
  ),
};

export const Proportions: Story = {
  render: (args): ReactElement => {
    const cases: Array<[string, number, number]> = [
      ["No changes", 0, 0],
      ["Typo fix", 1, 1],
      ["Small addition", 3, 0],
      ["Balanced refactor", 240, 236],
      ["Mostly additions", 1_000, 1],
      ["Dead code removal", 0, 812],
    ];
    return (
      <div className="grid grid-cols-[auto_auto] items-center gap-x-6 gap-y-3 p-4">
        {cases.map(([label, add, del]) => (
          <div key={label} className="contents">
            <span className="text-sm text-muted-foreground">{label}</span>
            <DiffStat {...args} additions={add} deletions={del} />
          </div>
        ))}
      </div>
    );
  },
};

const pullRequests = [
  { id: 412, title: "Add `email` format to user schema", files: 3, add: 48, del: 6 },
  { id: 409, title: "Migrate vault storage to v2 layout", files: 27, add: 1_284, del: 977 },
  { id: 405, title: "Remove deprecated `legacyId` field", files: 9, add: 0, del: 214 },
  { id: 401, title: "Fix typo in validation error", files: 1, add: 1, del: 1 },
];

export const PullRequestList: Story = {
  parameters: { layout: "padded" },
  render: (args): ReactElement => (
    <ul className="mx-auto w-full max-w-xl divide-y divide-border rounded-lg border border-border bg-card text-card-foreground">
      {pullRequests.map((pr) => (
        <li key={pr.id} className="flex items-center justify-between gap-4 px-4 py-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{pr.title}</p>
            <p className="text-xs text-muted-foreground">#{pr.id}</p>
          </div>
          <DiffStat
            {...args}
            additions={pr.add}
            deletions={pr.del}
            files={pr.files}
            size="sm"
            notation="compact"
            locale="en-US"
          />
        </li>
      ))}
    </ul>
  ),
};
