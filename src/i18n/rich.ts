import { createElement, Fragment, type ReactNode } from 'react';
import type { Part } from './message';

/** What to draw for each tag in a message: `{ link: (text) => <Link to="/tos">{text}</Link> }` */
export type Tags = Record<string, (children: ReactNode) => ReactNode>;

/** Turns a message's pieces into React nodes, wrapping what is between <tag> and </tag> with that tag's function. Unknown tags are dropped. */
export function richNodes(parts: Part[], tags: Tags): ReactNode {
    const stack: { name: string; children: ReactNode[] }[] = [{ name: '', children: [] }];
    let key = 0;
    for (const part of parts) {
        const top = stack[stack.length - 1];
        if (typeof part === 'string') { top.children.push(part); }
        else if (part.tag === 'open') { stack.push({ name: part.name, children: [] }); }
        else if (stack.length > 1 && top.name === part.name) {
            stack.pop();
            const wrap = tags[part.name];
            const node = createElement(Fragment, { key: key++ }, ...top.children);
            stack[stack.length - 1].children.push(wrap ? createElement(Fragment, { key: key++ }, wrap(node)) : node);
        }
    }
    return createElement(Fragment, null, ...stack[0].children);
}
