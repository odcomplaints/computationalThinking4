// Someone who may open a board. Boards and users are n:m.
export interface Member {
  id: string
  name: string
  avatarUrl?: string
}

// The role is per board: a lead turns ideas into tickets and manages the board, a member contributes.
export type Role = 'lead' | 'member'
export interface BoardMember extends Member {
  role: Role
}

// A board holds objects; every object belongs to exactly one board.
export interface Board {
  id: string
  name: string
  createdAt: string
  members: readonly BoardMember[]
  // Only in the overview: who has the board open right now.
  live?: readonly Member[]
}
