import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useToolPopover } from './useToolPopover'

function Harness() {
  const { open, isPaletteOpenIn, close, toggle, togglePalette, iconRef, form, menu, nav } = useToolPopover()
  return (
    <div>
      <form ref={form} aria-label="form">
        <input aria-label="input" />
        <button type="button" aria-label="drawing" aria-expanded={open === 'drawing'} ref={iconRef('drawing')} onClick={() => toggle('drawing')} />
        <button type="button" aria-label="options" aria-expanded={open === 'options'} ref={iconRef('options')} onClick={() => toggle('options')} />
      </form>
      <nav ref={nav} aria-label="nav">
        <button type="button" aria-label="bar palette" aria-expanded={isPaletteOpenIn('bar')} onClick={togglePalette('bar')} />
      </nav>
      <div ref={menu}>
        <button type="button" aria-label="menu" aria-expanded={open === 'menu'} ref={iconRef('menu')} onClick={() => toggle('menu')} />
        <button type="button" aria-label="menu palette" aria-expanded={isPaletteOpenIn('menu')} onClick={togglePalette('menu')} />
        <button type="button" aria-label="close" onClick={close} />
      </div>
      <button type="button" aria-label="outside" />
    </div>
  )
}

const btn = (name: string) => screen.getByRole('button', { name })
const expanded = (name: string) => btn(name).getAttribute('aria-expanded')

describe('useToolPopover', () => {
  it('keeps one popover open at a time and toggles on a second press', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    await user.click(btn('drawing'))
    await user.click(btn('options'))
    expect(expanded('drawing')).toBe('false')
    expect(expanded('options')).toBe('true')
    await user.click(btn('options'))
    expect(expanded('options')).toBe('false')
  })

  it('stays open for a pointerdown inside the form, closes for one outside', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    await user.click(btn('drawing'))
    await user.click(screen.getByLabelText('input'))
    expect(expanded('drawing')).toBe('true')
    await user.click(btn('outside'))
    expect(expanded('drawing')).toBe('false')
  })

  it('Esc closes and returns focus to the opener', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    await user.click(btn('options'))
    screen.getByLabelText('input').focus()
    await user.keyboard('{Escape}')
    expect(expanded('options')).toBe('false')
    expect(btn('options')).toHaveFocus()
  })

  it('the palette host decides the inside region and the focus target', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    await user.click(btn('bar palette'))
    expect(expanded('bar palette')).toBe('true')
    await user.click(btn('menu palette'))
    expect(expanded('menu palette')).toBe('true')
    expect(expanded('bar palette')).toBe('false')
    // A pointerdown inside the menu host leaves the palette open; Esc returns focus to the menu icon.
    await user.click(btn('menu'))
    expect(expanded('menu palette')).toBe('false')
    await user.click(btn('menu palette'))
    await user.keyboard('{Escape}')
    expect(btn('menu')).toHaveFocus()
  })

  it('an outside click on the menu puts focus back on the menu icon', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    await user.click(btn('menu'))
    document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
    await new Promise((r) => setTimeout(r, 10))
    expect(expanded('menu')).toBe('false')
    expect(btn('menu')).toHaveFocus()
  })

  it('close() returns focus to the opener', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    await user.click(btn('menu'))
    await user.click(btn('close'))
    expect(expanded('menu')).toBe('false')
    expect(btn('menu')).toHaveFocus()
  })
})
