import type { Clock } from '../../domain/Clock'

export class BrowserClock implements Clock {
  now(): Date {
    return new Date()
  }
}
