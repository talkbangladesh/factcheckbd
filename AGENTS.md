# Architecture rules

- Preserve validated same-origin sign-in destinations in session storage across OAuth redirects; this returns users to their requested page without permitting external redirects.
- Resolve admin access from authenticated backend roles, and distinguish failed permission checks from confirmed denial; outages must not appear as lost privileges.