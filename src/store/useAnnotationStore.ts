import { create } from 'zustand'
import type { Annotation3D, AnnotationPriority, AnnotationReply, AnnotationType } from '../types'
import { generateAnnotations } from '../mock/generators'
import { getSeedData, saveSeedData } from '../mock/seed'

interface AnnotationFilter {
  resolved?: boolean
  priority?: AnnotationPriority
  authorId?: string
}

interface AnnotationState {
  annotations: Record<string, Annotation3D[]>
  loading: boolean
  fetchByScene: (sceneId: string, filter?: AnnotationFilter) => Promise<void>
  fetchByProject: (projectId: string) => Promise<Annotation3D[]>
  createAnnotation: (data: Partial<Annotation3D> & { sceneId: string; authorId: string; content: string }) => Promise<Annotation3D>
  updateAnnotation: (id: string, data: Partial<Annotation3D>) => Promise<void>
  resolveAnnotation: (id: string, userId: string) => Promise<void>
  unresolveAnnotation: (id: string) => Promise<void>
  deleteAnnotation: (id: string) => Promise<void>
  addReply: (annotationId: string, reply: { authorId: string; content: string; mentions?: string[] }) => Promise<void>
}

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

function findSceneProject(sceneId: string, seed: ReturnType<typeof getSeedData>): string | null {
  const scene = seed.scenes.find(s => s.id === sceneId)
  return scene?.projectId || null
}

function bumpProjectAnnotationCount(projectId: string | null, seed: ReturnType<typeof getSeedData>, delta: number) {
  if (!projectId) return
  const proj = seed.projects.find(p => p.id === projectId)
  if (proj) {
    proj.stats.annotationCount = Math.max(0, proj.stats.annotationCount + delta)
    proj.updatedAt = new Date()
  }
}

function syncFromSeed(sceneId?: string): Record<string, Annotation3D[]> {
  const seed = getSeedData()
  const result: Record<string, Annotation3D[]> = {}
  const relevant = sceneId
    ? seed.annotations.filter(a => a.sceneId === sceneId)
    : seed.annotations
  relevant.forEach(a => {
    if (!result[a.sceneId]) result[a.sceneId] = []
    result[a.sceneId].push(a)
  })
  return result
}

function syncToSeedMutate(seed: ReturnType<typeof getSeedData>, sceneMap: Record<string, Annotation3D[]>) {
  const keepMap = new Set<string>()
  Object.values(sceneMap).forEach(list => list.forEach(a => keepMap.add(a.id)))
  const allExisting: Annotation3D[] = []
  Object.values(sceneMap).forEach(list => list.forEach(a => allExisting.push(a)))
  seed.annotations = [
    ...seed.annotations.filter(a => !keepMap.has(a.id)),
    ...allExisting,
  ]
}

export const useAnnotationStore = create<AnnotationState>()((set, get) => ({
  annotations: {},
  loading: false,

  fetchByScene: async (sceneId, filter) => {
    set({ loading: true })
    await delay(300)
    const seed = getSeedData()
    let list = seed.annotations.filter(a => a.sceneId === sceneId)
    if (list.length === 0) {
      list = generateAnnotations(sceneId, seed.users)
      seed.annotations.push(...list)
      saveSeedData(seed)
    }
    if (filter) {
      if (filter.resolved !== undefined) list = list.filter(a => a.resolved === filter.resolved)
      if (filter.priority) list = list.filter(a => a.priority === filter.priority)
      if (filter.authorId) list = list.filter(a => a.authorId === filter.authorId)
    }
    set(state => ({
      annotations: { ...state.annotations, [sceneId]: list },
      loading: false,
    }))
  },

  fetchByProject: async (projectId) => {
    set({ loading: true })
    await delay(300)
    const seed = getSeedData()
    const sceneIds = new Set(seed.scenes.filter(s => s.projectId === projectId).map(s => s.id))
    const list = seed.annotations.filter(a => sceneIds.has(a.sceneId))
    const sceneMap: Record<string, Annotation3D[]> = {}
    list.forEach(a => {
      if (!sceneMap[a.sceneId]) sceneMap[a.sceneId] = []
      sceneMap[a.sceneId].push(a)
    })
    set(state => ({
      annotations: { ...state.annotations, ...sceneMap },
      loading: false,
    }))
    return list
  },

  createAnnotation: async (data) => {
    set({ loading: true })
    await delay(300)
    const seed = getSeedData()

    const newAnnotation: Annotation3D = {
      id: `a_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      sceneId: data.sceneId,
      authorId: data.authorId,
      type: (data.type as AnnotationType) || 'comment',
      position: data.position || { x: 0, y: 0, z: 0 },
      targetPosition: data.targetPosition,
      content: data.content,
      color: data.color || '#06b6d4',
      priority: (data.priority as AnnotationPriority) || 'medium',
      resolved: false,
      createdAt: new Date(),
      replies: [],
    }

    seed.annotations.push(newAnnotation)
    bumpProjectAnnotationCount(findSceneProject(data.sceneId, seed), seed, 1)
    saveSeedData(seed)

    set(state => {
      const sceneAnnotations = state.annotations[data.sceneId] || []
      return {
        annotations: {
          ...state.annotations,
          [data.sceneId]: [...sceneAnnotations, newAnnotation],
        },
        loading: false,
      }
    })

    return newAnnotation
  },

  updateAnnotation: async (id, data) => {
    set({ loading: true })
    await delay(300)
    const seed = getSeedData()
    const idx = seed.annotations.findIndex(a => a.id === id)
    if (idx >= 0) {
      seed.annotations[idx] = { ...seed.annotations[idx], ...data } as Annotation3D
      const projectId = findSceneProject(seed.annotations[idx].sceneId, seed)
      bumpProjectAnnotationCount(projectId, seed, 0)
      saveSeedData(seed)
    }

    const annotations = { ...get().annotations }
    for (const sid of Object.keys(annotations)) {
      annotations[sid] = annotations[sid].map(a =>
        a.id === id ? { ...a, ...data } : a
      )
    }
    set({ annotations, loading: false })
  },

  resolveAnnotation: async (id, userId) => {
    set({ loading: true })
    await delay(300)
    const seed = getSeedData()
    const idx = seed.annotations.findIndex(a => a.id === id)
    if (idx >= 0) {
      seed.annotations[idx] = { ...seed.annotations[idx], resolved: true, resolvedBy: userId }
      const projectId = findSceneProject(seed.annotations[idx].sceneId, seed)
      bumpProjectAnnotationCount(projectId, seed, 0)
      saveSeedData(seed)
    }

    const annotations = { ...get().annotations }
    for (const sid of Object.keys(annotations)) {
      annotations[sid] = annotations[sid].map(a =>
        a.id === id ? { ...a, resolved: true, resolvedBy: userId } : a
      )
    }
    set({ annotations, loading: false })
  },

  unresolveAnnotation: async (id) => {
    set({ loading: true })
    await delay(300)
    const seed = getSeedData()
    const idx = seed.annotations.findIndex(a => a.id === id)
    if (idx >= 0) {
      seed.annotations[idx] = { ...seed.annotations[idx], resolved: false, resolvedBy: undefined }
      saveSeedData(seed)
    }

    const annotations = { ...get().annotations }
    for (const sid of Object.keys(annotations)) {
      annotations[sid] = annotations[sid].map(a =>
        a.id === id ? { ...a, resolved: false, resolvedBy: undefined } : a
      )
    }
    set({ annotations, loading: false })
  },

  deleteAnnotation: async (id) => {
    set({ loading: true })
    await delay(300)
    const seed = getSeedData()
    const beforeLen = seed.annotations.length
    const target = seed.annotations.find(a => a.id === id)
    seed.annotations = seed.annotations.filter(a => a.id !== id)
    if (seed.annotations.length !== beforeLen && target) {
      bumpProjectAnnotationCount(findSceneProject(target.sceneId, seed), seed, -1)
    }
    saveSeedData(seed)

    const annotations = { ...get().annotations }
    for (const sid of Object.keys(annotations)) {
      annotations[sid] = annotations[sid].filter(a => a.id !== id)
    }
    set({ annotations, loading: false })
  },

  addReply: async (annotationId, reply) => {
    set({ loading: true })
    await delay(300)

    const newReply: AnnotationReply = {
      id: `rep_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      authorId: reply.authorId,
      content: reply.content,
      mentions: reply.mentions || [],
      createdAt: new Date(),
    }

    const seed = getSeedData()
    const idx = seed.annotations.findIndex(a => a.id === annotationId)
    if (idx >= 0) {
      seed.annotations[idx] = {
        ...seed.annotations[idx],
        replies: [...seed.annotations[idx].replies, newReply],
      }
      saveSeedData(seed)
    }

    const annotations = { ...get().annotations }
    for (const sid of Object.keys(annotations)) {
      annotations[sid] = annotations[sid].map(a =>
        a.id === annotationId
          ? { ...a, replies: [...a.replies, newReply] }
          : a
      )
    }
    set({ annotations, loading: false })
  },
}))
