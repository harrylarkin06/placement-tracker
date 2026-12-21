import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import AuthForm from './AuthForm'
import { supabase } from '../lib/supabaseClient'

vi.mock('../lib/supabaseClient', () => ({
  supabase: {
    auth: {
      signUp: vi.fn(),
      signInWithPassword: vi.fn(),
      resetPasswordForEmail: vi.fn(),
    },
  },
}))

async function fillIn(user) {
  await user.type(screen.getByLabelText('Email'), 'student@example.com')
  await user.type(screen.getByLabelText('Password'), 'correct-horse')
}

describe('AuthForm: password rules', () => {
  it('asks for at least 8 characters when signing up, with a hint', async () => {
    const user = userEvent.setup()
    render(<AuthForm />)

    await user.click(
      screen.getByRole('button', { name: 'Need an account? Sign up' }),
    )

    const password = screen.getByLabelText('Password')
    expect(password).toHaveAttribute('minlength', '8')
    expect(password).toHaveAttribute('autocomplete', 'new-password')
    expect(password).toHaveAccessibleDescription(
      'At least 8 characters, with letters and numbers.',
    )
  })

  it('has no minimum when logging in, so older shorter passwords still work', () => {
    render(<AuthForm />)

    const password = screen.getByLabelText('Password')
    expect(password).not.toHaveAttribute('minlength')
    expect(password).toHaveAttribute('autocomplete', 'current-password')
    expect(screen.queryByText(/at least 8 characters/i)).not.toBeInTheDocument()
  })

  it('lets someone with a 6 character password log in', async () => {
    supabase.auth.signInWithPassword.mockResolvedValue({
      data: {},
      error: null,
    })
    const user = userEvent.setup()
    render(<AuthForm />)

    await user.type(screen.getByLabelText('Email'), 'student@example.com')
    await user.type(screen.getByLabelText('Password'), 'abc123')
    await user.click(screen.getByRole('button', { name: 'Log in' }))

    expect(supabase.auth.signInWithPassword).toHaveBeenCalledWith({
      email: 'student@example.com',
      password: 'abc123',
    })
  })
})

describe('AuthForm: forgotten password', () => {
  async function openReset(user) {
    await user.click(screen.getByRole('button', { name: 'Forgot password?' }))
  }

  it('asks only for the email address', async () => {
    const user = userEvent.setup()
    render(<AuthForm />)

    await openReset(user)

    expect(
      screen.getByRole('heading', { name: 'Reset password' }),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toBeInTheDocument()
    expect(screen.queryByLabelText('Password')).not.toBeInTheDocument()
  })

  it('emails a reset link that comes back to this app', async () => {
    supabase.auth.resetPasswordForEmail.mockResolvedValue({
      data: {},
      error: null,
    })
    const user = userEvent.setup()
    render(<AuthForm />)

    await openReset(user)
    await user.type(screen.getByLabelText('Email'), 'student@example.com')
    await user.click(screen.getByRole('button', { name: 'Send reset link' }))

    expect(supabase.auth.resetPasswordForEmail).toHaveBeenCalledWith(
      'student@example.com',
      { redirectTo: window.location.origin },
    )
    // Never says whether the account exists
    expect(
      await screen.findByText(/if there's an account for student@example.com/i),
    ).toBeInTheDocument()
  })

  it('shows the error when the reset email cannot be sent', async () => {
    supabase.auth.resetPasswordForEmail.mockResolvedValue({
      data: {},
      error: { message: 'Email rate limit exceeded' },
    })
    const user = userEvent.setup()
    render(<AuthForm />)

    await openReset(user)
    await user.type(screen.getByLabelText('Email'), 'student@example.com')
    await user.click(screen.getByRole('button', { name: 'Send reset link' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Email rate limit exceeded',
    )
  })

  it('goes back to logging in', async () => {
    const user = userEvent.setup()
    render(<AuthForm />)

    await openReset(user)
    await user.click(screen.getByRole('button', { name: 'Back to log in' }))

    expect(screen.getByRole('heading', { name: 'Log in' })).toBeInTheDocument()
    expect(screen.getByLabelText('Password')).toBeInTheDocument()
  })

  it('explains when the app was opened from an email link that did not work', async () => {
    // authApi reads the address bar when it's first imported, so load a
    // fresh copy of this page with an expired link's details in place
    window.history.replaceState(
      null,
      '',
      '/#error=access_denied&error_description=Email+link+is+invalid+or+has+expired',
    )
    vi.resetModules()
    const { default: FreshAuthForm } = await import('./AuthForm')
    window.history.replaceState(null, '', '/')

    render(<FreshAuthForm />)

    expect(screen.getByRole('alert')).toHaveTextContent(
      "That email link didn't work (Email link is invalid or has expired)",
    )
  })
})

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
      // The confirmation email links back to this app
      options: { emailRedirectTo: window.location.origin },
    })
    expect(await screen.findByText(/check your email/i)).toBeInTheDocument()
  })

  it('shows no "check your email" message when sign up logs in straight away', async () => {
    supabase.auth.signUp.mockResolvedValue({
      data: { session: { user: { id: 'user-1' } } },
      error: null,
    })
    const user = userEvent.setup()
    render(<AuthForm />)

    await user.click(
      screen.getByRole('button', { name: 'Need an account? Sign up' }),
    )
    await fillIn(user)
    await user.click(screen.getByRole('button', { name: 'Sign up' }))

    expect(supabase.auth.signUp).toHaveBeenCalledOnce()
    expect(screen.queryByText(/check your email/i)).not.toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('shows the sign up error', async () => {
    supabase.auth.signUp.mockResolvedValue({
      data: {},
      error: { message: 'Password should be at least 6 characters.' },
    })
    const user = userEvent.setup()
    render(<AuthForm />)

    await user.click(
      screen.getByRole('button', { name: 'Need an account? Sign up' }),
    )
    await fillIn(user)
    await user.click(screen.getByRole('button', { name: 'Sign up' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Password should be at least 6 characters.',
    )
    expect(screen.queryByText(/check your email/i)).not.toBeInTheDocument()
  })

  it('shows a connection message instead of the raw error when offline', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    supabase.auth.signInWithPassword.mockResolvedValue({
      data: {},
      error: { name: 'AuthRetryableFetchError', message: 'Failed to fetch' },
    })
    const user = userEvent.setup()
    render(<AuthForm />)

    await fillIn(user)
    await user.click(screen.getByRole('button', { name: 'Log in' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      "Couldn't reach the server",
    )
  })

  it('disables the button while waiting so it cannot be clicked twice', async () => {
    let finish
    supabase.auth.signInWithPassword.mockReturnValue(
      new Promise((resolve) => (finish = resolve)),
    )
    const user = userEvent.setup()
    render(<AuthForm />)

    await fillIn(user)
    await user.click(screen.getByRole('button', { name: 'Log in' }))

    expect(screen.getByRole('button', { name: 'Log in' })).toBeDisabled()

    finish({ data: {}, error: null })
    await vi.waitFor(() =>
      expect(screen.getByRole('button', { name: 'Log in' })).toBeEnabled(),
    )
    expect(supabase.auth.signInWithPassword).toHaveBeenCalledOnce()
  })
})
