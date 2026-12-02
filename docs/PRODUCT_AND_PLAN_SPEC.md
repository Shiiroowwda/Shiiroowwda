# Shiroows bot — feature and plan proposal

Status: product proposal / not implemented as a complete live service.

This document is the current source of truth for the planned public plan limits and feature scope. The static website and dashboard are previews; they do not grant entitlements, change Discord servers, or process payments.

## People behind Shiroows

- **Locally — Founder / project direction:** works on the ideas, design, website and overall direction.
- **Zaderoith — Developer / coding and English:** helps with coding, technical ideas and English writing. His public Discord profile is pending a verified Discord user ID; do not invent an avatar or provider identity.

## Plan limits

| Plan | Server limit | Approval |
|---|---:|---|
| Free | 2 servers | No approval required |
| Advanced | 6 servers | No manual approval step planned |
| Premium+ | Unlimited* | No manual approval step planned |

*Premium+ is intended to be unlimited for normal use, with fair-use and service-protection limits so one account cannot exhaust shared resources.

## Free — everyday server tools

- Moderation commands: warn, timeout, kick, ban, unban, with a reason and moderator attribution.
- Basic moderation case history and essential server logs.
- Core AutoMod: spam, invite/link and mention-flood protection.
- Welcome messages, rules panel, button verification and a default member role.
- Basic autoroles and simple self-service role menus.
- A guided setup checklist and starter presets.
- One dashboard workspace for managing up to two servers.

## Advanced — deeper control

Includes Free, plus:

- Advanced AutoMod rules, keyword filters, raid signals and configurable escalation.
- Searchable and filterable audit logs with export.
- Bulk moderation tools with previews, permission checks and a final confirmation step.
- Custom slash commands and reusable responses.
- Embed builder with live message preview and reusable templates.
- Tickets, suggestions, polls and starboard.
- More flexible reaction-role panels and onboarding rules.
- Scheduled announcements and reminders.
- Reusable configuration templates across up to six servers.

## Premium+ — multi-community workspace

Includes Advanced, plus:

- Unlimited servers, with fair-use limits to protect the service.
- Multi-server workspace, shared templates and bulk configuration.
- Automation workflows with multiple conditions and actions.
- Configuration backup, change history and guided restore.
- Extended event history and broader activity insights.
- Advanced verification and anti-raid configuration.
- Larger automation and scheduling allowance, subject to published operational limits.

## Convenience and usability requirements

1. **First-run checklist:** guide an owner through log channels, verification, welcome messages and staff access.
2. **Quick search / command palette:** search dashboard sections and jump to a setting with a keyboard shortcut.
3. **Starter recipes:** one-click-to-configure examples for anti-spam, onboarding and warning escalation; always show the proposed changes before applying.
4. **Reusable templates:** copy settings between servers without copying secrets or server-specific IDs blindly.
5. **Permission-aware dashboard:** only show actions a signed-in user is allowed to use; verify every action again on the server.
6. **Safer moderation:** show target, reason, scope and affected members before a bulk action; require an explicit confirmation.
7. **Change history:** show who changed a setting, what changed and when. Provide a clear way to revert supported changes.
8. **Useful search and filters:** searchable logs, saved filters, clear empty states and export where the plan allows it.
9. **Consistent previews:** embed, welcome and announcement editors should preview the Discord message before publishing.
10. **Clear setup feedback:** explain what is missing, why a setting is unavailable and how to fix it. Do not rely on generic success/failure toasts.

## Implementation boundaries

- Current HTML dashboard screens are visual previews only.
- Do not treat sample member counts, activity, latency, uptime or module statuses as live data.
- Plan entitlements must be enforced in the API/database, never only in frontend visibility.
- Server caps must be checked server-side during bot installation, server linking and every configuration request.
- OAuth identity and Discord guild permissions must be verified before exposing or changing a server configuration.
- Do not expose bot tokens, Supabase service credentials, or other private credentials in browser code.
- Billing, subscription state, backups, advanced automation and scheduled posts are not enabled by this proposal.
