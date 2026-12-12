import { sourceQualityPolicySchema } from "../../lib/source-quality";
import { z } from "zod";
import type { Listing } from "../../lib/types";
export const sourceConfigSchema = z.object({
  id: z
    .string()
    .regex(/^[a-z0-9-]+$/)
    .max(80),
  name: z.string().min(1).max(100),
  adapter: z.enum([
    "boattrader",
    "yachtworld",
    "craigslist",
    "facebook",
    "boats",
    "iboats",
    "ebay",
    "dealer",
    "cpo",
  ]),
  enabled: z.boolean().default(false),
  urls: z
    .array(
      z
        .string()
        .url()
        .refine((v) => /^https?:\/\//.test(v)),
    )
    .max(30)
    .default([]),
  area: z.string().max(200).default("Configured inventory"),
  render: z.boolean().default(false),
  cacheMaxAgeHours: z.number().min(1).max(720).optional(),
  autoPaginate: z.boolean().default(false),
  maxInventoryPages: z.number().int().min(1).max(100).default(40),
  followDetails: z.boolean().default(false),
  detailPolicy: z.enum(["complete", "rotating", "summary-only"]).optional(),
  quality: sourceQualityPolicySchema.optional(),
  detailMaxLength: z.number().positive().optional(),
  detailMakes: z.array(z.string().min(1).max(80)).max(50).optional(),
  maxDetailPages: z.number().int().min(1).max(150).default(80),
  selectors: z
    .object({
      item: z.string().max(200),
      title: z.string().max(200),
      link: z.string().max(200),
      price: z.string().max(200),
      image: z.string().max(200).optional(),
      location: z.string().max(200).optional(),
    })
    .optional(),
});
export type SourceConfig = z.infer<typeof sourceConfigSchema>;
/** Private card diagnostics. These never become inventory records. */
export type CardObservation = {
  page: string;
  url: string | null;
  title: string;
  price: number | null;
  locality: string;
  outcome:
    | "accepted"
    | "invalid-card"
    | "excluded"
    | "unmatched-title"
    | "price-mismatch"
    | "ambiguous";
};
export type CardObserver = (card: CardObservation) => void;
export interface Adapter {
  id: SourceConfig["adapter"];
  parse(
    html: string,
    url: string,
    config: SourceConfig,
    onCard?: CardObserver,
  ): Listing[];
}
