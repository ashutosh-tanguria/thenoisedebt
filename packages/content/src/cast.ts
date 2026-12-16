export const debtors = [
  { name: 'Nima', job: 'Overnight Courier', outfit: 'Amber' },
  { name: 'Tavi', job: 'Sleepy Student', outfit: 'Mint' },
  { name: 'Zoya', job: 'Reckless Rebel', outfit: 'Rose' },
  { name: 'Ira', job: 'Silent Archivist', outfit: 'Lavender' },
  { name: 'Pip', job: 'Headphone Kid', outfit: 'Lime' },
  { name: 'Dev', job: 'Midnight Technician', outfit: 'Peach' },
  { name: 'Meera', job: 'Anxious Intern', outfit: 'Sky' },
  { name: 'Rook', job: 'Midnight Wanderer', outfit: 'Coral' },
] as const

export const collectors: Readonly<Record<string, string>> = {
  midnight_library: 'The Librarian',
  hostel_block_c: 'Night Warden',
  night_metro: 'Metro Inspector',
  endless_wedding: 'Wedding DJ',
  orbital_quiet: 'WARDEN-9',
  toy_room: 'Rattlebot',
}
