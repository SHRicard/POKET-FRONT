import { describe, expect, it } from '@jest/globals';

import type { DeviceCalendar } from '../types';
import { calendarIdsForAccounts, listCalendarAccounts } from './accounts';

function calendar(id: string, account: string | null, isMain: boolean): DeviceCalendar {
  return { id, title: id, account, color: null, isMain };
}

const calendars = [
  calendar('work', 'me@company.com', true),
  calendar('holidays', 'me@company.com', false),
  calendar('personal', 'me@gmail.com', true),
  calendar('birthdays', 'me@gmail.com', false),
  calendar('phone', null, true),
];

describe('calendar accounts', () => {
  it('lists the accounts that have a main calendar', () => {
    expect(listCalendarAccounts(calendars)).toEqual(['me@company.com', 'me@gmail.com']);
  });

  it('reads only the main calendar of the chosen accounts', () => {
    expect(calendarIdsForAccounts(calendars, ['ME@company.com'])).toEqual(['work']);
    expect(calendarIdsForAccounts(calendars, [])).toEqual([]);
  });
});
