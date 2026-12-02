export type IconName = 'sprout' | 'cap' | 'down' | 'external' | 'globe' | 'chevronRight' | 'chevronLeft' | 'chevronDown' | 'arrowRight' | 'menu' | 'close' | 'link' | 'doc' | 'code' | 'server' | 'people' | 'layers' | 'branch' | 'terminal' | 'spark' | 'mail' | 'monitor' | 'sun' | 'moon' | 'moonStar' | 'check' | 'userRound' | 'fileText' | 'activity' | 'history' | 'folderCode' | 'gitPullRequest' | 'calendarDays' | 'compass' | 'laptop' | 'copy' | 'contactRound' | 'share2' | 'clock'

const paths: Record<IconName, string[]> = {
  sprout: ['M12 20v-8', 'M12 12c0-4 3-6 7-6 0 4-3 6-7 6z', 'M12 14c0-3-2.5-5-6-5 0 3 2.5 5 6 5z'],
  cap: ['M2 9l10-5 10 5-10 5z', 'M6 11v5c3 2 9 2 12 0v-5'],
  down: ['M12 5v14', 'm6 13 6 6 6-6'],
  external: ['M7 17 17 7', 'M8 7h9v9'],
  globe: ['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z', 'M2 12h20', 'M12 2c2.5 2.7 4 6.1 4 10s-1.5 7.3-4 10', 'M12 2c-2.5 2.7-4 6.1-4 10s1.5 7.3 4 10'],
  chevronRight: ['m9 6 6 6-6 6'],
  chevronLeft: ['m15 6-6 6 6 6'],
  chevronDown: ['m6 9 6 6 6-6'],
  arrowRight: ['M5 12h14', 'm13 6 6 6-6 6'],
  menu: ['M4 7h16', 'M4 12h16', 'M4 17h16'],
  close: ['m6 6 12 12', 'M18 6 6 18'],
  link: ['M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1', 'M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1'],
  doc: ['M7 3h7l5 5v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z', 'M14 3v5h5'],
  code: ['m8 8-4 4 4 4', 'm16 8 4 4-4 4', 'm14 5-4 14'],
  server: ['M4 4h16v7H4z', 'M4 13h16v7H4z', 'M8 7h.01', 'M8 16h.01'],
  people: ['M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', 'M16 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', 'M2 20v-2a5 5 0 0 1 10 0v2', 'M12 20v-2a5 5 0 0 1 10 0v2'],
  layers: ['M12 3 2 8l10 5 10-5-10-5z', 'm2 12 10 5 10-5', 'm2 4 10 5 10-5'],
  branch: ['M6 3v10a5 5 0 0 0 5 5h7', 'M6 7a2 2 0 1 0 0-4 2 2 0 0 0 0 4z', 'M18 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4z'],
  terminal: ['M3 4h18v16H3z', 'm7 9 3 3-3 3', 'M12 16h5'],
  spark: ['m12 2 2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2L12 2z'],
  mail: ['M3 5h18v14H3z', 'm3 8 9 7 9-7'],
  monitor: ['M3 4h18v14H3z', 'M8 22h8', 'M12 18v4'],
  sun: ['M12 4v2', 'M12 18v2', 'M4 12h2', 'M18 12h2', 'm6.3 6.3 1.4 1.4', 'm16.3 16.3 1.4 1.4', 'm17.7 6.3-1.4 1.4', 'm7.7 16.3-1.4 1.4', 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z'],
  moon: ['M20 15.5A8 8 0 0 1 8.5 4 8 8 0 1 0 20 15.5z'],
  moonStar: ['M18 5h4', 'M20 3v4', 'M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401'],
  check: ['m5 12 4 4 10-10'],
  userRound: ['M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M5 21v-2a7 7 0 0 1 14 0v2'],
  fileText: ['M7 3h7l5 5v13H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z', 'M14 3v5h5', 'M9 13h6', 'M9 17h6'],
  activity: ['M2 12h4l3-8 6 16 3-8h4'],
  history: ['M3 12a9 9 0 1 0 3-6.7', 'M3 3v5h5', 'M12 7v5l3 2'],
  folderCode: ['M3 6h7l2 2h9v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z', 'm10 12-2 2 2 2', 'm14 12 2 2-2 2'],
  gitPullRequest: ['M6 7a2 2 0 1 0 0-4 2 2 0 0 0 0 4z', 'M6 21a2 2 0 1 0 0-4 2 2 0 0 0 0 4z', 'M18 21a2 2 0 1 0 0-4 2 2 0 0 0 0 4z', 'M6 7v10', 'M18 17v-5a5 5 0 0 0-5-5h-2', 'm13 4-3 3 3 3'],
  calendarDays: ['M4 4h16v18H4z', 'M8 2v4', 'M16 2v4', 'M4 9h16', 'M8 13h2', 'M14 13h2', 'M8 17h2'],
  compass: ['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z', 'm16 8-2 6-6 2 2-6z'],
  laptop: ['M4 4h16v12H4z', 'M2 20h20', 'm8 16-1 4', 'm8 16 1 4'],
  copy: ['M8 8h11a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2z', 'M4 16H3a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v1'],
  contactRound: ['M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z', 'M12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z', 'M8 17a4 4 0 0 1 8 0', 'M3 7H1', 'M3 13H1', 'M3 19H1'],
  share2: ['M18 7a2 2 0 1 0 0-4 2 2 0 0 0 0 4z', 'M6 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4z', 'M18 21a2 2 0 1 0 0-4 2 2 0 0 0 0 4z', 'm8 11 8-5', 'm8 13 8 5'],
  clock: ['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z', 'M12 6v6l4 2'],
}

export function Icon({ name, className }: { name: IconName; className?: string }) {
  return (
    <svg
      className={className}
      width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
    >
      {paths[name].map((d, index) => <path key={index} d={d} />)}
    </svg>
  )
}
