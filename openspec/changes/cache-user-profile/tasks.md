# Tasks: Cache User Profile

## Implementation Order

### 1. Add Storage Item Definition
**File**: `src/lib/storage.ts`  
**Validation**: Import compiles, type checking passes  
**Dependencies**: None

- Import `UserProfileSchema` from `@loom/shared`
- Define `cachedUserProfile` storage item with type `UserProfileSchema | null`
- Export the new storage item

---

### 2. Create Cached Profile Observable
**File**: `src/lib/user-profile.ts`  
**Validation**: Unit test or manual verification with console logging  
**Dependencies**: Task 1

- Import `cachedUserProfile` from `@/lib/storage`
- Implement `createCachedUserProfileObservable(userId)` function:
  - Read cached value synchronously with `await cachedUserProfile.getValue()`
  - Emit cached value immediately if non-null
  - Call `getUserProfile(userId)` for fresh data
  - Update cache with `cachedUserProfile.setValue(profile)` when fresh data arrives
  - Emit fresh profile value
  - Set up Supabase realtime subscription (reuse existing channel logic)
  - Update cache on INSERT/UPDATE/DELETE events
  - Return cleanup function to unsubscribe channel

---

### 3. Update useUserProfile Hook
**File**: `src/hooks/auth.ts`  
**Validation**: App builds, components using `useUserProfile` render correctly  
**Dependencies**: Task 2

- Change `createUserProfileObservable(userId)` call to `createCachedUserProfileObservable(userId)`
- Verify no other changes needed (return type and Observable handling remain the same)

---

### 4. Add Cache Invalidation Logic
**File**: `src/lib/user-profile.ts`  
**Validation**: Test by logging out and logging in with different user  
**Dependencies**: Task 2

- Add cache clearing at the start of `createCachedUserProfileObservable` if userId changes:
  - Compare userId with cached profile's `user_id`
  - If different, call `cachedUserProfile.setValue(null)` before proceeding
- Alternative: Handle via Observable completion/resubscription (new userId creates new Observable, old cache naturally stale)

**Note**: This may be optional if cache keying naturally handles user switches. Evaluate during implementation.

---

### 5. Manual Testing & Validation
**Validation**: All scenarios pass  
**Dependencies**: Tasks 1-4

Test the following scenarios:
- [x] First app launch (empty cache) → profile loads from database
- [x] Second page load → cached profile shows immediately, then refreshes
- [x] Profile update in settings → realtime subscription updates cache
- [x] Logout → cached profile cleared (or becomes irrelevant on next login)
- [x] Browser devtools → verify `local:cachedUserProfile` storage entry exists and updates
- [x] Network offline → cached profile available (if previously loaded)

---

### 6. Code Review & Polish
**Validation**: Code reviewed, lint passes  
**Dependencies**: Task 5

- Run `pnpm lint` to check for any issues
- Add console logging for debugging (optional, can be removed later):
  - Log cache hits vs misses
  - Log fresh fetch timing
- Ensure error handling covers cache read/write failures
- Verify no console errors during normal usage

---

## Parallelization Opportunities
- Tasks 1-2 must be sequential
- Task 3 depends on Task 2
- Task 4 can be done in parallel with Task 3 if Task 2 is complete
- Tasks 5-6 must be sequential at the end

## Rollback Plan
If issues arise:
1. Revert Task 3 (change `useUserProfile` back to non-cached Observable)
2. Keep Tasks 1-2 in codebase (unused cached Observable, harmless)
3. Storage item can remain defined (unused, harmless)

This ensures minimal disruption while allowing incremental rollout.

## Definition of Done
- [x] All 5 requirements from spec.md are implemented
- [x] `useUserProfile` returns cached profile synchronously when available
- [x] Fresh profile fetched in background on every mount
- [x] Realtime subscriptions update cache
- [x] No console errors or warnings
- [x] Lint passes
- [x] Manual testing scenarios validated
