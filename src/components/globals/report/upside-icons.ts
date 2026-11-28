import {
  BabyIcon,
  ConstructionIcon,
  GraduationCapIcon,
  HospitalIcon,
  LandmarkIcon,
  type LucideIcon,
  TrainFrontIcon,
  TreesIcon,
} from "lucide-react";

/**
 * A public project's icon by category. A plain module (no "use client"), so
 * the PDF can use it too.
 */
export const PROJECT_ICONS: Record<string, LucideIcon> = {
  Transit: TrainFrontIcon,
  Education: GraduationCapIcon,
  "Health care": HospitalIcon,
  "Child care": BabyIcon,
  Recreation: TreesIcon,
  Communities: LandmarkIcon,
  "Roads and bridges": ConstructionIcon,
};
