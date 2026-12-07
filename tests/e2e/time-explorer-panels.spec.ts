import { expect, test } from '@playwright/test'

test('reveals a newly opened calendar below the clock on a short screen', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 707 })
  await page.getByRole('button', { name: 'Show clock', exact: true }).click()
  await page.getByRole('button', { name: 'Show calendar', exact: true }).click()
  const period = page.getByRole('radio', { name: 'Month', exact: true })
  await expect
    .poll(async () => {
      const bounds = await period.boundingBox()
      const header = await page.locator('.scroll-header').boundingBox()
      return (
        bounds !== null &&
        header !== null &&
        bounds.y >= header.y + header.height &&
        bounds.y + bounds.height < 600
      )
    })
    .toBe(true)
  await expect(page.locator('.scroll-header')).toHaveCSS('opacity', '1')
  await period.click()
  await expect(page.getByRole('region', { name: /^Agenda for / })).toHaveCount(
    1
  )
})

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 850 })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.addInitScript(() => {
    localStorage.setItem(
      'msq.timeExplorer.v1',
      JSON.stringify({ activePanels: [] })
    )
  })
  await page.route('https://api.open-meteo.com/**', (route) => route.abort())
  await page.goto('/tests/fixtures/time-explorer.html')
})

test('lights the same rain at the selected city’s local solar time', async ({
  page,
}) => {
  const instant = new Date('2026-12-06T15:45:00Z')
  await page.clock.setFixedTime(instant)
  await page.route('https://api.open-meteo.com/**', (route) =>
    route.fulfill({
      json: {
        current: {
          time: instant.getTime() / 1000,
          weather_code: 63,
          temperature_2m: 16,
          wind_speed_10m: 0,
          rain: 3,
          showers: 0,
          snowfall: 0,
          is_day: 1,
        },
      },
    })
  )
  await page.reload()
  await page.getByRole('button', { name: 'Show globe', exact: true }).click()
  await page.getByRole('button', { name: /^Show weather:/ }).click()
  for (const [city, phase] of [
    ['Amsterdam', 'sunset'],
    ['Dublin', 'day'],
    ['Taipei', 'night'],
  ] as const) {
    await page.getByRole('button', { name: `Show ${city} view` }).click()
    const scene = page
      .getByRole('region', { name: `Weather in ${city}` })
      .locator('.weather-scene')
    await expect(scene).toHaveAttribute('data-phase', phase)
    await expect(scene).toHaveAttribute('data-condition', 'rain')
    await expect(
      scene.locator('[data-weather-garment="rain-jacket"]')
    ).toBeVisible()
    await expect(
      scene.locator('[data-weather-precipitation="rain"]')
    ).toHaveCount(2)
  }
})

test('holding the thermometer repeats until release without an extra step', async ({
  page,
}) => {
  await page.getByRole('button', { name: /^Show weather:/ }).click()
  await page.getByRole('button', { name: 'Cycle wind' }).click()
  const value = page.getByLabel('Temperature value')
  await expect(value).toHaveText('18°C')
  await page.getByRole('button', { name: 'Increase temperature' }).hover()
  const now = new Date()
  await page.clock.install({ time: now })
  await page.clock.pauseAt(new Date(now.getTime() + 1000))
  await page.mouse.down()
  await page.clock.runFor(820)
  await expect(value).toHaveText('21°C')
  await page.mouse.up()
  await page.clock.runFor(500)
  await expect(value).toHaveText('21°C')
  await page
    .getByRole('button', { name: 'Decrease temperature' })
    .press('Enter')
  await expect(value).toHaveText('20°C')
})

test('the explorer controls hide on scroll down and return on scroll up', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 500 })
  await page.getByRole('button', { name: 'Show calendar', exact: true }).click()
  await page.getByRole('radio', { name: 'Month', exact: true }).click()

  const header = page.locator('.scroll-header')
  const region = page.locator('.app-scroll-region')
  const headerHeight = await header.evaluate((element) => element.clientHeight)
  await region.evaluate((element) => {
    element.scrollTop = element.scrollHeight
  })
  await expect(header).toHaveAttribute('data-hidden', 'true')

  await region.evaluate((element, height) => {
    element.scrollTop -= height
  }, headerHeight)
  await expect(header).toHaveAttribute('data-hidden', 'false')
  await expect(header).toHaveCSS('opacity', '1')
  expect(await region.evaluate((element) => element.scrollTop)).toBeGreaterThan(
    0
  )
})

test('every explorer panel animates in and poofs out before unmounting', async ({
  page,
}) => {
  for (const name of [
    /^Show clock$/,
    /^Show calendar$/,
    /^Show weather:/,
    /^Show globe$/,
  ]) {
    const button = page.getByRole('button', { name })
    await button.click()
    const panel = page.locator('.whimsical-view-transition')
    await expect(panel).toHaveCount(1)
    await expect
      .poll(() =>
        panel.evaluate((node) =>
          node
            .getAnimations({ subtree: true })
            .some((animation) => animation instanceof CSSTransition)
        )
      )
      .toBe(true)
    if (name.source.includes('calendar')) {
      await expect(page.locator('.character-calendar')).toBeVisible()
    }
    if (name.source.includes('weather')) {
      await expect(page.locator('.weather-panel')).toBeVisible()
    }
    await expect
      .poll(() =>
        panel
          .locator('.whimsical-view-transition__surface')
          .evaluate((node) => Number(getComputedStyle(node).opacity))
      )
      .toBe(1)
    const closing = await button.evaluate(async (button) => {
      const panel = document.querySelector('.whimsical-view-transition')!
      const height = panel.getBoundingClientRect().height
      ;(button as HTMLButtonElement).click()
      await new Promise((resolve) => setTimeout(resolve, 100))
      const surface = panel.querySelector(
        '.whimsical-view-transition__surface'
      )!
      return {
        mounted: panel.isConnected,
        hidden: panel.getAttribute('aria-hidden'),
        inert: panel.hasAttribute('inert'),
        before: height,
        after: panel.getBoundingClientRect().height,
        opacity: Number(getComputedStyle(surface).opacity),
        transform: getComputedStyle(surface).transform,
      }
    })
    expect(closing.mounted).toBe(true)
    expect(closing.hidden).toBe('true')
    expect(closing.inert).toBe(true)
    expect(closing.after).toBeGreaterThan(0)
    expect(closing.after).toBeLessThan(closing.before)
    expect(closing.opacity).toBeGreaterThan(0)
    expect(closing.opacity).toBeLessThan(1)
    expect(closing.transform).not.toBe('none')
    await expect(panel).toHaveCount(0)
    await expect(button).toHaveAttribute('aria-pressed', 'false')
  }
})

test('reopening reverses the exit and replacing panels preserves the two-view limit', async ({
  page,
}) => {
  const calendar = page.getByRole('button', {
    name: 'Show calendar',
    exact: true,
  })
  await calendar.click()
  await page.getByRole('radio', { name: 'Month', exact: true }).click()
  const retained = await calendar.evaluate(async (button) => {
    const content = document.querySelector('.character-calendar')
    ;(button as HTMLButtonElement).click()
    await new Promise((resolve) => setTimeout(resolve, 100))
    ;(button as HTMLButtonElement).click()
    await new Promise((resolve) => setTimeout(resolve, 500))
    return content === document.querySelector('.character-calendar')
  })
  expect(retained).toBe(true)
  await expect(
    page.getByRole('radio', { name: 'Month', exact: true })
  ).toHaveAttribute('aria-checked', 'true')
  await page.getByRole('button', { name: 'Show clock', exact: true }).click()
  await page.getByRole('button', { name: /^Show weather:/ }).click()
  await expect(calendar).toHaveAttribute('aria-pressed', 'false')
  await expect(page.locator('.whimsical-view-transition')).toHaveCount(2)
  await expect(
    page.locator('.whimsical-view-transition[data-open="false"]')
  ).toHaveCount(0)

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.getByRole('button', { name: 'Show clock', exact: true }).click()
  await expect(page.locator('.whimsical-view-transition')).toHaveCount(1)
  await page.getByRole('button', { name: /^Show weather:/ }).click()
  await expect(page.locator('.whimsical-view-transition')).toHaveCount(0)
  await calendar.click()
  expect(
    await page
      .locator('.whimsical-view-transition')
      .evaluate(
        (node) =>
          node
            .getAnimations({ subtree: true })
            .filter((animation) => animation instanceof CSSTransition).length
      )
  ).toBe(0)
})

test('bottom-tab navigation does not replay panel or category animations', async ({
  page,
}) => {
  await page.goto('/tests/fixtures/time-explorer.html?tabs')
  await page.getByRole('button', { name: 'Show clock', exact: true }).click()
  await page.getByRole('button', { name: /^Show weather:/ }).click()
  await page.getByRole('button', { name: 'Rewards tab', exact: true }).click()
  await expect(
    page.getByRole('heading', { name: 'Rewards page' })
  ).toBeVisible()

  const inspectReturn = async (tab: string) =>
    page
      .getByRole('button', { name: tab, exact: true })
      .evaluate(async (button) => {
        ;(button as HTMLButtonElement).click()
        const samples: {
          opacity: string
          transitions: number
          enter: string | null
        }[] = []
        const start = performance.now()
        await new Promise<void>((resolve) => {
          function sample() {
            const panels = document.querySelectorAll(
              '.whimsical-view-transition[data-open="true"]'
            )
            for (const panel of panels) {
              if (!panel.getBoundingClientRect().height) continue
              const surface = panel.querySelector(
                '.whimsical-view-transition__surface'
              )!
              samples.push({
                opacity: getComputedStyle(surface).opacity,
                transitions:
                  panel.getAnimations().length + surface.getAnimations().length,
                enter: panel.getAttribute('data-enter'),
              })
            }
            if (performance.now() - start < 500) requestAnimationFrame(sample)
            else resolve()
          }
          requestAnimationFrame(sample)
        })
        return samples
      })
  const explorer = await inspectReturn('Time Explorer tab')
  expect(explorer.length).toBeGreaterThan(0)
  expect(
    explorer.every(
      (sample) =>
        sample.opacity === '1' &&
        sample.transitions === 0 &&
        sample.enter === 'false'
    )
  ).toBe(true)
  await expect(
    page.getByRole('button', { name: 'Show clock', exact: true })
  ).toHaveAttribute('aria-pressed', 'true')
  await expect(
    page.getByRole('button', { name: /^Show weather:/ })
  ).toHaveAttribute('aria-pressed', 'true')

  await page.getByRole('button', { name: 'Tests tab', exact: true }).click()
  await page.getByRole('radio', { name: 'Letters', exact: true }).click()
  await page.getByRole('textbox', { name: 'Letters answer' }).fill('kept')
  await page.getByRole('button', { name: 'Rewards tab', exact: true }).click()
  await expect(
    page.getByRole('heading', { name: 'Rewards page' })
  ).toBeVisible()
  const categories = await inspectReturn('Tests tab')
  expect(categories.length).toBeGreaterThan(0)
  expect(
    categories.filter(
      (sample) =>
        sample.opacity !== '1' ||
        sample.transitions !== 0 ||
        sample.enter !== 'false'
    )
  ).toEqual([])
  await expect(
    page.getByRole('textbox', { name: 'Letters answer' })
  ).toHaveValue('kept')
  await page.getByRole('radio', { name: 'Numbers', exact: true }).click()
  await expect
    .poll(() =>
      page
        .locator('#test-category-numbers')
        .evaluate(
          (node) =>
            node
              .closest('.whimsical-view-transition')!
              .getAnimations({ subtree: true }).length
        )
    )
    .toBeGreaterThan(0)
})
