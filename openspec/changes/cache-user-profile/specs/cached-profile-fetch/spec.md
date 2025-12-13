## ADDED Requirements

### Requirement: Storage Item Definition
The system SHALL define a WXT storage item for caching user profiles in browser local storage, using the same storage API pattern as other cached data in the application.

#### Scenario: Storage item created with proper typing
- **WHEN** the `cachedUserProfile` storage item is defined in `src/lib/storage.ts`
- **THEN** it SHALL be typed as `storage.defineItem<UserProfileSchema | null>`
- **AND** it SHALL use `"local:cachedUserProfile"` as the storage key
- **AND** it SHALL provide `{ fallback: null }` as the default value
- **AND** it SHALL be exported for use by the user-profile module

---

### Requirement: Cache-First Profile Observable
The system SHALL provide an Observable factory function that returns cached profile data immediately while fetching fresh data from the server in the background, ensuring optimal perceived performance without sacrificing data freshness.

#### Scenario: Observable returns cached value first
- **WHEN** `createCachedUserProfileObservable(userId)` is called
- **AND** a cached profile exists in storage for the current userId
- **THEN** the Observable SHALL emit the cached profile synchronously (first emission)
- **AND** the Observable SHALL initiate a background fetch from the database via `getUserProfile(userId)`
- **AND** the Observable SHALL emit the fresh profile when the fetch completes (second emission)
- **AND** the Observable SHALL update the cache storage with the fresh profile

#### Scenario: Observable handles missing cache
- **WHEN** `createCachedUserProfileObservable(userId)` is called
- **AND** no cached profile exists for the current userId
- **THEN** the Observable SHALL emit `null` synchronously (first emission)
- **AND** the Observable SHALL fetch the profile from the database
- **AND** the Observable SHALL emit the fresh profile when available (second emission)
- **AND** the Observable SHALL store the fetched profile in cache

#### Scenario: Observable handles undefined userId
- **WHEN** `createCachedUserProfileObservable(userId)` is called
- **AND** userId is `undefined` or `null`
- **THEN** the Observable SHALL emit `null`
- **AND** no database fetch SHALL be initiated
- **AND** no cache operations SHALL be performed

---

### Requirement: Realtime Subscription Integration
The system SHALL maintain existing Supabase realtime channel subscriptions for the `user_profiles` table to keep cached data synchronized with server-side changes, ensuring cache consistency across updates made from other clients or edge functions.

#### Scenario: Realtime update updates cache
- **WHEN** a Supabase realtime `UPDATE` event is received for the user's profile
- **AND** the Observable is actively subscribed
- **THEN** the Observable SHALL emit the updated profile to all subscribers
- **AND** the cache storage SHALL be updated with the new profile data

#### Scenario: Realtime insert updates cache
- **WHEN** a Supabase realtime `INSERT` event is received for the user's profile
- **AND** the Observable is actively subscribed
- **THEN** the Observable SHALL emit the new profile to all subscribers
- **AND** the cache storage SHALL be updated with the inserted profile

#### Scenario: Realtime delete clears cache
- **WHEN** a Supabase realtime `DELETE` event is received for the user's profile
- **AND** the Observable is actively subscribed
- **THEN** the Observable SHALL emit `null` to all subscribers
- **AND** the cached profile SHALL be cleared (set to `null` in storage)

---

### Requirement: Hook Integration
The `useUserProfile` React hook SHALL use the cached Observable instead of the direct database Observable to provide instant profile availability on component mount.

#### Scenario: Hook uses cached Observable
- **WHEN** the `useUserProfile` hook is called in a React component
- **AND** a valid userId exists from the current session
- **THEN** the hook SHALL call `createCachedUserProfileObservable(userId)` instead of `createUserProfileObservable(userId)`
- **AND** the hook SHALL return the Observable value via `useObservable`
- **AND** the component SHALL receive the cached profile immediately (if available)
- **AND** the component SHALL receive the fresh profile asynchronously after database fetch

---

### Requirement: Cache Invalidation on Session Change
The system SHALL clear cached profile data when the user session changes to prevent showing stale data from a previous user session.

#### Scenario: Cache cleared on userId change
- **WHEN** `createCachedUserProfileObservable(userId)` is called
- **AND** the provided userId differs from the cached profile's `user_id`
- **THEN** the cached profile SHALL be cleared via `cachedUserProfile.setValue(null)`
- **AND** a fresh database fetch SHALL be initiated for the new userId

#### Scenario: Cache cleared on logout
- **WHEN** the user session becomes `null` (logout)
- **AND** `createCachedUserProfileObservable(undefined)` is called
- **THEN** the cached profile SHALL be cleared
- **AND** no database fetch SHALL occur

---

## Implementation Notes

### Storage Pattern
Follow the existing pattern in `src/lib/storage.ts`:
```typescript
export const cachedUserProfile = storage.defineItem<UserProfileSchema | null>(
  "local:cachedUserProfile",
  { fallback: null }
);
```

### Observable Architecture
The cached Observable should:
1. Read from cache synchronously via `cachedUserProfile.getValue()`
2. Emit cached value immediately if present
3. Call existing `getUserProfile(userId)` for fresh data
4. Update cache and emit fresh value when available
5. Subscribe to Supabase realtime changes (reuse existing channel logic)
6. Update cache on every realtime event

### Key Difference from `useWXTStorage`
Unlike `useWXTStorage` which watches storage changes across tabs/contexts, this implementation:
- Uses storage as a cache, not as the source of truth
- Always fetches fresh data on mount (background refresh)
- Updates cache based on database events (realtime subscriptions)

### Error Handling
- Failed cache reads should not block database fetches
- Cache write failures should be logged but not thrown
- Database fetch errors should be handled per existing behavior

## Testing Considerations
1. First mount with empty cache → null then profile
2. Second mount with cache → cached profile then fresh profile
3. Realtime update → cache updated, subscribers notified
4. Session change → old cache cleared, new cache initialized
5. Network offline → cached profile available, fetch fails gracefully
