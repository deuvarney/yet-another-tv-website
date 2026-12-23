import { ReactNode, useEffect, useRef } from 'react';

import './styles.scss';
import { Dot } from 'lucide-react';
import IconWithText from '../base/IconWIthText';

type TvSeasonsNavBarPropType = {
    header?: string;
    seasons?: {
        id: number,
        component: ReactNode,
    }[];
    breadCrumbElem?: ReactNode;
    children?: ReactNode;
    fullWidth?: boolean;
    activeItemId?: number | string;
}

interface TvSeasonsNavBarListItemProps {
    className?: string;
    children: ReactNode;
    isActive?: boolean;
  }


export function TvSeasonsNavBarListItem(props: TvSeasonsNavBarListItemProps) {
    const { className = '', children, isActive } = props;
    return (
        <li className={`TVSeasonsNavBarList-item ${isActive ? 'TVSeasonsNavBarList-item-active' : ''} ${className}`}>
            <IconWithText>
                {isActive && <Dot className='TVSeasonsNavBarList-item-active-icon' />}
                {children}
            </IconWithText>
        </li>
    );

}

export function TvSeasonsNavBar(props: TvSeasonsNavBarPropType) {
    const { header, breadCrumbElem, fullWidth } = props;
    const listRef = useRef<HTMLUListElement>(null);
    const lastCenteredRef = useRef<Element | null>(null);

    // The panel scrolls on its own: bring the current episode/season into view (once per change, so it never fights the reader's scrolling)
    useEffect(() => {
        const list = listRef.current;
        const active = list?.querySelector('.TVSeasonsNavBarList-item-active');
        if (!list || !active || lastCenteredRef.current === active) { return; }
        lastCenteredRef.current = active;
        const target = (active as HTMLElement).offsetTop - list.clientHeight / 2 + (active as HTMLElement).offsetHeight / 2;
        list.scrollTop = Math.max(0, target);
    });

    return (
        <div className={`TVSeasonsNavBar${fullWidth? ' fullWidth':''}`}>
            <ul className="TVSeasonsNavBarList" ref={listRef}>
                {
                    !!breadCrumbElem &&
                    <li>
                        {breadCrumbElem}
                    </li>
                }

                {
                    !!header &&
                    <li>
                        <div className="TVSeasonsNavBar-title TVSeasonsNavBar-title-header">{header}</div>
                    </li>
                }

                {!!props.children && props.children}
            </ul>
        </div>
    );
}



export default TvSeasonsNavBar;
