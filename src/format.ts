const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

/** 0이 아닌 아주 작은 금액이 $0.00으로 보이면 안 쓴 것으로 오해하므로 따로 표시한다. */
export function formatUsd(value: number): string {
  return value > 0 && value < 0.01 ? '$0.01 미만' : usd.format(value)
}
