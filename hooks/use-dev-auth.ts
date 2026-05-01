import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

const DEV_EMAIL = "dev@recipevault.test";
const DEV_PASSWORD = "devdevdev";

export function useDevAuth() {
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    async function ensureSession() {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (session) {
        setIsReady(true);
        return;
      }

      const { error: signUpError } = await supabase.auth.signUp({
        email: DEV_EMAIL,
        password: DEV_PASSWORD,
      });

      if (signUpError?.message?.includes("already registered")) {
        await supabase.auth.signInWithPassword({
          email: DEV_EMAIL,
          password: DEV_PASSWORD,
        });
      }

      setIsReady(true);
    }

    ensureSession();
  }, []);

  return { isReady };
}
