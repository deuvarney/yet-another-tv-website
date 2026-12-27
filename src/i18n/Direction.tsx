import type { ReactNode } from 'react';
import { DirectionProvider } from '@radix-ui/react-direction';
import { useI18n } from '.';

/**
 * Tells every Radix component the site's reading direction (Arabic: right to left).
 * Menus, popovers and dialogs are portalled into `<body>`, and Radix does not read `<html dir>`: without this a portalled menu
 * (its `dir` attribute, which sets its layout, and its arrow keys) is left to right. Put once around the app, so a new menu cannot forget it.
 */
export function SiteDirection({ children }: { children: ReactNode }) {
    const { dir } = useI18n();
    return <DirectionProvider dir={dir}>{children}</DirectionProvider>;
}
