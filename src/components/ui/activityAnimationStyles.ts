export const getActivityFeedbackAnimationStyles = (prefix: string) => `
  @keyframes ${prefix}-pop-in {
    0% { transform: scale(0); }
    100% { transform: scale(1); }
  }
  @keyframes ${prefix}-shake {
    0%, 100% { transform: translateX(0); }
    20%, 60% { transform: translateX(-8px); }
    40%, 80% { transform: translateX(8px); }
  }
  @keyframes ${prefix}-slide-in-right {
    0% { transform: translateX(28px); opacity: 0; }
    100% { transform: translateX(0); opacity: 1; }
  }
`
