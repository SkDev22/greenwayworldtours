import { defineCliConfig } from "sanity/cli";

export default defineCliConfig({
  api: {
    projectId: process.env.SANITY_STUDIO_PROJECT_ID || "your-project-id",
    dataset: process.env.SANITY_STUDIO_DATASET || "production",
  },
  // Hosted at https://greenway.sanity.studio after `pnpm deploy` (change if taken).
  studioHost: "greenway",
});
