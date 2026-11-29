-- Thumbs-down reasons, as the user chose them on 2026-11-28: "Too generic", "Not relevant",
-- "Too cringe" and "Something else", where he writes what the issue is.
--
-- The older reasons stay valid, so lines already marked with them keep their mark; the app
-- offers only the four. The note holds the user's own words for "Something else".
alter table public.lines drop constraint lines_feedback_check;
alter table public.lines add constraint lines_feedback_check
  check (feedback in (
    'generic', 'not_relevant', 'cringe', 'other',
    'too_much', 'too_tame', 'not_me', 'too_long'
  ));
comment on column public.lines.feedback is
  'Why the user did not like this line, or null. The app offers generic, not_relevant, cringe '
  'and other (with feedback_note); too_much, too_tame, not_me and too_long remain on older lines.';

alter table public.lines add column feedback_note text
  check (char_length(feedback_note) between 1 and 300);
alter table public.lines add constraint lines_feedback_note_needs_reason
  check (feedback_note is null or feedback is not null);
comment on column public.lines.feedback_note is
  'The user''s own words for what was wrong with the line ("Something else"), or null.';
