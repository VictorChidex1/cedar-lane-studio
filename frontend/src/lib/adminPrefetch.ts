import {
  adminFetchServices,
  adminFetchStaff,
  fetchAdminExceptions,
  fetchAdminSchedules,
  fetchAdminOverview,
} from './adminApi'
import { ADMIN_CACHE_KEYS, loadCached } from './adminCache'

/**
 * Warms every admin dataset in parallel when the workspace opens, so moving
 * between pages renders from memory instead of paying a function cold start.
 */
export function prefetchAdminData() {
  void loadCached(ADMIN_CACHE_KEYS.overview, fetchAdminOverview).catch(() => {})
  void loadCached(ADMIN_CACHE_KEYS.services, adminFetchServices).catch(() => {})
  void loadCached(ADMIN_CACHE_KEYS.staff, adminFetchStaff).catch(() => {})
  void loadCached(ADMIN_CACHE_KEYS.schedules, fetchAdminSchedules).catch(() => {})
  void loadCached(ADMIN_CACHE_KEYS.exceptions, () => fetchAdminExceptions({})).catch(() => {})
}
