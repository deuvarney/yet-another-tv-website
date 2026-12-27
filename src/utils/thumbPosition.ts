/**
 * Where a sliding "thumb" goes under the selected button of a segmented control whose buttons have different widths.
 * Everything is in px, measured inside the control's padding box (offsetLeft / offsetWidth / clientWidth), which is always
 * from the left. The thumb is placed with `inset-inline-start`, so in right-to-left the distance is taken from the right edge.
 */
export function thumbStart(buttonLeft: number, buttonWidth: number, trackWidth: number, rtl: boolean): number {
    return rtl ? trackWidth - buttonLeft - buttonWidth : buttonLeft;
}
