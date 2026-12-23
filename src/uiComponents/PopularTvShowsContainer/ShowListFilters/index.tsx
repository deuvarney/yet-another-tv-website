import { Label } from "@/components/ui/label";
import { UpdatedCheckbox } from "@/components/ui/checkbox"

import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover"


import { useAppDispatch, useAppSelector } from '@/hooks/redux';


import {
    selectAvailableOriginCountries,
    selectSetOriginCountriesFilter,
    selectAvailableOriginLanguages,
    selectSetOriginalLanguagesFilter,
    selectAvailableGenreIds,
    selectSetGenresFilter
} from '../selectors';
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { updateOriginalLanguagesFilter, updateOriginCountriesFilter, updateGenresFilter } from "../actionCreators";
import { genreIdMapping } from "@/constants/tvGenreMappings";
import { ChevronDown, Filter } from "lucide-react";
import './styles.scss';

// Create function to determine if the values in 2 sets are the same
function areSetsEqual(set1: Set<string>, set2: Set<string>) {
    if (set1.size !== set2.size) {
        return false;
    }
    for (const item of set1) {
        if (!set2.has(item)) {
            return false;
        }
    }
    return true;
}


interface ShowListFilterOptionProps {
    title: string;
    listSet: Set<string>;
    activeItems?: Set<string>;
    onApply: (activeItems: Set<string>) => void;
}

/**
 * One filter chip and its popover. The checkboxes edit a local draft; nothing changes in the list until Apply.
 * The draft is reset to the applied selection whenever the popover opens or closes (Escape, outside click or Apply),
 * so an abandoned edit never lingers.
 */
export function ShowListFilterOption(props: ShowListFilterOptionProps) {
    const { title, listSet, activeItems, onApply } = props;
    const [isOpen, setIsOpen] = useState(false);
    const [draft, setDraft] = useState(() => new Set<string>(activeItems));
    const activeCount = activeItems?.size ?? 0;
    // Derived from the current selection, so no state/effect is needed to keep them in sync
    const isApplyDisabled = areSetsEqual(draft, activeItems || new Set());
    const isClearDisabled = draft.size === 0;

    function onOpenChange(open: boolean) {
        setIsOpen(open);
        setDraft(new Set(activeItems));
    }

    function onCheckedChange(isChecked: boolean | string, item: string) {
        const next = new Set(draft);
        if (isChecked) {
            next.add(item);
        } else {
            next.delete(item);
        }
        setDraft(next);
    }

    function onApplyClick() {
        onApply(draft);
        setIsOpen(false);
    }

    return (
        <Popover open={isOpen} onOpenChange={onOpenChange}>
            <PopoverTrigger asChild>
                <button type="button" className="filter-chip" data-active={activeCount > 0 ? 'true' : undefined}>
                    {title}
                    {!!activeCount && <span className="filter-chip-count" aria-label={`${activeCount} selected`}>{activeCount}</span>}
                    <ChevronDown className="filter-chip-chevron" aria-hidden="true" />
                </button>
            </PopoverTrigger>
            <PopoverContent className="filter-popover" align="start" sideOffset={10} collisionPadding={12}>
                <div className="filter-popover-head">
                    <h3>{title}</h3>
                    <span aria-live="polite">{draft.size ? `${draft.size} selected` : 'None selected'}</span>
                </div>
                <ul className="filter-options">
                    {Array.from(listSet).map((item) => (
                        <li key={item} className="filter-option" data-checked={draft.has(item) ? 'true' : undefined}>
                            <UpdatedCheckbox id={`terms-${item}`} checked={draft.has(item)} onCheckedChange={(checked) => onCheckedChange(checked, item)} />
                            <Label className="filter-option-label" htmlFor={`terms-${item}`}>{item}</Label>
                        </li>
                    ))}
                    {!listSet.size && <li className="filter-options-empty">Nothing to filter by yet.</li>}
                </ul>
                <div className="filter-popover-actions">
                    <Button variant="ghost" disabled={isClearDisabled} onClick={() => setDraft(new Set())}>Clear</Button>
                    <Button disabled={isApplyDisabled} onClick={onApplyClick}>Apply</Button>
                </div>
            </PopoverContent>
        </Popover>
    );
}

/** "en" -> "English": capitalised language names instead of raw codes */
function languageLabel(code: string) {
    try {
        const name = new Intl.DisplayNames(undefined, { type: 'language' }).of(code) || code;
        return name.charAt(0).toLocaleUpperCase() + name.slice(1);
    } catch {
        return code;
    }
}

function ShowListFilters(/*props*/) {
    const availableOriginCountries = useAppSelector(selectAvailableOriginCountries);
    const setOriginCountries = useAppSelector(selectSetOriginCountriesFilter);

    const availableOriginLanguages = useAppSelector(selectAvailableOriginLanguages);
    const setOriginalLanguages = useAppSelector(selectSetOriginalLanguagesFilter);

    const availableGenreIds = useAppSelector(selectAvailableGenreIds);
    const setGenreIds = useAppSelector(selectSetGenresFilter);

    const mappedAvailableGenreIds = new Set(Array.from(availableGenreIds).map((id) => genreIdMapping[id] || id));
    const mappedSetGenreIds = new Set(Array.from(setGenreIds).map((id) => genreIdMapping[id]));

    // console.log('### mappedSetGenreIds', mappedSetGenreIds);
    const dispatch = useAppDispatch();


    function onCountryFilterApply(activeItems: Set<string>) {
        dispatch(updateOriginCountriesFilter(activeItems));
    }

    // The list shows language names; the store keeps the codes, so translate on the way in and out
    const mappedAvailableLanguages = new Set(Array.from(availableOriginLanguages).map(languageLabel).sort());
    const mappedSetLanguages = new Set(Array.from(setOriginalLanguages).map(languageLabel));

    function onOriginalLanguagesApply(activeItems: Set<string>) {
        const codes = Array.from(availableOriginLanguages).filter((code) => activeItems.has(languageLabel(code)));
        dispatch(updateOriginalLanguagesFilter(new Set(codes)));
    }

    function onGenresApply(activeItems: Set<string>) {
        const unmappedActiveItems = Array.from(activeItems).map(
            (stringVal) => {
                const [key] = Object.entries(genreIdMapping).find(([ , val]) => val === stringVal) || [];
                return key;
            }
        ).filter(n => n !== undefined);
        // console.log('### unmappedActiveItems', unmappedActiveItems);
        dispatch(updateGenresFilter(new Set(unmappedActiveItems)));
    }

    return (
        <div className="show-filters" role="group" aria-label="Filter shows">
            <span className="show-filters-label"><Filter aria-hidden="true" />Filters</span>

            <ShowListFilterOption title="Country" listSet={availableOriginCountries} activeItems={setOriginCountries} onApply={onCountryFilterApply} />
            <ShowListFilterOption title="Language" listSet={mappedAvailableLanguages} activeItems={mappedSetLanguages} onApply={onOriginalLanguagesApply} />
            <ShowListFilterOption title="Genres" listSet={mappedAvailableGenreIds} activeItems={mappedSetGenreIds} onApply={onGenresApply} />
        </div>
    );
}


export default ShowListFilters;