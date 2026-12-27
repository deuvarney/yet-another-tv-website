import { useRef } from 'react';
import { ChevronDown, type LucideIcon } from 'lucide-react';
import * as DropdownMenuPrimitive from '@radix-ui/react-dropdown-menu';
import { DropdownMenu, DropdownMenuContent, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { useI18n } from '@/i18n';
import { choiceSummary, type ChoiceOption } from '@/utils/searchChoices';
import '../../PopularTvShowsContainer/ShowListFilters/styles.scss'; // the chip and the panel are the other filters' look
import './styles.scss';

interface ChoiceFilterProps {
    /** The filter's name: "Rating", "Sort" */
    title: string;
    /** Shown instead of the text when the bar is too narrow for it (the text stays as the accessible name and the tooltip) */
    icon: LucideIcon;
    options: ChoiceOption[];
    value: string;
    /** The choice the filter starts on: while it is chosen, the button is not lit and has no badge */
    defaultValue: string;
    onChange: (value: string) => void;
}

/**
 * A filter chip for a choice of one (minimum rating, sort order) with the same look as the other filter chips: the button
 * names the current choice ("Rating: 7+") and lights up when it is not the default; it opens a panel of radio rows.
 * It is a Radix menu of radio items, so arrow keys, Home/End and typing a letter move through the rows, Enter or Space chooses
 * (and closes), Escape closes and gives the focus back to the button, and a screen reader hears the selected row.
 * On a phone the button is only the icon with the short form of the choice as a badge (see `filter-chips-icon-only`).
 */
export default function ChoiceFilter(props: ChoiceFilterProps) {
    const { title, icon: Icon, options, value, defaultValue, onChange } = props;
    const { t, dir } = useI18n();
    const { label, short, isActive } = choiceSummary(options, value, defaultValue);
    const triggerRef = useRef<HTMLButtonElement>(null);
    const name = t('searchResults.chipValue', { name: title, value: label });

    return (
        // Not modal, like the other filter panels: the page keeps its scrollbar (and so its width) while the panel is open.
        // dir: the menu is portalled out of the page and Radix would otherwise draw it left to right (Arabic: radio marks on the wrong side)
        <DropdownMenu modal={false} dir={dir}>
            <DropdownMenuTrigger asChild>
                <button ref={triggerRef} type="button" className="filter-chip choice-chip" title={name} data-active={isActive ? 'true' : undefined}>
                    <Icon className="filter-chip-icon" aria-hidden="true" />
                    <span className="filter-chip-text">{name}</span>
                    {!!short && <span className="filter-chip-count choice-chip-badge" aria-hidden="true"><bdi>{short}</bdi></span>}
                    <ChevronDown className="filter-chip-chevron" aria-hidden="true" />
                </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="filter-popover choice-popover" align="start" sideOffset={10} collisionPadding={12}
                // A press on the chip's own button is the button's business (it opens or closes the panel). Without this, a panel that is
                // still fading out after a choice (its layer stays mounted for ~150 ms) takes that press for "outside" and closes the
                // panel the press has just reopened: issue #127. Presses elsewhere (another chip, the page) still dismiss as usual.
                onInteractOutside={(event) => { if (event.target instanceof Node && triggerRef.current?.contains(event.target)) { event.preventDefault(); } }}
            >
                <DropdownMenuLabel className="choice-popover-title">{title}</DropdownMenuLabel>
                <DropdownMenuRadioGroup value={value} onValueChange={onChange}>
                    {options.map((option) => (
                        <DropdownMenuPrimitive.RadioItem key={option.value} value={option.value} className="choice-option">
                            <span className="choice-option-radio" aria-hidden="true"><DropdownMenuPrimitive.ItemIndicator className="choice-option-dot" /></span>
                            {/* bdi: "7+" stays "7+" in a right-to-left page (it has no letters to say which way it reads) */}
                            <span className="choice-option-label"><bdi>{option.label}</bdi></span>
                        </DropdownMenuPrimitive.RadioItem>
                    ))}
                </DropdownMenuRadioGroup>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
