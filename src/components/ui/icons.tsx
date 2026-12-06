// Simple local line icons (no remote assets). They are decorative: the visible label always carries the meaning.
const PATHS = {
  classes: "M3 10l9-6 9 6M5 10v9h14v-9M10 19v-5h4v5",
  calendar: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
  settings: "M4 7h10M18 7h2M4 17h2M10 17h10M14 4v6M8 14v6",
  today: "M5 4h14v16H5zM9 9l2 2 4-4M9 15h6",
  grades: "M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z",
  timetable: "M12 4a8 8 0 100 16 8 8 0 000-16zM12 8v4l3 2",
  homework: "M4 20l1-4L16 5l3 3L8 19zM14 7l3 3",
  tests: "M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h7",
  message: "M3 6h18v12H3zM3 7l9 7 9-7",
  year: "M12 3a5 5 0 100 10 5 5 0 000-10zM8.5 12.5L7 21l5-3 5 3-1.5-8.5",
  back: "M15 5l-7 7 7 7",
  prev: "M15 5l-7 7 7 7",
  next: "M9 5l7 7-7 7",
  plus: "M12 5v14M5 12h14",
  lock: "M7 10V8a5 5 0 0 1 10 0v2M5 10h14v11H5zM12 14v3",
  backspace: "M9 5h12v14H9l-6-7 6-7zM12 9l6 6m0-6-6 6",
  student: "M12 4a4 4 0 100 8 4 4 0 000-8zM5 20c0-4 3-6 7-6s7 2 7 6",
  subjects: "M5 4h11a3 3 0 013 3v13H8a3 3 0 01-3-3zM5 17a3 3 0 013-3h11",
  edit: "M4 20l1-4L16 5l3 3L8 19z",
  trash: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 10v7m4-7v7",
  restore: "M4 10a8 8 0 1 1 1 7M4 4v6h6",
  present: "M5 13l4 4L19 7",
  absent: "M6 6l12 12M18 6L6 18",
  late: "M12 4a8 8 0 100 16 8 8 0 000-16zM12 8v4l3 2",
  excused: "M6 3h9l4 4v14H6zM9 14l2 2 4-4",
  star: "M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z",
  contacts: "M4 4h16v16H4zM9 9a2 2 0 104 0 2 2 0 00-4 0M7 17c0-2 2-3 4-3s4 1 4 3",
  backup: "M12 4v10M8 10l4 4 4-4M5 19h14",
  trip: "M4 20V5l12 3-12 4M4 20h2",
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, className = "size-8" }: { name: IconName; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
