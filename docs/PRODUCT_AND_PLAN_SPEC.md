# Shiroows — Product and Plan Specification

**Status:** Proposed product scope. Premium activation, billing, and live bot configuration are not implemented.

## Product principles

1. Keep the dashboard clear and quick to navigate.
2. Make every control's state truthful: show whether it is live, saved, unavailable, or preview-only.
3. Require explicit server-owner approval before a Free server is activated.
4. Enforce feature access on the bot/API side, not only by hiding dashboard buttons.
5. Keep server configuration isolated by Discord guild ID and enforce Discord role hierarchy and permissions.

## Feature catalogue

| Area | Scope |
| --- | --- |
| Moderation | Warn, timeout, kick, ban, temporary ban, unban, bulk actions with permission checks, moderator attribution, and reason capture |
| Moderation logs | Record who acted, target, reason, timestamp, and action result; allow filtering and export |
| AutoMod | Configurable anti-spam, mention limits, invite/link filters, keyword rules, exemptions, and graduated actions |
| Welcome | Join/leave messages, welcome embeds, onboarding prompts, and rules/verification links |
| Reaction and button roles | Self-service role panels with allow-listed roles, single- or multi-select rules, and role hierarchy validation |
| Autoroles | Assign approved roles on join or after a configured onboarding step |
| Custom commands | Server-specific commands with response templates, cooldowns, and permission rules |
| Embed builder | Reusable embed templates for announcements, rules, information, and welcome messages |
| Tickets | Private support channels, staff assignment, close/reopen flow, and transcript export |
| Starboard | Promote messages after a configurable reaction threshold to a selected channel |
| Suggestions | Submit, review, accept/decline, and publish suggestions with configurable visibility |
| Server settings | Module configuration, audit destinations, staff roles, and dashboard access |

## Proposed plan entitlements

These are capability boundaries for product planning, not live subscriptions or final commercial terms.

| Capability | Free | Premium | Premium+ |
| --- | --- | --- | --- |
| Server access | One server, owner approval required | One server | Up to three servers |
| Core moderation | Included | Included | Included |
| Basic logs | Included | Included | Included |
| Basic AutoMod and welcome | Included | Included | Included |
| Advanced AutoMod rules | — | Included | Included |
| Expanded audit-log controls | — | Included | Included |
| Custom commands and embed templates | — | Included | Included |
| Advanced role automation | — | Included | Included |
| Expanded automation limits | — | — | Included |
| Extended log retention | — | — | Included |
| Priority configuration support | — | — | Included |

Tickets, Starboard, and Suggestions should be assigned to a plan only after their operational cost and support requirements are understood. The dashboard may show their setup surfaces in preview mode before entitlements are activated.

## Approval and access lifecycle

1. A Discord server owner signs in with Discord.
2. The dashboard identifies guilds the user can manage and asks them to select one.
3. The bot is invited with only the permissions required by enabled modules.
4. A Free activation request is recorded for the selected guild.
5. The Shiroows owner approves or rejects it.
6. Approval grants a Free entitlement for that guild; revocation disables configuration and bot actions for that guild.
7. Paid plans, when introduced, must create a server-side entitlement record with an auditable status and expiry.

## Enforcement rules

- Verify the user's Discord guild permissions server-side before showing or saving guild configuration.
- Verify bot permissions and role hierarchy before executing a moderation or role action.
- Check the guild entitlement on every privileged write and bot action.
- Apply Discord API rate limits and per-module cooldowns.
- Require confirmation for bulk moderation actions and write an audit record for every successful action.
- Do not treat client-side feature flags as an authorization boundary.

## User-facing state labels

Use explicit labels such as **Preview**, **Connected**, **Pending approval**, **Active**, **Expired**, and **Unavailable**. Do not display sample counts as live data. Keep the existing Preview notice in `dashboard-preview.html` until the bot API and guild database are connected.
