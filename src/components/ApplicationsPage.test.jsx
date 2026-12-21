import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ApplicationsPage from './ApplicationsPage'
import {
  createApplication,
  deleteApplication,
  listApplications,
  updateApplication,
} from '../lib/applicationsApi'

vi.mock('../lib/applicationsApi', () => ({
  listApplications: vi.fn(),
  deleteApplication: vi.fn(),
  createApplication: vi.fn(),
  updateApplication: vi.fn(),
}))

const acme = {
  id: 'a1',
  company: 'Acme',
  role: 'Intern',
  status: 'Applied',
  deadline: null,
}
const globex = {
  id: 'g1',
  company: 'Globex',
  role: 'Analyst',
  status: 'Offer',
  deadline: '2026-11-05',
}

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

describe('ApplicationsPage', () => {
  it('empties the form and reloads the list after adding an application', async () => {
    listApplications
      .mockResolvedValueOnce({ data: [], error: null })
      .mockResolvedValueOnce({ data: [acme], error: null })
    createApplication.mockResolvedValue({ data: null, error: null })
    const user = userEvent.setup()
    render(<ApplicationsPage />)

    await screen.findByText('No applications to show.')
    await user.type(screen.getByLabelText('Company'), 'Acme')
    await user.type(screen.getByLabelText('Role'), 'Intern')
    await user.type(screen.getByLabelText('Notes'), 'Referral')
    await user.click(screen.getByRole('button', { name: 'Add application' }))

    expect(await screen.findByText('Acme')).toBeInTheDocument()
    expect(screen.getByLabelText('Company')).toHaveValue('')
    expect(screen.getByLabelText('Role')).toHaveValue('')
    expect(screen.getByLabelText('Notes')).toHaveValue('')
  })

  it('goes back to an empty "add" form after saving an edit', async () => {
    listApplications.mockResolvedValue({ data: [acme], error: null })
    updateApplication.mockResolvedValue({ data: acme, error: null })
    const user = userEvent.setup()
    render(<ApplicationsPage />)

    await screen.findByText('Acme')
    await user.click(screen.getByRole('button', { name: 'Edit Acme Intern' }))
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(
      await screen.findByRole('heading', { name: 'Add application' }),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Company')).toHaveValue('')
  })

  it('sorts by deadline, soonest first, when chosen', async () => {
    listApplications.mockResolvedValue({ data: [acme, globex], error: null })
    const user = userEvent.setup()
    render(<ApplicationsPage />)

    await screen.findByText('Acme')
    // Newest first by default: the order the database returned
    expect(
      screen.getAllByRole('listitem').map((item) => item.textContent),
    ).toEqual([
      expect.stringContaining('Acme'),
      expect.stringContaining('Globex'),
    ])

    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Sort applications' }),
      'Deadline (soonest first)',
    )

    // Globex has a deadline and Acme doesn't, so Globex comes first
    expect(
      screen.getAllByRole('listitem').map((item) => item.textContent),
    ).toEqual([
      expect.stringContaining('Globex'),
      expect.stringContaining('Acme'),
    ])
  })

  it('shows readable dates and notes for each application', async () => {
    listApplications.mockResolvedValue({
      data: [
        {
          ...globex,
          date_applied: '2026-10-01',
          notes: 'Referral from Sam\nFollow up in a week',
        },
      ],
      error: null,
    })
    render(<ApplicationsPage />)

    const item = await screen.findByRole('listitem')
    expect(item).toHaveTextContent('Deadline: 5 Nov 2026')
    expect(item).toHaveTextContent('Applied: 1 Oct 2026')
    expect(item).toHaveTextContent('Referral from Sam')
    expect(item).not.toHaveTextContent('2026-11-05')
  })

  it('leaves out dates and notes that were not entered', async () => {
    listApplications.mockResolvedValue({
      data: [{ ...acme, date_applied: null, notes: null }],
      error: null,
    })
    render(<ApplicationsPage />)

    const item = await screen.findByRole('listitem')
    expect(item).not.toHaveTextContent('Deadline')
    expect(item).not.toHaveTextContent('Applied:')
  })

  it('shows the applications once loaded', async () => {
    listApplications.mockResolvedValue({ data: [acme, globex], error: null })
    render(<ApplicationsPage />)

    expect(screen.getByText('Loading…')).toBeInTheDocument()
    expect(await screen.findByText('Acme')).toBeInTheDocument()
    expect(screen.getByText('Globex')).toBeInTheDocument()
  })

  it('shows a readable message when loading fails', async () => {
    listApplications.mockResolvedValue({
      data: null,
      error: { message: 'TypeError: Failed to fetch', code: '' },
    })
    render(<ApplicationsPage />)

    expect(await screen.findByRole('alert')).toHaveTextContent(
      "Couldn't reach the server",
    )
  })

  it('shows a readable message instead of "Loading…" when loading crashes', async () => {
    listApplications.mockRejectedValue(new TypeError('Failed to fetch'))
    render(<ApplicationsPage />)

    expect(await screen.findByRole('alert')).toHaveTextContent(
      "Couldn't reach the server",
    )
    expect(screen.queryByText('Loading…')).not.toBeInTheDocument()
  })

  it('does not delete when the user cancels the confirmation', async () => {
    listApplications.mockResolvedValue({ data: [acme], error: null })
    vi.spyOn(window, 'confirm').mockReturnValue(false)
    const user = userEvent.setup()
    render(<ApplicationsPage />)

    await screen.findByText('Acme')
    await user.click(screen.getByRole('button', { name: 'Delete Acme Intern' }))

    expect(deleteApplication).not.toHaveBeenCalled()
    expect(screen.getByText('Acme')).toBeInTheDocument()
  })

  it('deletes after confirmation and reloads the list', async () => {
    listApplications
      .mockResolvedValueOnce({ data: [acme, globex], error: null })
      .mockResolvedValueOnce({ data: [globex], error: null })
    deleteApplication.mockResolvedValue({ error: null })
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const user = userEvent.setup()
    render(<ApplicationsPage />)

    await screen.findByText('Acme')
    await user.click(screen.getByRole('button', { name: 'Delete Acme Intern' }))

    expect(deleteApplication).toHaveBeenCalledWith('a1')
    await vi.waitFor(() =>
      expect(screen.queryByText('Acme')).not.toBeInTheDocument(),
    )
    expect(screen.getByText('Globex')).toBeInTheDocument()
    expect(listApplications).toHaveBeenCalledTimes(2)
  })

  it('shows an error and keeps the row when delete fails', async () => {
    listApplications.mockResolvedValue({ data: [acme], error: null })
    deleteApplication.mockResolvedValue({
      error: { code: '42501', message: 'raw' },
    })
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const user = userEvent.setup()
    render(<ApplicationsPage />)

    await screen.findByText('Acme')
    await user.click(screen.getByRole('button', { name: 'Delete Acme Intern' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      "You don't have permission",
    )
    expect(screen.getByText('Acme')).toBeInTheDocument()
  })

  it('shows an error when delete crashes', async () => {
    listApplications.mockResolvedValue({ data: [acme], error: null })
    deleteApplication.mockRejectedValue(new TypeError('Failed to fetch'))
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const user = userEvent.setup()
    render(<ApplicationsPage />)

    await screen.findByText('Acme')
    await user.click(screen.getByRole('button', { name: 'Delete Acme Intern' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      "Couldn't reach the server",
    )
    expect(screen.getByText('Acme')).toBeInTheDocument()
  })

  it('leaves edit mode when the application being edited is deleted', async () => {
    listApplications
      .mockResolvedValueOnce({ data: [acme, globex], error: null })
      .mockResolvedValueOnce({ data: [globex], error: null })
    deleteApplication.mockResolvedValue({ error: null })
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const user = userEvent.setup()
    render(<ApplicationsPage />)

    await screen.findByText('Acme')
    await user.click(screen.getByRole('button', { name: 'Edit Acme Intern' }))
    await user.click(screen.getByRole('button', { name: 'Delete Acme Intern' }))

    expect(
      await screen.findByRole('heading', { name: 'Add application' }),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Company')).toHaveValue('')
  })

  it('stays in edit mode when a different application is deleted', async () => {
    listApplications
      .mockResolvedValueOnce({ data: [acme, globex], error: null })
      .mockResolvedValueOnce({ data: [acme], error: null })
    deleteApplication.mockResolvedValue({ error: null })
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const user = userEvent.setup()
    render(<ApplicationsPage />)

    await screen.findByText('Acme')
    await user.click(screen.getByRole('button', { name: 'Edit Acme Intern' }))
    await user.click(
      screen.getByRole('button', { name: 'Delete Globex Analyst' }),
    )

    await vi.waitFor(() =>
      expect(screen.queryByText('Globex')).not.toBeInTheDocument(),
    )
    expect(
      screen.getByRole('heading', { name: 'Edit application' }),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Company')).toHaveValue('Acme')
  })

  it('clears an old delete error when Edit is clicked', async () => {
    listApplications.mockResolvedValue({ data: [acme], error: null })
    deleteApplication.mockResolvedValue({
      error: { code: '42501', message: 'raw' },
    })
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const user = userEvent.setup()
    render(<ApplicationsPage />)

    await screen.findByText('Acme')
    await user.click(screen.getByRole('button', { name: 'Delete Acme Intern' }))
    await screen.findByRole('alert')

    await user.click(screen.getByRole('button', { name: 'Edit Acme Intern' }))

    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('fills the form when Edit is clicked', async () => {
    listApplications.mockResolvedValue({ data: [acme], error: null })
    const user = userEvent.setup()
    render(<ApplicationsPage />)

    await screen.findByText('Acme')
    await user.click(screen.getByRole('button', { name: 'Edit Acme Intern' }))

    expect(
      screen.getByRole('heading', { name: 'Edit application' }),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Company')).toHaveValue('Acme')
  })

  it('names the filter and sort dropdowns for screen readers', async () => {
    listApplications.mockResolvedValue({ data: [acme], error: null })
    render(<ApplicationsPage />)

    await screen.findByText('Acme')
    expect(
      screen.getByRole('combobox', { name: 'Filter by status' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('combobox', { name: 'Sort applications' }),
    ).toBeInTheDocument()
  })

  it('filters the list by the chosen status', async () => {
    listApplications.mockResolvedValue({ data: [acme, globex], error: null })
    const user = userEvent.setup()
    render(<ApplicationsPage />)

    await screen.findByText('Acme')
    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Filter by status' }),
      'Offer',
    )

    expect(screen.queryByText('Acme')).not.toBeInTheDocument()
    expect(screen.getByText('Globex')).toBeInTheDocument()
  })
})
