import type { CollectionPointStatus } from '../types';

interface ParsedClock {
  hour: number;
  minute: number;
  period?: 'AM' | 'PM';
}

function parsePeriod(value?: string): ParsedClock['period'] {
  if (!value) return undefined;
  return value.toUpperCase() === 'AM' ? 'AM' : 'PM';
}

function toMinutes(clock: ParsedClock, inferredPeriod?: 'AM' | 'PM'): number {
  const period = clock.period || inferredPeriod;
  let hour = clock.hour;
  if (period) {
    hour %= 12;
    if (period === 'PM') hour += 12;
  }
  return hour * 60 + clock.minute;
}

export function getCollectionPointStatus(
  hours: string,
  now: Date = new Date(),
): CollectionPointStatus {
  const match = hours.match(
    /^\s*(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?\s*(?:-|–|—|to)\s*(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?\s*$/i,
  );
  if (!match) return 'Closed';

  const opening: ParsedClock = {
    hour: Number(match[1]),
    minute: Number(match[2] || 0),
    period: parsePeriod(match[3]),
  };
  const closing: ParsedClock = {
    hour: Number(match[4]),
    minute: Number(match[5] || 0),
    period: parsePeriod(match[6]),
  };
  if (
    opening.hour > 23 ||
    closing.hour > 23 ||
    opening.minute > 59 ||
    closing.minute > 59 ||
    (opening.period && (opening.hour < 1 || opening.hour > 12)) ||
    (closing.period && (closing.hour < 1 || closing.hour > 12))
  ) {
    return 'Closed';
  }

  if (!opening.period && !closing.period && opening.hour <= 12 && closing.hour <= 12) {
    if (closing.hour === 12 && opening.hour !== 12) {
      opening.period = 'AM';
      closing.period = 'PM';
    } else if (opening.hour === 12 && closing.hour !== 12) {
      opening.period = 'PM';
      closing.period = 'PM';
    } else if (closing.hour < opening.hour || (closing.hour === opening.hour && closing.minute <= opening.minute)) {
      opening.period = 'AM';
      closing.period = 'PM';
    } else {
      opening.period = 'AM';
      closing.period = 'AM';
    }
  } else if (opening.period && !closing.period) {
    if (opening.hour === 12) {
      closing.period = opening.period === 'AM'
        ? (closing.hour === 12 ? 'PM' : 'AM')
        : (closing.hour === 12 ? 'AM' : 'PM');
    } else if (closing.hour === 12) {
      closing.period = opening.period === 'AM' ? 'PM' : 'AM';
    } else {
      closing.period = closing.hour < opening.hour ? (opening.period === 'AM' ? 'PM' : 'AM') : opening.period;
    }
  } else if (!opening.period && closing.period) {
    opening.period = closing.period === 'PM' && opening.hour <= closing.hour
      ? 'AM'
      : closing.period;
  }

  const openingMinutes = toMinutes(opening);
  const closingMinutes = toMinutes(closing);
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const wrapsMidnight = closingMinutes <= openingMinutes;
  const isOpen = wrapsMidnight
    ? currentMinutes >= openingMinutes || currentMinutes < closingMinutes
    : currentMinutes >= openingMinutes && currentMinutes < closingMinutes;
  if (!isOpen) return 'Closed';

  const minutesUntilClosing = (closingMinutes - currentMinutes + 24 * 60) % (24 * 60);
  return minutesUntilClosing <= 60 ? 'Closing Soon' : 'Open Now';
}
