import { getClass, listRoster } from "@/infrastructure/database/schoolRepository";
import { listSubjects } from "@/infrastructure/database/subjectRepository";
import { useApp } from "./context";
import { useLoad } from "./useLoad";

// Loads a class with its roster and subjects. `data` is null while loading; `data.schoolClass` is null if missing.
export function useClassData(classId: string) {
  const { db } = useApp();
  return useLoad(async () => {
    const [schoolClass, roster, subjects] = await Promise.all([
      getClass(db, classId),
      listRoster(db, classId),
      listSubjects(db, classId, true),
    ]);
    return {
      schoolClass: schoolClass ?? null,
      roster,
      subjects,
      activeSubjects: subjects.filter((item) => !item.archivedAt),
    };
  }, [db, classId]);
}
