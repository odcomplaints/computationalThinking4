// A board holds objects; every object belongs to exactly one board.
export interface Board {
  id: string
  name: string
  createdAt: string
  // Missing when a single board is loaded to be opened.
  members?: readonly Member[]
}

// Someone who signed in with Google and was added to a board.
export interface Member {
  id: string
  email: string
  name: string
  avatarUrl?: string
}
