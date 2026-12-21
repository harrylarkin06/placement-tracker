import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import AuthForm from './AuthForm'
import { supabase } from '../lib/supabaseClient'

vi.mock('../lib/supabaseClient', () => ({
  supabase: { auth: { signUp: vi.fn(), signInWithPassword: vi.fn() } },
}))

async function fillIn(user) {
  await user.type(screen.getByLabelText('Email'), 'student@example.com')
  await user.type(screen.getByLabelText('Password'), 'correct-horse')
}

describe('AuthForm', () => {
  it('logs in with the email and password typed', async () => {
    supabase.auth.signInWithPassword.mockResolvedValue({
      data: {},
      error: null,
    })
    const user = userEvent.setup()
    render(<AuthForm />)

    await fillIn(user)
    await user.click(screen.getByRole('button', { name: 'Log in' }))

    expect(supabase.auth.signInWithPassword).toHaveBeenCalledWith({
      email: 'student@example.com',
      password: 'correct-horse',
    })
  })

  it('shows the login error, and clears it when switching to sign up', async () => {
    supabase.auth.signInWithPassword.mockResolvedValue({
      data: {},
      error: { message: 'Invalid login credentials' },
    })
    const user = userEvent.setup()
    render(<AuthForm />)

    await fillIn(user)
    await user.click(screen.getByRole('button', { name: 'Log in' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Invalid login credentials',
    )

    await user.click(
      screen.getByRole('button', { name: 'Need an account? Sign up' }),
    )
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Sign up' })).toBeInTheDocument()
  })

  it('shows a general message and re-enables the button when login crashes', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    supabase.auth.signInWithPassword.mockRejectedValue(
      new Error('internal detail the user should not see'),
    )
    const user = userEvent.setup()
    render(<AuthForm />)

    await fillIn(user)
    await user.click(screen.getByRole('button', { name: 'Log in' }))

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Something went wrong')
    expect(alert).not.toHaveTextContent('internal detail')
    expect(screen.getByRole('button', { name: 'Log in' })).toBeEnabled()
  })

  it('asks the user to confirm their email when sign up returns no session', async () => {
    supabase.auth.signUp.mockResolvedValue({
      data: { session: null },
      error: null,
    })
    const user = userEvent.setup()
    render(<AuthForm />)

    await user.click(
      screen.getByRole('button', { name: 'Need an account? Sign up' }),
    )
    await fillIn(user)
    await user.click(screen.getByRole('button', { name: 'Sign up' }))

    expect(supabase.auth.signUp).toHaveBeenCalledWith({
      email: 'student@example.com',
      password: 'correct-horse',
    })
    expect(await screen.findByText(/check your email/i)).toBeInTheDocument()
  })
})
