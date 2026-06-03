import { skipToken, useQuery } from "@tanstack/react-query";
import { isStoragePath } from "@/lib/image-url";
import { supabase } from "@/lib/supabase";

export function useResolvedImageUrl(
  imageUrl: string | null | undefined,
): string | undefined {
  const path = isStoragePath(imageUrl) ? imageUrl : undefined;

  const { data: signedUrl } = useQuery({
    queryKey: ["image-url", path],
    queryFn: path
      ? async () => {
          const { data, error } = await supabase.storage
            .from("recipe-images")
            .createSignedUrl(path, 3600);
          if (error) throw error;
          return data.signedUrl;
        }
      : skipToken,
    staleTime: 50 * 60 * 1000,
  });

  return path ? signedUrl : (imageUrl ?? undefined);
}
