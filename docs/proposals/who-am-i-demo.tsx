import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import AnimalTesterPreview from './AnimalTesterPreview'
import { AppDeviceFrame } from '../../src/components/AppDeviceFrame'
import StandardActionList from '../../src/components/ui/StandardActionList'
import { themes } from '../../src/contexts/ThemeContext'
import { buildDefaultTests } from '../../src/data/taskDocuments'
import { manageTestOutcomePatch } from '../../src/data/dailyTaskState'
import type { TestWithEphemeral } from '../../src/data/types'
import type { AnimalMode } from '../../src/components/animalTester/useAnimalSession'
import { useTaskActivityState } from '../../src/hooks/useTaskActivityState'
import { useTestCheckTriggers } from '../../src/hooks/useTestCheckTriggers'
import { createUnifiedChoreDescriptor } from '../../src/ui/unifiedChoreDescriptors'
import { getThemeAsset } from '../../src/ui/themeAssets'
import '../../src/index.css'
import './who-am-i-demo.css'

function Demo() {
  const [themeId, setThemeId] = useState<'teenie' | 'princess'>('teenie')
  const [proposed, setProposed] = useState(true)
  const [mode, setMode] = useState<AnimalMode>('solo')
  const [running, setRunning] = useState(true)
  const [revision, setRevision] = useState(0)
  const theme = themes[themeId]
  const [test, setTest] = useState<
    Extract<TestWithEphemeral, { taskType: 'animals' }>
  >(() =>
    buildDefaultTests('demo-child').find((item) => item.taskType === 'animals')!
  )
  const activity = useTaskActivityState()
  const triggers = useTestCheckTriggers()
  const reset = () => {
    setTest((current) => ({
      ...current,
      ...manageTestOutcomePatch('animals', null, null),
    }))
    setRevision((value) => value + 1)
    setRunning(true)
  }
  const complete = () => {
    setTest((current) => ({
      ...current,
      ...manageTestOutcomePatch('animals', Date.now(), 'success'),
    }))
    setRunning(false)
  }
  const descriptor = createUnifiedChoreDescriptor({
    theme,
    activeIds: running ? new Set([test.id]) : activity.activeIds,
    checkTriggers: triggers.checkTriggers,
    onCheck: triggers.onCheck,
    onEnterChore: () => setRunning(true),
    onUpdateTaskField: (_id, fields) =>
      setTest((current) => ({ ...current, ...fields })),
    onComplete: complete,
    onReset: () => {
      reset()
      setRunning(false)
    },
    hideDeleteUtility: true,
    biteCooldownSeconds: 15,
  })
  return (
    <>
      <header className="demo-controls">
        <strong>
          Who am I? <span>· Actual game components</span>
        </strong>
        <div className="demo-options">
          <label>
            Layout{' '}
            <select
              value={proposed ? 'proposed' : 'current'}
              onChange={(event) =>
                setProposed(event.target.value === 'proposed')
              }
            >
              <option value="proposed">One clue at a time</option>
              <option value="current">Current app</option>
            </select>
          </label>
          <label>
            Mode{' '}
            <select
              value={mode}
              onChange={(event) => {
                setMode(event.target.value as AnimalMode)
                reset()
              }}
            >
              <option value="solo">1 Player</option>
              <option value="together">2 Players</option>
              <option value="learn">Learn</option>
            </select>
          </label>
          <label>
            Theme{' '}
            <select
              value={themeId}
              onChange={(event) =>
                setThemeId(event.target.value as typeof themeId)
              }
            >
              <option value="teenie">Teenie Friends</option>
              <option value="princess">Royal Kingdom</option>
            </select>
          </label>
          <button
            onClick={() => {
              reset()
              setRunning(false)
            }}
          >
            Choose creatures
          </button>
          <button onClick={reset}>Restart</button>
        </div>
        <p>
          {proposed
            ? 'Full-size clues with the existing arrow buttons. In 1 Player, choose the right picture; in 2 Players, the answer appears at the start and end.'
            : 'Current app layout: two columns of clues, with the two-player portrait above them.'}
        </p>
      </header>
      <div className="demo-phone">
        <AppDeviceFrame
          theme={theme}
          isNativePlatform={false}
          browserFrameHeight={Math.max(580, window.innerHeight - 180)}
          contentStyle={{ overflowY: 'auto' }}
        >
          <main
            style={{
              width: '90%',
              maxWidth: 380,
              margin: '24px auto',
              paddingBottom: 24,
            }}
          >
            <StandardActionList
              theme={theme}
              items={[test]}
              getKey={(item) => item.id}
              getItemLabel={(item) => item.title}
              {...descriptor}
              renderItem={() => (
                <AnimalTesterPreview
                  key={revision}
                  previewMode={mode}
                  proposed={proposed}
                  theme={theme}
                  totalProblems={test.animalsTotalProblems ?? 3}
                  starReward={test.starValue}
                  isRunning={running}
                  isCompleted={Boolean(test.manageAnimalsCompletedAt)}
                  failureModeEnabled={false}
                  onAdjustProblems={(delta) =>
                    setTest((current) => ({
                      ...current,
                      animalsTotalProblems: Math.max(
                        1,
                        Math.min(9, (current.animalsTotalProblems ?? 3) + delta)
                      ),
                    }))
                  }
                  onStarsChange={(starValue) =>
                    setTest((current) => ({ ...current, starValue }))
                  }
                  onComplete={complete}
                  onExit={() => setRunning(false)}
                  completionImage={getThemeAsset(theme.id, 'quizCorrectImage')}
                />
              )}
              hideEdit
              hideAdd
              onDelete={() => undefined}
              onAdd={() => undefined}
              addLabel="Add test"
            />
          </main>
        </AppDeviceFrame>
      </div>
    </>
  )
}

createRoot(document.getElementById('root')!).render(<Demo />)
