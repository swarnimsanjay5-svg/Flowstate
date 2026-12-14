import type { SessionFormInput, ValidationResult } from '../types/study';
import { getTodayIso, isValidIsoDate } from './dateUtils';

export function validateSessionInput(
  input: SessionFormInput,
  todayIso: string = getTodayIso()
): ValidationResult {
  const errors: Record<string, string> = {};

  const dateVal = (input.date || '').trim();
  const resolvedSubject =
    input.subject === '__custom__'
      ? (input.customSubject || '').trim()
      : (input.subject || '').trim();
  const minutesRaw = String(input.minutes ?? '').trim();
  const minutesNum = Number(minutesRaw);
  const confNum = Number(input.confidence);

  if (!dateVal || !isValidIsoDate(dateVal)) {
    errors.date = 'Enter a valid calendar date (YYYY-MM-DD).';
  } else if (dateVal > todayIso) {
    errors.date = 'Session date cannot be in the future.';
  } else if (dateVal < '2020-01-01') {
    errors.date = 'Enter a study date from 2020 onwards.';
  }

  if (!resolvedSubject) {
    errors.subject =
      input.subject === '__custom__'
        ? 'Enter a custom subject name.'
        : 'Select a subject.';
  } else if (resolvedSubject.length > 40) {
    errors.subject = 'Subject name must be 40 characters or fewer.';
  }

  if (minutesRaw === '' || !Number.isFinite(minutesNum)) {
    errors.minutes = 'Enter the number of minutes studied.';
  } else if (minutesNum <= 0) {
    errors.minutes = 'Minutes studied must be greater than 0.';
  } else if (minutesNum > 600) {
    errors.minutes = 'Single session cannot exceed 600 minutes (10 hours).';
  }

  if (!Number.isInteger(confNum) || confNum < 1 || confNum > 5) {
    errors.confidence = 'Choose a confidence rating between 1 and 5.';
  }

  const firstError = Object.values(errors)[0] || '';
  return {
    valid: Object.keys(errors).length === 0,
    errors,
    firstError,
  };
}

export function validateExamInput(
  subject: string,
  title: string,
  dateVal: string,
  todayIso: string = getTodayIso()
): ValidationResult {
  const errors: Record<string, string> = {};
  const trimmedSub = (subject || '').trim();
  const trimmedTitle = (title || '').trim();
  const trimmedDate = (dateVal || '').trim();

  if (!trimmedSub) {
    errors.subject = 'Choose a subject for this exam.';
  }
  if (!trimmedTitle) {
    errors.title = 'Enter an assessment or exam name.';
  } else if (trimmedTitle.length > 60) {
    errors.title = 'Assessment name must be 60 characters or fewer.';
  }
  if (!trimmedDate || !isValidIsoDate(trimmedDate)) {
    errors.date = 'Enter a valid calendar date.';
  } else if (trimmedDate < todayIso) {
    errors.date = 'Exam date must be today or in the future.';
  }

  const firstError = Object.values(errors)[0] || '';
  return {
    valid: Object.keys(errors).length === 0,
    errors,
    firstError,
  };
}
