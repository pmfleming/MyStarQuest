import { renderTestActivityFixture } from './TestActivityFixture'

renderTestActivityFixture({
  taskType: 'sharing',
  prepare: (test) => ({ ...test, sharingTotalProblems: 1 }),
})
