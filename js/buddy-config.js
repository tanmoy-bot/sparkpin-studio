/* ==========================================================
   buddy-config.js — Supabase connection settings
   The publishable (anon) key is safe to keep in front-end code:
   the database rules in supabase/schema.sql protect your data.
   NEVER put the service_role / secret key in this file.

   Set USE_SUPABASE to false to go back to the browser-only
   database (IndexedDB) instantly.
   ========================================================== */
window.BUDDY_CONFIG = {
  USE_SUPABASE: true,
  SUPABASE_URL: "https://eqxmoucyjpkjqfmybpnh.supabase.co",
  SUPABASE_KEY: "sb_publishable_Dl6Pd1oY7C5HMka3O_LujA_HydSHlBG",
  PHOTO_BUCKET: "product-photos",
};
