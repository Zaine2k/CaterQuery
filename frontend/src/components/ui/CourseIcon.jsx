import { Salad, UtensilsCrossed, Carrot, CakeSlice, CupSoda, Utensils } from 'lucide-react';

const COURSES = {
  APPETIZER: { Icon: Salad, label: 'Appetizer' },
  MAIN: { Icon: UtensilsCrossed, label: 'Main' },
  SIDE: { Icon: Carrot, label: 'Side' },
  DESSERT: { Icon: CakeSlice, label: 'Dessert' },
  DRINK: { Icon: CupSoda, label: 'Drink' },
};

// Round tinted chip with the course icon. Unknown course falls back to a generic utensils icon.
export default function CourseIcon({ course, size = 18, withLabel = false }) {
  const key = String(course || '').toUpperCase();
  const { Icon, label } = COURSES[key] || { Icon: Utensils, label: course ? String(course) : 'Course' };
  const box = Math.round(size * 1.55);
  return (
    <span className={`course-icon course-${COURSES[key] ? key.toLowerCase() : 'other'}`}>
      <span className="course-chip" style={{ width: box, height: box }}>
        <Icon size={size} strokeWidth={2} aria-hidden="true" />
      </span>
      {withLabel ? <span className="course-label">{label}</span> : <span className="sr-only">{label}</span>}
    </span>
  );
}
