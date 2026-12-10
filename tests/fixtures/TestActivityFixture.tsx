import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import StandardActionList from '../../src/components/ui/StandardActionList'
import { themes } from '../../src/contexts/ThemeContext'
import { buildDefaultTests } from '../../src/data/taskDocuments'
import { manageTestOutcomePatch } from '../../src/data/dailyTaskState'
import type { TestWithEphemeral } from '../../src/data/types'
import { useTaskActivityState } from '../../src/hooks/useTaskActivityState'
import { useTestCheckTriggers } from '../../src/hooks/useTestCheckTriggers'
import { createUnifiedChoreDescriptor } from '../../src/ui/unifiedChoreDescriptors'
import '../../src/index.css'

type TestActivityFixtureOptions = {
  taskType: TestWithEphemeral['taskType']
  /** The theme used unless `?theme=` names the other one. */
  defaultTheme?: keyof typeof themes
  prepare?: (test: TestWithEphemeral) => TestWithEphemeral
  exitable?: boolean
}

/** One default test card, as the tests page renders it, for browser checks. */
export function renderTestActivityFixture({
  taskType,
  defaultTheme = 'princess',
  prepare = (test) => test,
  exitable = false,
}: TestActivityFixtureOptions) {
  function Fixture() {
    const requested = new URLSearchParams(location.search).get('theme')
    const theme =
      requested === 'princess' || requested === 'teenie'
        ? themes[requested]
        : themes[defaultTheme]
    const [test, setTest] = useState<TestWithEphemeral>(() =>
      prepare(
        buildDefaultTests('child').find((item) => item.taskType === taskType)!
      )
    )
    const [awards, setAwards] = useState(0)
    const activity = useTaskActivityState()
    const triggers = useTestCheckTriggers()
    const descriptor = createUnifiedChoreDescriptor({
      theme,
      activeIds: activity.activeIds,
      checkTriggers: triggers.checkTriggers,
      onCheck: triggers.onCheck,
      onEnterChore: (item) => activity.enterActivity(item.taskType, item.id),
      ...(exitable && {
        onExitActivity: (item) => activity.exitActivity(item.id),
      }),
      onUpdateTaskField: (_id, fields) =>
        setTest((current) => ({ ...current, ...fields })),
      onComplete: () => {
        setAwards((value) => value + 1)
        setTest((current) => ({
          ...current,
          ...manageTestOutcomePatch(taskType, Date.now(), 'success'),
        }))
      },
      onReset: () => {
        activity.clearActiveActivities()
        setTest((current) => ({
          ...current,
          ...manageTestOutcomePatch(taskType, null, null),
        }))
      },
      hideDeleteUtility: true,
      biteCooldownSeconds: 15,
    })
    return (
      <main
        style={{
          maxWidth: 380,
          margin: '16px auto',
          padding: 8,
          background: theme.colors.bg,
        }}
      >
        <StandardActionList
          theme={theme}
          items={[test]}
          getKey={(item) => item.id}
          getItemLabel={(item) => item.title}
          {...descriptor}
          hideEdit
          hideAdd
          onDelete={() => undefined}
          onAdd={() => undefined}
          addLabel="Add test"
        />
        <output aria-label="Completion count" style={{ display: 'none' }}>
          {awards}
        </output>
      </main>
    )
  }

  createRoot(document.getElementById('root')!).render(<Fixture />)
}
