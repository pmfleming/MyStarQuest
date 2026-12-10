import { AsyncButton } from './AsyncButton'
import ArtworkMotionSource from './ArtworkMotionSource'
import { useContext } from 'react'
import { TabPreloadContext } from '../../contexts/ActivityTabContext'
import { useNavigate } from 'react-router-dom'
import type { Theme } from '../../contexts/ThemeContext'
import { getFloatingSurfaceStyle, uiTokens } from '../../tokens'
import {
  appTabs,
  getTabIcon,
  getTabIndex,
  type AppTabId,
} from '../../lib/tabNavigation'
import { responsiveImage } from '../../ui/responsiveImage'

interface BottomNavProps {
  theme: Theme
  activeTabId: AppTabId
}

const BottomNav = ({ theme, activeTabId }: BottomNavProps) => {
  const navigate = useNavigate()
  const preloadTab = useContext(TabPreloadContext)

  return (
    <nav
      className="msq-bottom-nav"
      aria-label="Primary tabs"
      style={{
        ...getFloatingSurfaceStyle(theme, { bottom: '24px' }, 12),
        display: 'grid',
        gridTemplateColumns: `repeat(${appTabs.length}, minmax(0, 1fr))`,
        gap: `${uiTokens.navItemGap}px`,
        padding: '0 12px',
      }}
    >
      {appTabs.map((tab) => {
        const isActive = tab.id === activeTabId
        const onIntent = isActive ? undefined : () => preloadTab?.(tab.path)

        return (
          <AsyncButton
            key={tab.id}
            type="button"
            aria-label={tab.ariaLabel}
            aria-current={isActive ? 'page' : undefined}
            onPointerEnter={onIntent}
            onFocus={onIntent}
            onPointerDown={onIntent}
            onClick={() =>
              navigate(tab.path, {
                state: {
                  tabTransitionDirection:
                    getTabIndex(tab.id) < getTabIndex(activeTabId) ? -1 : 1,
                },
              })
            }
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              minHeight: `${uiTokens.topIconSize}px`,
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              transition: 'transform 200ms ease, opacity 200ms ease',
              opacity: isActive ? 1 : 0.6,
              transform: isActive ? 'scale(1.15)' : 'scale(1)',
              position: 'relative',
              padding: 0,
            }}
          >
            <picture style={{ display: 'contents' }}>
              <ArtworkMotionSource src={getTabIcon(tab.id, theme.id)} />
              <img
                decoding="async"
                {...responsiveImage(
                  getTabIcon(tab.id, theme.id),
                  `${uiTokens.topIconSize}px`
                )}
                src={getTabIcon(tab.id, theme.id)}
                alt=""
                aria-hidden="true"
                style={{
                  width: `${uiTokens.topIconSize}px`,
                  height: `${uiTokens.topIconSize}px`,
                  objectFit: 'contain',
                  filter: isActive
                    ? 'drop-shadow(0 4px 12px rgba(0, 0, 0, 0.25))'
                    : 'none',
                }}
              />
            </picture>
          </AsyncButton>
        )
      })}
    </nav>
  )
}

export default BottomNav
