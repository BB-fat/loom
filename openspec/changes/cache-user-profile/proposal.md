# Proposal: Cache User Profile

## Change ID
`cache-user-profile`

## Problem Statement
The `useUserProfile` hook currently fetches the user profile from the Supabase database on every mount, causing a noticeable delay that degrades user experience. Since user profiles change infrequently, this network round-trip is unnecessary on every render and can be optimized with local caching.

## Current Behavior
- `useUserProfile()` calls `createUserProfileObservable(userId)` which immediately invokes `getUserProfile(userId)` to fetch from the database
- The hook returns `null` initially and updates once the network request completes (typical latency: 200-500ms depending on network conditions)
- Every component that mounts with `useUserProfile()` triggers a new database query
- Real-time updates are handled via Supabase realtime subscriptions to the `user_profiles` table

## Proposed Solution
Implement a cache-first strategy for user profiles using WXT browser storage:

1. **Storage Layer**: Define a `WxtStorageItem` for cached user profiles (similar to `disabledSites` in `src/lib/storage.ts`)
2. **Modified Hook**: Update `useUserProfile()` to:
   - Return cached profile immediately (synchronous fast path)
   - Fetch fresh profile from database in the background (asynchronous slow path)
   - Update cache when fresh data arrives
   - Maintain existing realtime subscription behavior for cross-tab/server updates
3. **Cache Invalidation**: Clear cache on user logout/session change

## Benefits
- **Improved UX**: Instant profile display on subsequent page loads and component mounts
- **Reduced Network Load**: Fewer redundant database queries for unchanged data
- **Maintained Consistency**: Realtime subscriptions ensure cache stays fresh when profiles update

## Risks & Mitigations
- **Risk**: Stale data shown briefly before fresh fetch completes
  - **Mitigation**: Background refresh happens immediately, typical staleness < 500ms
- **Risk**: Cache invalidation failures could show outdated profiles
  - **Mitigation**: Cache keyed by `userId`, automatically cleared on session change

## Scope
This change only affects:
- `src/hooks/auth.ts` (modify `useUserProfile`)
- `src/lib/user-profile.ts` (add `createCachedUserProfileObservable` helper)
- `src/lib/storage.ts` (add `cachedUserProfile` storage item)

No changes to database schema, edge functions, or Supabase realtime subscriptions.

## Dependencies
- Existing `useWXTStorage` pattern (reference implementation)
- WXT storage API (`storage.defineItem`)
- Current Observable-based architecture

## Out of Scope
- Caching other Supabase queries (suggestions, invitation codes, etc.)
- Profile prefetching or preloading strategies
- Offline-first capabilities

## Success Criteria
1. `useUserProfile()` returns cached profile synchronously when available
2. Fresh profile fetched and cache updated on every hook mount
3. Realtime updates continue to work as before
4. Cache cleared on logout/session change
5. No observable regression in profile freshness during normal usage
