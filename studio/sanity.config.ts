import { defineConfig } from "sanity";
import { structureTool } from "sanity/structure";
import { visionTool } from "@sanity/vision";
import { schemaTypes } from "./schemaTypes";
import { structure } from "./structure";

const projectId = process.env.SANITY_STUDIO_PROJECT_ID || "your-project-id";
const dataset = process.env.SANITY_STUDIO_DATASET || "production";

export default defineConfig({
  name: "greenway",
  title: "Greenway World Tours",
  projectId,
  dataset,
  plugins: [structureTool({ structure }), visionTool()],
  schema: { types: schemaTypes },
  document: {
    // Settings is a singleton; enquiries/subscribers are created by the website only.
    newDocumentOptions: (prev) => prev.filter((t) => !["siteSettings", "enquiry", "subscriber"].includes(t.templateId)),
    actions: (prev, ctx) =>
      ctx.schemaType === "siteSettings"
        ? prev.filter((a) => !["duplicate", "delete", "unpublish"].includes(a.action ?? ""))
        : prev,
  },
});
