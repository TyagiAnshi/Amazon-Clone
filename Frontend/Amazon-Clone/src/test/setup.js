// A fixed clock keeps coupon tests from breaking the day the sample coupons end. Only Date is faked; timers stay real.
import { vi } from 'vitest'

vi.useFakeTimers({ toFake: ['Date'] })
vi.setSystemTime(new Date('2026-12-12T10:00:00Z'))
