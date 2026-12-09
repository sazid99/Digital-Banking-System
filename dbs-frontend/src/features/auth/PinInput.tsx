import { useRef } from 'react'

interface PinInputProps {
  label: string
  value: string
  onChange: (value: string) => void
  autoFocus?: boolean
  disabled?: boolean
}

export function PinInput({ label, value, onChange, autoFocus = false, disabled = false }: PinInputProps) {
  const inputs = useRef<Array<HTMLInputElement | null>>([])

  // Keep the PIN as digits while moving focus between the six controlled boxes.
  const setDigit = (index: number, digit: string) => {
    const next = Array.from({ length: 6 }, (_, position) => value[position] ?? '')
    next[index] = digit
    onChange(next.join('').replace(/\s+$/, ''))
  }

  const handleChange = (index: number, rawValue: string) => {
    const digits = rawValue.replace(/\D/g, '')
    if (digits.length > 1) {
      const pasted = digits.slice(0, 6)
      onChange(pasted)
      inputs.current[Math.min(pasted.length, 5)]?.focus()
      return
    }
    setDigit(index, digits)
    if (digits && index < 5) inputs.current[index + 1]?.focus()
  }

  const handlePaste = (event: React.ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault()
    const pasted = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6)
    if (!pasted) return
    onChange(pasted)
    inputs.current[Math.min(pasted.length, 5)]?.focus()
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>, index: number) => {
    if (event.key === 'Backspace' && !value[index] && index > 0) {
      inputs.current[index - 1]?.focus()
    }
    if (event.key === 'ArrowLeft' && index > 0) inputs.current[index - 1]?.focus()
    if (event.key === 'ArrowRight' && index < 5) inputs.current[index + 1]?.focus()
  }

  return (
    <div className="pin-input-group" role="group" aria-label={label}>
      {Array.from({ length: 6 }, (_, index) => (
        <input
          key={index}
          ref={(element) => { inputs.current[index] = element }}
          aria-label={`${label}, digit ${index + 1}`}
          autoComplete={index === 0 ? 'one-time-code' : 'off'}
          autoFocus={autoFocus && index === 0}
          disabled={disabled}
          inputMode="numeric"
          maxLength={6}
          onChange={(event) => handleChange(index, event.target.value)}
          onKeyDown={(event) => handleKeyDown(event, index)}
          onPaste={handlePaste}
          pattern="[0-9]*"
          type="password"
          value={value[index] && value[index] !== ' ' ? value[index] : ''}
        />
      ))}
    </div>
  )
}
