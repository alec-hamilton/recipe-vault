# Recipe Vault

An iPhone app for keeping recipes from websites and cookbooks in one place, and
turning them into a shopping list sorted by supermarket aisle. It's a side
project I built end to end: the app, the backend and the parsing service.

<p align="center">
  <img src="docs/screenshots/recipes.png" width="200" alt="Saved recipes, A to Z">
  <img src="docs/screenshots/recipe.png" width="200" alt="A recipe with parsed ingredients">
  <img src="docs/screenshots/shopping-list.png" width="200" alt="Shopping list grouped by aisle">
  <img src="docs/screenshots/add-recipe.png" width="200" alt="Adding a recipe from a photo or the web">
</p>

## What it does

- **Save a recipe from anywhere.** Browse recipe sites inside the app and save
  what you find, or photograph up to three cookbook pages and it reads out the
  title, ingredients and steps.
- **Tidy, consistent recipes.** Ingredients are broken down into amount,
  unit and name, so quantities are easy to scan no matter where the recipe came from.
- **Shop by aisle.** Tap "Cook this" and the ingredients go onto your shopping
  list, grouped the way a supermarket is laid out. Tick things off as you go.

## How it works

- **The app** is React Native with Expo, using Expo Router for navigation,
  NativeWind for styling and TanStack Query for data. Ticking off an item
  updates straight away and the list is cached on the phone, because supermarket
  signal is rarely great.
- **Supabase** handles the database, Google sign-in and photo storage. Every
  table has row-level security, so people can only ever read or change their own data.
- **The recipe parser** is a small Python service (FastAPI, hosted on Modal).
  For web pages it first tries the structured recipe data most sites publish,
  and only asks Claude to read the page when that's missing, so the AI call is a
  fallback rather than the default. Cookbook photos go to Claude's vision model. Either
  way, the ingredients go through an NLP ingredient parser to get clean amounts and units.
- **Aisles sort themselves out.** When an ingredient is saved, a database
  trigger looks it up in an ingredient catalogue and assigns an aisle. Every
  night a GitHub Action finds ingredients the catalogue hasn't seen and has
  Claude Haiku file them, so the catalogue grows as more recipes are added.

**Stack:** TypeScript, React Native (Expo SDK 54), Expo Router, NativeWind,
TanStack Query, Zod · Supabase (Postgres, Auth, Storage, Deno Edge Functions) ·
Python, FastAPI, Modal, recipe-scrapers, ingredient-parser-nlp, LiteLLM + Claude ·
Vitest, pytest, Biome, GitHub Actions, EAS Build

---

<sub>The screenshots use demo recipes. Food photos are from
[Unsplash](https://unsplash.com).</sub>
