/** Decorative images never replace the accessible, static page underneath. */
export function storyImage(src: string, className: string) {
  const image = document.createElement('img')
  if (src) image.src = src
  image.alt = ''
  image.draggable = false
  image.decoding = 'async'
  image.className = className
  return image
}

/** A URL from an eager import.meta.glob; a missing file is a build mistake. */
export function bundledLayer(assets: Record<string, string>, path: string) {
  const url = assets[path]
  if (!url) throw new Error(`Missing story layer ${path}`)
  return url
}

export function decodeStoryImages(container: Element) {
  return Promise.all(
    Array.from(container.querySelectorAll('img'), (image) => image.decode())
  )
}

export function syncStoryAnimationVisibility(animations: Animation[]) {
  for (const animation of animations) {
    if (animation.playState === 'finished') continue
    if (document.hidden) animation.pause()
    else animation.play()
  }
}

/** Cancelled animations reject; only a completed group may finish its scene. */
export async function finishStoryAnimations(
  animations: Animation[],
  onFinished: () => void
) {
  try {
    await Promise.all(animations.map((animation) => animation.finished))
  } catch {
    return
  }
  onFinished()
}

type LayerScene = {
  className: string
  panelIds: readonly string[]
  build: (stage: HTMLElement, id: string) => void
  entrance?: string
  animate?: (animations: Animation[]) => void
  onStop?: () => void
}

/** Own loading, cancellation and visibility for CSS and WAAPI story layers. */
export function createStoryLayerScene(host: HTMLElement, scene: LayerScene) {
  const stage = document.createElement('div')
  stage.className = scene.className
  stage.dataset.storyScene = 'true'
  stage.setAttribute('aria-hidden', 'true')
  host.append(stage)
  let generation = 0
  let disposed = false
  let observer: MutationObserver | undefined
  const surface =
    host.closest<HTMLElement>('.story-page-sheet, .panel-frame') ?? host

  const motionPreference = scene.animate
    ? matchMedia('(prefers-reduced-motion: reduce)')
    : undefined
  const animations: Animation[] = []
  function cancelAnimations() {
    animations.splice(0).forEach((animation) => animation.cancel())
  }

  function animate() {
    cancelAnimations()
    if (motionPreference?.matches || !stage.classList.contains('ready')) return
    scene.animate?.(animations)
    if (document.hidden) syncStoryAnimationVisibility(animations)
  }

  function stop() {
    generation++
    cancelAnimations()
    scene.onStop?.()
    observer?.disconnect()
    observer = undefined
    stage.className = scene.className
    stage.replaceChildren()
    delete stage.dataset.panelId
  }

  function startEntrance() {
    if (surface.classList.contains('story-transition-frame')) return
    if (scene.entrance) stage.classList.add(scene.entrance)
    observer?.disconnect()
    observer = undefined
  }

  function visibility() {
    stage.classList.toggle('paused', document.hidden)
    syncStoryAnimationVisibility(animations)
  }

  async function show(id: string) {
    stop()
    if (disposed || !scene.panelIds.includes(id)) return
    const run = generation
    stage.dataset.panelId = id
    scene.build(stage, id)
    try {
      await decodeStoryImages(stage)
    } catch {
      // A stale failure must not stop the replacement scene.
      if (run === generation) stop()
      return
    }
    if (run !== generation) return
    stage.classList.add('ready')
    visibility()
    animate()
    if (scene.entrance) {
      observer = new MutationObserver(startEntrance)
      observer.observe(surface, {
        attributes: true,
        attributeFilter: ['class'],
      })
      startEntrance()
    }
  }

  motionPreference?.addEventListener('change', animate)
  document.addEventListener('visibilitychange', visibility)
  return {
    stage,
    show,
    stop,
    dispose() {
      disposed = true
      stop()
      stage.remove()
      motionPreference?.removeEventListener('change', animate)
      document.removeEventListener('visibilitychange', visibility)
    },
  }
}
