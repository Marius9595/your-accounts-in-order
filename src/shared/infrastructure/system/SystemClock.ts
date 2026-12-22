import type { Clock } from '../../domain/Clock'

export class SystemClock implements Clock {
  constructor(private readonly value: () => Date = () => new Date()) {}

  now(): Date {
    return this.value()
  }
}
