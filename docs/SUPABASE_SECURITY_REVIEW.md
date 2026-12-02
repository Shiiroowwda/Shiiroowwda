# Supabase Security Review

**Audit date:** 2 December 2026  
**Scope:** Existing Supabase Auth, table security posture, and project advisor findings.  
**Changes applied:** None. This is a review and remediation plan, not a migration.

## Findings

| Finding | Current state | Priority |
| --- | --- | --- |
| Compromised-password protection | Supabase advisor reports leaked-password protection is disabled. | Review Auth configuration |
| `site_owner_profile` RLS performance | Advisor reports two RLS InitPlan warnings. | Optimize after inspecting current policies |
| `site_owner_profile.owner_user_id` index | Foreign key is not indexed. | Add an index |
| `bot_status` RLS | RLS is enabled but no policies are present. | Keep private; define a trusted write/read path |

## Recommended remediation

### 1. Index the profile foreign key

After confirming the column and existing indexes in the target database, add:

```sql
create index if not exists site_owner_profile_owner_user_id_idx
  on public.site_owner_profile (owner_user_id);
```

This supports lookups and joins that filter by `owner_user_id`.

### 2. Review profile RLS policy expressions

Inspect the current `SELECT`, `INSERT`, and `UPDATE` policies before changing them. If a policy calls `auth.uid()` directly for each row, Supabase's recommended optimization pattern is often to wrap the stable identity lookup:

```sql
(owner_user_id = (select auth.uid()))
```

This is only a policy-expression pattern, not a complete replacement policy. Preserve the current ownership rules and test with two separate authenticated users before applying a migration.

### 3. Keep bot heartbeat writes server-only

`bot_status` is not a public configuration table. Keep RLS enabled. Let the Cloudflare Worker or bot backend write heartbeats with a server-held credential. Never place a Supabase `service_role` secret in `site-config.js`, browser storage, or a public repository.

For the public status badge, prefer the existing Worker endpoint and return only a safe status, timestamp, and optional public version. Do not expose internal diagnostics, credentials, or guild data. Do not add a broad anonymous `SELECT` policy merely to make the badge work.

### 4. Review password protection settings

The advisor reports compromised-password protection is disabled. Check **Supabase Dashboard → Authentication → Security** and enable leaked/compromised-password protection if password-based sign-in is enabled or planned. Shiroows currently uses Discord OAuth in its UI, so do not add an unnecessary password sign-in flow just to clear the warning.

## Verification checklist

- [ ] Export or back up the current policy definitions before editing.
- [ ] Add the missing foreign-key index in a reviewed migration.
- [ ] Review and optimize existing owner-profile policies without broadening access.
- [ ] Test profile read/write as the owner and as a different authenticated user.
- [ ] Confirm anonymous clients cannot read or write `bot_status`.
- [ ] Confirm the Worker can update heartbeats without exposing its credentials.
- [ ] Re-run Supabase advisors and review remaining warnings.

No RLS policies, Auth settings, API keys, or database rows were modified as part of this audit.
