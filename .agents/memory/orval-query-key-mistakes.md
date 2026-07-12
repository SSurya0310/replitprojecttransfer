---
name: Orval-generated hook query key overrides
description: A design-subagent-produced bug pattern where an explicit `queryKey` override on an Orval/React Query hook is copy-pasted from a sibling hook instead of using that hook's own `getX...QueryKey` helper.
---

When a page calls multiple Orval-generated `use*` hooks for the same route param (e.g. `useGetPolicy(id, ...)` and `useGetImpactPreview(id, ...)` both keyed on the same `id`), it's easy to author (or have a subagent author) every hook's `query.queryKey` option by copy-pasting the *first* hook's key helper, e.g. giving both hooks `queryKey: getGetPolicyQueryKey(id)`.

**Why it matters:** React Query dedupes/caches strictly by query key. If two different endpoints share a key, one hook's cached response silently satisfies the other — the second hook renders the *first* hook's data shape, producing "works with the wrong data" bugs (fields read as `undefined`, no visible network error, because the request never fires — react-query treats it as already cached).

**How to apply:** whenever a page overrides `query.queryKey` explicitly on more than one generated hook, verify each override calls that hook's *own* `getX...QueryKey` helper (matching the hook's own name), not a neighboring hook's helper. Grep the page for `queryKey: get` and check each hook name lines up with its key helper name before trusting rendered data, especially right after a design-subagent frontend build.
