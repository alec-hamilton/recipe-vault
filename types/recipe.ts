export type ParsedRecipe = {
  title: string;
  description?: string;
  image_url?: string;
  source_url: string;
  source_name?: string;
  servings?: number;
  prep_time_minutes?: number;
  cook_time_minutes?: number;
  ingredients: ParsedIngredient[];
  steps: ParsedStep[];
};

export type ParsedIngredient = {
  raw_text: string;
  name?: string;
  quantity?: number;
  unit?: string;
  preparation?: string;
  aisle?: string;
  position: number;
};

export type ParsedStep = {
  instruction: string;
  position: number;
};
