import type { Meta, StoryObj } from '@storybook/react-vite';
import LanguageMenu from '.';

const meta = {
  title: 'Settings/LanguageMenu',
  component: LanguageMenu,
} satisfies Meta<typeof LanguageMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The round button in the header */
export const HeaderButton: Story = {};
/** The full-width button in Settings, which shows the language's own name */
export const SettingsField: Story = { args: { variant: 'field' }, decorators: [(Story) => <div style={{ width: 320 }}><Story /></div>] };
/** Right to left: Arabic mirrors the layout. Use the Language switch in the toolbar to try the other seven. */
export const Arabic: Story = { args: { variant: 'field' }, globals: { locale: 'ar' }, decorators: [(Story) => <div style={{ width: 320 }}><Story /></div>] };
