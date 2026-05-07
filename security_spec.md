# Security Specification for WealthWise

## Data Invariants
1. A transaction MUST belong to a valid user.
2. A budget MUST belong to a valid user.
3. A savings goal MUST belong to a valid user.
4. A debt record MUST belong to a valid user.
5. Users can only read/write their own data.
6. Amounts MUST be non-negative.

## The "Dirty Dozen" Payloads (Red Team Test Cases)
1. **Identity Theft**: authenticated user A tries to create a transaction with `userId` of user B. -> Expected: PERMISSION_DENIED
2. **Resource Poisoning**: authenticated user tries to create a transaction with a 1MB string as `description`. -> Expected: PERMISSION_DENIED
3. **Ghost Field Injection**: authenticated user tries to add `isVerified: true` to their user profile. -> Expected: PERMISSION_DENIED
4. **State Shortcutting**: authenticated user tries to modify `createdAt` of a transaction on update. -> Expected: PERMISSION_DENIED
5. **Unauthorized Access**: User A tries to `get` User B's budget. -> Expected: PERMISSION_DENIED
6. **Malicious ID**: User tries to create a document with ID `../illegal/path`. -> Expected: PERMISSION_DENIED
7. **Type Poisoning**: User tries to set `amount` as a string instead of a number. -> Expected: PERMISSION_DENIED
8. **PII Blanket Leak**: User tries to list all user profiles. -> Expected: PERMISSION_DENIED
9. **Negative Budget**: User tries to set a budget limit to -100. -> Expected: PERMISSION_DENIED
10. **Shadow Transaction**: User tries to update a transaction type from 'expense' to something else. -> Expected: PERMISSION_DENIED
11. **Orphaned Budget**: User tries to create a budget for a category that is too long or invalid. -> Expected: PERMISSION_DENIED
12. **Savings Overreach**: User tries to update `currentAmount` in a savings goal beyond the `targetAmount` (though this might be okay logically, let's say we want to prevent crazy high numbers).

## The Test Runner
A `firestore.rules.test.ts` will be implemented to verify these. (Note: In this environment I might not actually run the tests but I'll specify the rules accordingly).
