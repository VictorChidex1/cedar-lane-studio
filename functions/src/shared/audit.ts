import { logger } from "firebase-functions/logger";
import type { AuthenticatedCaller } from "./auth.js";

/**
 * Records who changed what. Admin mutations are logged so studio operations are
 * observable in Cloud Logging (spec §16) without storing an audit collection.
 */
export function logAdminAction(
  caller: AuthenticatedCaller,
  action: string,
  detail: Record<string, unknown> = {},
): void {
  logger.info("admin action", {
    actorUid: caller.uid,
    actorEmail: caller.email,
    action,
    ...detail,
  });
}
