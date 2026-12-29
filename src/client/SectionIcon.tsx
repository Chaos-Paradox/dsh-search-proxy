/** Small decorative line icons, drawn in the current theme without an icon dependency. */
const paths = {
  service: 'M19 10.5a8 8 0 1 1-16 0 8 8 0 0 1 16 0ZM17 16l5 5M6 11h2l2-4 2 7 2-3h2',
  routes: 'M8 6a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Zm13 12a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0ZM8 6h10a3 3 0 1 1 0 6H6a3 3 0 1 0 0 6h10',
  connection: 'M9 15l6-6M10 7l2-2a5 5 0 0 1 7 7l-2 2M14 17l-2 2a5 5 0 0 1-7-7l2-2',
  preferences: 'M3 7h4m5 0h9M3 17h9m5 0h4M12 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Zm5 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z',
  fallback: 'M3 5h4c5 0 5 14 10 14h4m-4-4 4 4-4 4M3 19h4c1 0 2-.5 3-2m4-10c1-1.5 2-2 3-2h4m-4-4 4 4-4 4',
}

export function SectionIcon({ name }: { name: keyof typeof paths }) {
  return <svg aria-hidden="true" className="sx-icon" width="18" height="18" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]} /></svg>
}
