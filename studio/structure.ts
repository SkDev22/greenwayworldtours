import type { StructureResolver } from "sanity/structure";

/** Sidebar: Settings, content, then the read-only inboxes. */
export const structure: StructureResolver = (S) =>
  S.list()
    .title("Greenway World Tours")
    .items([
      S.listItem().title("Site settings").id("siteSettings").child(S.document().schemaType("siteSettings").documentId("siteSettings")),
      S.divider(),
      S.documentTypeListItem("tour").title("Tours"),
      S.documentTypeListItem("destination").title("Destinations"),
      S.documentTypeListItem("service").title("Services"),
      S.documentTypeListItem("experience").title("Experiences"),
      S.documentTypeListItem("testimonial").title("Travel stories"),
      S.documentTypeListItem("galleryItem").title("Gallery"),
      S.documentTypeListItem("stat").title("Departures board stats"),
      S.divider(),
      S.listItem()
        .title("Enquiries")
        .child(S.documentTypeList("enquiry").title("Enquiries").defaultOrdering([{ field: "receivedAt", direction: "desc" }])),
      S.listItem()
        .title("Contact messages")
        .child(S.documentTypeList("contactMessage").title("Contact messages").defaultOrdering([{ field: "receivedAt", direction: "desc" }])),
      S.documentTypeListItem("subscriber").title("Newsletter subscribers"),
    ]);
