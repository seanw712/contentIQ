/** Stimulus pools */

/** Consonants used in Jaeggi-style verbal n-back — phonologically distinct */
export const NBACK_LETTERS = ['C', 'H', 'K', 'L', 'Q', 'R', 'S', 'T'] as const

/** Letters for span recall (avoid vowels to prevent word-building strategies) */
export const SPAN_LETTERS = ['F', 'H', 'J', 'K', 'L', 'N', 'P', 'Q', 'R', 'S', 'T', 'Y'] as const

export const DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'] as const

export interface Category {
  name: string
  words: string[]
}

/** Keep-track task categories — short, concrete, clearly distinct */
export const CATEGORIES: Category[] = [
  { name: 'Animals', words: ['dog', 'horse', 'tiger', 'sheep', 'eagle', 'whale', 'fox', 'crab'] },
  { name: 'Colors', words: ['red', 'blue', 'green', 'yellow', 'purple', 'orange', 'pink', 'gray'] },
  { name: 'Fruits', words: ['apple', 'mango', 'grape', 'lemon', 'peach', 'cherry', 'plum', 'kiwi'] },
  { name: 'Countries', words: ['France', 'Japan', 'Brazil', 'Kenya', 'Norway', 'India', 'Chile', 'Spain'] },
  { name: 'Sports', words: ['tennis', 'soccer', 'boxing', 'rowing', 'golf', 'rugby', 'karate', 'hockey'] },
  { name: 'Metals', words: ['iron', 'gold', 'copper', 'silver', 'zinc', 'tin', 'lead', 'nickel'] },
  { name: 'Weather', words: ['rain', 'snow', 'fog', 'wind', 'hail', 'storm', 'frost', 'heat'] },
  { name: 'Body', words: ['elbow', 'knee', 'wrist', 'ankle', 'thumb', 'shoulder', 'heel', 'chin'] },
]
