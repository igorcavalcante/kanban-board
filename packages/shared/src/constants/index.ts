export const BOARD_DEFAULTS = {
  name: 'My Board',
  columns: ['To Do', 'In Progress', 'Done'],
} as const

export const LIMITS = {
  TITLE_MAX: 255,
  DESCRIPTION_MAX: 5000,
  BOARD_NAME_MAX: 100,
} as const
