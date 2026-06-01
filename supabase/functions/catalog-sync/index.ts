import { createAnthropic } from "@ai-sdk/anthropic";
import { createClient } from "@supabase/supabase-js";
import { generateText, Output } from "ai";
import { z } from "zod";

Deno.serve(async (req) => {
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const anthropicKey = Deno.env.get("ANTHROPIC_API_KEY");

  if (!supabaseUrl || !serviceRoleKey || !anthropicKey) {
    return new Response("Missing required environment variables", {
      status: 500,
    });
  }

  const authHeader = req.headers.get("Authorization");
  if (authHeader !== `Bearer ${serviceRoleKey}`) {
    return new Response("Unauthorized", { status: 401 });
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey);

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

  // Step 1: discover unmapped ingredient names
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

  // Step 2: assign aisles via LLM
  let inserted = 0;

  if (unmappedNames.length > 0) {
    const anthropic = createAnthropic({ apiKey: anthropicKey });

    const { output } = await generateText({
      model: anthropic("claude-haiku-4-5-20251001"),
      output: Output.object({ schema: AssignmentsSchema }),
      prompt: `Assign each ingredient to exactly one supermarket aisle.

Valid aisles: ${aisleNames.join(", ")}

Ingredients to assign:
${JSON.stringify(unmappedNames)}

Return every ingredient with its assigned aisle.`,
    });

    // Step 3: insert new catalog entries
    const { data, error: insertError } = await supabase
      .from("ingredient_catalog")
      .upsert(
        output.assignments.map((a) => ({
          name: a.name.toLowerCase().trim(),
          aisle_id: aisleIdByName.get(a.aisle),
        })),
        { onConflict: "name", ignoreDuplicates: true },
      )
      .select("id");

    if (insertError) {
      return new Response(JSON.stringify({ error: insertError.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }

    inserted = data?.length ?? 0;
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
      unmapped: unmappedNames.length,
      inserted,
      synced: synced ?? 0,
    }),
    { headers: { "Content-Type": "application/json" } },
  );
});
