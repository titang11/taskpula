# TaskPula UX research and design direction

**Branch:** `design/taskpula-world-class-minimal-ui`  
**Research date:** 5 December 2026  
**Scope:** Presentation and interaction design only. This document does not authorize changes to production financial, authentication, database, or security controls.

## Product objective

TaskPula is a Botswana-first digital marketing, market research and consumer engagement platform. The member experience must make it easy to discover suitable research studies, brand campaigns, verified assignments and digital-growth activities, then understand the requirements, participate, submit evidence and track review and reward status.

The interface should feel like a credible, contemporary opportunity platform—not a generic task list, gambling product, social network or financial app.

## Live products reviewed

| Product | What was reviewed | Transferable lesson |
|---|---|---|
| Airtasker | Public homepage and mobile rendering | Explain the service in one sentence, show the participation path, make the next action obvious, and surface trust and safety cues near the decision point. |
| Upwork | Public homepage and mobile rendering | Organize a broad marketplace into understandable categories and make search/discovery a primary workflow. |
| Revolut | Public homepage and mobile rendering | Financial information benefits from clear hierarchy, restrained visual language, explicit product labels and strong trust signals. |
| Duolingo | Public homepage | Progress, feedback and small milestones can support repeat engagement when they reinforce a real user goal. |

### Design trend research

The 2026 trend review highlighted motion used to communicate state, progressive disclosure, context-aware personalization, modular layouts and multimodal interaction. These are treated as options, not requirements. TaskPula should adopt a trend only where it improves task comprehension, speed, confidence or accessibility.

Sources:
- https://www.airtasker.com/
- https://www.upwork.com/
- https://www.revolut.com/
- https://www.duolingo.com/
- https://www.pixelmatters.com/insights/7-ui-design-trends-to-watch-in-2026
- https://webpo.space/blog/best-mobile-app-ui-design

## Product design principles

1. **Purpose before decoration.** Every screen should tell members where they are, what is available and what the next useful action is.
2. **Opportunity cards must answer the decision questions.** Show activity type, concise description, reward amount and currency, eligibility or location where supplied, deadline where supplied, and a clear details action. Never invent missing fields.
3. **Explain the work before asking for commitment.** Task detail views should make instructions, proof requirements, eligibility and reward approval conditions easy to scan.
4. **Make verification visible.** Use clear states such as available, accepted/in progress, submitted, under review, approved and rejected—only where the underlying application state supports them.
5. **Separate wallet states.** Available balance, pending review and completed transactions must not be conflated. Visual treatment must not imply a payout has been completed when it has only been requested.
6. **Use engagement responsibly.** Progress indicators and milestones may motivate participation, but rewards must remain tied to verified work and transparent rules. Avoid casino-like mechanics, countdown pressure or misleading scarcity.
7. **Mobile-first, not mobile-only.** Prioritize readable type, comfortable touch targets, short forms, thumb-friendly actions, resilient layouts and reduced-motion support.
8. **Progressive disclosure.** Keep discovery uncluttered; expose detailed instructions and proof requirements when a member opens an opportunity.
9. **Accessible by default.** Maintain strong contrast, visible keyboard focus, semantic headings, descriptive controls, and reduced-motion support.
10. **Botswana-first clarity.** Use BWP/Pula consistently, locally meaningful examples and clear language. Do not imply that every opportunity is available nationwide if its actual eligibility is narrower.

## Proposed experience architecture

### Public landing
- Clear proposition and one primary action.
- Sponsored banner inventory remains distinct and visibly labelled.
- Explain Research, Campaigns, Tasks and Digital Growth as participation routes.
- Explain that rewards depend on the stated verification and approval process.
- Keep the shared homepage for signed-out and signed-in visitors; show a relevant dashboard action to authenticated members.

### Member discovery
- Search and category filters.
- Opportunity cards with decision-critical information.
- Details view before acceptance or submission.
- Clear empty, loading, unavailable and error states.
- Favorites or saved opportunities are secondary conveniences, not the primary navigation model.

### Participation and activity
- A visible sequence: discover → review requirements → participate → submit → review.
- Activity history with human-readable statuses and dates.
- Clear rejection feedback where the application supplies a reason.

### Wallet
- Strongly distinguish available ledger balance from pending activity.
- Present transaction history in a consistent, scannable list.
- Label payout requests as requests until settlement is confirmed.
- No new financial actions or logic are part of this visual redesign.

### Admin
- Keep admin surfaces distinct from member discovery.
- Prioritize operational scanning: opportunity status, review queues, budget indicators and exceptions.
- Existing authorization remains authoritative; hiding a control is never a security boundary.

## Visual direction

A modern, confident and approachable interface:
- Bright, calm surfaces with a subtle cool-neutral canvas.
- TaskPula blue for primary actions and navigation emphasis; red as a restrained secondary accent; green only for positive/verified states.
- Clear typography, strong spacing rhythm and compact but readable data density.
- Soft depth and layered surfaces used selectively, not blanket glass effects.
- Distinctive but restrained hero treatment; avoid oversized decorative visuals that push opportunities below the fold.
- Functional motion only: hover/focus feedback, drawer transitions and state changes, with reduced-motion support.

## Implementation boundaries

This research-led branch is a presentation-layer experiment. Do not modify or deploy changes to:
- wallet credits/debits or ledger calculations;
- payout requests, approvals, reservations or settlements;
- campaign funding or budget enforcement;
- reward approval database functions;
- Supabase RLS or authorization policies;
- fraud-prevention functions;
- production Edge Functions, secrets or deployment configuration.

Any future request to change these areas requires isolated database testing, security review and explicit approval.

## Validation checklist before merge

- [ ] Verify all hero and navigation actions route to existing views.
- [ ] Test guest, authenticated member and admin navigation separately.
- [ ] Check task discovery, task details and submission screens at mobile and desktop widths.
- [ ] Confirm all task and wallet values are sourced from existing application data.
- [ ] Confirm no presentation state is mistaken for an authoritative financial or approval state.
- [ ] Check keyboard focus, contrast, reduced motion and form labels.
- [ ] Run HTML/CSS/JavaScript checks and a browser acceptance pass.
- [ ] Review the final diff to confirm the protected production controls were not changed.

**Status:** Research-informed visual refinement has been committed to the separate branch. Browser acceptance testing and production deployment have not been performed.
