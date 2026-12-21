import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import SetNewPasswordForm from './SetNewPasswordForm'
import { supabase } from '../lib/supabaseClient'

// Never touch the real login service: replace it with a fake
vi.mock('../lib/supabaseClient', () => ({
  supabase: { auth: { updateUser: vi.fn() } },
}))

function renderForm() {
  const onDone = vi.fn()
  render(<SetNewPasswordForm onDone={onDone} />)
  return { onDone, user: userEvent.setup() }
}

async function typePasswords(user, first, second = first) {
  await user.type(screen.getByLabelText('New password'), first)
  await user.type(screen.getByLabelText('Type it again'), second)
  await user.click(screen.getByRole('button', { name: 'Save new password' }))
}

describe('SetNewPasswordForm', () => {
  it('saves the new password and moves on', async () => {
    supabase.auth.updateUser.mockResolvedValue({ data: {}, error: null })
    const { user, onDone } = renderForm()

    await typePasswords(user, 'newpass123')

    expect(supabase.auth.updateUser).toHaveBeenCalledWith({
      password: 'newpass123',
    })
    expect(onDone).toHaveBeenCalledOnce()
  })

  it('asks for at least 8 characters, with a hint', () => {
    renderForm()

    const box = screen.getByLabelText('New password')
    expect(box).toHaveAttribute('minlength', '8')
    expect(box).toHaveAccessibleDescription(
      'At least 8 characters, with letters and numbers.',
    )
  })

  it('stops when the two passwords do not match', async () => {
    const { user, onDone } = renderForm()

    await typePasswords(user, 'newpass123', 'newpass124')

    expect(await screen.findByRole('alert')).toHaveTextContent(
      "The passwords don't match.",
    )
    expect(supabase.auth.updateUser).not.toHaveBeenCalled()
    expect(onDone).not.toHaveBeenCalled()
  })

  it("shows Supabase's message when the password is refused", async () => {
    supabase.auth.updateUser.mockResolvedValue({
      data: {},
      error: {
        message: 'New password should be different from the old password.',
      },
    })
    const { user, onDone } = renderForm()

    await typePasswords(user, 'oldpass123')

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'New password should be different from the old password.',
    )
    expect(onDone).not.toHaveBeenCalled()
    expect(
      screen.getByRole('button', { name: 'Save new password' }),
    ).toBeEnabled()
  })

  it('shows a general message and re-enables the button when saving crashes', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    supabase.auth.updateUser.mockRejectedValue(new Error('internal detail'))
    const { user, onDone } = renderForm()

    await typePasswords(user, 'newpass123')

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Something went wrong')
    expect(alert).not.toHaveTextContent('internal detail')
    expect(onDone).not.toHaveBeenCalled()
    expect(
      screen.getByRole('button', { name: 'Save new password' }),
    ).toBeEnabled()
  })
})
