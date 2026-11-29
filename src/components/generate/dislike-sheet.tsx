import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useAuth } from '@/auth';
import { AppText, Button, OptionList, Sheet, TextField, useToast } from '@/components/ui';
import type { LineFeedback } from '@/engine';
import { appInfo, type AppInfo } from '@/feedback/app-info';
import type { FeedbackRepo } from '@/feedback/feedback-repo';
import { sendFeedback } from '@/feedback/send';
import { setForTicket, ticketContext } from '@/feedback/ticket';
import { useGenerateSession } from '@/generate/generate-provider';
import type { ResultSet } from '@/generate/session';
import { uuid } from '@/lib/uuid';
import { radius, spacing, useTheme } from '@/theme';

/** The reasons a thumbs-down offers, in the user's own words (his choice, 2026-11-28). */
export const DISLIKE_REASONS: { value: LineFeedback; label: string }[] = [
  { value: 'generic', label: 'Too generic' },
  { value: 'not_relevant', label: 'Not relevant' },
  { value: 'cringe', label: 'Too cringe' },
  { value: 'other', label: 'Something else' },
];

/** The longest note for "Something else" (the database allows 300). */
export const DISLIKE_NOTE_MAX = 300;

/** The button that writes a new set fixing the line, by why it was marked. */
const FIX_BUTTON: Record<LineFeedback, string> = {
  generic: 'Get more specific lines',
  not_relevant: 'Get more relevant lines',
  cringe: 'Get less cringe lines',
  other: 'Get new lines',
  too_much: 'Get softer lines',
  too_tame: 'Get bolder lines',
  not_me: 'Get lines more like me',
  too_long: 'Get shorter lines',
};

export function dislikeLabel(reason: LineFeedback): string {
  return DISLIKE_REASONS.find((item) => item.value === reason)?.label ?? reason;
}

export type DislikeSheetProps = {
  visible: boolean;
  set: ResultSet;
  lineId: string;
  /** True while lines are being written: no new fix can start. */
  busy: boolean;
  onClose: () => void;
  /** Writes a new set from this one that fixes the line. */
  onFix: () => void;
  /** Tests pass fakes. */
  send?: FeedbackRepo['send'];
  app?: AppInfo;
};

/**
 * The thumbs-down on a line: why it missed, in one tap ("Something else" asks for the user's
 * own words). The mark is saved with the line at once and steers the next lines. When the
 * sheet closes, the mark is also sent as a ticket with the line, the set and the screenshot,
 * so it can be read with `npm run tickets` and the prompts fixed. A mark that did not change
 * is not sent twice.
 */
export function DislikeSheet({
  visible,
  set,
  lineId,
  busy,
  onClose,
  onFix,
  send = sendFeedback,
  app = appInfo(),
}: DislikeSheetProps) {
  const { colors } = useTheme();
  const toast = useToast();
  const { session: auth } = useAuth();
  const session = useGenerateSession();

  const saved = session.feedback[lineId] ?? null;
  const savedNote = session.feedbackNotes[lineId] ?? '';
  /** "Something else" picked: the field shows until its words are saved. */
  const [writing, setWriting] = useState(saved === 'other');
  const [note, setNote] = useState(savedNote);
  /** The mark last sent for this line. One that was already there when the sheet opened was sent then. */
  const sent = useRef<string | null>(saved ? `${saved}:${savedNote}` : null);

  const position = set.lineIds.indexOf(lineId);
  const line = set.output.kind === 'lines' ? set.output.lines[position] : undefined;
  if (!line) return null;

  /** Sends the mark as a ticket, unless this exact mark was sent already. */
  const report = () => {
    if (!saved) return;
    const key = `${saved}:${savedNote}`;
    if (sent.current === key) return;
    sent.current = key;
    const marks = {
      liked: session.liked,
      feedback: session.feedback,
      feedbackNotes: session.feedbackNotes,
      copiedLineId: session.copiedLineId,
      kept: session.kept,
    };
    const context = ticketContext(
      'thumbs-down',
      app,
      setForTicket(set, marks, { context: session.context, username: session.username }),
      {
        position: position + 1,
        text: line.text,
        hook: line.hook,
        move: line.move ?? null,
        reason: saved,
        note: savedNote || null,
      },
    );
    const userId = auth?.user.id;
    const label = dislikeLabel(saved);
    const failed = () => toast.show('Saved, but it could not be sent to Banter. Check your internet.', 'danger');
    try {
      void send(
        { id: uuid(), kind: 'lines', message: savedNote ? `${label}: ${savedNote}` : label, context },
        userId ? { userId, screenshot: session.screenshot?.image.base64 ?? null, pictures: [] } : null,
      ).catch(failed);
    } catch {
      failed();
    }
  };

  const pick = (reason: LineFeedback) => {
    if (reason === 'other') {
      // Saved once the user has said what it is.
      setWriting(true);
      return;
    }
    setWriting(false);
    setNote('');
    session.setFeedback(lineId, reason);
  };

  const words = note.trim();
  const unsavedNote = writing && (saved !== 'other' || words !== savedNote);

  const saveNote = () => {
    if (!words) return;
    session.setFeedback(lineId, 'other', words);
  };

  const done = () => {
    report();
    onClose();
    if (saved) toast.show('Thanks, noted. Banter will steer away from it.', 'info');
  };

  return (
    <Sheet
      testID="feedback-sheet"
      visible={visible}
      title="What's wrong with it?"
      subtitle="Banter steers away from it. It is also sent to Banter with the screenshot, to make the lines better."
      onClose={done}>
      <View style={[styles.quote, { backgroundColor: colors.background, borderColor: colors.border }]}>
        <AppText testID="feedback-line-text" numberOfLines={3}>
          {line.text}
        </AppText>
      </View>
      <OptionList
        testIDPrefix="feedback"
        options={DISLIKE_REASONS}
        value={writing ? 'other' : saved}
        onSelect={pick}
      />
      {writing ? (
        <TextField
          testID="feedback-note"
          label="What's the issue?"
          placeholder="She is not in an elevator, it sounds rude…"
          value={note}
          onChangeText={setNote}
          // One line, saved from the keyboard too: a tall box pushed Save under the keyboard.
          maxLength={DISLIKE_NOTE_MAX}
          returnKeyType="done"
          onSubmitEditing={saveNote}
          autoFocus
        />
      ) : null}

      {unsavedNote ? (
        <Button testID="feedback-note-save" icon="check" label="Save" onPress={saveNote} disabled={!words} />
      ) : saved ? (
        <>
          <Button
            testID="feedback-fix"
            icon="newLines"
            label={FIX_BUTTON[saved]}
            onPress={() => {
              report();
              onFix();
            }}
            disabled={busy}
          />
          <View style={styles.actions}>
            <Button
              testID="feedback-clear"
              style={styles.fill}
              variant="ghost"
              label="Take it back"
              onPress={() => {
                session.setFeedback(lineId, null);
                onClose();
              }}
            />
            <Button testID="feedback-done" style={styles.fill} variant="secondary" label="Done" onPress={done} />
          </View>
        </>
      ) : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  quote: { borderRadius: radius.md, borderWidth: 1, padding: spacing.md },
  actions: { flexDirection: 'row', gap: spacing.sm },
  fill: { flex: 1 },
});
