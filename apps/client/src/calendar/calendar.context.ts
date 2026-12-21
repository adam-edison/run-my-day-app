import type { CalendarEventsRead } from '@run-my-day/core/calendar';
import { createContext } from 'react';

export const CalendarReadContext = createContext<CalendarEventsRead | null>(null);
