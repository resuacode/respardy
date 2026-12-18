import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { ChallengeView } from '../../challenge/challenge'
import { ChallengeControls } from './ChallengeControls'

const view = (phase: ChallengeView['phase'], actor: string | null = null): ChallengeView => ({
  phase,
  actor,
})

describe('ChallengeControls', () => {
  it('anuncia la fase en un role=status', () => {
    const { rerender } = render(
      <ChallengeControls view={view('preparation')} members={[]} onCommand={vi.fn()} />,
    )
    expect(screen.getByRole('status')).toHaveTextContent('Preparación')
    rerender(<ChallengeControls view={view('running')} members={[]} onCommand={vi.fn()} />)
    expect(screen.getByRole('status')).toHaveTextContent('En marcha')
    rerender(<ChallengeControls view={view('judging')} members={[]} onCommand={vi.fn()} />)
    expect(screen.getByRole('status')).toHaveTextContent('Juicio')
  })

  it('«Empezar» solo en preparación, «Terminar ya» solo en marcha, ninguno en juicio', async () => {
    const onCommand = vi.fn()
    const { rerender } = render(
      <ChallengeControls view={view('preparation')} members={[]} onCommand={onCommand} />,
    )
    expect(screen.queryByRole('button', { name: 'Terminar ya' })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Empezar' }))
    expect(onCommand).toHaveBeenCalledWith({ command: 'start' })

    rerender(<ChallengeControls view={view('running')} members={[]} onCommand={onCommand} />)
    expect(screen.queryByRole('button', { name: 'Empezar' })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Terminar ya' }))
    expect(onCommand).toHaveBeenCalledWith({ command: 'finish' })

    rerender(<ChallengeControls view={view('judging')} members={[]} onCommand={onCommand} />)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('con disabled los botones no actúan', () => {
    render(
      <ChallengeControls view={view('preparation')} members={[]} disabled onCommand={vi.fn()} />,
    )
    expect(screen.getByRole('button', { name: 'Empezar' })).toBeDisabled()
  })
})
