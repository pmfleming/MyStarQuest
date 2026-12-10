import type { Story } from '../data/stories'

export function getStoryChapters(story: Pick<Story, 'chapters' | 'panels'>) {
  return (story.chapters ?? []).flatMap((chapter) => {
    const page = story.panels.findIndex((panel) => panel.id === chapter.panelId)
    const panel = story.panels[page]
    return panel
      ? [{ ...chapter, page, image: chapter.image ?? panel.image }]
      : []
  })
}

/** The panel at a page index the reader derived from the same story. */
export function storyPanelAt(panels: Story['panels'], page: number) {
  const panel = panels[page]
  if (!panel) throw new RangeError(`Story page ${page} does not exist`)
  return panel
}

export function currentStoryChapter(
  chapters: ReturnType<typeof getStoryChapters>,
  page: number
) {
  return (
    chapters.filter((chapter) => chapter.page <= page).at(-1) ?? chapters[0]
  )
}
