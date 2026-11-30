# Security Specification (Phase 0)

## 1. Data Invariants
1. **Identity Integrity**: No user can create a `StudyMaterial` with an `authorId` different from `request.auth.uid`, nor create/update a `LeaderboardProfile` for another `userId`.
2. **Email Verification Gate**: All write operations require `request.auth != null && request.auth.token.email_verified == true`.
3. **Zero PII Exposure**: Neither `materials` nor `leaderboard` stores `email`, `phone`, or private PII; public reads only expose chosen `displayName` / `authorName` and study metrics.
4. **Immutable Ownership & Timestamps**: `authorId`, `uid`, and `createdAt` cannot be modified after creation. `createdAt` and `updatedAt` must equal `request.time`.
5. **Action-Scoped Updates**: Updating a `StudyMaterial` is strictly split into author-edit (`affectedKeys().hasOnly(['subjectId','chapterId','examType','itemType','title','content','answer','year','marks','imageDataUrl','linkUrl','authorName','updatedAt'])`) and upvote-toggle (`affectedKeys().hasOnly(['upvotes','upvotedBy','updatedAt'])`).
6. **Volumetric Bounds**: Every string and array enforces strict `.size()` bounds (`title <= 160`, `content <= 8000`, `imageDataUrl <= 450000`, `studiedChapterIds <= 100`, `upvotedBy <= 500`).

## 2. Adversarial Payloads ("Dirty Dozen")
1. Unauthenticated `materials` create -> `PERMISSION_DENIED`
2. Create `materials` with spoofed `authorId != request.auth.uid` -> `PERMISSION_DENIED`
3. Create `materials` with ghost shadow field `{ isAdmin: true }` -> `PERMISSION_DENIED`
4. Create `materials` with invalid `examType: "Surprise"` -> `PERMISSION_DENIED`
5. Create `materials` with oversized `title` (> 160 chars) -> `PERMISSION_DENIED`
6. Create `materials` with forged `createdAt` != `request.time` -> `PERMISSION_DENIED`
7. Update `materials` owned by another user modifying `title` -> `PERMISSION_DENIED`
8. Update `materials` upvote action sneaking in `title` change -> `PERMISSION_DENIED`
9. Delete `materials` owned by another user -> `PERMISSION_DENIED`
10. Create `leaderboard/{otherUid}` with `uid == otherUid` -> `PERMISSION_DENIED`
11. Update `leaderboard/{uid}` changing `createdAt` or `uid` -> `PERMISSION_DENIED`
12. Create `leaderboard/{uid}` with `studiedCount != studiedChapterIds.size()` -> `PERMISSION_DENIED`
