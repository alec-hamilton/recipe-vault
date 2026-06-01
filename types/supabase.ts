export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: {
        Args: {
          extensions?: Json;
          operationName?: string;
          query?: string;
          variables?: Json;
        };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      aisles: {
        Row: {
          id: number;
          name: string;
          sort_order: number;
        };
        Insert: {
          id: number;
          name: string;
          sort_order: number;
        };
        Update: {
          id?: number;
          name?: string;
          sort_order?: number;
        };
        Relationships: [];
      };
      ingredient_amounts: {
        Row: {
          id: string;
          ingredient_id: string;
          is_approximate: boolean;
          is_range: boolean;
          position: number;
          quantity: number;
          quantity_max: number | null;
          unit: string | null;
        };
        Insert: {
          id?: string;
          ingredient_id: string;
          is_approximate?: boolean;
          is_range?: boolean;
          position: number;
          quantity: number;
          quantity_max?: number | null;
          unit?: string | null;
        };
        Update: {
          id?: string;
          ingredient_id?: string;
          is_approximate?: boolean;
          is_range?: boolean;
          position?: number;
          quantity?: number;
          quantity_max?: number | null;
          unit?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "ingredient_amounts_ingredient_id_fkey";
            columns: ["ingredient_id"];
            isOneToOne: false;
            referencedRelation: "ingredients";
            referencedColumns: ["id"];
          },
        ];
      };
      ingredient_catalog: {
        Row: {
          aisle_id: number;
          created_at: string;
          id: string;
          name: string;
          updated_at: string;
        };
        Insert: {
          aisle_id: number;
          created_at?: string;
          id?: string;
          name: string;
          updated_at?: string;
        };
        Update: {
          aisle_id?: number;
          created_at?: string;
          id?: string;
          name?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "ingredient_catalog_aisle_id_fkey";
            columns: ["aisle_id"];
            isOneToOne: false;
            referencedRelation: "aisles";
            referencedColumns: ["id"];
          },
        ];
      };
      ingredients: {
        Row: {
          aisle_id: number;
          comment: string | null;
          display_text: string | null;
          group_name: string | null;
          group_position: number | null;
          id: string;
          name: string | null;
          position: number;
          preparation: string | null;
          purpose: string | null;
          quantity: number | null;
          quantity_max: number | null;
          raw_text: string;
          recipe_id: string;
          size: string | null;
          unit: string | null;
        };
        Insert: {
          aisle_id?: number;
          comment?: string | null;
          display_text?: string | null;
          group_name?: string | null;
          group_position?: number | null;
          id?: string;
          name?: string | null;
          position: number;
          preparation?: string | null;
          purpose?: string | null;
          quantity?: number | null;
          quantity_max?: number | null;
          raw_text: string;
          recipe_id: string;
          size?: string | null;
          unit?: string | null;
        };
        Update: {
          aisle_id?: number;
          comment?: string | null;
          display_text?: string | null;
          group_name?: string | null;
          group_position?: number | null;
          id?: string;
          name?: string | null;
          position?: number;
          preparation?: string | null;
          purpose?: string | null;
          quantity?: number | null;
          quantity_max?: number | null;
          raw_text?: string;
          recipe_id?: string;
          size?: string | null;
          unit?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "ingredients_aisle_id_fkey";
            columns: ["aisle_id"];
            isOneToOne: false;
            referencedRelation: "aisles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ingredients_recipe_id_fkey";
            columns: ["recipe_id"];
            isOneToOne: false;
            referencedRelation: "recipes";
            referencedColumns: ["id"];
          },
        ];
      };
      recipes: {
        Row: {
          cook_time_minutes: number | null;
          created_at: string;
          description: string | null;
          id: string;
          image_url: string | null;
          is_favourite: boolean;
          notes: string | null;
          prep_time_minutes: number | null;
          rating: number | null;
          servings: number | null;
          source_name: string | null;
          source_type: string;
          source_url: string | null;
          title: string;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          cook_time_minutes?: number | null;
          created_at?: string;
          description?: string | null;
          id?: string;
          image_url?: string | null;
          is_favourite?: boolean;
          notes?: string | null;
          prep_time_minutes?: number | null;
          rating?: number | null;
          servings?: number | null;
          source_name?: string | null;
          source_type?: string;
          source_url?: string | null;
          title: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          cook_time_minutes?: number | null;
          created_at?: string;
          description?: string | null;
          id?: string;
          image_url?: string | null;
          is_favourite?: boolean;
          notes?: string | null;
          prep_time_minutes?: number | null;
          rating?: number | null;
          servings?: number | null;
          source_name?: string | null;
          source_type?: string;
          source_url?: string | null;
          title?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      shopping_list_custom_items: {
        Row: {
          added_at: string;
          aisle_id: number;
          id: string;
          is_ticked: boolean;
          name: string;
          shopping_list_id: string;
        };
        Insert: {
          added_at?: string;
          aisle_id?: number;
          id?: string;
          is_ticked?: boolean;
          name: string;
          shopping_list_id: string;
        };
        Update: {
          added_at?: string;
          aisle_id?: number;
          id?: string;
          is_ticked?: boolean;
          name?: string;
          shopping_list_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "shopping_list_custom_items_aisle_id_fkey";
            columns: ["aisle_id"];
            isOneToOne: false;
            referencedRelation: "aisles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "shopping_list_custom_items_shopping_list_id_fkey";
            columns: ["shopping_list_id"];
            isOneToOne: false;
            referencedRelation: "shopping_lists";
            referencedColumns: ["id"];
          },
        ];
      };
      shopping_list_items: {
        Row: {
          id: string;
          ingredient_id: string;
          is_ticked: boolean;
          shopping_list_id: string;
          shopping_list_recipe_id: string;
        };
        Insert: {
          id?: string;
          ingredient_id: string;
          is_ticked?: boolean;
          shopping_list_id: string;
          shopping_list_recipe_id: string;
        };
        Update: {
          id?: string;
          ingredient_id?: string;
          is_ticked?: boolean;
          shopping_list_id?: string;
          shopping_list_recipe_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "shopping_list_items_ingredient_id_fkey";
            columns: ["ingredient_id"];
            isOneToOne: false;
            referencedRelation: "ingredients";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "shopping_list_items_shopping_list_id_fkey";
            columns: ["shopping_list_id"];
            isOneToOne: false;
            referencedRelation: "shopping_lists";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "shopping_list_items_shopping_list_recipe_id_fkey";
            columns: ["shopping_list_recipe_id"];
            isOneToOne: false;
            referencedRelation: "shopping_list_recipes";
            referencedColumns: ["id"];
          },
        ];
      };
      shopping_list_recipes: {
        Row: {
          added_at: string;
          id: string;
          recipe_id: string;
          shopping_list_id: string;
        };
        Insert: {
          added_at?: string;
          id?: string;
          recipe_id: string;
          shopping_list_id: string;
        };
        Update: {
          added_at?: string;
          id?: string;
          recipe_id?: string;
          shopping_list_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "shopping_list_recipes_recipe_id_fkey";
            columns: ["recipe_id"];
            isOneToOne: false;
            referencedRelation: "recipes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "shopping_list_recipes_shopping_list_id_fkey";
            columns: ["shopping_list_id"];
            isOneToOne: false;
            referencedRelation: "shopping_lists";
            referencedColumns: ["id"];
          },
        ];
      };
      shopping_lists: {
        Row: {
          created_at: string;
          id: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      steps: {
        Row: {
          id: string;
          instruction: string;
          position: number;
          recipe_id: string;
        };
        Insert: {
          id?: string;
          instruction: string;
          position: number;
          recipe_id: string;
        };
        Update: {
          id?: string;
          instruction?: string;
          position?: number;
          recipe_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "steps_recipe_id_fkey";
            columns: ["recipe_id"];
            isOneToOne: false;
            referencedRelation: "recipes";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      sync_ingredient_aisles: { Args: never; Returns: number };
      unmapped_ingredient_names: {
        Args: never;
        Returns: {
          name: string;
        }[];
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  "public"
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const;
