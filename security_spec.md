# Security Specification — LOCKDOWN: Logic Gates

## Data Invariants
1. A `TrialQuestion` document in `/trialQuestions/{questionId}` must contain strictly the schema-defined fields, valid `competency`/`promptType`/`speaker`/`stage`/`source` enums, bounded strings (`statement <= 600`, `symbolicForm <= 120`, `explanation <= 600`), bounded arrays (`contextClues <= 4`, `2 <= options <= 4`), `0 <= correctIndex < options.size()`, `0 <= randomSeed < 1`, `isPublic == true`, `createdByUid == request.auth.uid`, and `createdAt == request.time`.
2. A `UserProgress` document in `/userProgress/{userId}` can only be read, created, updated, or deleted by the authenticated owner whose `request.auth.uid == userId`, with `email_verified == true` on writes, `uid == userId`, `completedModules.size() <= 5`, numeric bounds (`0 <= classicBestPercent <= 100`, `0 <= endlessHighScore <= 10000`, `0 <= totalAnswered <= 100000`), and `updatedAt == request.time`.
3. Public reads of `/trialQuestions` are restricted strictly to documents where `resource.data.isPublic == true`, and no PII is stored in `trialQuestions`.
4. All other document paths are denied by default (`match /{document=**} { allow read, write: if false; }`).

## Dirty Dozen Adversarial Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated `create` on `/trialQuestions/q1` -> Denied (`isSignedIn()`).
2. Authenticated unverified-email `create` on `/trialQuestions/q1` -> Denied (`email_verified == true`).
3. Shadow field `isAdmin: true` in `create` on `/trialQuestions/q1` -> Denied (`hasOnly(...)`).
4. Oversized document ID (`> 128` chars or invalid characters) on `/trialQuestions/...` -> Denied (`isValidId`).
5. Identity spoofing `createdByUid: "other-user"` on `/trialQuestions/q2` -> Denied (`createdByUid == request.auth.uid`).
6. Backdated timestamp `createdAt` not equal to `request.time` -> Denied (`createdAt == request.time`).
7. Out-of-bounds `correctIndex: 5` when `options.size() == 4` -> Denied (`correctIndex < options.size()`).
8. Oversized `statement` string (`> 600` chars) -> Denied (`.size() <= 600`).
9. Non-owner `get` or `update` on `/userProgress/victim_uid` -> Denied (`request.auth.uid == userId`).
10. Cross-user `list` query on `/userProgress` -> Denied (`allow list: if false`).
11. Modifying immutable `uid` on `/userProgress/{userId}` update -> Denied (`incoming().uid == existing().uid`).
12. Array overflow (`completedModules.size() == 6`) on `/userProgress/{userId}` -> Denied (`.size() <= 5`).
