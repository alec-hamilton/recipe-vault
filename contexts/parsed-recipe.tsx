import { createContext, useContext, useState } from "react";
import type { ParsedRecipe } from "@/schemas/parsed-recipe";

type ParsedRecipeContextValue = {
  recipe: ParsedRecipe | undefined;
  setRecipe: (recipe: ParsedRecipe | undefined) => void;
  imageBase64: string | undefined;
  setImageBase64: (base64: string | undefined) => void;
};

const ParsedRecipeContext = createContext<ParsedRecipeContextValue | undefined>(
  undefined,
);

export function ParsedRecipeProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [recipe, setRecipe] = useState<ParsedRecipe | undefined>();
  const [imageBase64, setImageBase64] = useState<string | undefined>();

  return (
    <ParsedRecipeContext.Provider
      value={{ recipe, setRecipe, imageBase64, setImageBase64 }}
    >
      {children}
    </ParsedRecipeContext.Provider>
  );
}

export function useParsedRecipe() {
  const context = useContext(ParsedRecipeContext);
  if (!context) {
    throw new Error("useParsedRecipe must be used within ParsedRecipeProvider");
  }
  return context;
}
