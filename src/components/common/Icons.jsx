// FORM & ROOM 아이콘. 명조 로고와 어울리도록 가는 선(1.3px), 둥근 끝, 단색(currentColor)으로 그렸다.
// 장식용이라 항상 aria-hidden. 버튼이나 링크 쪽에 aria-label을 붙인다.
function Icon({ size = 22, children, ...props }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor"
      strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" {...props}>
      {children}
    </svg>
  )
}

export const SearchIcon = (p) => (
  <Icon {...p}>
    <circle cx="10.75" cy="10.75" r="6.25" />
    <path d="M15.4 15.4 20 20" />
  </Icon>
)

export const HeartIcon = ({ filled = false, ...p }) => (
  <Icon {...p} fill={filled ? 'currentColor' : 'none'}>
    <path d="M12 19.25c-.3 0-7.25-4.2-7.25-9.35A3.9 3.9 0 0 1 8.7 6a4 4 0 0 1 3.3 1.8A4 4 0 0 1 15.3 6a3.9 3.9 0 0 1 3.95 3.9c0 5.15-6.95 9.35-7.25 9.35Z" />
  </Icon>
)

// 쇼핑백: 사다리꼴 몸통 + 둥근 손잡이
export const BagIcon = (p) => (
  <Icon {...p}>
    <path d="M5.6 8.25h12.8l-.95 11.25H6.55L5.6 8.25Z" />
    <path d="M9 10.5V7.25a3 3 0 0 1 6 0v3.25" />
  </Icon>
)

export const UserIcon = (p) => (
  <Icon {...p}>
    <circle cx="12" cy="8.25" r="3.5" />
    <path d="M4.75 19.75c.9-3.4 3.85-5.5 7.25-5.5s6.35 2.1 7.25 5.5" />
  </Icon>
)

export const CloseIcon = (p) => (
  <Icon {...p}>
    <path d="M6 6l12 12M18 6 6 18" />
  </Icon>
)
