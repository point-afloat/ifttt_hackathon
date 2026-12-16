// The page's pointless buttons. Some are also conditions for doors ("press the button labelled X").

export interface PageButton {
  label: string
  message: string
  /** A side effect on the page itself. */
  effect?: 'dark' | 'shake' | 'sprinkles'
}

export const BUTTONS: PageButton[] = [
  { label: 'Do not press', message: 'You pressed it. Of course you did.' },
  { label: 'Press for nothing', message: 'Nothing happened, as promised.' },
  { label: 'Increase anticipation', message: 'Anticipation is now 101%.' },
  { label: 'File a complaint', message: 'Complaint filed under "chocolate, size of".' },
  { label: 'Sigh', message: '*sigh*' },
  { label: 'Add sprinkles', message: 'Sprinkles added. Not one of them landed on the chocolate.', effect: 'sprinkles' },
  { label: 'Panic', message: 'Calm down.', effect: 'shake' },
  { label: 'Dim the lights', message: 'Mood lighting engaged.', effect: 'dark' },
  { label: 'Ask for a bigger chocolate', message: 'Request denied. Reference: CHOC-404.' },
  { label: 'Refresh your hopes', message: 'Hopes refreshed. Expect no change.' },
]
