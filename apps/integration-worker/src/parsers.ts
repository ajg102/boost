import { z } from "zod";

const otherParser = z.string().optional();

export const singleSelectParser = z.object({
  selected: z.array(z.any()).max(1),
  other: otherParser,
});

export const multiSelectParser = z.object({
  selected: z.array(z.any()),
  other: otherParser,
});
