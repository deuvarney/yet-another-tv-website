import { useEffect, useState } from 'react';

/** How many columns a CSS grid currently lays out (auto-fill grids change with the width). 0 until measured. */
export function useGridColumns(grid: HTMLElement | null) {
    const [columns, setColumns] = useState(0);

    useEffect(() => {
        if (!grid) { return; }
        const measure = () => setColumns(getComputedStyle(grid).gridTemplateColumns.split(' ').filter(Boolean).length);
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(grid);
        return () => observer.disconnect();
    }, [grid]);

    return columns;
}
