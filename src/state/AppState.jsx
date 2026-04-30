import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef } from 'react'

const STORAGE_KEY = 'neonsocial:v1'
const CHANNEL_NAME = 'neonsocial:sync'

/* -------------------- Seed data -------------------- */
// Per spec: no preexisting accounts/rooms/videos, except the Official Creator Account.
// The owner can claim it on signup; anyone else creating a username is a normal user.
const OFFICIAL_USER = {
  id: 'official',
  username: 'jediah',
  displayName: 'Jediah',
  bio: 'Founder of NeonSocial · Official Creator Account',
  avatarColor: '#a855f7',
  verified: true,
  official: true,
  createdAt: 0,
  followers: 0,
  following: 0,
}

const initialState = {
  // Auth / current user
  currentUserId: null, // null => guest (logged out)
  // Users keyed by id; only the official account exists by default
  users: { [OFFICIAL_USER.id]: OFFICIAL_USER },
  // Following: { [followerId]: Set<userId> } stored as arrays
  following: {},
  // Rooms keyed by id; empty by default
  rooms: {},
  // Messages by roomId => array
  messages: {},
  // Videos (TikTok-style); empty by default
  videos: [],
  // Stories (Snapchat-style); empty by default
  stories: [],
  // AI chat conversations
  aiConversations: [],
  // Notifications per user
  notifications: {},
  // UI prefs
  ui: {
    theme: 'neon',
    mode: 'dark',
    onboarded: false,
    welcomeShown: false,
  },
  // Admin: which userId is admin (the official account always is admin)
  // Mutes / bans per room
  bans: {}, // { roomId: [userId,...] }
  mutes: {}, // { roomId: [userId,...] }
  reports: [], // { id, type, targetId, reporterId, reason, createdAt }
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return initialState
    const parsed = JSON.parse(raw)
    // Merge with initial to handle new fields
    return {
      ...initialState,
      ...parsed,
      users: { [OFFICIAL_USER.id]: OFFICIAL_USER, ...(parsed.users || {}) },
      ui: { ...initialState.ui, ...(parsed.ui || {}) },
    }
  } catch {
    return initialState
  }
}

function reducer(state, action) {
  switch (action.type) {
    case 'HYDRATE':
      return { ...state, ...action.payload }

    case 'SET_THEME':
      return { ...state, ui: { ...state.ui, theme: action.theme } }
    case 'SET_MODE':
      return { ...state, ui: { ...state.ui, mode: action.mode } }
    case 'SET_ONBOARDED':
      return { ...state, ui: { ...state.ui, onboarded: action.value } }
    case 'SET_WELCOME_SHOWN':
      return { ...state, ui: { ...state.ui, welcomeShown: action.value } }

    case 'SIGN_UP': {
      const { username, displayName, claimOfficial } = action
      const id = claimOfficial ? OFFICIAL_USER.id : `u_${Date.now().toString(36)}`
      const user = claimOfficial
        ? { ...OFFICIAL_USER, displayName: displayName || OFFICIAL_USER.displayName }
        : {
            id,
            username,
            displayName: displayName || username,
            bio: '',
            avatarColor: randomColor(),
            verified: false,
            official: false,
            createdAt: Date.now(),
            followers: 0,
            following: 0,
          }
      return {
        ...state,
        currentUserId: id,
        users: { ...state.users, [id]: user },
      }
    }
    case 'SIGN_IN_AS':
      return { ...state, currentUserId: action.userId }
    case 'SIGN_OUT':
      return { ...state, currentUserId: null }
    case 'UPDATE_PROFILE': {
      const id = state.currentUserId
      if (!id) return state
      const u = { ...state.users[id], ...action.patch }
      return { ...state, users: { ...state.users, [id]: u } }
    }

    case 'TOGGLE_FOLLOW': {
      const me = state.currentUserId
      if (!me || me === action.userId) return state
      const list = new Set(state.following[me] || [])
      if (list.has(action.userId)) list.delete(action.userId)
      else list.add(action.userId)
      return { ...state, following: { ...state.following, [me]: Array.from(list) } }
    }

    /* ---- Rooms ---- */
    case 'CREATE_ROOM': {
      const { name, category, isPrivate, description, banner } = action
      const id = `r_${Date.now().toString(36)}`
      const room = {
        id, name,
        category: category || 'General',
        isPrivate: !!isPrivate,
        description: description || '',
        banner: banner || null,
        ownerId: state.currentUserId,
        members: [state.currentUserId].filter(Boolean),
        admins: [state.currentUserId].filter(Boolean),
        pinned: [],
        createdAt: Date.now(),
        inviteCode: Math.random().toString(36).slice(2, 9),
      }
      return {
        ...state,
        rooms: { ...state.rooms, [id]: room },
        messages: { ...state.messages, [id]: [] },
      }
    }
    case 'UPDATE_ROOM': {
      const r = state.rooms[action.roomId]
      if (!r) return state
      return { ...state, rooms: { ...state.rooms, [action.roomId]: { ...r, ...action.patch } } }
    }
    case 'JOIN_ROOM': {
      const r = state.rooms[action.roomId]
      if (!r || !state.currentUserId) return state
      if (r.members.includes(state.currentUserId)) return state
      const next = { ...r, members: [...r.members, state.currentUserId] }
      return { ...state, rooms: { ...state.rooms, [r.id]: next } }
    }
    case 'LEAVE_ROOM': {
      const r = state.rooms[action.roomId]
      if (!r || !state.currentUserId) return state
      const next = { ...r, members: r.members.filter(m => m !== state.currentUserId) }
      return { ...state, rooms: { ...state.rooms, [r.id]: next } }
    }
    case 'DELETE_ROOM': {
      const { [action.roomId]: _r, ...rest } = state.rooms
      const { [action.roomId]: _m, ...restM } = state.messages
      return { ...state, rooms: rest, messages: restM }
    }
    case 'SEND_MESSAGE': {
      const { roomId, message } = action
      const list = state.messages[roomId] || []
      return { ...state, messages: { ...state.messages, [roomId]: [...list, message] } }
    }
    case 'DELETE_MESSAGE': {
      const list = (state.messages[action.roomId] || []).filter(m => m.id !== action.messageId)
      return { ...state, messages: { ...state.messages, [action.roomId]: list } }
    }
    case 'PIN_MESSAGE': {
      const r = state.rooms[action.roomId]
      if (!r) return state
      const pinned = r.pinned.includes(action.messageId)
        ? r.pinned.filter(x => x !== action.messageId)
        : [...r.pinned, action.messageId]
      return { ...state, rooms: { ...state.rooms, [r.id]: { ...r, pinned } } }
    }
    case 'REACT_MESSAGE': {
      const list = state.messages[action.roomId] || []
      const updated = list.map(m => {
        if (m.id !== action.messageId) return m
        const reactions = { ...(m.reactions || {}) }
        const users = new Set(reactions[action.emoji] || [])
        if (users.has(action.userId)) users.delete(action.userId)
        else users.add(action.userId)
        if (users.size === 0) delete reactions[action.emoji]
        else reactions[action.emoji] = Array.from(users)
        return { ...m, reactions }
      })
      return { ...state, messages: { ...state.messages, [action.roomId]: updated } }
    }
    case 'BAN_MEMBER': {
      const banned = new Set(state.bans[action.roomId] || [])
      banned.add(action.userId)
      return { ...state, bans: { ...state.bans, [action.roomId]: Array.from(banned) } }
    }
    case 'UNBAN_MEMBER': {
      const list = (state.bans[action.roomId] || []).filter(u => u !== action.userId)
      return { ...state, bans: { ...state.bans, [action.roomId]: list } }
    }
    case 'TOGGLE_MUTE_MEMBER': {
      const set = new Set(state.mutes[action.roomId] || [])
      if (set.has(action.userId)) set.delete(action.userId)
      else set.add(action.userId)
      return { ...state, mutes: { ...state.mutes, [action.roomId]: Array.from(set) } }
    }

    /* ---- Videos ---- */
    case 'POST_VIDEO': {
      const v = { ...action.video, id: `v_${Date.now().toString(36)}`, createdAt: Date.now(), likes: [], comments: [], saves: [], shares: 0 }
      return { ...state, videos: [v, ...state.videos] }
    }
    case 'TOGGLE_LIKE_VIDEO': {
      const me = state.currentUserId
      if (!me) return state
      const videos = state.videos.map(v => {
        if (v.id !== action.videoId) return v
        const set = new Set(v.likes || [])
        if (set.has(me)) set.delete(me); else set.add(me)
        return { ...v, likes: Array.from(set) }
      })
      return { ...state, videos }
    }
    case 'TOGGLE_SAVE_VIDEO': {
      const me = state.currentUserId
      if (!me) return state
      const videos = state.videos.map(v => {
        if (v.id !== action.videoId) return v
        const set = new Set(v.saves || [])
        if (set.has(me)) set.delete(me); else set.add(me)
        return { ...v, saves: Array.from(set) }
      })
      return { ...state, videos }
    }
    case 'COMMENT_VIDEO': {
      const videos = state.videos.map(v => {
        if (v.id !== action.videoId) return v
        return { ...v, comments: [...(v.comments || []), action.comment] }
      })
      return { ...state, videos }
    }
    case 'SHARE_VIDEO': {
      const videos = state.videos.map(v => v.id === action.videoId ? { ...v, shares: (v.shares || 0) + 1 } : v)
      return { ...state, videos }
    }
    case 'DELETE_VIDEO':
      return { ...state, videos: state.videos.filter(v => v.id !== action.videoId) }

    /* ---- Stories ---- */
    case 'POST_STORY': {
      const s = { ...action.story, id: `s_${Date.now().toString(36)}`, createdAt: Date.now(), expiresAt: Date.now() + 24 * 60 * 60 * 1000, viewers: [], reactions: {} }
      return { ...state, stories: [s, ...state.stories] }
    }
    case 'VIEW_STORY': {
      const stories = state.stories.map(s => {
        if (s.id !== action.storyId) return s
        const set = new Set(s.viewers || [])
        set.add(action.userId)
        return { ...s, viewers: Array.from(set) }
      })
      return { ...state, stories }
    }
    case 'REACT_STORY': {
      const stories = state.stories.map(s => {
        if (s.id !== action.storyId) return s
        const reactions = { ...(s.reactions || {}) }
        reactions[action.emoji] = (reactions[action.emoji] || 0) + 1
        return { ...s, reactions }
      })
      return { ...state, stories }
    }
    case 'DELETE_STORY':
      return { ...state, stories: state.stories.filter(s => s.id !== action.storyId) }

    /* ---- AI ---- */
    case 'CREATE_AI_CONVO': {
      const c = { id: `c_${Date.now().toString(36)}`, title: action.title || 'New chat', userId: state.currentUserId, messages: [], createdAt: Date.now(), updatedAt: Date.now() }
      return { ...state, aiConversations: [c, ...state.aiConversations] }
    }
    case 'APPEND_AI_MESSAGE': {
      const list = state.aiConversations.map(c => {
        if (c.id !== action.convoId) return c
        return { ...c, messages: [...c.messages, action.message], updatedAt: Date.now() }
      })
      return { ...state, aiConversations: list }
    }
    case 'RENAME_AI_CONVO': {
      const list = state.aiConversations.map(c => c.id === action.convoId ? { ...c, title: action.title } : c)
      return { ...state, aiConversations: list }
    }
    case 'DELETE_AI_CONVO':
      return { ...state, aiConversations: state.aiConversations.filter(c => c.id !== action.convoId) }

    /* ---- Notifications ---- */
    case 'PUSH_NOTIFICATION': {
      const list = state.notifications[action.userId] || []
      const notif = { id: `n_${Date.now().toString(36)}`, ...action.notif, createdAt: Date.now(), read: false }
      return { ...state, notifications: { ...state.notifications, [action.userId]: [notif, ...list] } }
    }
    case 'MARK_NOTIFICATIONS_READ': {
      const list = (state.notifications[action.userId] || []).map(n => ({ ...n, read: true }))
      return { ...state, notifications: { ...state.notifications, [action.userId]: list } }
    }

    /* ---- Reports ---- */
    case 'REPORT_CONTENT': {
      const r = { id: `rep_${Date.now().toString(36)}`, ...action.report, createdAt: Date.now(), status: 'open' }
      return { ...state, reports: [r, ...state.reports] }
    }
    case 'RESOLVE_REPORT': {
      const reports = state.reports.map(r => r.id === action.reportId ? { ...r, status: 'resolved' } : r)
      return { ...state, reports }
    }

    /* ---- Reset (admin) ---- */
    case 'RESET_ALL':
      return { ...initialState, ui: state.ui }

    default:
      return state
  }
}

function randomColor() {
  const palette = ['#a855f7', '#22d3ee', '#f472b6', '#10b981', '#f59e0b', '#fb7185', '#6366f1', '#84cc16']
  return palette[Math.floor(Math.random() * palette.length)]
}

const Ctx = createContext(null)

export function AppStateProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, undefined, loadState)
  const channelRef = useRef(null)
  const lastSyncRef = useRef(0)

  // Persist to localStorage
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)) } catch { /* quota */ }
  }, [state])

  // Apply theme to <html>
  useEffect(() => {
    const root = document.documentElement
    root.dataset.theme = state.ui.theme
    root.dataset.mode = state.ui.mode
    document.body.classList.add('theme-bg')
  }, [state.ui.theme, state.ui.mode])

  // Cross-tab "real-time-ish" sync
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return
    const ch = new BroadcastChannel(CHANNEL_NAME)
    channelRef.current = ch
    ch.onmessage = (e) => {
      if (!e.data) return
      if (e.data.type === 'state' && e.data.ts > lastSyncRef.current) {
        lastSyncRef.current = e.data.ts
        // hydrate but keep current UI prefs and currentUserId
        dispatch({
          type: 'HYDRATE',
          payload: {
            ...e.data.payload,
            ui: state.ui,
            currentUserId: state.currentUserId,
          },
        })
      }
    }
    return () => ch.close()
  }, [state.currentUserId, state.ui])

  // Broadcast on state change (debounced)
  useEffect(() => {
    if (!channelRef.current) return
    const t = setTimeout(() => {
      lastSyncRef.current = Date.now()
      channelRef.current.postMessage({ type: 'state', ts: lastSyncRef.current, payload: state })
    }, 120)
    return () => clearTimeout(t)
  }, [state])

  const helpers = useMemo(() => ({
    currentUser: state.currentUserId ? state.users[state.currentUserId] : null,
    isAdmin: (uid = state.currentUserId) => uid === OFFICIAL_USER.id,
    getUser: (id) => state.users[id],
    isFollowing: (uid) => (state.following[state.currentUserId] || []).includes(uid),
  }), [state])

  const value = useMemo(() => ({ state, dispatch, ...helpers }), [state, helpers])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useApp() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useApp must be used inside AppStateProvider')
  return v
}

export function useToast() {
  // simple imperative toast
  return useCallback((text) => {
    const el = document.createElement('div')
    el.className = 'toast'
    el.textContent = text
    document.body.appendChild(el)
    setTimeout(() => el.remove(), 2700)
  }, [])
}

export const OFFICIAL_USER_ID = OFFICIAL_USER.id
export const OFFICIAL_USERNAME = OFFICIAL_USER.username
