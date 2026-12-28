/** The colours a note can be on: one flat ground, one ink. The iPhone widget has the same six. */
export const papers = [
  { id: "white", name: "White", ground: "#ffffff", ink: "#111111" },
  { id: "black", name: "Black", ground: "#111111", ink: "#ffffff" },
  { id: "blue", name: "Blue", ground: "#2600ff", ink: "#ffffff" },
  { id: "green", name: "Green", ground: "#0b6b3a", ink: "#ffffff" },
  { id: "yellow", name: "Yellow", ground: "#ffd84d", ink: "#111111" },
  { id: "pink", name: "Pink", ground: "#ffc2d4", ink: "#111111" },
] as const;

export type PaperId = (typeof papers)[number]["id"];
export const isPaper = (v: unknown): v is PaperId => papers.some((p) => p.id === v);
export const paperOf = (id: PaperId) => papers.find((p) => p.id === id) ?? papers[0];
