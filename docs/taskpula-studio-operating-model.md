# TaskPula Studio — company-wide delivery model

## Purpose

TaskPula Studio is a lightweight public demonstration workspace for the company's service model. It presents campaign examples, departmental responsibilities, a sample delivery lifecycle, a visual creative preview and a local-only campaign brief builder.

## Departments and ownership

### Marketing
- Translate client objectives into audience, proposition, channel and measurement plans.
- Produce research-led campaign strategies and acquisition/engagement experiments.
- Report reach, response, conversion and learning using defined metrics.

### Operations
- Own the delivery runbook, participant instructions, scheduling, support and evidence review.
- Escalate safeguarding, quality, fraud and delivery exceptions.
- Close each live project with a reconciled report.

### IT and information security
- Maintain the platform, deployment, access control, data protection, integrations and release quality.
- Verify server-side authorization and database controls; do not rely on client-side checks.
- Preserve wallet ledger, payout approvals, reward calculations and payment integrations.

### Graphics and design
- Maintain visual identity and accessible design standards.
- Create campaign-specific social tiles, banners, posters, instructions and digital assets.
- Ensure claims, imagery, brand use and sponsor references are approved.

## Demo content boundaries

The six campaign examples and campaign brief builder are illustrative. The builder updates a local preview and offers a copy action. It does not store or transmit the draft. The campaign workflow simulation is client-side only. It does not:
- create live campaigns or participant tasks;
- contact sponsors or participants;
- upload evidence or collect personal data;
- reserve or spend a campaign budget;
- create wallet transactions, payouts or rewards;
- write to Supabase or any production service.

No sample campaign should be represented to a sponsor as an active engagement, verified result or completed case study.

## Zero-cost operating policy

This release uses the existing GitHub repository, GitHub Pages hosting and GitHub Actions quality checks. It introduces no paid APIs, subscriptions, analytics scripts, external tracking or new backend services. Any later cost-bearing feature requires separate owner approval.

## Release and verification checklist

- [ ] Static JavaScript syntax and local asset checks pass.
- [ ] Service-worker precache includes Studio assets.
- [ ] Studio page loads at the GitHub Pages project path.
- [ ] Campaign filters and six detail previews work.
- [ ] Each sample workflow simulation reports demo-only completion.
- [ ] Department tabs and creative preview work.
- [ ] Campaign brief preview updates and copy action handles clipboard availability.
- [ ] Mobile and desktop layout reviewed.
- [ ] Production Supabase, wallet and payout flows remain unchanged.
