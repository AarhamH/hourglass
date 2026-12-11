import { defaultMetaSelectors } from "@hourglass/schema";

export const dynamic = "force-static";

export function GET(): Response {
  return Response.json(defaultMetaSelectors, {
    headers: { "Cache-Control": "public, max-age=300" },
  });
}
