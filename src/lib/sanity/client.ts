import "server-only";
import { createClient, type SanityClient } from "@sanity/client";
import { env, features } from "@/lib/env";

/**
 * Sanity clients. Server-only: tokens never reach the browser.
 *  - readClient  : published content via the CDN
 *  - writeClient : ONLY for creating enquiry/subscriber documents
 */
let read: SanityClient | null = null;
let write: SanityClient | null = null;

export function readClient(): SanityClient | null {
  if (!features.sanity) return null;
  read ??= createClient({
    projectId: env.SANITY_PROJECT_ID!,
    dataset: env.SANITY_DATASET,
    apiVersion: env.SANITY_API_VERSION,
    useCdn: !env.SANITY_READ_TOKEN,
    token: env.SANITY_READ_TOKEN,
    perspective: "published",
  });
  return read;
}

export function writeClient(): SanityClient | null {
  if (!features.sanityWrite) return null;
  write ??= createClient({
    projectId: env.SANITY_PROJECT_ID!,
    dataset: env.SANITY_DATASET,
    apiVersion: env.SANITY_API_VERSION,
    useCdn: false,
    token: env.SANITY_WRITE_TOKEN,
  });
  return write;
}
