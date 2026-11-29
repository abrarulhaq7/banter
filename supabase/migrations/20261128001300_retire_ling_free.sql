-- OpenRouter no longer offers Ling 3.2 Flash for free: every request got "This model is
-- unavailable for free" (checked 2026-11-28), and the free name is gone from its model list.
-- A key on Automatic tried it each time and failed, so it is no longer offered.
update public.models
set is_active = false
where provider = 'openrouter' and model_id = 'inclusionai/ling-3.2-flash:free';
