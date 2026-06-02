import { createAnthropic } from "@ai-sdk/anthropic";
import { createClient } from "@supabase/supabase-js";
import { generateText, Output } from "ai";
import { z } from "zod";

Deno.serve(async (req) => {
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const secretKey = Deno.env.get("SB_SECRET_KEY");
  const anthropicKey = Deno.env.get("ANTHROPIC_API_KEY");

  if (!supabaseUrl || !secretKey || !anthropicKey) {
    return new Response("Missing required environment variables", {
      status: 500,
    });
  }

  const authHeader = req.headers.get("Authorization");
  if (authHeader !== `Bearer ${secretKey}`) {
    return new Response("Unauthorized", { status: 401 });
  }

  const supabase = createClient(supabaseUrl, secretKey);

  // Load aisle name → id mapping
  const { data: aisleRows, error: aisleError } = await supabase
    .from("aisles")
    .select("id, name");
  if (aisleError) {
    return new Response(JSON.stringify({ error: aisleError.message }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
  const aisleNames = aisleRows.map((r) => r.name) as [string, ...string[]];
  const aisleIdByName = new Map(aisleRows.map((r) => [r.name, r.id]));

  const AssignmentsSchema = z.object({
    assignments: z.array(
      z.object({
        name: z.string(),
        aisle: z.enum(aisleNames),
      }),
    ),
  });

  const anthropic = createAnthropic({ apiKey: anthropicKey });

  // Loop until nothing is left unmapped: the model sometimes omits items from a
  // long list, so re-discover the remainder after each insert and re-run. The
  // pass cap and the no-progress breaks guard against an infinite loop.
  let totalUnmapped = 0;
  let inserted = 0;

  for (let pass = 0; pass < 25; pass++) {
    const { data: unmapped, error: discoverError } = await supabase.rpc(
      "unmapped_ingredient_names",
    );
    if (discoverError) {
      return new Response(JSON.stringify({ error: discoverError.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }

    const unmappedNames: string[] = (unmapped ?? []).map(
      (r: { name: string }) => r.name,
    );
    if (pass === 0) totalUnmapped = unmappedNames.length;
    if (unmappedNames.length === 0) break;

    const { output } = await generateText({
      model: anthropic("claude-haiku-4-5-20251001"),
      output: Output.object({ schema: AssignmentsSchema }),
      prompt: `Assign each ingredient to exactly one supermarket aisle.

Valid aisles: ${aisleNames.join(", ")}

Ingredients to assign:
${JSON.stringify(unmappedNames)}

Return every ingredient with its assigned aisle.`,
    });

    // Keep only names from the current unmapped set (drops anything the model
    // invented) and dedupe by normalized name; the security-definer RPC already
    // excludes cataloged names, so a plain insert can't collide.
    const unmappedSet = new Set(unmappedNames);
    const rowsByName = new Map<string, string>();
    for (const a of output.assignments) {
      const name = a.name.toLowerCase().trim();
      if (unmappedSet.has(name)) rowsByName.set(name, a.aisle);
    }
    const rows = Array.from(rowsByName, ([name, aisle]) => ({
      name,
      aisle_id: aisleIdByName.get(aisle),
    }));
    if (rows.length === 0) break;

    const { data, error: insertError } = await supabase
      .from("ingredient_catalog")
      .insert(rows)
      .select("id");

    if (insertError) {
      return new Response(JSON.stringify({ error: insertError.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }

    inserted += data?.length ?? 0;
  }

  // Step 4: sync ingredient aisles to match catalog
  const { data: synced, error: syncError } = await supabase.rpc(
    "sync_ingredient_aisles",
  );
  if (syncError) {
    return new Response(JSON.stringify({ error: syncError.message }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }

  return new Response(
    JSON.stringify({
      unmapped: totalUnmapped,
      inserted,
      synced: synced ?? 0,
    }),
    { headers: { "Content-Type": "application/json" } },
  );
});
