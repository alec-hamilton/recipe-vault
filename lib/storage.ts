import { decode } from "base64-arraybuffer";
import { supabase } from "@/lib/supabase";

export async function uploadRecipeImage(
  base64: string,
  userId: string,
  recipeId: string,
): Promise<string> {
  const { data, error } = await supabase.storage
    .from("recipe-images")
    .upload(`${userId}/${recipeId}.jpg`, decode(base64), {
      contentType: "image/jpeg",
    });

  if (error) throw error;
  return data.path;
}
