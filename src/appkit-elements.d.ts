// AppKit registers <appkit-button /> (and other web components) when createAppKit() runs.
// Declare them here so TypeScript accepts them as valid JSX elements.

import type React from 'react'

declare global {
  interface IntrinsicElements {
    'appkit-button': React.DetailedHTMLProps<React.HTMLAttributes<HTMLElement>, HTMLElement>
  }
}
