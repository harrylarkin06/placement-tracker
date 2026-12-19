import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ApplicationsPage from './ApplicationsPage'
import { deleteApplication, listApplications } from '../lib/applicationsApi'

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
