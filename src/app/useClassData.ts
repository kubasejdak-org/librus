import { getClass, listRoster, listSubjects } from "@/infrastructure/database/schoolRepository";
import { useApp } from "./context";
import { useLoad } from "./useLoad";

// Loads a class with its roster and subjects. `data` is null while loading; `data.schoolClass` is null if missing.
export function useClassData(classId: string) {
  const { db } = useApp();
  return useLoad(async () => {
    const [schoolClass, roster, subjects] = await Promise.all([
      getClass(db, classId),
      listRoster(db, classId),
      listSubjects(db, classId),
    ]);
    return { schoolClass: schoolClass ?? null, roster, subjects };
  }, [db, classId]);
}
