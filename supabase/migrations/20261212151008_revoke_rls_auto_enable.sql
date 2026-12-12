-- The project's own rls_auto_enable() is an event-trigger helper; nobody calls it through the API.
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
