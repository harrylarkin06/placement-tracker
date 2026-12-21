import { describe, expect, it, vi } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App'
import { supabase } from './lib/supabaseClient'
import { supabaseLikeQuery } from './test/fakeSupabase'

// Only the Supabase connection is faked. Everything else is the real code
// (useSession, applicationsApi, the pages), so these tests check that the
// pieces work together the way they do on the live site.
vi.mock('./lib/supabaseClient', () => ({
  supabase: {
    auth: {
      onAuthStateChange: vi.fn(),
      signOut: vi.fn(),
      signInWithPassword: vi.fn(),
      signUp: vi.fn(),
      resetPasswordForEmail: vi.fn(),
      updateUser: vi.fn(),
    },
    from: vi.fn(),
  },
}))

const session = { user: { id: 'user-1' } }
const acme = {
  id: 'a1',
  company: 'Acme',
  role: 'Intern',
  status: 'Applied',
  deadline: null,
}

// Renders the app with a fake login service. Returns send(), which delivers a
// login event (like INITIAL_SESSION or SIGNED_OUT) the way Supabase would.
function renderApp({ applications = [acme] } = {}) {
  let onAuthChange
  supabase.auth.onAuthStateChange.mockImplementation((callback) => {
    onAuthChange = callback
    return { data: { subscription: { unsubscribe: vi.fn() } } }
  })
  supabase.from.mockReturnValue(
    supabaseLikeQuery({ data: applications, error: null }),
  )

  render(<App />)

  const send = (event, newSession) => act(() => onAuthChange(event, newSession))
  return { send, user: userEvent.setup() }
}

describe('App', () => {
  it('shows "Loading…" until it knows whether someone is logged in', () => {
    renderApp()

    expect(screen.getByText('Loading…')).toBeInTheDocument()
    expect(screen.queryByLabelText('Email')).not.toBeInTheDocument()
  })

  it('shows the login form when nobody is logged in', () => {
    const { send } = renderApp()

    send('INITIAL_SESSION', null)

    expect(screen.getByRole('heading', { name: 'Log in' })).toBeInTheDocument()
    expect(supabase.from).not.toHaveBeenCalled()
  })

  // This is the case that crashed the live site: someone already logged in
  // from a previous visit, so the list loads straight away
  it('loads the list for someone already logged in from a previous visit', async () => {
    const { send } = renderApp()

    send('INITIAL_SESSION', session)

    expect(await screen.findByText('Acme')).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'My applications' }),
    ).toBeInTheDocument()
    expect(supabase.from).toHaveBeenCalledWith('applications')
  })

  it('goes back to the login form after logging out', async () => {
    const { send } = renderApp()
    send('INITIAL_SESSION', session)
    await screen.findByText('Acme')

    send('SIGNED_OUT', null)

    expect(screen.getByRole('heading', { name: 'Log in' })).toBeInTheDocument()
    expect(screen.queryByText('Acme')).not.toBeInTheDocument()
  })

  it('logs out when "Log out" is clicked', async () => {
    supabase.auth.signOut.mockResolvedValue({ error: null })
    const { send, user } = renderApp()
    send('INITIAL_SESSION', session)
    await screen.findByText('Acme')

    await user.click(screen.getByRole('button', { name: 'Log out' }))

    expect(supabase.auth.signOut).toHaveBeenCalledOnce()
  })

  it('shows an error when logging out fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    supabase.auth.signOut.mockResolvedValue({
      error: { name: 'AuthRetryableFetchError', message: 'Failed to fetch' },
    })
    const { send, user } = renderApp()
    send('INITIAL_SESSION', session)
    await screen.findByText('Acme')

    await user.click(screen.getByRole('button', { name: 'Log out' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      "Couldn't log out: Couldn't reach the server",
    )
  })

  it('shows an error when logging out crashes', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    supabase.auth.signOut.mockRejectedValue(new Error('internal detail'))
    const { send, user } = renderApp()
    send('INITIAL_SESSION', session)
    await screen.findByText('Acme')

    await user.click(screen.getByRole('button', { name: 'Log out' }))

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent("Couldn't log out: Something went wrong")
    expect(alert).not.toHaveTextContent('internal detail')
  })

  it('asks for a new password, before anything else, after a reset link', async () => {
    const { send } = renderApp()

    send('INITIAL_SESSION', session)
    send('PASSWORD_RECOVERY', session)

    expect(
      screen.getByRole('heading', { name: 'Choose a new password' }),
    ).toBeInTheDocument()
    expect(screen.queryByText('Acme')).not.toBeInTheDocument()
  })

  it('shows the applications and a confirmation once the new password is saved', async () => {
    supabase.auth.updateUser.mockResolvedValue({ data: {}, error: null })
    const { send, user } = renderApp()
    send('PASSWORD_RECOVERY', session)

    await user.type(screen.getByLabelText('New password'), 'newpass123')
    await user.type(screen.getByLabelText('Type it again'), 'newpass123')
    await user.click(screen.getByRole('button', { name: 'Save new password' }))

    expect(await screen.findByText('Acme')).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent(
      'Your password has been changed.',
    )
  })

  it('gives a different account a fresh page, not the previous list', async () => {
    const { send } = renderApp()
    send('INITIAL_SESSION', session)
    await screen.findByText('Acme')

    // The second account has no applications
    supabase.from.mockReturnValue(supabaseLikeQuery({ data: [], error: null }))
    send('SIGNED_IN', { user: { id: 'user-2' } })

    expect(
      await screen.findByText('No applications to show.'),
    ).toBeInTheDocument()
    expect(screen.queryByText('Acme')).not.toBeInTheDocument()
  })
})
