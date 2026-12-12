import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { Pill } from '../components/shell/Pill'

const meta = { component: Pill, title: 'Shell/Pill' } satisfies Meta<typeof Pill>

export default meta

type Story = StoryObj<typeof meta>

export const Plain: Story = { args: { children: 'Rodada 1' } }

export const Pupil: Story = { args: { tone: 'pupil', dot: 'var(--pupil)', children: '3 de 6' } }
