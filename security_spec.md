# Security Specification & Threat Model (TDD)

## 1. Data Invariants
- **Identity Isolation**: A user CANNOT read, create, update, or delete any Bookmark, Highlight, or Progress state belonging to another user. Access is mathematically limited to `request.auth.uid == userId`.
- **Bookmark Integrity**:
  - `book` name and `passagePreview` must be strings no longer than 150 and 2000 characters to prevent buffer-like Denial of Wallet bloat.
  - `chapter` and `verse` must be positive integers.
  - `timestamp` must be formatted.
- **Highlight Integrity**:
  - `color` must strictly reside within the predefined enums: `['yellow', 'green', 'blue', 'pink', 'purple']`.
- **Progress Integrity**:
  - `streak` must be an integer.
  - `completedChapters` keys and list coordinates must be bound.

---

## 2. The "Dirty Dozen" Threat Payloads (Rejected by Rule Design)
Our rules are hardened to block the following operations cleanly:
1. **Unauthenticated Read**: Attempting to fetch `/users/john_doe/bookmarks/b1` without signing in.
2. **Cross-User Hijacking Read**: Authenticated user `hijacker` tries to list `/users/victim/bookmarks`.
3. **Cross-User Write Splice**: User `attacker` tries to save a bookmark inside `/users/victim/bookmarks/b2`.
4. **ID Poisoning Attack**: Passing a corrupt 200KB Unicode string as `{bookmarkId}` inside paths.
5. **Bookmark Resource Bloat**: Attempt to store a string larger than 50,000 characters as `passagePreview`.
6. **Highlight Color Poisoning**: Writing `color: "malicious_red"` instead of acceptable pastel options.
7. **Highlight Path Mismatch**: Inserting a bookmark schema structure inside a Highlight entity node coordinate.
8. **Null/Undefined Identity Spoof**: Submitting a write where `request.auth` is null but payload claims ownership.
9. **Progress State Shortcutting**: Creating a progress document with an arbitrary large streak value or corrupt attributes.
10. **Shadow Key Inject**: Inserting custom fields like `isAdmin: true` into a simple study note structure.
11. **Timestamp Forgery**: Submission of client-clocked future or historical dates as a server time anchor.
12. **Recursive O(n) Read Exhaustion**: Performing complex `get()` nested rules inside list filters to exhaust cloud budget.

---

## 3. Test Criteria
All above scenarios will be structurally validated and automatically blocked at the Firestore evaluation gateway. Let's write the Firebase Security Rules next.
