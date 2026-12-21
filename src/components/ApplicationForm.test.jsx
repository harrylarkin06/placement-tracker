import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ApplicationForm from './ApplicationForm'
import { createApplication, updateApplication } from '../lib/applicationsApi'

// Never touch the real database: replace the API with fakes
vi.mock('../lib/applicationsApi', () => ({
  createApplication: vi.fn(),
  updateApplication: vi.fn(),
}))

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

function renderForm(props = {}) {
  const onSaved = vi.fn()
  const onCancel = vi.fn()
  render(
    <ApplicationForm
      editingApp={null}
      onSaved={onSaved}
      onCancel={onCancel}
      {...props}
    />,
  )
  return { onSaved, onCancel, user: userEvent.setup() }
}

describe('ApplicationForm: adding', () => {
  it('sends empty optional fields as null with the default status', async () => {
    createApplication.mockResolvedValue({ data: null, error: null })
    const { user, onSaved } = renderForm()

    await user.type(screen.getByLabelText('Company'), 'Acme')
    await user.type(screen.getByLabelText('Role'), 'Software Intern')
    await user.click(screen.getByRole('button', { name: 'Add application' }))

    expect(createApplication).toHaveBeenCalledWith({
      company: 'Acme',
      role: 'Software Intern',
      status: 'Yet to apply',
      deadline: null,
      date_applied: null,
      notes: null,
    })
    expect(onSaved).toHaveBeenCalledOnce()
    // Form is emptied ready for the next one
    expect(screen.getByLabelText('Company')).toHaveValue('')
  })

  it('trims spaces from the ends of what was typed before saving', async () => {
    createApplication.mockResolvedValue({ data: null, error: null })
    const { user } = renderForm()

    await user.type(screen.getByLabelText('Company'), '  Acme ')
    await user.type(screen.getByLabelText('Role'), ' Software Intern  ')
    await user.type(screen.getByLabelText('Notes'), '   ')
    await user.click(screen.getByRole('button', { name: 'Add application' }))

    expect(createApplication).toHaveBeenCalledWith(
      expect.objectContaining({
        company: 'Acme',
        role: 'Software Intern',
        notes: null,
      }),
    )
  })

  it('refuses a company or role that is only spaces', async () => {
    const { user, onSaved } = renderForm()

    await user.type(screen.getByLabelText('Company'), '   ')
    await user.type(screen.getByLabelText('Role'), 'Intern')
    await user.click(screen.getByRole('button', { name: 'Add application' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      "Company and role can't be blank.",
    )
    expect(createApplication).not.toHaveBeenCalled()
    expect(onSaved).not.toHaveBeenCalled()
    // Not stuck on "Saving…"
    expect(
      screen.getByRole('button', { name: 'Add application' }),
    ).toBeEnabled()
  })

  it('does not submit without a company and role', async () => {
    const { user } = renderForm()

    await user.click(screen.getByRole('button', { name: 'Add application' }))

    expect(createApplication).not.toHaveBeenCalled()
  })

  it('shows a readable error and keeps what was typed when saving fails', async () => {
    createApplication.mockResolvedValue({
      data: null,
      error: { code: '23514', message: 'raw' },
    })
    const { user, onSaved } = renderForm()

    await user.type(screen.getByLabelText('Company'), 'Acme')
    await user.type(screen.getByLabelText('Role'), 'Intern')
    await user.click(screen.getByRole('button', { name: 'Add application' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Some of those details are not allowed',
    )
    expect(screen.getByLabelText('Company')).toHaveValue('Acme')
    expect(onSaved).not.toHaveBeenCalled()
  })

  it('disables the button while saving so it cannot be clicked twice', async () => {
    let finish
    createApplication.mockReturnValue(
      new Promise((resolve) => (finish = resolve)),
    )
    const { user } = renderForm()

    await user.type(screen.getByLabelText('Company'), 'Acme')
    await user.type(screen.getByLabelText('Role'), 'Intern')
    await user.click(screen.getByRole('button', { name: 'Add application' }))

    expect(screen.getByRole('button', { name: 'Saving…' })).toBeDisabled()

    finish({ data: null, error: null })
    expect(
      await screen.findByRole('button', { name: 'Add application' }),
    ).toBeEnabled()
  })

  it('shows an error and re-enables the button when saving crashes', async () => {
    createApplication.mockRejectedValue(new TypeError('Failed to fetch'))
    const { user, onSaved } = renderForm()

    await user.type(screen.getByLabelText('Company'), 'Acme')
    await user.type(screen.getByLabelText('Role'), 'Intern')
    await user.click(screen.getByRole('button', { name: 'Add application' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      "Couldn't reach the server",
    )
    expect(
      screen.getByRole('button', { name: 'Add application' }),
    ).toBeEnabled()
    expect(screen.getByLabelText('Company')).toHaveValue('Acme')
    expect(onSaved).not.toHaveBeenCalled()
  })

  it('has no Cancel button when adding', () => {
    renderForm()
    expect(
      screen.queryByRole('button', { name: 'Cancel' }),
    ).not.toBeInTheDocument()
  })
})

describe('ApplicationForm: editing', () => {
  const existing = {
    id: 'app-1',
    company: 'Acme',
    role: 'Intern',
    status: 'Applied',
    deadline: '2026-11-05',
    date_applied: null,
    notes: 'Referral from Sam',
  }

  it('starts filled with the existing values', () => {
    renderForm({ editingApp: existing })

    expect(screen.getByLabelText('Company')).toHaveValue('Acme')
    expect(screen.getByLabelText('Status')).toHaveValue('Applied')
    expect(screen.getByLabelText('Deadline')).toHaveValue('2026-11-05')
    expect(screen.getByLabelText('Notes')).toHaveValue('Referral from Sam')
  })

  it('updates the application by id', async () => {
    updateApplication.mockResolvedValue({ data: existing, error: null })
    const { user, onSaved } = renderForm({ editingApp: existing })

    await user.selectOptions(screen.getByLabelText('Status'), 'Interview')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(updateApplication).toHaveBeenCalledWith(
      'app-1',
      expect.objectContaining({ status: 'Interview' }),
    )
    expect(createApplication).not.toHaveBeenCalled()
    expect(onSaved).toHaveBeenCalledOnce()
  })

  it('tells the user when the application no longer exists', async () => {
    updateApplication.mockResolvedValue({
      data: null,
      error: { code: 'NOT_FOUND' },
    })
    const { user } = renderForm({ editingApp: existing })

    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'no longer exists',
    )
  })

  it('calls onCancel when Cancel is clicked', async () => {
    const { user, onCancel } = renderForm({ editingApp: existing })

    await user.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(onCancel).toHaveBeenCalledOnce()
  })
})
