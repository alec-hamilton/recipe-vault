import { createContext, useContext, useState } from "react";
import type { ParsedRecipe } from "@/schemas/parsed-recipe";

type ParsedRecipeContextValue = {
  recipe: ParsedRecipe | undefined;
  setRecipe: (recipe: ParsedRecipe | undefined) => void;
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

  return (
    <ParsedRecipeContext.Provider value={{ recipe, setRecipe }}>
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
