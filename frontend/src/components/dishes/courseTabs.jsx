import CourseIcon from '../ui/CourseIcon';
import { COURSES, courseKey } from './courses';

// Options for <PillTabs>: "All dishes" (null), then each course that has a dish.
export const courseTabs = (dishes) => [
  { id: null, label: 'All dishes' },
  ...COURSES.filter(([key]) => dishes.some((d) => courseKey(d) === key))
    .map(([key, label]) => ({ id: key, label, icon: <CourseIcon course={key} size={18} /> })),
];
