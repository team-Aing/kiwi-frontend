import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'
import { resetMock } from '../api/mock'
import { endSession } from '../auth/session'

// jsdom에 dialog 기능이 없을 때만 최소한으로 흉내 낸다.
HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
  this.open = true
}
HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
  this.open = false
}

afterEach(() => {
  cleanup()
  endSession()
  resetMock()
})
